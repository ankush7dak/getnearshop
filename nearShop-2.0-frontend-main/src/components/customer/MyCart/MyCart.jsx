import React, { useEffect, useState, useMemo, useRef } from "react";
import "./MyCart.css";
import axios from "axios";
import { LINKS } from "../../../constants/LinksUtility";
import NearShopNavBar from "../NearByShopSearchPage/NearShopNavBar/NearShopNavBar";
import Loading from "../../Loading/Loading";





const MyCart = () => {
  const [showPayment, setShowPayment] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [cartProducts, setCartProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(false);
  const [shopId, setShopId] = useState(0);
  const [shopName, setShopName] = useState('');
  const [shopProfileUrl, setShopProfileUrl] = useState('');

  // Mobile number checkout
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [mobileNumber, setMobileNumber] = useState("");
  const [mobileError, setMobileError] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const checkoutLock = useRef(false);

  const DELIVERY_FEE = 0;

  const fetchCartData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${LINKS.API_BASE_URL}/api/customer/getMyCartData`, {
        withCredentials: true
      });
      if (res.data.lstProductDTO.length > 0) {
        setCartProducts(res.data.lstProductDTO);
        setShopId(res.data.lstProductDTO[0].shopId);
        handleGetCartData(res.data.lstProductDTO[0].shopId);
        setShopName(res.data.shopName);
        setShopProfileUrl(res.data.shopProfileUrl);
      } else {
        setCartProducts([]);
        setShopId(0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const getErrorMessage = (error, fallback) => {
    const data = error.response?.data;
    return (typeof data === "string" && data.trim())
      ? data
      : data?.message || data?.error || error.message || fallback;
  };

  const getCustomerProfile = async () => {
    const { data } = await axios.get(
      `${LINKS.API_BASE_URL}/api/customer/profile`,
      { withCredentials: true }
    );
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Unable to read customer profile.");
    }
    return data;
  };

  const hasMobileNumber = (profile) =>
    [profile.phone, profile.mobile].some(value =>
      value != null && String(value).trim() !== ""
    );

  const updateCustomerMobile = async (profile, phone) => {
    // Preserve the fields sent by ProfilePage's existing PUT API.
    // Backend must support the additional phone form parameter.
    const formData = new FormData();
    formData.append("name", String(profile.name ?? "").trim());
    formData.append("gender", profile.gender ?? "");
    const dob = String(profile.dob ?? "").match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? "";
    formData.append("dob", dob);
    formData.append("address", String(profile.address ?? "").trim());
    formData.append("city", String(profile.city ?? "").trim());
    formData.append("state", String(profile.state ?? "").trim());
    formData.append("pincode", String(profile.pincode ?? "").trim());
    formData.append("phone", phone);

     await axios.put(
      `${LINKS.API_BASE_URL}/api/customer/profile`,
      formData,
      { withCredentials: true }
    );

    // Do not place an order if the profile API ignored the phone field.
    const updatedProfile = await getCustomerProfile();
    const saved = [updatedProfile.phone, updatedProfile.mobile].some(value =>
      String(value ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "") === phone
    );
    if (!saved) {
      throw new Error("Mobile number was not saved. Please try again or contact support.");
    }
  };

  const buildOrderData = () => {
    if (!cartProducts.length || totalItems <= 0) {
      throw new Error("Your cart is empty. Please add items before placing an order.");
    }
    if (!shopId) {
      throw new Error("Shop information is missing. Please refresh and try again.");
    }
    const orderItems = cartProducts
      .filter(item => Number(cart[item.productId]) > 0)
      .map(item => ({
        productId: Number(item.productId),
        productName: item.name,
        price: Number(item.price),
        quantity: Number(cart[item.productId]),
        itemTotal: Number(item.price) * Number(cart[item.productId])
      }));
    if (!orderItems.length) throw new Error("No items selected for order.");
    return {
      shopId: Number(shopId),
      items: orderItems,
      subtotal: Math.round(subtotal),
      discount,
      discountAmount: Math.round(discountAmount),
      deliveryFee: DELIVERY_FEE,
      totalAmount: Math.round(total),
      couponCode: coupon || null,
      totalItems,
      orderDate: new Date().toISOString()
    };
  };

  // Actual order API. Called only after the mobile check succeeds.
  const submitOrder = async (orderData) => {
    const response = await axios.post(
      `${LINKS.API_BASE_URL}/api/customer/placeOrder`,
      orderData,
      { withCredentials: true }
    );
    setCartProducts([]);
    if (!response.data || response.data.success === false) {
      throw new Error("Failed to create order. Please try again.");
    }
    setShowMobileModal(false);
    alert("Order created successfully");
    // Preserve the original successful checkout behaviour.
    // window.location.reload();
  };

  // Main Place your order button.
  const placeOrder = async () => {
    if (checkoutLock.current || loading || showMobileModal) return;
    checkoutLock.current = true;
    setCheckoutBusy(true);
    try {
      const orderData = buildOrderData();
      const profile = await getCustomerProfile();
      if (!hasMobileNumber(profile)) {
        setMobileNumber("");
        setMobileError("");
        setShowMobileModal(true);
        return;
      }
      await submitOrder(orderData);
    } catch (error) {
      alert(getErrorMessage(error, "Failed to place order. Please try again."));
    } finally {
      checkoutLock.current = false;
      setCheckoutBusy(false);
    }
  };

  // Popup Place Order button: save phone first, then place order.
  const handleMobileSubmit = async (event) => {
    event.preventDefault();
    if (checkoutLock.current) return;
    const phone = mobileNumber.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setMobileError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    checkoutLock.current = true;
    setCheckoutBusy(true);
    setMobileError("");
    try {
      const orderData = buildOrderData();
      // Re-fetch to preserve the latest profile values and avoid replacing
      // a number that may already have been saved on a previous attempt.
      const profile = await getCustomerProfile();
      if (!hasMobileNumber(profile)) {
        await updateCustomerMobile(profile, phone);
      }
      await submitOrder(orderData);
    } catch (error) {
      setMobileError(getErrorMessage(error, "Unable to complete checkout. Please try again."));
    } finally {
      checkoutLock.current = false;
      setCheckoutBusy(false);
    }
  };

  const closeMobileModal = () => {
    if (checkoutLock.current) return;
    setShowMobileModal(false);
    setMobileNumber("");
    setMobileError("");
  };

  useEffect(() => {
    fetchCartData();
  }, []);

  const handleGetCartData = async (id) => {
    try {
      setLoading(true);
      const res = await axios.get(`${LINKS.API_BASE_URL}/api/customer/getCartQuantities`, {
        withCredentials: true,
        params: {
          shopId: id
        }
      });
      setCart(res.data || {});
    } catch (e) {
      console.error("Error fetching cart data:", e);
      setCart({});
    } finally {
      setLoading(false);
    }
  }

  const subtotal = useMemo(() => {
    return cartProducts.reduce(
      (sum, item) => sum + item.price * (cart[item.productId] || 0),
      0
    );
  }, [cartProducts, cart]);

  const totalItems = useMemo(() => {
    return cartProducts.reduce((sum, item) => sum + (cart[item.productId] || 0), 0);
  }, [cartProducts, cart]);

  const discountAmount = subtotal * discount;
  const total = subtotal - discountAmount + DELIVERY_FEE;

  const deleteCartItems = async (shopId) => {
    try {
      const res = await axios.post(`${LINKS.API_BASE_URL}/api/customer/deleteCartItems`, null,
        {
          withCredentials: true,
          params: {
            shopId: Number(shopId),
          }
        }
      );
      alert("Cart Cleared!!");
      handleGetCartData(shopId);
    } catch (e) {
      alert(e);
    }
  };

  const addOrDeleteToCart = async (product, cartTask) => {
    setLoading(true);
    try {
      const res = await axios.post(`${LINKS.API_BASE_URL}/api/customer/addOrDeleteToCart`, null,
        {
          withCredentials: true,
          params: {
            shopId: Number(product.shopId),
            productId: Number(product.productId),
            productPrice: Number(product.price),
            cartTask: cartTask
          }
        }
      );
      if (res.data === 'clearCart') {
        const userAccepted = window.confirm("Do you want to clear cart items from other shops?");
        if (userAccepted) {
          deleteCartItems(product.shopId);
        }
      } else {
        handleGetCartData(product.shopId);
      }
    } catch (e) {
      console.error("Error updating cart:", e);
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (item) => {
    try {
      const currentQty = cart[item.productId] || 0;
      // Batch delete requests instead of sequential API calls
      const deletePromises = Array(currentQty).fill(null).map(() =>
        addOrDeleteToCart(item, 'delete')
      );
      await Promise.all(deletePromises);
      setCartProducts(prev => prev.filter(p => p.productId !== item.productId));
    } catch (e) {
      console.error(e);
    }
  };

  const applyCoupon = () => {
    if (coupon === "NEAR10") setDiscount(0.1);
    else alert("Invalid Coupon");
  };

  return (
    <>
      {/* <NearShopNavBar /> */}

      <div className="my-cart-container">
        {loading && (
          <Loading></Loading>
        )}
        <div className="cart-page">
          {/* =============================
            CART ITEMS
        ============================= */}
          <div className="cart-items">
            <h2>My Cart</h2>
            {shopId !=0  && <div className="shop-data">
              <img
                src={shopProfileUrl}
                alt="Shop"
                className="shop-image"
              />
              <span className="shop-name">{shopName}</span>
            </div> }
                     {cartProducts.length === 0 && (
              <p className="empty-cart">Your cart is empty</p>
            )}

            {cartProducts.map((item) => (
              <div className="cart-item" key={item.productId}>
                <img src={item.imageLink} alt={item.name} loading="lazy" />

                <div className="cart-info">
                  <h4>{item.name}</h4>
                  <p>₹{item.price}</p>
                  <span className="stock-text">
                    {item.stock > 0 ? "In Stock" : "Out of Stock"}
                  </span>
                </div>

                <div className="cart-qty">
                  {cart[item.productId] ? (
                    <>
                      <button disabled={checkoutBusy || showMobileModal} onClick={() => addOrDeleteToCart(item, 'delete')}>-</button>
                      <span>{cart[item.productId]}</span>
                      <button disabled={checkoutBusy || showMobileModal} onClick={() => addOrDeleteToCart(item, 'add')}>+</button>
                    </>) : ''}
                </div>

                <div className="cart-total">
                  ₹{item.price * (cart[item.productId] || 0)}
                </div>

                <button
                  className="remove-btn"
                  disabled={checkoutBusy || showMobileModal}
                  onClick={() => removeItem(item)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* =============================
            SUMMARY
        ============================= */}
          <div className="cart-summary">
            <h3>Order Summary</h3>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>

            {/* <div className="summary-row">
            <span>Delivery</span>
            <span>₹{DELIVERY_FEE}</span>
          </div> */}

            {discount > 0 && (
              <div className="summary-row green">
                <span>Discount</span>
                <span>-₹{discountAmount.toFixed(0)}</span>
              </div>
            )}

            <div className="coupon-box">
              <input
                placeholder="Enter coupon"
                disabled={checkoutBusy || showMobileModal}
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
              />
              <button disabled={checkoutBusy || showMobileModal} onClick={applyCoupon}>Apply</button>
            </div>

            <hr />

            <div className="summary-row total">
              <span>Total</span>
              <span>₹{total.toFixed(0)}</span>
            </div>

            <button
              className="pay-btn"
              disabled={loading || checkoutBusy || showMobileModal || totalItems <= 0 || cartProducts.length === 0}
              onClick={() => placeOrder()}
            >
              {checkoutBusy ? "Please wait..." : "Place your order"}
            </button>
            <i>After placing check the order status if it shows Ready then you can go for pickup.</i>

          </div>
        </div>

        {/* Mobile number required for checkout */}
        {showMobileModal && (
          <div className="gns-cart-mobile-overlay">
            <section className="gns-cart-mobile-modal" role="dialog"
              aria-modal="true" aria-labelledby="gns-cart-mobile-title">
              <div className="gns-cart-mobile-icon" aria-hidden="true">☎</div>
              <h3 id="gns-cart-mobile-title">Add mobile number</h3>
              <p>Please provide your mobile number so the shopkeeper can contact you regarding your order.</p>
              <form onSubmit={handleMobileSubmit}>
                <label htmlFor="gns-cart-mobile-input">Mobile number</label>
                <div className="gns-cart-mobile-field">
                  <span>+91</span>
                  <input id="gns-cart-mobile-input" type="tel" inputMode="numeric"
                    autoComplete="tel-national" autoFocus maxLength={10}
                    placeholder="Enter 10-digit mobile number" value={mobileNumber}
                    disabled={checkoutBusy} aria-invalid={Boolean(mobileError)}
                    aria-describedby={mobileError ? "gns-cart-mobile-error" : undefined}
                    onChange={e => {
                      setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                      setMobileError("");
                    }} required />
                </div>
                {mobileError && <div id="gns-cart-mobile-error" className="gns-cart-mobile-error" role="alert">{mobileError}</div>}
                <div className="gns-cart-mobile-total">
                  <span>{totalItems} items</span><strong>₹{total.toFixed(0)}</strong>
                </div>
                <button type="submit" className="gns-cart-mobile-submit"
                  disabled={checkoutBusy || !/^[6-9]\d{9}$/.test(mobileNumber)}>
                  {checkoutBusy ? "Processing..." : "Place Order"}
                </button>
                <button type="button" className="gns-cart-mobile-cancel"
                  disabled={checkoutBusy} onClick={closeMobileModal}>Cancel</button>
              </form>
            </section>
          </div>
        )}

        {/* =============================
          PAYMENT MODAL
      ============================= */}
        {showPayment && (
          <div className="payment-overlay">
            <div className="payment-modal">
              <h3>Select Payment Method</h3>

              <div className="payment-method">
                <label>
                  <input type="radio" name="pay" defaultChecked /> UPI
                </label>
                <label>
                  <input type="radio" name="pay" /> Card
                </label>
                <label>
                  <input type="radio" name="pay" /> Cash on Delivery
                </label>
              </div>

              <div className="summary-row total" style={{ marginBottom: '18px' }}>
                <span>{totalItems} items</span>
                <span>₹{total.toFixed(0)}</span>
              </div>

              <button
                className="confirm-pay"
                onClick={async () => {
                  try {
                    setLoading(true);

                    // Get selected payment method
                    const paymentMethodElement = document.querySelector('input[name="pay"]:checked');
                    const paymentMethod = paymentMethodElement?.labels?.[0]?.textContent?.trim() || "UPI";

                    // Call backend to confirm payment
                    const paymentResponse = await axios.post(
                      `${LINKS.API_BASE_URL}/api/customer/confirmPayment`,
                      {
                        totalAmount: Math.round(total),
                        paymentMethod: paymentMethod,
                        orderId: null // Backend will get orderId from session
                      },
                      {
                        withCredentials: true
                      }
                    );

                    if (paymentResponse.data && paymentResponse.data.success) {
                      alert("Payment Successful 🎉");
                      setShowPayment(false);
                      setCartProducts([]);
                      setCart({});
                      setCoupon("");
                      setDiscount(0);
                      setShopId(0);
                      // Refresh cart data
                      setTimeout(() => fetchCartData(), 500);
                    } else {
                      alert("Payment processing failed. Please try again.");
                    }
                  } catch (error) {
                    console.error("Payment error:", error);
                    alert(error.response?.data?.message || "Payment failed. Please try again.");
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Pay ₹{total.toFixed(0)}
              </button>

              <button
                className="close-btn"
                onClick={() => setShowPayment(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </>

  );
};

export default MyCart;
