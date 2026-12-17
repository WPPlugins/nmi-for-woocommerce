<?php
/**
 * WooCommerce Checkout Block integration for NMI (Collect.js).
 *
 * @package NMI_For_WooCommerce
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

use Automattic\WooCommerce\Blocks\Payments\Integrations\AbstractPaymentMethodType;

/**
 * Registers NMI with the Cart/Checkout block payment method API.
 */
final class NMIFW_Blocks_Payment_Method extends AbstractPaymentMethodType {

	/**
	 * Gateway id (must match WC_Payment_Gateway::$id).
	 *
	 * @var string
	 */
	protected $name = 'nmi-for-woocommerce';

	/**
	 * Initialize payment method type.
	 */
	public function initialize() {
		$this->settings = get_option( 'woocommerce_nmi-for-woocommerce_settings', array() );
		if ( isset( $this->settings['token_public_key'] ) ) {
			$this->settings['token_public_key'] = trim( (string) $this->settings['token_public_key'] );
		}
	}

	/**
	 * Whether this payment method is active in settings.
	 *
	 * @return bool
	 */
	public function is_active() {
		return ! empty( $this->settings['enabled'] ) && 'yes' === $this->settings['enabled'];
	}

	/**
	 * Scripts for block checkout (Collect.js + Gateway.js + integration).
	 *
	 * @return string[]
	 */
	public function get_payment_method_script_handles() {
		$version = defined( 'NMI_WOOCOMMERCE_VERSION' ) ? NMI_WOOCOMMERCE_VERSION : '1.1.0';

		if ( ! wp_script_is( 'nmi-gateway-js', 'registered' ) ) {
			wp_register_script(
				'nmi-gateway-js',
				NMI_WOOCOMMERCE_GATEWAY_JS_URL,
				array(),
				null, // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- versioned by NMI; a ?ver= query string must not be appended.
				true
			);
		}

		if ( ! wp_script_is( 'nmi-collect-js', 'registered' ) ) {
			wp_register_script(
				'nmi-collect-js',
				NMI_WOOCOMMERCE_COLLECT_JS_URL,
				array(),
				null, // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- versioned by NMI; a ?ver= query string must not be appended.
				true
			);
		}

		$token_public_key = isset( $this->settings['token_public_key'] ) ? $this->settings['token_public_key'] : '';
		wp_add_inline_script(
			'nmi-collect-js',
			'var tokenizationKey = "' . esc_js( $token_public_key ) . '";',
			'after'
		);

		wp_register_script(
			'wc-nmi-blocks-checkout',
			plugins_url( '/assets/js/nmi-blocks-checkout.js', __FILE__ ),
			array(
				'wc-blocks-registry',
				'wc-blocks-checkout',
				'wc-settings',
				'wp-element',
				'jquery',
				/*
				 * jquery-blockui is deliberately absent. WooCommerce registers that
				 * script as wc-jquery-blockui, with jquery-blockui surviving only as a
				 * legacy_handle on the classic frontend; in the Cart and Checkout blocks
				 * neither handle is registered. Declaring it makes WooCommerce deactivate
				 * this payment method outright. The script calls BlockUI through helpers
				 * that no-op when it is unavailable.
				 */
				'nmi-gateway-js',
				'nmi-collect-js',
			),
			$version,
			true
		);

		wp_localize_script(
			'wc-nmi-blocks-checkout',
			'nmiBlocksCheckout',
			$this->get_payment_method_data()
		);

		return array( 'wc-nmi-blocks-checkout' );
	}

	/**
	 * Whether the saved value matches Collect.js public tokenization key format.
	 *
	 * @param string $key Trimmed key.
	 * @return bool
	 */
	private function is_token_public_key_format_valid( $key ) {
		if ( '' === $key ) {
			return false;
		}
		if ( 1 === preg_match( '/^.{6}-.{6}-.{6}-.{6}$/', $key ) ) {
			return true;
		}
		if ( 1 === preg_match( '/^checkout_public_[0-9a-f]{32}$/i', $key ) ) {
			return true;
		}
		return false;
	}

	/**
	 * Data passed to nmi-blocks-checkout.js (window.nmiBlocksCheckout).
	 *
	 * @return array
	 */
	public function get_payment_method_data() {
		$token = trim( (string) $this->get_setting( 'token_public_key', '' ) );
		$valid = $this->is_token_public_key_format_valid( $token );

		$data = array(
			'title'                       => (string) $this->get_setting( 'title', __( 'Credit Card', 'nmi-for-woocommerce' ) ),
			'description'                 => (string) $this->get_setting( 'description', '' ),
			'publicKey'                   => (string) $this->get_setting( 'checkout_public_key', '' ),
			'tokenPublicKey'              => $token,
			'tokenizationKeyConfigured'   => $valid,
			'tokenizationKeyHelp'         => $valid ? '' : __( 'Add a valid NMI Public Tokenization Key under WooCommerce → Settings → Payments → NMI. Card fields cannot load until this key is correct.', 'nmi-for-woocommerce' ),
			'nonce'                       => wp_create_nonce( 'wc_woonmi_payment_action' ),
			'currencyCode'                => strtoupper( get_woocommerce_currency() ),
			'inline3ds'                   => isset( $this->settings['inline_challenge'] ) && 'yes' === $this->settings['inline_challenge'],
			'inlineCard'                  => isset( $this->settings['inline_card_fields'] ) && 'yes' === $this->settings['inline_card_fields'],
			'supports'                    => $this->get_supported_features(),
			// Set by extensions that add payment buttons; renders #nmi-payment-buttons.
			'paymentButtons'              => false,
		);

		/**
		 * Filters the data passed to the Checkout block script (window.nmiBlocksCheckout).
		 *
		 * @param array $data     Block script data.
		 * @param array $settings Gateway settings.
		 */
		return apply_filters( 'nmifw_blocks_payment_method_data', $data, $this->settings );
	}

	/**
	 * Supported block checkout features.
	 *
	 * @return string[]
	 */
	public function get_supported_features() {
		$features = array( 'products' );
		if ( class_exists( 'WC_Subscriptions' ) ) {
			$features[] = 'subscriptions';
		}
		return $features;
	}
}
