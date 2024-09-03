<?php
/**
* Plugin Name: NMI for WooCommerce
* Plugin URI: http://www.wpclubz.com
* Description: Accept payments seamlessly with NMI for WooCommerce plugin (Network Merchants Inc Gateway).
* Version: 1.0.0
* Author: wpclubz
* Author URI: https://profiles.wordpress.org/wpclubz/
* Domain Path: /languages
* WC requires at least: 3.3
* WC tested up to: 9.0
* Text Domain: nmi-for-woocommerce
* License: GPLv3
* License URI: https://www.gnu.org/licenses/gpl-3.0.html
* Requires Plugins: woocommerce
 */



 // Ensure WordPress environment is loaded
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Hook into plugins_loaded action to initialize the WooCommerce NMI payment gateway
add_action( 'plugins_loaded', 'woonswpclubz_woonmi_init', 0 );

function woonswpclubz_woonmi_init() {
	// Check if WooCommerce payment gateway classes exist
	if ( ! class_exists( 'WC_Payment_Gateway_CC' ) || ! class_exists( 'WC_Payment_Gateway_eCheck' ) ) {
		return;
	}

	// Load plugin text domain for localization
	load_plugin_textdomain( 'nmi-for-woocommerce', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	// Include necessary payment gateway files
	include 'includes/creditcard.php';
	
	/**
	 * Register NMI payment gateways with WooCommerce.
	 **/
	function add_woonmi_gateway( $methods ) {
		$methods[] = 'woonswpclubz_woonmi';
		$methods[] = 'woonswpclubz_woonmi_echeck';

		return $methods;
	}
	add_filter( 'woocommerce_payment_gateways', 'add_woonmi_gateway' );
}
