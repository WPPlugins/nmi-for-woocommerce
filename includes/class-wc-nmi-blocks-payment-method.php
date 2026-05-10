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
final class WC_NMI_Blocks_Payment_Method extends AbstractPaymentMethodType {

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
		$version = '1.0.4';

		if ( ! wp_script_is( 'nmi-gateway-js', 'registered' ) ) {
			wp_register_script(
				'nmi-gateway-js',
				NMI_WOOCOMMERCE_GATEWAY_JS_URL,
				array(),
				null,
				true
			);
		}

		if ( ! wp_script_is( 'nmi-collect-js', 'registered' ) ) {
			wp_register_script(
				'nmi-collect-js',
				NMI_WOOCOMMERCE_COLLECT_JS_URL,
				array(),
				null,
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
			$base . 'assets/js/nmi-blocks-checkout.js',
			array(
				'wc-blocks-registry',
				'wc-blocks-checkout',
				'wc-settings',
				'wp-element',
				'jquery',
				'jquery-blockui',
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
	 * Data passed to nmi-blocks-checkout.js (window.nmiBlocksCheckout).
	 *
	 * @return array
	 */
	public function get_payment_method_data() {
		return array(
			'title'          => (string) $this->get_setting( 'title', __( 'Credit Card', 'nmi-for-woocommerce' ) ),
			'description'    => (string) $this->get_setting( 'description', '' ),
			'publicKey'      => (string) $this->get_setting( 'checkout_public_key', '' ),
			'tokenPublicKey' => (string) $this->get_setting( 'token_public_key', '' ),
			'nonce'          => wp_create_nonce( 'wc_woonmi_payment_action' ),
			'currencyCode'   => strtoupper( get_woocommerce_currency() ),
			'inline3ds'      => isset( $this->settings['inline_challenge'] ) && 'yes' === $this->settings['inline_challenge'],
			'inlineCard'     => isset( $this->settings['inline_card_fields'] ) && 'yes' === $this->settings['inline_card_fields'],
			'supports'       => $this->get_supported_features(),
		);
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
