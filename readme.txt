=== NMI for WooCommerce ===
Contributors: wpclubz
Tags: nmi woocommerce, payment gateway, nmi, network merchants, pci
Plugin URI: https://nmiwp.com/
Author URI: https://profiles.wordpress.org/wpclubz/
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPLv3
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Integrate NMI with WooCommerce for secure, PCI-compliant payments. Accept credit cards, plus ACH on the Agency and Enterprise plans.

== Description ==

**[NMI for WooCommerce](https://nmiwp.com/)** is a powerful payment gateway plugin that allows you to securely accept credit cards (and ACH payments on the Agency and Enterprise plans) directly on your WooCommerce store. Built with PCI compliance in mind, this plugin ensures that every transaction is handled safely and efficiently through the NMI (Network Merchants, Inc.) gateway, one of the most reliable payment processors in the market that offers robust payment solutions for merchants to accept a variety of payment methods online, including ACH eChecks.

#### Key Features of NMI for WooCommerce
* **Easy Installation**: Streamlined setup process with minimal configuration. Once installed, browse WooCommerce Settings - Payments and fill out a few fields, and you’ll be set up to accept credit card payments on your store.
* **ACH / eCheck [Agency and Enterprise plans]**: Leverages NMI's tokenization library for secure ACH payments, ensuring PCI compliance.
* **Apple Pay and Google Pay [all paid plans]**: Wallet buttons on the card gateway, in classic checkout and the Checkout block.
* **Secure Payment Processing**: Leverages the Collect.js tokenization library to securely transmit payment data directly to NMI, eliminating the need for PCI-DSS certification concerns.
* **Card Verification**: The plugin integrates card processing and verification to process credit card payments synchronized with card verification.
* **Refund Management**: Process full or partial refunds directly from the WooCommerce dashboard, including one-time orders.
* **Restrict Card Types**: Optionally choose to restrict certain card types, hiding their icons and providing proper error messages on checkout.
* **Authorize and Capture**: Option to authorize transactions initially and capture funds later.
* **Payment Method Restriction**: Restrict certain card types during checkout with appropriate error messaging.
* **Gateway Receipts**: Option to send payment receipts directly from your NMI account.
* **Detailed Logging**: Enable logging to troubleshoot and debug any issues, providing valuable insights when needed.
* **Manage Subscriptions**: Utilize the WooCommerce Subscriptions extension to create and manage recurring payment products, offering residual revenue that you can monitor.
* **No Sensitive Data Stored On-Site**: Uses NMI's "customer vault" to charge future payments without storing sensitive data on your site.
* **Customizable Payment Experience**: Tailor the payment experience to match your brand's look and feel by adjusting settings like displayed payment methods and transaction descriptions.
* **Advanced Security**: Uses encryption and tokenization to protect sensitive customer data, minimizing data breach risks and ensuring PCI compliance.
* **Extensive Reporting & Analytics**: Access transaction history, manage refunds, and analyze gateway performance to optimize sales strategies.

Integrating the NMI Gateway into your WooCommerce store not only streamlines the payment process but also enhances customer trust. By providing a secure environment for transactions, you can reassure shoppers that their sensitive information is protected. This confidence often leads to higher conversion rates and repeat business.

The plugin supports a variety of payment options, catering to diverse customer preferences. Whether your clientele prefers using credit cards or opting for ACH payments, the NMI Gateway ensures that their needs are met. This flexibility can significantly broaden your customer base and improve overall sales.

NMI Gateway for WooCommerce Platform is an essential tool for any online merchant looking to enhance their payment processing capabilities. With its robust security features, user-friendly interface, and extensive customization options, it stands out as a leading choice for businesses of all sizes.

https://www.youtube.com/watch?v=b_il2F8cTu0

### Requirements
* Active [NMI](https://www.nmi.com/) account.
* [WooCommerce](https://woocommerce.com/) version 3.3 or later.
* Valid SSL certificate for secure transactions and PCI DSS compliance. This plugin does not store sensitive payment data on your site.


### Disclaimer
This plugin is not affiliated with or endorsed by NMI, WooCommerce, or Automattic. All trademarks are the property of their respective owners.

== Installation ==

1. Upload the `nmi-for-woocommerce` directory to the `/wp-content/plugins/` directory.
2. Activate the plugin through the 'Plugins' menu in WordPress.
3. Navigate to the WooCommerce settings page, select the 'Payments' tab, and configure the 'NMI CC' settings (and 'NMI eCheck' on the Agency and Enterprise plans).
4. Enable the payment method and enter your NMI API keys (Public Key and Private Key).
5. Save changes and start accepting payments on your WooCommerce store.

== Frequently Asked Questions ==

= Is SSL Required? =
Yes, a valid SSL certificate is required to ensure secure transactions and PCI DSS compliance.

= How do I process refunds? =
Refunds can be processed directly from your WooCommerce dashboard.

= Can I restrict certain payment methods? =
Yes, you can restrict specific payment methods and display custom error messages during checkout.



== Third-Party Services ==

This plugin integrates with several third-party services to process payments and transactions. The data sent to these services may include sensitive information such as payment details. Below is a list of the third-party services used, including their URLs, terms of use, and privacy policies:

**SkyBank Gateway**
* **API URL**: [https://secure.skybankgateway.com/api/transact.php](https://secure.skybankgateway.com/api/transact.php)

**Durango Direct**
* **API URL**: [https://secure.durango-direct.com/api/transact.php](https://secure.durango-direct.com/api/transact.php)

**Network Merchants Inc. (NMI) **
* **API URL**: [https://secure.networkmerchants.com/api/transact.php](https://secure.networkmerchants.com/api/transact.php)

**PlanetAuthorize Gateway**
* **API URL**: [https://secure.planetauthorizegateway.com/api/transact.php](https://secure.planetauthorizegateway.com/api/transact.php)

**MerchantGuy Gateway**
* **API URL**: [https://secure.merchantguygateway.com/api/transact.php](https://secure.merchantguygateway.com/api/transact.php)

**Payline Data Gateway**
* **API URL**: [https://secure.paylinedatagateway.com/api/transact.php](https://secure.paylinedatagateway.com/api/transact.php)

*Note*: For detailed information on how these services handle your data, please review their respective terms of use and privacy policies. We do not control these services and are not responsible for their data handling practices.


== Changelog ==

= 1.1.0 =

**Compatibility**

* Tested up to WordPress 7.2 and WooCommerce 11.4, with HPOS on and off.
* Declares compatibility with the WooCommerce Cart and Checkout blocks, so WooCommerce no longer lists the plugin as possibly incompatible in the block editor. The plugin already worked in the Checkout block; this only removes the warning.
* Order and subscription details are now read through WooCommerce's getters. This removes "called incorrectly" notices and a PHP 8.2 deprecation warning from debug logs. What is sent to NMI is unchanged.

**Changed**

* The upgrade box on the NMI Settings page now lists what each paid plan adds. It had listed saved cards, 3D Secure 2 and WooCommerce Subscriptions as paid features, but they have always been part of the free plugin, and it mentioned pre-orders, which the plugin does not handle. Payment processing is unchanged.

= 1.0.9 =

**Fixed (Checkout block)**

* A guest who ticked "Create an account" and paid by card got "Nonce verification failed. Please try again.", and so did every retry until the page was reloaded, although the account was created. WooCommerce logs the new customer in before payment runs, so the card form's security token, created while the shopper was logged out, no longer matched. In the Checkout block the gateway now relies on the check WooCommerce's Store API already makes on that request; classic checkout keeps its own check.

Thanks to the store owner who reported this with a precise diagnosis.

= 1.0.8 =

**Fixed**

* WooCommerce refunds: a refund NMI declined was still recorded in WooCommerce as refunded, although no money went back to the card. WooCommerce now shows NMI's reason and records nothing.
* WooCommerce refunds: NMI only refunds settled transactions. A full refund of a transaction that has not settled yet (including Authorize Only orders) is now voided instead. A partial refund of an unsettled transaction explains that you can refund the full amount or wait until it settles.
* Classic checkout: Chrome's saved-card autofill showed "Card Number Field is empty" while the card was being filled. Field errors now appear only when Place Order is pressed.

**Developers**

* New hooks for extra payment buttons: the `nmifw_payment_fields` action, the `nmifw_blocks_payment_method_data` filter, and `window.nmifwCollectConfigFilters` for Collect.js options.

= 1.0.7 =

**Fixed (Checkout block)**

* The card fields could stay hidden on the Checkout block. The classic checkout script also loaded on the block page and hid the card form, and the block never fires the classic events that show it again, so the result depended on which script ran first. The classic script no longer loads on pages that use the Checkout block; the order-pay page still uses it.
* The Expiration and CVV row could spill outside the payment panel in the Checkout block. The card form now contains its floated rows.

Thanks again to the store owner who reported these on the support forum.

= 1.0.6 =

**Fixed (Cart and Checkout blocks)**

* Card fields did not appear in the Checkout block. The block script passed `customCss` inside `fields`, which the current Collect.js rejects ("You provided too many fields in customCss"), so `CollectJS.configure()` failed and the card number, expiry and CVV fields never loaded.
* Every Checkout block card order asked NMI to create a Customer Vault record, even with Saved Cards turned off. WooCommerce's block checkout always sends the save-card field, set to false when the box is unticked; the plugin tested only whether the field was present. It now checks the value, and never saves a card while Saved Cards is off. Accounts without Customer Vault no longer get "300 - Your account is not set up to use the Customer Vault" on every order.
* A declined card caused a critical error in the Checkout block instead of showing the decline reason. Declines, gateway errors and failed 3D Secure checks now return a proper failure result, so the shopper sees the reason (for example "225-CVV2 Mismatch").
* Saving a new card at checkout, for a shopper who already had a saved card, sent the old Customer Vault ID in place of the new card.

**Improved**

* Gateway.js errors such as "3DSecure is inactive on your account" are now shown to the shopper. Previously the Checkout block showed only "Gateway error." and classic checkout showed nothing.
* The Public Checkout Key setting now explains that it is only used for 3D Secure, and that entering it turns 3D Secure on for every card payment. Leave it empty if 3D Secure is not active on your NMI account.
* The classic checkout script is now versioned with the plugin, so browsers load the updated script after an update.

Thanks to the store owner who reported these on the support forum.

= 1.0.5 =

**Security**

* The private NMI security key is no longer written to the WooCommerce debug log. Credentials in the outbound request are replaced with `***REDACTED***` before logging (CWE-532). Redaction walks nested arrays and objects, and any configured credential value is scrubbed from the log text as a final safety net.
* Enabled TLS certificate verification (`sslverify`) on every request to the NMI API. The key was previously sent over an unverified connection.
* Webhook signature comparison now uses `hash_equals()`, removing a timing side channel on the webhook signing key.
* The webhook client IP is validated and unslashed before the allow-list check.
* Raw gateway responses are no longer printed into customer-facing checkout notices or order notes.
* `process_payment()` and `add_payment_method()` now verify the gateway nonce themselves, so block (Store API) checkout is covered as well as classic checkout. The eCheck form gained the nonce field it was missing.
* Added `wp_unslash()` to all remaining `$_POST` / `$_SERVER` reads, and sanitized the eCheck descriptor, processor_id and merchant_defined_field values.

**Fixed**

* Checkout could not complete on WooCommerce 11. The form was submitted with a native `submit()`, which does not contribute the Place Order button's own name/value pair; WooCommerce gates `WC_Form_Handler::checkout_action()` on exactly that field, so the request was discarded with no order, no error notice and no log entry. The field is now sent explicitly.
* Removed the `customCss` block passed to `CollectJS.configure()`. Collect.js validates it against a narrow whitelist and rejects the whole call if any property falls outside it, which left the hosted card fields unmounted so no token was ever produced.
* The Cart and Checkout blocks payment method no longer declares a `jquery-blockui` dependency. WooCommerce registers that script as `wc-jquery-blockui` and keeps `jquery-blockui` only as a legacy handle on the classic frontend, so in the blocks context the dependency was unresolvable and WooCommerce deactivated the payment method. BlockUI is now called through helpers that no-op when it is unavailable.
* `get_icon()` no longer echoes. The cardtypes multiselect defaults to a bare string, so the `is_array()` branch never matched on a fresh install and control fell through to a branch that printed markup; WooCommerce also calls this method while assembling Store API JSON for block checkout, where that output corrupts the response.
* The admin settings screen now hangs its stylesheet off the hook suffix `add_submenu_page()` returns instead of a hand-reconstructed one, and a stray brace in the stylesheet was removed.
* Credit card merchant_defined_field_1-20 values were written to the eCheck argument array and never sent to the gateway.
* The NMI Settings page no longer fatals when the Freemius global is unset.
* Declared every gateway property explicitly. PHP 8.2 deprecates creating them dynamically, which emitted roughly 38 notices per request on PHP 8.2 and later.
* Corrected the Installation instructions, which named a directory the plugin has never shipped as.

**Compatibility**

* Tested up to WordPress 7.1 and WooCommerce 11.0; minimum PHP raised to 7.4 and minimum WordPress to 6.0.
* Updated the bundled Freemius SDK from 2.13.0 to 2.13.4.
* Updated Plugin URI and Author URI (wpclubz.com no longer resolves).

**Coding standards**

* Global functions now use the unique `nmifw_` prefix instead of the three-character `nmi_`, and the checkout block class was renamed from `WC_NMI_Blocks_Payment_Method` to `NMIFW_Blocks_Payment_Method` so it no longer sits in WooCommerce'''s `WC_` class namespace. Gateway class names, gateway IDs and the plugin'''s public filter names are unchanged, so saved settings, tokens and third-party integrations keep working.
* Replaced the hand-rolled request encoding with `http_build_query()` (byte-identical output) and `print_r()` debug dumps with a redaction-aware JSON helper.
* Removed the discouraged `load_plugin_textdomain()` call; WordPress loads translations automatically for plugins hosted on WordPress.org.
* The readme name now matches the plugin header and drops the restricted term "wp".
* Added the missing translators comments and replaced `json_encode()` with `wp_json_encode()`. The plugin reports no errors or warnings under the WordPress Coding Standards security, i18n and database sniffs.
* The admin stylesheet now only loads on the plugin'''s own screens.

= 1.0.4 =
* Load Gateway.js and Collect.js from NMI official CDN URLs (fixes JavaScript syntax errors from corrupted bundled vendor files; aligns with NMI documentation)
* Added WooCommerce Checkout Block support (registerPaymentMethod + Collect.js / 3DS via Store API)
* Fixed "Payment Token not received" by reading POST with wp_unslash instead of filter_input (PHP/WP compatibility)
* Fixed payment token hidden inputs: use jQuery .val() so JSON is not corrupted in HTML attributes
* Fixed process_payment: decode Collect.js JSON as object; derive card display fields after vault branch (saved cards no longer hit NMI card object first)
* Inline card field mode shows a clear message in block checkout (use classic checkout or disable inline fields)

= 1.0.3 =
* Added High-Performance Order Storage (HPOS) compatibility declaration
* Replaced all update_post_meta/get_post_meta with HPOS-compatible $order methods
* Replaced deprecated direct property access ($order->id, $order->parent_id) with getter methods

= 1.0.2 =
* Fixed "Nonce Value Missing" error on checkout
* Fixed JavaScript event and selector mismatches preventing Collect.js tokenization
* Fixed saved card token field name references to match gateway ID
* Added nonce security field to the payment form
* Guarded eCheck gateway registration when class is not loaded

= 1.0.1 = 
* Integrated Freemius SDK

= 1.0.0 = 
* Initial release version

== Upgrade Notice ==

= 1.1.0 =
Compatibility update for WordPress 7.2 and WooCommerce 11.4, with Checkout block compatibility declared. Also corrects the plan comparison on the NMI Settings page.

= 1.0.9 =
Fixes "Nonce verification failed" in the Checkout block when a guest creates an account while paying by card. Update recommended for stores using the Checkout block with account creation.

= 1.0.8 =
Fixes WooCommerce refunds that were recorded although NMI declined them, voids unsettled transactions on full refunds, and stops a false "Card Number Field is empty" error with Chrome autofill.

= 1.0.7 =
Fixes Checkout block card fields that could stay hidden, and the Expiration/CVV row spilling out of the payment panel. Update recommended for stores using the Checkout block.

= 1.0.6 =
Fixes the Checkout block: card fields not loading, every order requesting a Customer Vault record, and a critical error on declined cards. Update recommended for every store using the Cart and Checkout blocks.

= 1.0.5 =
Security release. The private NMI API key was written to the WooCommerce debug log in cleartext when "Debug log" was enabled; it is now redacted. Also enables TLS verification on all gateway requests and fixes ~38 PHP 8.2 deprecation notices per request. Update recommended for all sites.
