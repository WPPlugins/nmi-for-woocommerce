/**
 * WooCommerce Checkout Block — NMI Collect.js + 3DS (Store API).
 * Mirrors includes/assets/js/nmicheckout.js default (non-inline) flow.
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

	function cfg() {
		return typeof window.nmiBlocksCheckout !== 'undefined' ? window.nmiBlocksCheckout : {};
	}

	function getBillingAddress( props ) {
		if ( props.billing && props.billing.billingAddress ) {
			return props.billing.billingAddress;
		}
		return {};
	}

	function getAmount( props ) {
		try {
			if ( props.billing && props.billing.cartTotal && props.billing.cartTotal.value !== undefined ) {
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

	function runCollectAndMaybe3ds( props, resolve, reject, emitResponse ) {
		var c = cfg();
		var $ = window.jQuery;
		if ( typeof CollectJS === 'undefined' ) {
			resolvePaymentError( resolve, emitResponse, 'CollectJS failed to load. Check the Public Tokenization Key.' );
			return;
		}

		if ( c.inlineCard ) {
			resolvePaymentError(
				resolve,
				emitResponse,
				'Inline card fields are not supported in the Checkout block yet. Disable "Display Credit Card Fields Inline" in NMI settings or use Classic Checkout.'
			);
			return;
		}

		CollectJS.configure( {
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
				customCss: {
					'box-sizing': 'border-box',
					margin: '0',
					outline: '0',
					'line-height': 'normal',
					'font-size': '1.5em',
					padding: '8px',
					'background-repeat': 'no-repeat',
				},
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
					$.unblockUI();
				}
				CollectJS.closePaymentRequest();
				resolvePaymentError( resolve, emitResponse, label + ' ' + message );
			},
			callback: function ( response ) {
				if ( $ ) {
					$.blockUI( {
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

				if ( c.publicKey ) {
					if ( typeof Gateway === 'undefined' ) {
						if ( $ ) {
							$.unblockUI();
						}
						resolvePaymentError( resolve, emitResponse, 'Gateway.js failed to load.' );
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
								$.unblockUI();
							}
						} );
					} else {
						if ( $ ) {
							$.blockUI( {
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
							$.unblockUI();
						}
						threeDSecureInterface.unmount();
						resolvePaymentError( resolve, emitResponse, e && e.message ? e.message : '3DS error.' );
					} );

					threeDSecureInterface.on( 'complete', function ( e ) {
						threeDSecureInterface.unmount();
						if ( $ ) {
							$.unblockUI();
						}
						resolvePaymentSuccess( resolve, emitResponse, response, e );
					} );

					threeDSecureInterface.on( 'failure', function ( e ) {
						threeDSecureInterface.unmount();
						if ( $ ) {
							$.unblockUI();
						}
						resolvePaymentError( resolve, emitResponse, e && e.message ? e.message : '3DS failed.' );
					} );

					gateway.on( 'error', function () {
						threeDSecureInterface.unmount();
						if ( $ ) {
							$.unblockUI();
						}
						resolvePaymentError( resolve, emitResponse, 'Gateway error.' );
					} );
				} else {
					if ( $ ) {
						$.unblockUI();
					}
					resolvePaymentSuccess( resolve, emitResponse, response, null );
				}
			},
		} );

		CollectJS.startPaymentRequest();
	}

	function NmiBlockContent( props ) {
		var eventRegistration = props.eventRegistration || {};
		var emitResponse = props.emitResponse || {};
		var onPaymentSetup = eventRegistration.onPaymentSetup;
		var c = cfg();

		useEffect(
			function () {
				if ( ! onPaymentSetup ) {
					return;
				}
				var unsubscribe = onPaymentSetup( function () {
					return new Promise( function ( resolve, reject ) {
						runCollectAndMaybe3ds( props, resolve, reject, emitResponse );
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

		return createElement(
			Fragment,
			null,
			createElement(
				'div',
				{
					id: 'wc-nmi-for-woocommerce-cc-form',
					className: 'wc-nmi-blocks-payment-method wc-payment-form',
				},
				c.description
					? createElement( 'div', { className: 'wc-block-components-checkout-step__description', dangerouslySetInnerHTML: { __html: c.description } } )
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
