/**
 * WooCommerce Checkout Block — NMI Collect.js + 3DS (Store API).
 * Mirrors includes/assets/js/nmicheckout.js default (non-inline) flow.
 *
 * CollectJS.configure() must run once the field containers exist so iframes mount;
 * classic checkout does this on payment_method_selected. Only startPaymentRequest()
 * runs when the shopper places the order (onPaymentSetup).
 */
( function () {
	var reg = window.wc && window.wc.wcBlocksRegistry;
	var el = window.wp && window.wp.element;
	if ( ! reg || ! reg.registerPaymentMethod || ! el ) {
		return;
	}

	var createElement = el.createElement;
	var useEffect = el.useEffect;
	var Fragment = el.Fragment || 'div';

	/** Active payment Promise handlers + latest props for Collect callback. */
	var nmiBlocksRefs = {
		props: null,
		resolve: null,
		reject: null,
		emitResponse: null,
		configured: false,
	};

	/*
	 * jQuery BlockUI is not registered in the Cart/Checkout blocks context, so this
	 * script cannot declare it as a dependency (WooCommerce would deactivate the
	 * payment method). Route every call through these helpers, which no-op when the
	 * plugin is not present instead of throwing on an undefined method.
	 */
	function nmiBlockUI( options ) {
		if ( window.jQuery && typeof window.jQuery.blockUI === 'function' ) {
			window.jQuery.blockUI( options );
		}
	}

	function nmiUnblockUI() {
		if ( window.jQuery && typeof window.jQuery.unblockUI === 'function' ) {
			window.jQuery.unblockUI();
		}
	}

	function cfg() {
		return typeof window.nmiBlocksCheckout !== 'undefined' ? window.nmiBlocksCheckout : {};
	}

	function getBillingAddress( props ) {
		if ( props && props.billing && props.billing.billingAddress ) {
			return props.billing.billingAddress;
		}
		return {};
	}

	function getAmount( props ) {
		try {
			if ( props && props.billing && props.billing.cartTotal && props.billing.cartTotal.value !== undefined ) {
				var v = props.billing.cartTotal.value;
				if ( typeof v === 'string' ) {
					return parseFloat( v );
				}
				if ( typeof v === 'number' ) {
					return v;
				}
			}
		} catch ( e ) {
			/* ignore */
		}
		var t = window.jQuery && window.jQuery( '.wc-block-components-totals-footer-item .wc-block-formatted-money-amount' ).first().text();
		if ( t ) {
			return parseFloat( String( t ).replace( /[^0-9.]/g, '' ) ) || 0;
		}
		return 0;
	}

	function resolvePaymentSuccess( resolve, emitResponse, response, tdsEvent ) {
		var c = cfg();
		var RS = emitResponse.responseTypes;
		var data = {
			payment_method: 'nmi-for-woocommerce',
			woonmi_payment_token: JSON.stringify( response ),
			wc_woonmi_payment_nonce: c.nonce,
			'wc-nmi-for-woocommerce-payment-token': 'new',
		};
		if ( tdsEvent !== null && typeof tdsEvent !== 'undefined' ) {
			data.woonmi_payment_3ds = JSON.stringify( tdsEvent );
		}
		resolve( {
			type: RS.SUCCESS,
			meta: {
				paymentMethodData: data,
			},
		} );
	}

	function resolvePaymentError( resolve, emitResponse, message ) {
		var RS = emitResponse.responseTypes;
		resolve( {
			type: RS.ERROR,
			message: message || 'Payment could not be processed.',
		} );
	}

	// Apple Pay and Google Pay are authenticated by the wallet, so they skip 3D Secure.
	function isWalletResponse( response ) {
		return !! response && ( 'applePay' === response.tokenType || 'googlePay' === response.tokenType );
	}

	/**
	 * Extensions add Collect.js options (for example wallet buttons) by pushing a
	 * function( config, context, props ) that returns the config onto
	 * window.nmifwCollectConfigFilters.
	 */
	function applyCollectConfigFilters( config ) {
		var filters = window.nmifwCollectConfigFilters || [];
		for ( var i = 0; i < filters.length; i++ ) {
			config = filters[ i ]( config, 'blocks', nmiBlocksRefs.props ) || config;
		}
		return config;
	}

	function clearPaymentRefs() {
		nmiBlocksRefs.resolve = null;
		nmiBlocksRefs.reject = null;
		nmiBlocksRefs.emitResponse = null;
	}

	function runTokenCallback( response ) {
		var c = cfg();
		var $ = window.jQuery;
		var resolve = nmiBlocksRefs.resolve;
		var emitResponse = nmiBlocksRefs.emitResponse;
		var props = nmiBlocksRefs.props;

		if ( ! resolve || ! emitResponse ) {
			if ( $ ) {
				nmiUnblockUI();
			}
			/*
			 * A wallet button returns its token without Place Order being pressed. Keep the
			 * token and submit the checkout; onPaymentSetup then hands it over.
			 */
			if ( isWalletResponse( response ) && props && typeof props.onSubmit === 'function' ) {
				nmiBlocksRefs.walletResponse = response;
				nmiBlocksRefs.walletResponseAt = Date.now();
				props.onSubmit();
			}
			return;
		}

		if ( $ ) {
			nmiBlockUI( {
				message: 'Please wait while your order is being processed.',
				css: {
					padding: 0,
					margin: 0,
					textAlign: 'center',
					color: '#000',
					border: '3px solid #aaa',
					backgroundColor: '#fff',
					cursor: 'wait',
					top: '20%',
				},
			} );
		}

		if ( c.publicKey && ! isWalletResponse( response ) ) {
			if ( typeof Gateway === 'undefined' ) {
				if ( $ ) {
					nmiUnblockUI();
				}
				resolvePaymentError( resolve, emitResponse, 'Gateway.js failed to load.' );
				clearPaymentRefs();
				return;
			}

			var addr = getBillingAddress( props );
			var options = {
				paymentToken: response.token,
				currency: c.currencyCode,
				amount: getAmount( props ),
				email: addr.email || '',
				phone: addr.phone || '',
				city: addr.city || '',
				address1: addr.address_1 || '',
				country: addr.country || '',
				firstName: addr.first_name || '',
				lastName: addr.last_name || '',
				postalCode: addr.postcode || '',
			};

			var gateway = Gateway.create( c.publicKey );
			var threeDS = gateway.get3DSecure();
			var threeDSecureInterface = threeDS.createUI( options );

			if ( c.inline3ds ) {
				threeDSecureInterface.start( '#nmi-3ds-block' );
				threeDSecureInterface.on( 'challenge', function () {
					if ( $ ) {
						nmiUnblockUI();
					}
				} );
			} else {
				if ( $ ) {
					nmiBlockUI( {
						message: '<div id="nmi-threeDSMountPoint-block">Waiting for 3DS Challenge.</div>',
						css: {
							padding: 0,
							margin: 0,
							textAlign: 'center',
							color: '#000',
							border: '3px solid #aaa',
							backgroundColor: '#fff',
							cursor: 'wait',
							top: '20%',
						},
					} );
				}
				threeDSecureInterface.start( '#nmi-threeDSMountPoint-block' );
			}

			threeDSecureInterface.on( '_debug', function ( e ) {
				if ( $ ) {
					nmiUnblockUI();
				}
				threeDSecureInterface.unmount();
				resolvePaymentError( resolve, emitResponse, e && e.message ? e.message : '3DS error.' );
				clearPaymentRefs();
			} );

			threeDSecureInterface.on( 'complete', function ( e ) {
				threeDSecureInterface.unmount();
				if ( $ ) {
					nmiUnblockUI();
				}
				resolvePaymentSuccess( resolve, emitResponse, response, e );
				clearPaymentRefs();
			} );

			threeDSecureInterface.on( 'failure', function ( e ) {
				threeDSecureInterface.unmount();
				if ( $ ) {
					nmiUnblockUI();
				}
				resolvePaymentError( resolve, emitResponse, e && e.message ? e.message : '3DS failed.' );
				clearPaymentRefs();
			} );

			// Gateway.js passes { message } here, e.g. "3DSecure is inactive on your account".
			gateway.on( 'error', function ( e ) {
				threeDSecureInterface.unmount();
				if ( $ ) {
					nmiUnblockUI();
				}
				resolvePaymentError( resolve, emitResponse, e && e.message ? e.message : 'Gateway error.' );
				clearPaymentRefs();
			} );
		} else {
			if ( $ ) {
				nmiUnblockUI();
			}
			resolvePaymentSuccess( resolve, emitResponse, response, null );
			clearPaymentRefs();
		}
	}

	function initCollectConfigure() {
		var c = cfg();
		var $ = window.jQuery;

		if ( nmiBlocksRefs.configured || typeof CollectJS === 'undefined' ) {
			return;
		}

		if ( c.inlineCard ) {
			return;
		}

		// Collect.js defaults to lightbox; div#nmi-ccnumber etc. require inline iframes.
		if ( ! c.tokenizationKeyConfigured ) {
			return;
		}

		try {
			CollectJS.configure( applyCollectConfigFilters( {
				variant: 'inline',
				styleSniffer: 'true',
				fields: {
					ccnumber: {
						selector: '#nmi-ccnumber',
						title: 'Card Number',
						placeholder: '0000 0000 0000 0000',
					},
					ccexp: {
						selector: '#nmi-ccexp',
						title: 'Card Expiration',
						placeholder: '00 / 00',
					},
					cvv: {
						display: 'required',
						selector: '#nmi-cvv',
						title: 'CVV Code',
						placeholder: '***',
					},
					/*
					 * No customCss here: Collect.js treats every key inside fields as a
					 * card field and throws "You provided too many fields in customCss",
					 * so configure() fails and the card iframes never mount.
					 */
				},
				validationCallback: function ( field, status, message ) {
					if ( status ) {
						return;
					}
					var label = field;
					if ( field === 'ccnumber' ) {
						label = 'Card Number';
					}
					if ( field === 'ccexp' ) {
						label = 'Expiration';
					}
					if ( field === 'cvv' ) {
						label = 'CVV Code';
					}
					if ( $ ) {
						nmiUnblockUI();
					}
					CollectJS.closePaymentRequest();
					if ( nmiBlocksRefs.resolve && nmiBlocksRefs.emitResponse ) {
						resolvePaymentError( nmiBlocksRefs.resolve, nmiBlocksRefs.emitResponse, label + ' ' + message );
						clearPaymentRefs();
					}
				},
				callback: function ( response ) {
					runTokenCallback( response );
				},
			} ) );
		} catch ( e ) {
			if ( typeof window.console !== 'undefined' && console.error ) {
				console.error( 'NMI CollectJS.configure failed:', e );
			}
			return;
		}

		nmiBlocksRefs.configured = true;
	}

	function startCollectPaymentRequest() {
		var c = cfg();
		var $ = window.jQuery;

		if ( typeof CollectJS === 'undefined' ) {
			if ( nmiBlocksRefs.resolve && nmiBlocksRefs.emitResponse ) {
				resolvePaymentError( nmiBlocksRefs.resolve, nmiBlocksRefs.emitResponse, 'CollectJS failed to load. Check the Public Tokenization Key.' );
				clearPaymentRefs();
			}
			return;
		}

		if ( ! c.tokenizationKeyConfigured && nmiBlocksRefs.resolve && nmiBlocksRefs.emitResponse ) {
			resolvePaymentError(
				nmiBlocksRefs.resolve,
				nmiBlocksRefs.emitResponse,
				c.tokenizationKeyHelp || 'Configure a valid NMI Public Tokenization Key in WooCommerce payment settings.'
			);
			clearPaymentRefs();
			return;
		}

		if ( c.inlineCard ) {
			if ( nmiBlocksRefs.resolve && nmiBlocksRefs.emitResponse ) {
				resolvePaymentError(
					nmiBlocksRefs.resolve,
					nmiBlocksRefs.emitResponse,
					'Inline card fields are not supported in the Checkout block yet. Disable "Display Credit Card Fields Inline" in NMI settings or use Classic Checkout.'
				);
				clearPaymentRefs();
			}
			return;
		}

		if ( ! nmiBlocksRefs.configured ) {
			initCollectConfigure();
		}

		if ( ! nmiBlocksRefs.configured ) {
			if ( nmiBlocksRefs.resolve && nmiBlocksRefs.emitResponse ) {
				resolvePaymentError( nmiBlocksRefs.resolve, nmiBlocksRefs.emitResponse, 'Could not initialize card fields.' );
				clearPaymentRefs();
			}
			return;
		}

		CollectJS.startPaymentRequest();
	}

	function NmiBlockContent( props ) {
		var eventRegistration = props.eventRegistration || {};
		var emitResponse = props.emitResponse || {};
		var onPaymentSetup = eventRegistration.onPaymentSetup;
		var c = cfg();

		nmiBlocksRefs.props = props;

		useEffect(
			function () {
				if ( cfg().inlineCard ) {
					return;
				}
				var attempts = 0;
				var id = window.setInterval( function () {
					attempts++;
					if ( typeof CollectJS !== 'undefined' ) {
						window.clearInterval( id );
						initCollectConfigure();
					} else if ( attempts > 120 ) {
						window.clearInterval( id );
					}
				}, 50 );
				return function () {
					window.clearInterval( id );
					nmiBlocksRefs.configured = false;
				};
			},
			[]
		);

		useEffect(
			function () {
				if ( ! onPaymentSetup ) {
					return;
				}
				var unsubscribe = onPaymentSetup( function () {
					return new Promise( function ( resolve, reject ) {
						/*
						 * Use the wallet token only for the submit its button started. If that
						 * submit stopped at checkout validation, a later Place Order must use the
						 * card fields, not a wallet payment the shopper may have given up on.
						 */
						var walletResponse = nmiBlocksRefs.walletResponse;
						var walletFresh = walletResponse && Date.now() - nmiBlocksRefs.walletResponseAt < 5000;
						nmiBlocksRefs.walletResponse = null;
						if ( walletFresh ) {
							resolvePaymentSuccess( resolve, emitResponse, walletResponse, null );
							return;
						}
						nmiBlocksRefs.props = props;
						nmiBlocksRefs.resolve = resolve;
						nmiBlocksRefs.reject = reject;
						nmiBlocksRefs.emitResponse = emitResponse;
						startCollectPaymentRequest();
					} );
				} );
				return function () {
					if ( typeof unsubscribe === 'function' ) {
						unsubscribe();
					}
				};
			},
			[ onPaymentSetup, emitResponse, props.billing ]
		);

		/*
		 * Collect.js reads the price once, in configure(). When an extension shows
		 * payment buttons (wallets), configure again whenever the order total changes
		 * so the payment sheet shows the amount that will be charged.
		 */
		var cartTotal = props.billing && props.billing.cartTotal ? props.billing.cartTotal.value : null;
		useEffect(
			function () {
				if ( ! c.paymentButtons || ! nmiBlocksRefs.configured ) {
					return;
				}
				var id = window.setTimeout( function () {
					nmiBlocksRefs.configured = false;
					initCollectConfigure();
				}, 300 );
				return function () {
					window.clearTimeout( id );
				};
			},
			[ cartTotal ]
		);

		return createElement(
			Fragment,
			null,
			createElement(
				'div',
				{
					id: 'wc-nmi-for-woocommerce-cc-form',
					className: 'wc-nmi-blocks-payment-method wc-payment-form',
					// Contains the floated form-row-first/last rows; nothing else clears them in the block.
					style: { display: 'flow-root' },
				},
				c.description
					? createElement( 'div', { className: 'wc-block-components-checkout-step__description', dangerouslySetInnerHTML: { __html: c.description } } )
					: null,
				c.tokenizationKeyHelp
					? createElement(
						'div',
						{
							className: 'woocommerce-error wc-block-components-notice-banner is-error',
							role: 'alert',
							style: { marginBottom: '1em' },
						},
						c.tokenizationKeyHelp
					)
					: null,
				c.paymentButtons
					? createElement( 'div', { id: 'nmi-payment-buttons', className: 'nmi-payment-buttons' } )
					: null,
				createElement(
					'div',
					{ className: 'form-row form-row-wide' },
					createElement( 'label', null, 'Card Number *' ),
					createElement( 'div', { id: 'nmi-ccnumber' } )
				),
				createElement(
					'div',
					{ className: 'form-row form-row-first' },
					createElement( 'label', null, 'Expiration *' ),
					createElement( 'div', { id: 'nmi-ccexp' } )
				),
				createElement(
					'div',
					{ className: 'form-row form-row-last' },
					createElement( 'label', null, 'CVV *' ),
					createElement( 'div', { id: 'nmi-cvv' } )
				),
				c.inline3ds
					? createElement( 'div', { id: 'nmi-3ds-block', style: { overflow: 'hidden', textAlign: 'center' } } )
					: null,
				createElement( 'div', { id: 'nmi-threeDSMountPoint-block', style: { display: 'none' } } )
			)
		);
	}

	reg.registerPaymentMethod( {
		name: 'nmi-for-woocommerce',
		label: createElement(
			'span',
			null,
			cfg().title || 'Credit Card (NMI)'
		),
		content: createElement( NmiBlockContent ),
		edit: createElement( 'span', null, cfg().title || 'NMI' ),
		ariaLabel: cfg().title || 'Network Merchants Inc',
		canMakePayment: function () {
			return true;
		},
		supports: {
			features: cfg().supports || [ 'products' ],
		},
	} );
} )();
