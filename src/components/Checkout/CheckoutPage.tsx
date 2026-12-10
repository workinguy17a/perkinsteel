"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import CartService from "@/services/cart.service";
import { AuthService } from "@/services/auth.service";
import InnerBanner from "@/components/Common/InnerBanner/InnerBanner";
import Link from "next/link";
import CouponForm from "@/components/Cart/CouponForm";

export default function CheckoutPage() {

  const [cart, setCart] =
  useState<any>(null);

const [loading, setLoading] =
  useState(true);

const [placingOrder, setPlacingOrder] =
  useState(false);

const [
  paymentMethods,
  setPaymentMethods,
] = useState<any[]>([]);

const [
  selectedPaymentMethod,
  setSelectedPaymentMethod,
] = useState("");

const [error, setError] =
  useState("");

const [countries, setCountries] =
  useState<any[]>([]);

const [form, setForm] =
  useState({
    first_name: "",
    last_name: "",
    company: "",
    address_1: "",
    address_2: "",
    city: "",
    state: "",
    postcode: "",
    country: "US",
    email: "",
    phone: "",
  });

const [shippingForm, setShippingForm] = useState({
  first_name: "", last_name: "", company: "", address_1: "", address_2: "",
  city: "", state: "", postcode: "", country: "US",
});
const [shipToDifferentAddress, setShipToDifferentAddress] = useState(false);
const [createAccount, setCreateAccount] = useState(false);
const [customerLoggedIn, setCustomerLoggedIn] = useState(false);
const [accountPassword, setAccountPassword] = useState("");
const [orderNotes, setOrderNotes] = useState("");

const checkoutFormStorageKey = "perkin_checkout_details";
const [checkoutFormHydrated, setCheckoutFormHydrated] = useState(false);

const selectedCountry =
  countries.find(
    (country: any) =>
      country.code === form.country
  );

const states =
  selectedCountry?.states ?? [];

 useEffect(() => {
  const loadCheckout = async () => {
    try {
      const [
        cartData,
        countriesResponse,
        paymentResponse,
        customerResponse,
      ] = await Promise.all([
        CartService.getCart(),

        fetch("/api/countries"),

        fetch("/api/payment-methods"),

        fetch("/api/account/customer", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const countriesData =
        await countriesResponse.json();

      const paymentData =
        await paymentResponse.json();

      let customerData: any = null;

      if (customerResponse.ok) {
        customerData =
          await customerResponse.json();
      }

      setCart(cartData);

      let savedForm: Partial<typeof form> = {};
      try {
        const storedForm = sessionStorage.getItem(checkoutFormStorageKey);
        if (storedForm) {
          const saved = JSON.parse(storedForm);
          savedForm = saved.form ?? saved;
          if (saved.shippingForm) setShippingForm((current) => ({ ...current, ...saved.shippingForm }));
          setShipToDifferentAddress(Boolean(saved.shipToDifferentAddress));
          setCreateAccount(Boolean(saved.createAccount) && !customerData?.authenticated);
          setOrderNotes(saved.orderNotes ?? "");
        }
      } catch (storageError) {
        console.warn("Unable to restore checkout details:", storageError);
      }

      if (Object.keys(savedForm).length) {
        setForm((current) => ({ ...current, ...savedForm }));
      }

      if (
        customerData?.authenticated &&
        customerData?.customer
      ) {
        setCustomerLoggedIn(true);
        const customer =
          customerData.customer;

        const billing =
          customer.billing ?? {};

        const shipping =
          customer.shipping ?? {};

        setForm((current) => ({
          ...current,

          first_name:
            billing.first_name ||
            shipping.first_name ||
            customer.first_name ||
            current.first_name,

          last_name:
            billing.last_name ||
            shipping.last_name ||
            customer.last_name ||
            current.last_name,

          company:
            billing.company ||
            shipping.company ||
            current.company,

          address_1:
            billing.address_1 ||
            shipping.address_1 ||
            current.address_1,

          address_2:
            billing.address_2 ||
            shipping.address_2 ||
            current.address_2,

          city:
            billing.city ||
            shipping.city ||
            current.city,

          state:
            billing.state ||
            shipping.state ||
            current.state,

          postcode:
            billing.postcode ||
            shipping.postcode ||
            current.postcode,

          country:
            billing.country ||
            shipping.country ||
            current.country,

          email:
            billing.email ||
            customer.email ||
            current.email,

          phone:
            billing.phone || current.phone,
        }));
      }

      if (countriesResponse.ok) {
        setCountries(countriesData);
      } else {
        console.error(
          "Countries error:",
          countriesData
        );
      }

      if (paymentResponse.ok) {
        const currencyCode = String(
          cartData?.totals?.currency_code ?? "AED"
        ).toUpperCase();
        const availablePaymentMethods =
          currencyCode === "AED"
            ? paymentData.filter((method: { id?: string }) => {
                const id = String(method.id ?? "").toLowerCase();
                return id !== "paypal" && !id.startsWith("ppcp");
              })
            : paymentData;

        setPaymentMethods(availablePaymentMethods);

        if (
          availablePaymentMethods.length > 0
        ) {
          setSelectedPaymentMethod(
            availablePaymentMethods[0].id
          );
        }
      }
    } catch (error) {
      console.error(
        "Checkout load error:",
        error
      );

      setError(
        "Unable to load checkout"
      );
    } finally {
      setCheckoutFormHydrated(true);
      setLoading(false);
    }
  };

  loadCheckout();
}, []);

useEffect(() => {
  if (!checkoutFormHydrated) return;
  try {
    sessionStorage.setItem(checkoutFormStorageKey, JSON.stringify({
      form,
      shippingForm,
      shipToDifferentAddress,
      createAccount,
      orderNotes,
    }));
  } catch (storageError) {
    console.warn("Unable to save checkout details:", storageError);
  }
}, [form, shippingForm, shipToDifferentAddress, createAccount, orderNotes, checkoutFormHydrated]);
  

  const handleChange = (
  event: React.ChangeEvent<
    HTMLInputElement | HTMLSelectElement
  >
) => {
  const {
    name,
    value,
  } = event.target;

  setForm((current) => ({
    ...current,
    [name]: value,

    ...(name === "country"
      ? { state: "" }
      : {}),
  }));
};

const handleShippingChange = (name: string, value: string) => {
  setShippingForm((current) => ({
    ...current,
    [name]: value,
    ...(name === "country" ? { state: "" } : {}),
  }));
};

const billingAddressFromForm = {
  first_name: form.first_name,
  last_name: form.last_name,
  company: form.company,
  address_1: form.address_1,
  address_2: form.address_2,
  city: form.city,
  state: form.state,
  postcode: form.postcode,
  country: form.country,
  email: form.email,
  phone: form.phone,
};

const shippingAddressFromForm = shipToDifferentAddress
  ? shippingForm
  : {
      first_name: form.first_name,
      last_name: form.last_name,
      company: form.company,
      address_1: form.address_1,
      address_2: form.address_2,
      city: form.city,
      state: form.state,
      postcode: form.postcode,
      country: form.country,
    };

  const updateWooCustomer = async () => {
  try {
    setError("");

    const updatedCart =
      await CartService.updateCustomer(
        billingAddressFromForm,
        shippingAddressFromForm
      );

    setCart(updatedCart);
  } catch (error) {
    console.error(
      "Address update error:",
      error
    );

    setError(
      error instanceof Error
        ? error.message
        : "Unable to update address"
    );
  }
};

useEffect(() => {
  const shippingStates = countries.find((country: any) => country.code === shippingAddressFromForm.country)?.states ?? [];
  const hasRequiredAddress =
    form.first_name &&
    form.last_name &&
    form.address_1 &&
    form.city &&
    form.postcode &&
    form.country &&
    (
      states.length === 0 ||
      form.state
    ) &&
    (!shipToDifferentAddress || (
      shippingAddressFromForm.first_name &&
      shippingAddressFromForm.last_name &&
      shippingAddressFromForm.address_1 &&
      shippingAddressFromForm.city &&
      shippingAddressFromForm.postcode &&
      shippingAddressFromForm.country &&
      (shippingStates.length === 0 || shippingAddressFromForm.state)
    ));

  if (!hasRequiredAddress) {
    return;
  }

  const timeout =
    setTimeout(() => {
      updateWooCustomer();
    }, 700);

  return () => {
    clearTimeout(timeout);
  };
}, [
  form.first_name,
  form.last_name,
  form.email,
  form.phone,
  form.address_1,
  form.address_2,
  form.city,
  form.state,
  form.postcode,
  form.country,
  shippingForm,
  shipToDifferentAddress,
  countries,
]);

  const handleSubmit = async (
    e: FormEvent
  ) => {
    e.preventDefault();

    try {
      setError("");
      setPlacingOrder(true);

      if (createAccount && accountPassword.length < 8) {
        setError("Choose a password with at least 8 characters to create your account.");
        setPlacingOrder(false);
        return;
      }

      const shippingAddress = shippingAddressFromForm;
      const billingAddress = billingAddressFromForm;

      if (!selectedPaymentMethod) {
        throw new Error("Please select a payment method");
      }

      if (createAccount) {
        try {
          await AuthService.register({
            firstName: form.first_name,
            lastName: form.last_name,
            email: form.email,
            password: accountPassword,
          });
        } catch (registrationError) {
          // If the customer already exists (for example, after an earlier
          // checkout attempt), sign them in with the password they entered.
          try {
            await AuthService.login(form.email, accountPassword);
          } catch {
            throw registrationError;
          }
        }
        setCustomerLoggedIn(true);
        setCreateAccount(false);
        setAccountPassword("");
      }

      try {
        const customerResponse = await fetch(
          "/api/account/customer",
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              billing: billingAddress,
              shipping: shippingAddress,
            }),
          }
        );

        // 401 simply means guest checkout.
        if (
          !customerResponse.ok &&
          customerResponse.status !== 401
        ) {
          const customerError =
            await customerResponse.json();

          console.error(
            "Unable to save customer address:",
            customerError
          );
        }
      } catch (customerError) {
        console.error(
          "Unable to save customer address:",
          customerError
        );
      }

      const result =
        await CartService.checkout({
          billing_address:
            billingAddress,

          shipping_address:
            shippingAddress,

          payment_method: selectedPaymentMethod,

          payment_data: [],

          customer_note: orderNotes,

          create_account: false,

          expected_total:
            cart?.totals
              ?.total_price,
        });

      console.log(
        "Checkout result:",
        result
      );

     const redirectUrl =
        result?.payment_result?.redirect_url;

      // WooCommerce has completed the order and is trying
      // to send the customer to the WP thank-you page.
      if (
        result?.order_id &&
        redirectUrl?.includes("/order-received/")
      ) {
        const wooRedirect = new URL(redirectUrl);

        const orderKey =
          wooRedirect.searchParams.get("key") ??
          result.order_key ??
          "";

        window.location.href =
          `/order-received?order=${result.order_id}&key=${encodeURIComponent(
            orderKey
          )}`;

        return;
      }

      // External payment gateway redirect
      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }

      // Successful order with no redirect URL
      if (result?.order_id) {
        window.location.href =
          `/order-received?order=${result.order_id}&key=${encodeURIComponent(
            result.order_key ?? ""
          )}`;

        return;
      }
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to place order"
      );
    } finally {
      setPlacingOrder(false);
    }
  };  

  if (loading) {
    return (
      <>
      <InnerBanner
        title="Checkout"
        breadcrumbs={[
          {
            label: "Home",
            href: "/",
          },
          {
            label:
              "Checkout",
          },
        ]}
      />
      
      <div className="max-w-7xl mx-auto px-4 py-20">
        Loading checkout...
      </div>
      </>
    );
  }

  if (!cart?.items?.length) {
    return (
      <>
      <InnerBanner
        title="Checkout"
        breadcrumbs={[
          {
            label: "Home",
            href: "/",
          },
          {
            label:
              "Checkout",
          },
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 py-20">
        Your cart is empty.
      </div>
      </>
    );
  }

  const minorUnit =
  cart?.totals?.currency_minor_unit ?? 2;

const currency =
  cart?.totals?.currency_symbol ?? "$";

const formatPrice = (
  value: string | number = 0
) => {
  return (
    Number(value) /
    Math.pow(10, minorUnit)
  ).toFixed(minorUnit);
};

  return (
    <>
      <InnerBanner
        title="Checkout"
        breadcrumbs={[
          {
            label: "Home",
            href: "/",
          },
          {
            label:
              "Checkout",
          },
        ]}
      />
    <section className="checkout-page">

  <div className="max-w-7xl mx-auto px-4">

    {/* =========================================
        PAGE HEADER
    ========================================= */}

    <div className="checkout-page-header reveal fade-up">

      <h1>Checkout</h1>

      <div className="checkout-secure-label">
        <i className="fa-solid fa-lock"></i>
        Secure Checkout
      </div>

    </div>


    <form
      onSubmit={handleSubmit}
      className="checkout-layout"
    >

      {/* =========================================
          CUSTOMER DETAILS
      ========================================= */}

      <div className="checkout-details reveal fade-right">

        {!customerLoggedIn && (
          <div className="checkout-account-prompt">
            <div>
              <strong>Already have an account?</strong>
              <p>Log in to use your saved customer details.</p>
            </div>
            <Link href="/login?redirect=%2Fcheckout">Log In</Link>
            <span>New customer?</span>
            <Link href="/register?redirect=%2Fcheckout">Create an account</Link>
          </div>
        )}

        {/* CONTACT */}

        <div className="checkout-section">

          <div className="checkout-section-heading">

            <span className="checkout-step-number">
              01
            </span>

            <div>
              <h2>Contact Information</h2>

              <p>
                We'll use these details to keep you
                updated about your order.
              </p>
            </div>

          </div>


          <div className="checkout-fields">

            <div className="checkout-field">

              <label htmlFor="first_name">
                First Name
                <span>*</span>
              </label>

              <input
                id="first_name"
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                placeholder="First Name"
                required
              />

            </div>


            <div className="checkout-field">

              <label htmlFor="last_name">
                Last Name
                <span>*</span>
              </label>

              <input
                id="last_name"
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                placeholder="Last Name"
                required
              />

            </div>


            <div className="checkout-field">

              <label htmlFor="email">
                Email Address
                <span>*</span>
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Email Address"
                required
              />

            </div>


            <div className="checkout-field">

              <label htmlFor="phone">
                Phone Number
                <span>*</span>
              </label>

              <input
                id="phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Phone Number"
                required
              />

            </div>

          </div>

        </div>


        {/* =========================================
            BILLING / SHIPPING ADDRESS
        ========================================= */}

        <div className="checkout-section">

          <div className="checkout-section-heading">

            <span className="checkout-step-number">
              02
            </span>

            <div>
              <h2>Billing Address</h2>

              <p>
                Enter the billing details for your order.
              </p>
            </div>

          </div>


          <div className="checkout-fields">

            {/* COMPANY */}

            <div className="checkout-field checkout-field-full">

              <label htmlFor="company">
                Company
                <small>Optional</small>
              </label>

              <input
                id="company"
                name="company"
                value={form.company}
                onChange={handleChange}
                placeholder="Company Name"
              />

            </div>


            {/* ADDRESS */}

            <div className="checkout-field checkout-field-full">

              <label htmlFor="address_1">
                Street Address
                <span>*</span>
              </label>

              <input
                id="address_1"
                name="address_1"
                value={form.address_1}
                onChange={handleChange}
                placeholder="House number and street name"
                required
              />

            </div>


            {/* ADDRESS 2 */}

            <div className="checkout-field checkout-field-full">

              <label htmlFor="address_2">
                Apartment / Suite
                <small>Optional</small>
              </label>

              <input
                id="address_2"
                name="address_2"
                value={form.address_2}
                onChange={handleChange}
                placeholder="Apartment, suite, unit, etc."
              />

            </div>


            {/* CITY */}

            <div className="checkout-field">

              <label htmlFor="city">
                City
                <span>*</span>
              </label>

              <input
                id="city"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="City"
                required
              />

            </div>


            {/* POSTCODE */}

            <div className="checkout-field">

              <label htmlFor="postcode">
                Postcode
                <span>*</span>
              </label>

              <input
                id="postcode"
                name="postcode"
                value={form.postcode}
                onChange={handleChange}
                placeholder="Postcode"
                required
              />

            </div>


            {/* COUNTRY */}

            <div className="checkout-field">

              <label htmlFor="country">
                Country
                <span>*</span>
              </label>

              <select
                id="country"
                name="country"
                value={form.country}
                onChange={handleChange}
                required
              >

                <option value="">
                  Select Country
                </option>

                {countries.map(
                  (country: any) => (

                    <option
                      key={country.code}
                      value={country.code}
                    >
                      {country.name}
                    </option>

                  )
                )}

              </select>

            </div>


            {/* STATE */}

            <div className="checkout-field">

              <label htmlFor="state">
                State / Province
                <span>*</span>
              </label>

              {states.length > 0 ? (

                <select
                  id="state"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select State / Province
                  </option>

                  {states.map(
                    (state: any) => (

                      <option
                        key={state.code}
                        value={state.code}
                      >
                        {state.name}
                      </option>

                    )
                  )}

                </select>

              ) : (

                <input
                  id="state"
                  type="text"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State / Province"
                />

              )}

            </div>

          </div>

          {!customerLoggedIn && <div className="checkout-opt-in">
            <label>
              <input
                type="checkbox"
                checked={createAccount}
                onChange={(event) => setCreateAccount(event.target.checked)}
              />
              <span>Create an account?</span>
            </label>
            {createAccount && (
              <div className="checkout-account-password">
                <label htmlFor="account_password">Create a password <span>*</span></label>
                <input
                  id="account_password"
                  type="password"
                  autoComplete="new-password"
                  value={accountPassword}
                  onChange={(event) => setAccountPassword(event.target.value)}
                  minLength={8}
                  required
                  placeholder="At least 8 characters"
                />
              </div>
            )}
          </div>}

        </div>

        <div className="checkout-section checkout-shipping-section">
          <label className="checkout-opt-in">
            <input
              type="checkbox"
              checked={shipToDifferentAddress}
              onChange={(event) => {
                const checked = event.target.checked;
                if (checked) {
                  setShippingForm({
                    first_name: form.first_name,
                    last_name: form.last_name,
                    company: form.company,
                    address_1: form.address_1,
                    address_2: form.address_2,
                    city: form.city,
                    state: form.state,
                    postcode: form.postcode,
                    country: form.country,
                  });
                }
                setShipToDifferentAddress(checked);
              }}
            />
            <span>Ship to a different address?</span>
          </label>
          {shipToDifferentAddress && (
            <CheckoutAddressFields
              prefix="shipping"
              address={shippingForm}
              countries={countries}
              onChange={handleShippingChange}
            />
          )}
          <div className="checkout-order-notes">
            <label htmlFor="order_notes">Order notes <small>(optional)</small></label>
            <textarea
              id="order_notes"
              value={orderNotes}
              onChange={(event) => setOrderNotes(event.target.value)}
              placeholder="Notes about your order, e.g. special notes for delivery."
              rows={3}
            />
          </div>
        </div>


        {/* =========================================
            SHIPPING METHOD
        ========================================= */}

        {cart?.needs_shipping &&
          cart?.shipping_rates?.length > 0 && (

            <div className="checkout-section">

              <div className="checkout-section-heading">

                <span className="checkout-step-number">
                  03
                </span>

                <div>
                  <h2>Shipping Method</h2>

                  <p>
                    Select your preferred delivery
                    method.
                  </p>
                </div>

              </div>


              <div className="checkout-shipping-methods">

                {cart.shipping_rates.map(
                  (shippingPackage: any) => (

                    <div
                      key={
                        shippingPackage.package_id
                      }
                      className="shipping-package"
                    >

                      {shippingPackage.name && (

                        <h3>
                          {shippingPackage.name}
                        </h3>

                      )}


                      {shippingPackage.shipping_rates?.map(
                        (rate: any) => (

                          <label
                            key={rate.rate_id}
                            className={`checkout-radio-option ${
                              rate.selected === true
                                ? "selected"
                                : ""
                            }`}
                          >

                            <input
                              type="radio"
                              name={`shipping-${shippingPackage.package_id}`}
                              checked={
                                rate.selected === true
                              }
                              onChange={async () => {

                                try {

                                  const updatedCart =
                                    await CartService
                                      .selectShippingRate(
                                        shippingPackage.package_id,
                                        rate.rate_id
                                      );

                                  setCart(updatedCart);

                                } catch (error) {

                                  console.error(
                                    "Shipping error:",
                                    error
                                  );

                                }

                              }}
                            />


                            <span className="checkout-custom-radio"></span>


                            <span className="shipping-rate-name">
                              {rate.name}
                            </span>

                          </label>

                        )
                      )}

                    </div>

                  )
                )}

              </div>

            </div>

          )}


        {/* ERROR */}

        {error && (

          <div className="checkout-error">

            <i className="fa-solid fa-circle-exclamation"></i>

            <span>
              {error}
            </span>

          </div>

        )}

      </div>


      {/* =========================================
          ORDER SUMMARY
      ========================================= */}

      <aside
        className="checkout-order reveal fade-left"
        style={
          {
            "--delay": "120ms",
          } as React.CSSProperties
        }
      >

        <div className="checkout-order-header">

          <h2>Your Order</h2>

          <span>
            {cart.items.length}
            {cart.items.length === 1
              ? " Item"
              : " Items"}
          </span>

        </div>


        <div className="checkout-order-body">

          {/* PRODUCTS */}

          <div className="checkout-order-products">

            {cart.items.map(
              (item: any) => (

                <div
                  key={item.key}
                  className="checkout-order-product"
                >

                  <div className="checkout-order-product-info">

                    {(
                      item.images?.[0]?.thumbnail ||
                      item.images?.[0]?.src
                    ) && (

                      <div className="checkout-order-image">

                        <img
                          src={
                            item.images?.[0]?.thumbnail ||
                            item.images?.[0]?.src
                          }
                          alt={item.name}
                        />

                        <span>
                          {item.quantity}
                        </span>

                      </div>

                    )}


                    <div>

                      <h3>
                        {item.name}
                      </h3>

                      <p>
                        Qty: {item.quantity}
                      </p>

                    </div>

                  </div>

                </div>

              )
            )}

          </div>


          {/* TOTALS */}

          <div className="checkout-totals">

            <div className="checkout-total-row">

              <span>Subtotal</span>

              <strong>
                {currency}
                {formatPrice(
                  cart?.totals?.total_items
                )}
              </strong>

            </div>


            <div className="checkout-total-row">

              <span>Shipping</span>

              <strong>
                {currency}
                {formatPrice(
                  cart?.totals?.total_shipping
                )}
              </strong>

            </div>


            <div className="checkout-total-row">

              <span>Tax</span>

              <strong>
                {currency}
                {formatPrice(
                  cart?.totals?.total_tax
                )}
              </strong>

            </div>


            {Number(cart?.totals?.total_discount ?? 0) > 0 && (
              <div className="checkout-total-row checkout-discount-row">
                <span>Discount</span>
                <strong>−{currency}{formatPrice(cart.totals.total_discount)}</strong>
              </div>
            )}

            <div className="checkout-grand-total">

              <span>Total</span>

              <strong>
                {currency}
                {formatPrice(
                  cart?.totals?.total_price
                )}
              </strong>

            </div>

          </div>

          <CouponForm cart={cart} onCartChange={setCart} />


          {/* =========================================
              PAYMENT METHODS
          ========================================= */}

          <div className="checkout-payment">

            <h3>
              Payment Method
            </h3>

            {paymentMethods.length === 0 ? (

              <p className="checkout-no-payment">
                No payment methods available.
              </p>

            ) : (

              <div className="checkout-payment-options">

                {paymentMethods.map(
                  (method: any) => {
                    const paymentMethodId = String(
                      method.id ?? ""
                    ).toLowerCase();
                    const isPayPal = [
                      "paypal",
                      "ppcp",
                      "ppcp-gateway",
                    ].includes(paymentMethodId);

                    return (

                    <label
                      key={method.id}
                      className={`checkout-payment-option ${
                        selectedPaymentMethod ===
                        method.id
                          ? "selected"
                          : ""
                      }`}
                    >

                      <div className="checkout-payment-title">

                        <input
                          type="radio"
                          name="payment_method"
                          value={method.id}
                          checked={
                            selectedPaymentMethod ===
                            method.id
                          }
                          onChange={() =>
                            setSelectedPaymentMethod(
                              method.id
                            )
                          }
                        />

                        <span className="checkout-custom-radio"></span>

                        <strong>
                          {isPayPal ? "PayPal" : method.title}
                        </strong>

                        {isPayPal && (
                          <i
                            aria-label="PayPal"
                            className="fa-brands fa-paypal checkout-paypal-icon"
                          />
                        )}

                      </div>


                      {method.description && (
                        <div
                          className="checkout-payment-description"
                          dangerouslySetInnerHTML={{
                            __html:
                              method.description,
                          }}
                        />
                      )}

                    </label>
                    );
                  }
                )}

              </div>

            )}

          </div>


          {/* PLACE ORDER */}

          <button
            type="submit"
            disabled={
              placingOrder ||
              paymentMethods.length === 0
            }
            className="checkout-place-order"
          >

            {placingOrder ? (

              <>
                <i className="fa-solid fa-spinner fa-spin"></i>
                Placing Order...
              </>

            ) : (

              <>
                Place Order
                <i className="fa-solid fa-arrow-right"></i>
              </>

            )}

          </button>


          <div className="checkout-security">

            <i className="fa-solid fa-lock"></i>

            <span>
              Your payment information is secure
              and encrypted
            </span>

          </div>

        </div>

      </aside>

    </form>

  </div>

</section>
</>
  );
}

function CheckoutAddressFields({
  prefix,
  address,
  countries,
  onChange,
}: {
  prefix: string;
  address: Record<string, string>;
  countries: any[];
  onChange: (name: string, value: string) => void;
}) {
  const states = countries.find((country) => country.code === address.country)?.states ?? [];
  const field = (name: string, label: string, placeholder: string, required = true, full = false) => (
    <div className={`checkout-field${full ? " checkout-field-full" : ""}`} key={name}>
      <label htmlFor={`${prefix}-${name}`}>
        {label}{required ? <span>*</span> : <small>Optional</small>}
      </label>
      <input
        id={`${prefix}-${name}`}
        name={name}
        value={address[name] ?? ""}
        onChange={(event) => onChange(name, event.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );

  return (
    <div className="checkout-fields checkout-shipping-fields">
      {field("first_name", "First Name", "First Name")}
      {field("last_name", "Last Name", "Last Name")}
      {field("company", "Company", "Company Name", false, true)}
      {field("address_1", "Street Address", "House number and street name", true, true)}
      {field("address_2", "Apartment / Suite", "Apartment, suite, unit, etc.", false, true)}
      {field("city", "City", "City")}
      {field("postcode", "Postcode", "Postcode")}
      <div className="checkout-field">
        <label htmlFor={`${prefix}-country`}>Country<span>*</span></label>
        <select
          id={`${prefix}-country`}
          value={address.country ?? ""}
          onChange={(event) => onChange("country", event.target.value)}
          required
        >
          <option value="">Select Country</option>
          {countries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}
        </select>
      </div>
      <div className="checkout-field">
        <label htmlFor={`${prefix}-state`}>State / Province{states.length ? <span>*</span> : <small>Optional</small>}</label>
        {states.length ? (
          <select
            id={`${prefix}-state`}
            value={address.state ?? ""}
            onChange={(event) => onChange("state", event.target.value)}
            required
          >
            <option value="">Select State / Province</option>
            {states.map((state: any) => <option key={state.code} value={state.code}>{state.name}</option>)}
          </select>
        ) : (
          <input
            id={`${prefix}-state`}
            value={address.state ?? ""}
            onChange={(event) => onChange("state", event.target.value)}
            placeholder="State / Province"
          />
        )}
      </div>
    </div>
  );
}
