<?php
/**
* Plugin Name: NMI for WooCommerce
* Plugin URI: https://nmiwp.com/
* Description: Accept payments seamlessly with NMI for WooCommerce plugin (Network Merchants Inc Gateway).
* Version: 1.1.0
* Author: NMI for WooCommerce
* Author URI: https://profiles.wordpress.org/wpclubz/
* Domain Path: /languages
* Requires at least: 6.0
* Requires PHP: 7.4
* WC requires at least: 3.3
* WC tested up to: 11.4
* Text Domain: nmi-for-woocommerce
* License: GPLv3
* License URI: https://www.gnu.org/licenses/gpl-3.0.html
* Requires Plugins: woocommerce
 */



 // Ensure WordPress environment is loaded
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'NMI_WOOCOMMERCE_VERSION' ) ) {
	define( 'NMI_WOOCOMMERCE_VERSION', '1.1.0' );
}

/**
 * Credential keys that must never be written to the debug log.
 *
 * @return string[]
 */
function nmifw_credential_keys() {
	return array(
		'security_key',
		'webhook_key',
		'password',
		'username',
		'api_key',
		'public_key',
		'token_public_key',
		'checkout_public_key',
	);
}

/**
 * Remove credentials from a gateway request array before it is written to the log.
 *
 * The NMI private security key (and the webhook signing key) authenticate charges,
 * refunds and Customer Vault operations, so they must never reach the debug log,
 * a support bundle or a site backup in cleartext. Nested arrays and objects are
 * walked as well, so a credential cannot slip through inside a request wrapper
 * such as array( 'body' => array( 'security_key' => ... ) ).
 *
 * @param mixed $args  Outbound gateway request arguments (array or object).
 * @param int   $depth Internal recursion guard.
 * @return mixed Copy of $args with credential values replaced.
 */
function nmifw_redact_credentials( $args, $depth = 0 ) {
	if ( $depth > 10 ) {
		return '***TRUNCATED***';
	}

	if ( is_object( $args ) ) {
		$args = get_object_vars( $args );
	}

	if ( ! is_array( $args ) ) {
		return $args;
	}

	$credential_keys = nmifw_credential_keys();

	foreach ( $args as $key => $value ) {
		if ( is_string( $key ) && in_array( strtolower( $key ), $credential_keys, true ) ) {
			if ( '' !== $value && null !== $value ) {
				$args[ $key ] = '***REDACTED***';
			}
			continue;
		}

		if ( is_array( $value ) || is_object( $value ) ) {
			$args[ $key ] = nmifw_redact_credentials( $value, $depth + 1 );
		}
	}

	return $args;
}

/**
 * Last line of defence: replace the configured credential values wherever they
 * appear in a string bound for the log, whatever key or structure carried them.
 *
 * @param string $text Rendered log text.
 * @return string
 */
function nmifw_scrub_credential_values( $text ) {
	if ( ! is_string( $text ) || '' === $text || ! function_exists( 'get_option' ) ) {
		return $text;
	}

	$settings = array_merge(
		(array) get_option( 'woocommerce_nmi-for-woocommerce_settings', array() ),
		(array) get_option( 'woocommerce_woonmi_echeck_settings', array() )
	);

	foreach ( nmifw_credential_keys() as $key ) {
		if ( empty( $settings[ $key ] ) || ! is_string( $settings[ $key ] ) ) {
			continue;
		}
		$secret = trim( $settings[ $key ] );
		// Short values (e.g. a one character username) would corrupt the log.
		if ( strlen( $secret ) < 8 ) {
			continue;
		}
		$text = str_replace( $secret, '***REDACTED***', $text );
	}

	return $text;
}

/**
 * Render a value for the debug log without exposing credentials.
 *
 * Replaces print_r() in logging paths: arrays and objects are JSON encoded after
 * nmifw_redact_credentials() has stripped any credential values, and WP_Error objects
 * are reduced to their code and message.
 *
 * @param mixed $value Value to describe.
 * @return string
 */
function nmifw_loggable( $value ) {
	if ( is_wp_error( $value ) ) {
		return nmifw_scrub_credential_values( $value->get_error_code() . ': ' . $value->get_error_message() );
	}

	if ( is_scalar( $value ) || null === $value ) {
		return nmifw_scrub_credential_values( (string) $value );
	}

	return nmifw_scrub_credential_values( (string) wp_json_encode( nmifw_redact_credentials( $value ) ) );
}

/**
 * Official NMI script URLs (must load from the gateway per NMI documentation).
 * Bundled copies under includes/assets/js were corrupted and must not be used.
 */
if ( ! defined( 'NMI_WOOCOMMERCE_GATEWAY_JS_URL' ) ) {
	define( 'NMI_WOOCOMMERCE_GATEWAY_JS_URL', 'https://secure.networkmerchants.com/js/v1/Gateway.js' );
}
if ( ! defined( 'NMI_WOOCOMMERCE_COLLECT_JS_URL' ) ) {
	define( 'NMI_WOOCOMMERCE_COLLECT_JS_URL', 'https://secure.nmi.com/token/Collect.js' );
}

/**
 * NMI Collect.js (CDN) validates the public tokenization key from the script element:
 * it must be present as data-tokenization-key on the Collect.js script element.
 *
 * @param string $tag    Full script tag HTML.
 * @param string $handle WordPress script handle.
 * @param string $src    Script source URL.
 * @return string
 */
function nmifw_collect_js_script_tag_tokenization_key( $tag, $handle, $src ) {
	if ( 'nmi-collect-js' !== $handle ) {
		return $tag;
	}
	$settings = get_option( 'woocommerce_nmi-for-woocommerce_settings', array() );
	$key      = isset( $settings['token_public_key'] ) ? trim( (string) $settings['token_public_key'] ) : '';
	// Hosted fields in page require inline variant (see NMI Collect.js docs).
	if ( '' === $key ) {
		return preg_replace( '/^<script\b/', '<script data-variant="inline"', $tag, 1 );
	}
	return preg_replace(
		'/^<script\b/',
		'<script data-tokenization-key="' . esc_attr( $key ) . '" data-variant="inline"',
		$tag,
		1
	);
}
add_filter( 'script_loader_tag', 'nmifw_collect_js_script_tag_tokenization_key', 10, 3 );

if ( ! function_exists( 'nfw_fs' ) ) {
    // Create a helper function for easy SDK access.
    function nfw_fs() {
        global $nfw_fs;
    if ( ! isset( $nfw_fs ) ) {
            // Include Freemius SDK.
            require_once dirname(__FILE__) . '/freemius/start.php';

            $nfw_fs = fs_dynamic_init( array(
                'id'                  => '16385',
                'slug'                => 'nmi-for-woocommerce',
                'type'                => 'plugin',
                'public_key'          => 'pk_6bf865000fedec0f1573f84ab7f51',
                'is_premium'          => false,
                // If your plugin is a serviceware, set this option to false.
                'has_premium_version' => true,
                'has_addons'          => false,
                'has_paid_plans'      => true,
                'menu'                => array(
                    'slug'           => 'nmi-settings',
                    'first-path'     => 'admin.php?page=wc-settings&tab=checkout',
                    'support'        => false,
                    'parent'         => array(
                        'slug' => 'woocommerce',
                    ),
					 'position' => 99, // Puts it at the end of the WooCommerce submenu.
                ),
            ) );
        }

        return $nfw_fs;
    }

    // Init Freemius.
    nfw_fs();
    // Signal that SDK was initiated.
    do_action( 'nfw_fs_loaded' );
}



add_action( 'before_woocommerce_init', function() {
	if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', __FILE__, true );
	}
} );

add_action( 'woocommerce_blocks_loaded', function() {
	if ( class_exists( \Automattic\WooCommerce\Blocks\Payments\Integrations\AbstractPaymentMethodType::class ) ) {
		require_once __DIR__ . '/includes/class-wc-nmi-blocks-payment-method.php';
		add_action(
			'woocommerce_blocks_payment_method_type_registration',
			function ( $payment_method_registry ) {
				$payment_method_registry->register( new NMIFW_Blocks_Payment_Method() );
			}
		);
	}
} );

// Hook into plugins_loaded action to initialize the WooCommerce NMI payment gateway
add_action( 'plugins_loaded', 'woonswpclubz_woonmi_init', 0 );

function woonswpclubz_woonmi_init() {
	// Check if WooCommerce payment gateway classes exist
	if ( ! class_exists( 'WC_Payment_Gateway_CC' ) || ! class_exists( 'WC_Payment_Gateway_eCheck' ) ) {
		return;
	}

	// Translations are loaded automatically by WordPress for plugins hosted on
	// WordPress.org (since 4.6), so load_plugin_textdomain() is not called here.

	// Include necessary payment gateway files
	include 'includes/creditcard.php';
	// This "if" block will be auto removed from the Free version.
if ( nfw_fs()->is__premium_only() ) {

}
	
	
	/**
	 * Register NMI payment gateways with WooCommerce.
	 **/
	function nmifw_add_gateway( $methods ) {
		$methods[] = 'woonswpclubz_woonmi';
		if ( class_exists( 'woonswpclubz_woonmi_echeck' ) ) {
			$methods[] = 'woonswpclubz_woonmi_echeck';
		}

		return $methods;
	}
	add_filter( 'woocommerce_payment_gateways', 'nmifw_add_gateway' );
}






// Add NMI submenu to WooCommerce and make sure it appears at the end.
add_action( 'admin_menu', 'nmifw_add_woocommerce_submenu', 99 ); // Priority 99 keeps it last.

function nmifw_add_woocommerce_submenu() {
	$hook_suffix = add_submenu_page(
		'woocommerce',
		__( 'NMI Settings', 'nmi-for-woocommerce' ),
		__( 'NMI Settings', 'nmi-for-woocommerce' ),
		'manage_woocommerce',
		'nmi-settings',
		'nmifw_render_settings_page',
		99 // Position: 99 ensures it appears at the end.
	);

	/*
	 * add_submenu_page() returns the exact hook suffix WordPress will use for this
	 * screen, or false when the current user cannot access it. Hanging the stylesheet
	 * off that value is the only reliable way to target the page: the suffix is built
	 * from the parent menu's registered hook name, which WooCommerce owns, and the
	 * Freemius SDK is configured with this same 'nmi-settings' slug, so the screen can
	 * be registered before this callback runs.
	 */
	if ( false !== $hook_suffix ) {
		add_action( 'admin_print_styles-' . $hook_suffix, 'nmifw_enqueue_admin_styles' );
	}
}

// Callback to render the NMI settings page content.
function nmifw_render_settings_page() {
    $nfw_fs = function_exists( 'nfw_fs' ) ? nfw_fs() : null;

    ?>
    <div class="wrap">
        <h1><?php esc_html_e( 'NMI for WooCommerce Settings', 'nmi-for-woocommerce' ); ?></h1>

        <!-- Promotion content starts here -->
         <div class="nmi-promotion">
            <h2><?php esc_html_e( 'Unlock the Full Power of NMI for WooCommerce!', 'nmi-for-woocommerce' ); ?></h2>
            <p><?php esc_html_e( 'NMI provides everything your business needs to accept a wide range of payments online, making it the ideal solution for processing credit, debit, and electronic payments. With our NMI for WooCommerce plugin, you can seamlessly integrate the NMI payment gateway to accept payments via credit cards, and ACH (eCheck) on the Agency and Enterprise plans, directly on your WooCommerce store — without redirecting customers offsite.', 'nmi-for-woocommerce' ); ?></p>

            <h3><?php esc_html_e( 'Why Choose NMI for WooCommerce?', 'nmi-for-woocommerce' ); ?></h3>
            <ul>
                <li><?php esc_html_e( 'Quick and Easy Setup: Get started with a few simple steps.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Secure Payments: We use Collect.js tokenization library for secure payment data transmission.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Capture Payments on Your Terms: Choose to authorize and capture payments as needed.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Customize Card Options: Restrict certain card types with ease.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Refunds Made Simple: Process refunds directly from your WooCommerce dashboard.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Email Receipts: Optionally send receipts directly from your NMI merchant account.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Detailed Logging: Enable logging for easy troubleshooting.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Saved Cards: Customers can save a card in the NMI Customer Vault for quicker checkouts.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( '3D Secure 2: Verify cardholders with 3D Secure 2 for SCA compliance.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Subscriptions: Take recurring payments with WooCommerce Subscriptions.', 'nmi-for-woocommerce' ); ?></li>
            </ul>

            <h3><?php esc_html_e( 'Paid Plans Add More Ways to Pay', 'nmi-for-woocommerce' ); ?></h3>
            <ul>
                <li><?php esc_html_e( 'Pro: Apple Pay and Google Pay on the card gateway, plus priority support.', 'nmi-for-woocommerce' ); ?></li>
                <li><?php esc_html_e( 'Agency and Enterprise: ACH (eCheck) bank payments, plus everything in Pro.', 'nmi-for-woocommerce' ); ?></li>
            </ul>

            <p><?php esc_html_e( 'Compare the plans and pick the one that fits your store.', 'nmi-for-woocommerce' ); ?></p>

            <!-- Upgrade button with dynamic Freemius upgrade URL -->
            <?php if ( $nfw_fs ) : ?>
                <a href="<?php echo esc_url( $nfw_fs->get_upgrade_url() ); ?>" class="button button-primary"><?php esc_html_e( 'See Plans and Upgrade', 'nmi-for-woocommerce' ); ?></a>
            <?php endif; ?>
        </div>
    </div>
    <?php
}

/**
 * Stylesheet for the plugin's own settings screen.
 *
 * Registered against admin_print_styles-{$hook_suffix} in
 * nmifw_add_woocommerce_submenu(), so it only ever loads on that one screen.
 */
function nmifw_enqueue_admin_styles() {
	wp_enqueue_style(
		'nmi-admin-style',
		plugins_url( 'includes/assets/css/nmi-admin-style.css', __FILE__ ),
		array(),
		NMI_WOOCOMMERCE_VERSION
	);
}