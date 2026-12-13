import { useEffect, useState, useRef, useCallback } from "react";
import { FaStar, FaStore, FaSearch, FaShoppingCart, FaSyncAlt, FaArrowLeft, FaPhoneAlt, FaMapMarkerAlt, FaClock, FaTruck, FaDirections } from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { LINKS } from "../../../constants/LinksUtility";
import "./NearShopSearchPage.css";
import { QRCodeSVG } from "qrcode.react";
import useBackButton from "../../../hooks/useBackButton";
import { Capacitor } from "@capacitor/core";
import { AppLauncher } from "@capacitor/app-launcher";
const SIZE = 10;
const STORAGE_KEY = "nearShopSearchPreferences.v2";

const DISTANCES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50, 100, 200, 400, 500];
const api = (path) => `${LINKS.API_BASE_URL}${path}`;
const get = (path, params, signal) => axios.get(api(path), { params, signal, withCredentials: true });
const post = (path, params) => axios.post(api(path), null, { params, withCredentials: true });
const cancelled = (err) => axios.isCancel(err) || err?.code === "ERR_CANCELED";
const idOf = (p) => p.productId ?? p.id;
const validNumber = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
const active = (shop) => [true, 1, "1", "true"].includes(shop.isActive);
const money = (v) => validNumber(v) && Number(v) >= 0 ? `₹${Number(v).toFixed(2)}` : "Price unavailable";
// Accept Indian local mobile numbers and international phone numbers.
function phoneHref(value) {
  const phone = String(value ?? "").trim().replace(/[\s().-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? `tel:${phone}` : null;
}

function getGoogleMapsDirectionUrl(shop) {

  if (
    !validNumber(shop?.latitude) ||
    !validNumber(shop?.longitude)
  ) {
    return null;
  }

  const latitude = Number(shop.latitude);
  const longitude = Number(shop.longitude);

  if (
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  const destination = encodeURIComponent(
    `${latitude},${longitude}`
  );

  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
async function openShopDirections(e, shop) {

  e.stopPropagation();

  // Allow normal anchor navigation on website
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  e.preventDefault();

  const url = getGoogleMapsDirectionUrl(shop);

  if (!url) {
    alert("Shop location is unavailable.");
    return;
  }

  try {

    const { completed } = await AppLauncher.openUrl({
      url
    });

    if (!completed) {
      throw new Error("Unable to launch Google Maps");
    }

  } catch (error) {

    console.error("Google Maps error:", error);

    alert("Unable to open directions. Please try again.");

  }
}
function formatTime(value) {
  const match = /^(\d{2}):(\d{2})/.exec(String(value ?? ""));
  if (!match) return "";
  const h = Number(match[1]);
  if (h > 23 || Number(match[2]) > 59) return "";
  return `${h % 12 || 12}:${match[2]} ${h < 12 ? "AM" : "PM"}`;
}
// Backend LocalDateTime values without an offset are interpreted as IST.
function getReopeningMessage(value, now) {
  if (!value) return { text: "Reopening time not confirmed", type: "is-unknown" };
  const raw = String(value).trim();
  const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}+05:30`);
  if (!Number.isFinite(date.getTime())) {
    return { text: "Reopening time unavailable", type: "is-unknown" };
  }
  if (date.getTime() <= now) {
    return { text: "Expected reopening time has passed", type: "is-delayed" };
  }
  const timeZone = "Asia/Kolkata";
  const day = new Intl.DateTimeFormat("en-IN", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const time = date.toLocaleTimeString("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });
  const when = day.format(date) === day.format(new Date(now)) ? "today"
    : day.format(date) === day.format(new Date(now + 86400000)) ? "tomorrow"
      : `on ${date.toLocaleDateString("en-IN", { timeZone, day: "numeric", month: "short", year: "numeric" })}`;
  return { text: `Expected to open ${when} at ${time}`, type: "" };
}

function ShopReopeningInfo({ shop, now }) {
  if (!shop || ![false, 0, "0", "false"].includes(shop.isActive)) return null;
  const { text, type } = getReopeningMessage(shop.expectedReopenAt, now);
  return (
    <span className={`nsp-reopening-info ${type}`}>
      <FaClock aria-hidden="true" />
      <span className="nsp-reopening-content">
        <span className="nsp-reopening-title">{type === "is-delayed" ? "Shop is still closed" : "Next opening"}</span>
        <span className="nsp-reopening-message">{text}</span>
        {type === "is-delayed" && <span className="nsp-reopening-hint">Refresh or contact the shop for an updated time.</span>}
      </span>
    </span>
  );
}

function productAvailable(product, qty = 0) {
  return [true, 1, "1", "true"].includes(product.isAvailable)
    && (!validNumber(product.stock) || Number(product.stock) > qty);
}
function ShopProfile({ shop, back, openCart, count, cartBusy, now }) {
  const phone = phoneHref(shop.mobile);


  const address = [
    shop.address,
    shop.city,
    shop.state,
    shop.pincode
  ].filter(Boolean).join(", ");

  const opening = formatTime(shop.openingTime);
  const closing = formatTime(shop.closingTime);

  // QR value compatible with your existing shop ID scanner.
  const qrValue = `${window.location.origin}/api/shop/addNewCustomer/${encodeURIComponent(shop.id)}`;

  const [showQR, setShowQR] = useState(false);

  useBackButton(showQR, () => {
    setShowQR(false);
  });

  useEffect(() => {
    setShowQR(false);
  }, [shop.id]);

  useEffect(() => {
    if (!showQR) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowQR(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showQR]);

  return (

    <div className="cont">
      <div className="nsp-profile-actions">

        <button
          type="button"
          className="cart-summary-button secondary"
          onClick={back}
          disabled={cartBusy}
        >
          <FaArrowLeft aria-hidden="true" />
          Explore shops
        </button>



      </div>
      <section className="nsp-profile" aria-label="Shop profile">

        {/* SHOP PROFILE HEADER */}


        <div className="nsp-profile-top">
          {/* SHOP LOGO */}

          <span className="nsp-profile-avatar">
            <SafeImage
              src={shop.logoUrl || shop.logo_url}
              alt={`${shop.shopName || "Shop"} logo`}
              fallback={<FaStore aria-hidden="true" />}
            />
          </span>

          {/* SHOP NAME */}

          <div className="nsp-profile-name">
            <h2>{shop.shopName || "Local shop"}</h2>

            <p>{shop.categoryName || "Local store"}</p>

            <span
              className={`nsp-status ${active(shop) ? "is-open" : "is-closed"
                }`}
            >
              {active(shop) ? "Open" : "Closed"}
            </span>
          </div>

          {/* SHOP QR CODE */}

          {qrValue && (
            <button
              type="button"
              className="nsp-shop-qr"
              onClick={() => setShowQR(true)}
              aria-label="Enlarge shop QR code"
            >
              <QRCodeSVG
                value={qrValue}
                size={65}
                level="M"
                marginSize={4}
                bgColor="#ffffff"
                fgColor="#111827"
              />

              <span>Scan QR to connect friends</span>
            </button>
          )}

          {/* CALL SHOP */}

          {phone ? (
            <a
              className="nsp-call"
              href={phone}
              aria-label={`Call ${shop.shopName || "shop"}`}
            >
              <FaPhoneAlt aria-hidden="true" />
              <span>Call Shop</span>
            </a>
          ) : (
            <button
              className="nsp-call"
              disabled
              type="button"
            >
              <FaPhoneAlt aria-hidden="true" />
              <span>No phone</span>
            </button>
          )}
        </div>

        {!active(shop) && (
          <div className="nsp-profile-reopening">
            <ShopReopeningInfo shop={shop} now={now} />
          </div>
        )}

        {/* SHOP DETAILS */}

        <div className="nsp-profile-details">

          {opening && closing && (
            <p>
              <FaClock aria-hidden="true" />
              <span>{opening} – {closing}</span>
            </p>
          )}

          {address && (
            <p>
              <FaMapMarkerAlt aria-hidden="true" />
              <span>{address}</span>
            </p>
          )}

          <p>
            <FaTruck aria-hidden="true" />

            <span>
              {shop.providesDelivery === true
                ? `Home delivery available${validNumber(shop.deliveryRange) &&
                  Number(shop.deliveryRange) > 0
                  ? ` within ${shop.deliveryRange} km`
                  : ""
                }`
                : shop.providesDelivery === false
                  ? "Shop pickup"
                  : "Delivery details unavailable"}
            </span>
          </p>

        </div>

        {shop.description && (
          <p className="nsp-profile-description">
            {shop.description}
          </p>
        )}

        {/* SHOP ACTIONS */}

        <div className="nsp-profile-actions">

          <button
            type="button"
            className="cart-summary-button secondary"
            onClick={back}
            disabled={cartBusy}
          >
            <FaArrowLeft aria-hidden="true" />
            Explore shops
          </button>

          <button
            type="button"
            className="cart-summary-button"
            onClick={openCart}
            disabled={cartBusy}
          >
            <FaShoppingCart aria-hidden="true" />
            My Cart{count > 0 ? ` (${count})` : ""}
          </button>

        </div>

        {/* ENLARGED QR MODAL */}

        {showQR && qrValue && (
          <div
            className="nsp-qr-overlay"
            onClick={() => setShowQR(false)}
          >
            <div
              className="nsp-qr-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Shop QR code"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="nsp-qr-close"
                onClick={() => setShowQR(false)}
                aria-label="Close QR code"
                autoFocus
              >
                ×
              </button>

              <span className="nsp-qr-brand">
                GetNearShop
              </span>

              <h2>{shop.shopName || "Local shop"}</h2>

              <p>Scan to join this shop</p>

              <div className="nsp-qr-large">
                <QRCodeSVG
                  value={qrValue}
                  size={220}
                  level="M"
                  marginSize={4}
                  bgColor="#ffffff"
                  fgColor="#111827"
                />
              </div>

              <span className="nsp-qr-shop-id">
                Shop ID: {shop.id}
              </span>

              <p className="nsp-qr-instruction">
                Open GetNearShop and scan this QR code
                to connect with this shop.
              </p>

              <button
                type="button"
                className="nsp-qr-done"
                onClick={() => setShowQR(false)}
              >
                Done
              </button>
            </div>
          </div>
        )}

      </section>
    </div>
  );
}
function readPreferences() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}") || {}; }
  catch { return {}; }
}
function useDebounced(value, delay = 350) {
  const [result, setResult] = useState(value);
  useEffect(() => { const timer = setTimeout(() => setResult(value), delay); return () => clearTimeout(timer); }, [value, delay]);
  return result;
}
function distanceKm(location, shop) {
  const values = [location?.lat, location?.lng, shop.latitude, shop.longitude];
  if (!values.every(validNumber)) return null;
  const [a, b, c, d] = values.map(Number);
  if (Math.abs(a) > 90 || Math.abs(c) > 90 || Math.abs(b) > 180 || Math.abs(d) > 180) return null;
  const rad = Math.PI / 180;
  const h = Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2;
  return (6371 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))))).toFixed(2);
}
function SafeImage({ src, alt, className, fallback }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} /> : fallback;
}
function ErrorNotice({ message, retry }) {
  return message ? <div className="nearshop-error" role="alert"><span>{message}</span>{retry && <button type="button" onClick={retry}>Retry</button>}</div> : null;
}
function names(data) { return Array.isArray(data) ? [...new Set(data.map(x => typeof x === "string" ? x : x?.name ?? x?.categoryName ?? x?.subCategoryName).filter(x => typeof x === "string" && x.trim()))] : []; }
function unpack(data, key) {
  const list = Array.isArray(data) ? data : data?.[key] ?? data?.content;
  if (!Array.isArray(list)) throw new Error("Unexpected API response");
  const last = data?.isLastPage ?? data?.last;
  return { list, more: list.length > 0 && (typeof last === "boolean" ? !last : list.length >= SIZE) };
}

export default function NearShopSearchPage() {
  const navigate = useNavigate();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    const timer = setInterval(updateTime, 30000);
    document.addEventListener("visibilitychange", updateTime);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", updateTime);
    };
  }, []);
  const [prefs] = useState(readPreferences);
  const [shopSearch, setShopSearch] = useState(typeof prefs.shopSearch === "string" ? prefs.shopSearch : "");
  const [shopCategory, setShopCategory] = useState(typeof prefs.shopCategory === "string" ? prefs.shopCategory : "All");
  const [range, setRange] = useState(DISTANCES.includes(prefs.range) ? prefs.range : 1);
  const [shops, setShops] = useState([]);
  const [moreShops, setMoreShops] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(null);
  const [subcategories, setSubcategories] = useState([]);
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [locationRetry, setLocationRetry] = useState(0);
  const [shopLoading, setShopLoading] = useState(true);
  const [shopError, setShopError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [subError, setSubError] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [productCategory, setProductCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productError, setProductError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [cart, setCart] = useState({});
  const [cartLoading, setCartLoading] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartError, setCartError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [cartRefresh, setCartRefresh] = useState(0);
  const [productRefresh, setProductRefresh] = useState(0);
  const sentinel = useRef(null);
  const shopSentinel = useRef(null);
  const shopSession = useRef(null);
  const cartLock = useRef(false);
  const cartRequest = useRef(null);
  const productSession = useRef(null);
  const shopId = selected?.id;
  const shopQuery = useDebounced(shopSearch.trim());
  const query = useDebounced(productQuery.trim());
  const shopPending = shopSearch.trim() !== shopQuery;
  const productPending = productQuery.trim() !== query;
  const reload = () => setRefresh(v => v + 1);
  const [searchLinkedShop, setSearchLinkedShop] = useState(
    typeof prefs.searchLinkedShop === "boolean"
      ? prefs.searchLinkedShop
      : true
  );
  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ shopSearch, shopCategory, range ,searchLinkedShop})); } catch { /* Storage may be unavailable. */ }
  }, [shopSearch, shopCategory, range,searchLinkedShop]);

  useEffect(() => {
    let alive = true;
    setLocating(true); setLocationError("");
    const fail = () => { if (alive) { setLocation(null); setLocating(false); setLocationError("Location unavailable. Allow location access to find nearby shops."); } };
    if (!navigator.geolocation) fail();
    else navigator.geolocation.getCurrentPosition(p => {
      if (alive) { setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false); }
    }, fail, { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false });
    return () => { alive = false; };
  }, [locationRetry]);

  useEffect(() => {
    const controller = new AbortController();
    setCategoryError("");
    get("/api/shop/getAllShopCategories", {}, controller.signal).then(r => { if (!controller.signal.aborted) setCategories(names(r.data)); }).catch(e => { if (!cancelled(e)) setCategoryError("Unable to load shop categories."); });
    return () => controller.abort();
  }, [refresh]);
  // Shop list pagination: one request at a time, append unique shops.
  const loadShops = useCallback(async (session) => {
    if (
      !session || session !== shopSession.current || session.busy ||
      !session.more || session.controller.signal.aborted
    ) return;

    session.busy = true;
    setShopLoading(true);
    setShopError("");

    try {
      const response = await get("/api/customer/getShopData", {
        ...session.params,
        shopPage: session.page,
        shopSize: SIZE,
      }, session.controller.signal);

      if (session !== shopSession.current || session.controller.signal.aborted) return;

      const { list, more } = unpack(response.data, "shopDTOList");
      const unique = list.filter(shop => {
        if (shop?.id == null) return false;
        const id = String(shop.id);
        if (session.seen.has(id)) return false;
        session.seen.add(id);
        return true;
      });

      setShops(previous => [...previous, ...unique]);
      session.page += 1;
      // Stop if the server repeats a page without any new shop IDs.
      session.more = more && unique.length > 0;
      setMoreShops(session.more);
    } catch (error) {
      if (!cancelled(error) && session === shopSession.current && !session.controller.signal.aborted) {
        setShopError("Unable to load shops. Please try again.");
      }
    } finally {
      session.busy = false;
      if (session === shopSession.current && !session.controller.signal.aborted) {
        setShopLoading(false);
      }
    }
  }, []);

  // Start from page zero whenever search, filters, location or reload changes.
  // Do not reset merely because a customer opens a shop or returns to the list.
  useEffect(() => {
    setShops([]);
    setMoreShops(false);
    setShopError("");
    setShopLoading(false);

    if (locating || !location || shopPending) return;

    const session = {
      controller: new AbortController(),
      params: {
        shopSearch: shopQuery,
        shopCategory: shopCategory === "All" ? "" : shopCategory,
        shopDistanceRange: range,
        userLatitude: location.lat,
        userLongitude: location.lng,
        searchLinkedShop,
      },
      page: 0,
      busy: false,
      more: true,
      seen: new Set(),
    };

    shopSession.current = session;
    loadShops(session);

    return () => {
      session.controller.abort();
      if (shopSession.current === session) shopSession.current = null;
    };
  }, [locating, location, shopPending, shopQuery, shopCategory, range, refresh, searchLinkedShop, loadShops]);

  // Request the next page when the bottom of the shop list is near the viewport.
  useEffect(() => {
    if (
      shopId != null || locating || !location || shopPending ||
      !shopSentinel.current || !moreShops || shopLoading || shopError ||
      typeof IntersectionObserver === "undefined"
    ) return;

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        loadShops(shopSession.current);
      }
    }, { rootMargin: "180px" });

    observer.observe(shopSentinel.current);
    return () => observer.disconnect();
  }, [shopId, locating, location, shopPending, moreShops, shopLoading, shopError, shops.length, loadShops]);

  useEffect(() => {
    setSubcategories([]); setSubError("");
    if (shopId == null) return;
    const controller = new AbortController();
    get("/api/customer/getSelectedShopSubCategories", { shopId }, controller.signal).then(r => { if (!controller.signal.aborted) setSubcategories(names(r.data)); }).catch(e => { if (!cancelled(e)) setSubError("Unable to load product categories."); });
    return () => controller.abort();
  }, [shopId, refresh]);
  const toggleSearchLinkedShop = (linkedOnly) => {
    if (searchLinkedShop === linkedOnly) return;
    setSearchLinkedShop(linkedOnly);
  };

  const loadProducts = useCallback(async (session) => {
    if (!session || session !== productSession.current || session.busy || !session.more || session.controller.signal.aborted) return;
    session.busy = true; setProductsLoading(true); setProductError("");
    try {
      const r = await get("/api/customer/getShopProducts", { ...session.params, page: session.page, size: SIZE }, session.controller.signal);
      if (session !== productSession.current || session.controller.signal.aborted) return;
      const { list, more } = unpack(r.data, "productDTOList");
      const unique = list.filter(p => { const id = idOf(p ?? {}); if (id == null || session.seen.has(String(id))) return false; session.seen.add(String(id)); return true; });
      setProducts(old => [...old, ...unique]);
      session.page += 1;
      session.more = more && unique.length > 0;
      setHasMore(session.more);
    } catch (e) { if (!cancelled(e) && session === productSession.current) setProductError("Unable to load products. Please retry."); }
    finally { session.busy = false; if (session === productSession.current && !session.controller.signal.aborted) setProductsLoading(false); }
  }, []);

  useEffect(() => {
    setProducts([]); setHasMore(false); setProductError(""); setProductsLoading(false);
    if (shopId == null || productPending) return;
    const session = { controller: new AbortController(), params: { shopId, category: productCategory, search: query }, page: 0, busy: false, more: true, seen: new Set() };
    productSession.current = session;
    loadProducts(session);
    return () => { session.controller.abort(); if (productSession.current === session) productSession.current = null; };
  }, [shopId, productPending, query, productCategory, refresh, productRefresh, loadProducts]);

  useEffect(() => {
    if (!sentinel.current || !hasMore || productsLoading || productError || productPending || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) loadProducts(productSession.current); }, { rootMargin: "180px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, productsLoading, productError, productPending, loadProducts, products.length]);

  useEffect(() => {
    setCart({}); setCartError(""); setCartLoading(false);
    if (shopId == null) return;
    const controller = new AbortController(); cartRequest.current = controller;
    setCartLoading(true);
    get("/api/customer/getCartQuantities", { shopId }, controller.signal).then(r => {
      if (!controller.signal.aborted) { if (!r.data || typeof r.data !== "object" || Array.isArray(r.data)) throw new Error("Invalid cart"); setCart(r.data); }
    }).catch(e => { if (!cancelled(e)) setCartError("Unable to load cart quantities. Retry before changing your cart."); }).finally(() => { if (!controller.signal.aborted) setCartLoading(false); });
    return () => controller.abort();
  }, [shopId, refresh, cartRefresh]);

  const updateCart = async (product, task) => {
    if (cartLock.current || cartLoading || cartError || shopId == null) return;
    const productId = idOf(product);
    if (productId == null || !validNumber(product.price) || Number(product.price) < 0) return;
    if (task === "add" && !productAvailable(product, Number(cart[productId]) || 0)) return;
    if (product.shopId != null && String(product.shopId) !== String(shopId)) return;
    cartLock.current = true; setCartBusy(true); setCartError("");
    cartRequest.current?.abort();
    const params = { shopId, productId, productPrice: Number(product.price), cartTask: task };
    try {
      let result = await post("/api/customer/addOrDeleteToCart", params);
      if (result.data === "clearCart") {
        if (task !== "add" || !window.confirm("Your cart contains items from another shop. Clear it and add this product?")) return;
        await post("/api/customer/deleteCartItems", { shopId });
        result = await post("/api/customer/addOrDeleteToCart", params);
        if (result.data === "clearCart") throw new Error("Cart still belongs to another shop");
      }
    } catch (e) { console.error("Cart update failed", e); window.alert("Unable to confirm the cart update. Please check your cart before retrying."); }
    finally { setCartLoading(true); setCartRefresh(v => v + 1); cartLock.current = false; setCartBusy(false); }
  };

  const selectShop = (shop) => {
    if (cartLock.current) return;

    setSelected(shop);
    setProductQuery("");
    setProductCategory("All");
    setProducts([]);
    setCart({});
  };

  const back = () => {
    // Prevent navigation during cart updates
    if (cartLock.current) return;

    setSelected(null);
  };

  // Return to shop listing on Android back button
  useBackButton(selected !== null, back);
  const openCart = () => navigate("/customer/cart");
  const loadingShops = locating || shopPending || (!!location && shopLoading);
  const showShopResults = !!location && !locating && !shopPending;
  const count = Object.values(cart).reduce((sum, v) => sum + (validNumber(v) && Number(v) > 0 ? Number(v) : 0), 0);
  return <main className="nearshop-page">
    <header className="nearshop-heading">

      <div><span className="nearshop-eyebrow">Subscribed</span><h1 className="page-title">Local stores</h1><p className="page-subtitle">Find your stores</p></div>
      <button type="button" className="reload-button" onClick={reload} disabled={cartBusy || (selected ? productsLoading : loadingShops)}><FaSyncAlt aria-hidden="true" /> Reload</button>
    </header>
    {!selected ? <>
      <ErrorNotice message={locationError} retry={() => setLocationRetry(v => v + 1)} />
      <ErrorNotice message={categoryError} retry={reload} />
      <section className="shop-search-panel" aria-label="Shop filters">
        {/* SHOP SEARCH MODE TOGGLE */}

        <div className="nsp-shop-search-mode">

          <div
            className="nsp-shop-toggle"
            role="group"
            aria-label="Shop search mode"
          >

            <button
              type="button"
              className={`nsp-toggle-option ${searchLinkedShop ? "is-selected" : ""
                }`}
              aria-pressed={searchLinkedShop}
              onClick={() => toggleSearchLinkedShop(true)}
            >
              <FaStore aria-hidden="true" />

              <span>My Connnections(shop)</span>
            </button>

            <button
              type="button"
              className={`nsp-toggle-option ${!searchLinkedShop ? "is-selected" : ""
                }`}
              aria-pressed={!searchLinkedShop}
              onClick={() => toggleSearchLinkedShop(false)}
            >
              <FaMapMarkerAlt aria-hidden="true" />

              <span>Explore Shops</span>
            </button>

          </div>

          <p className="nsp-search-mode-description">

            {searchLinkedShop
              ? "Search shops you are already connected with."
              : "Discover new shops available on GetNearShop."}

          </p>

        </div>
        <div className="shop-search-input-wrap"><FaSearch aria-hidden="true" /><input type="search" aria-label="Search shops" className="shop-search-input" placeholder={
          searchLinkedShop
            ? "Search your linked shops..."
            : "Discover new shops..."
        } value={shopSearch} onChange={e => setShopSearch(e.target.value)} /></div>
        <select className="shop-filter-select" aria-label="Shop category" value={shopCategory} onChange={e => setShopCategory(e.target.value)}><option value="All">All categories</option>{[...new Set([...categories, ...(shopCategory !== "All" ? [shopCategory] : [])])].filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select>
        <select className="shop-filter-select" aria-label="Distance" value={range} onChange={e => setRange(Number(e.target.value))}>{DISTANCES.map(d => <option key={d} value={d}>Within {d} km</option>)}</select>

      </section>
      <section className="shops-section" aria-busy={loadingShops}>
        <div className="section-heading">
          <p>Choose a shop to explore its products.</p>
          <span className="result-count">
            {loadingShops && (!showShopResults || shops.length === 0) ? "Loading…" : `${showShopResults ? shops.length : 0} shops loaded`}
          </span>
        </div>
        <ErrorNotice message={showShopResults ? shopError : ""} retry={() => loadShops(shopSession.current)} />
        {loadingShops && (!showShopResults || shops.length === 0) && (
          <p className="products-loading" role="status">{locating ? "Getting your location…" : "Loading shops…"}</p>
        )}
        {showShopResults && !shopLoading && !shopError && shops.length === 0 && (
          <div className="nearshop-empty"><FaStore /><h3>No shops found</h3><p>Try another search, category or distance.</p></div>
        )}
        {showShopResults && shops.length > 0 && (
          <div className="shop-card-grid">

            {shops.map(shop => {

              const distance = distanceKm(location, shop);
              const directionUrl = getGoogleMapsDirectionUrl(shop);

              return (
                <article
                  key={shop.id}
                  className="shop-card-near-shop"
                >

                  {/* SHOP CARD CONTENT */}

                  <button
                    type="button"
                    className="shop-card-select"
                    onClick={() => selectShop(shop)}
                  >

                    <span className="shop-avatar">
                      <SafeImage
                        src={shop.logoUrl || shop.logo_url}
                        alt=""
                        fallback={<FaStore aria-hidden="true" />}
                      />
                    </span>

                    <span className="shop-main">

                      <span className="shop-title-row">

                        <span className="shop-name">
                          {shop.shopName || "Unnamed shop"}
                        </span>

                        <span
                          className={`shop-status ${active(shop) ? "open" : "closed"
                            }`}
                        >
                          {active(shop) ? "Open" : "Closed"}
                        </span>

                      </span>

                      <span className="category">
                        {shop.categoryName || "Local store"}
                      </span>

                      <span className="shop-meta">

                        <span className="rating">
                          <FaStar aria-hidden="true" />
                          {shop.rating ?? "New"}
                        </span>

                        {distance !== null && (
                          <span className="distance">
                            {distance} km away
                          </span>
                        )}

                      </span>

                      <ShopReopeningInfo
                        shop={shop}
                        now={now}
                      />

                    </span>

                  </button>

                  {/* GOOGLE MAPS DIRECTION BUTTON */}

                  {directionUrl ? (
                    <a
                      className="nsp-direction-button"
                      href={directionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => openShopDirections(e, shop)}
                      title={`Get directions to ${shop.shopName || "shop"}`}
                      aria-label={`Get directions to ${shop.shopName || "shop"}`}
                    >
                      <FaDirections aria-hidden="true" />

                      <span>Directions</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="nsp-direction-button"
                      disabled
                      title="Shop location unavailable"
                    >
                      <FaDirections aria-hidden="true" />

                      <span>Unavailable</span>
                    </button>
                  )}

                </article>
              );
            })}

          </div>
        )}
        {showShopResults && shopLoading && shops.length > 0 && (
          <p className="products-loading" role="status">Loading more shops…</p>
        )}
        {showShopResults && moreShops && !shopError && (
          <div ref={shopSentinel} className="product-sentinel">
            <button
              type="button"
              className="cart-summary-button secondary"
              disabled={shopLoading}
              onClick={() => loadShops(shopSession.current)}
            >
              Load more shops
            </button>
          </div>
        )}
        {showShopResults && !moreShops && !shopLoading && !shopError && shops.length > 0 && (
          <p className="products-end">You have reached the end of the shops.</p>
        )}
      </section>
    </> : <section className="product-container" aria-label="Shop products">
      <ShopProfile shop={selected} back={back} openCart={() => navigate("/customer/cart")} count={count} cartBusy={cartBusy} now={now} />
      <ErrorNotice message={subError} retry={reload} /><ErrorNotice message={cartError} retry={() => setCartRefresh(v => v + 1)} />
      <div className="product-toolbar"><div className="product-search-wrap"><FaSearch aria-hidden="true" /><input type="search" aria-label="Search products" placeholder="Search products..." value={productQuery} onChange={e => setProductQuery(e.target.value)} /></div><select className="product-category-select" aria-label="Product category" value={productCategory} onChange={e => setProductCategory(e.target.value)}><option value="All">All product categories</option>{[...new Set([...subcategories, ...(productCategory !== "All" ? [productCategory] : [])])].filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></div>
      <ErrorNotice message={productError} retry={() => productSession.current ? loadProducts(productSession.current) : setProductRefresh(v => v + 1)} />
      {!productPending && <div className="product-card-container">
        {products.map(product => {
          const id = idOf(product);
          const qty = Math.max(0, Number(cart[id]) || 0);
          const disabled = cartBusy || cartLoading || !!cartError;
          const validPrice = validNumber(product.price) && Number(product.price) >= 0;
          const available = productAvailable(product);
          const canAdd = validPrice && productAvailable(product, qty);
          const category = product.shopSubcategoryName || product.subcategoryName;
          return (
            <article className="product-card" key={id}>
              <div className="product-image-wrap">
                <SafeImage src={product.imageLink} alt={product.name || "Product"} className="product-image" fallback={<FaShoppingCart className="product-placeholder" aria-label="No product image" />} />
              </div>
              <div className="product-info">
                {category && <span className="nsp-product-category">{category}</span>}
                <h3>{product.name || "Unnamed product"}</h3>
                {product.weight && <p className="nsp-product-weight">{product.weight}</p>}
                {product.description && <p className="product-description">{product.description}</p>}
                <p className="product-price">{money(product.price)}</p>
                <span className={`nsp-status ${available ? "is-open" : "is-closed"}`}>
                  {/* {available ? "Available" : validNumber(product.stock) && Number(product.stock) <= 0 ? "Out of stock" : "Unavailable"} */}
                </span>
                {/* {available && validNumber(product.stock) && Number(product.stock) <= 5 && <p className="nsp-low-stock">Only {product.stock} left</p>} */}
              </div>
              <div className="cart-controls">
                {qty > 0 ? <>
                  <button type="button" disabled={disabled || !validPrice} aria-label={`Remove one ${product.name}`} onClick={() => updateCart(product, "delete")}>−</button>
                  <span aria-live="polite">{qty}</span>
                  <button type="button" disabled={disabled || !canAdd} aria-label={`Add one ${product.name}`} onClick={() => updateCart(product, "add")}>+</button>
                </> : <button type="button" className="add-to-cart-btn" disabled={disabled || !canAdd} onClick={() => updateCart(product, "add")}>{available ? "Add to cart" : "Unavailable"}</button>}
              </div>
            </article>
          );
        })}
      </div>}
      {(productsLoading || productPending) && <p role="status" className="products-loading">Loading products…</p>}
      {!productsLoading && !productPending && !productError && products.length === 0 && <div className="nearshop-empty product-empty"><FaSearch /><h3>No products found</h3><p>Try another search or category.</p></div>}
      {hasMore && !productPending && !productError && <div ref={sentinel} className="product-sentinel"><button type="button" className="cart-summary-button secondary" disabled={productsLoading} onClick={() => loadProducts(productSession.current)}>Load more products</button></div>}
      {!hasMore && !productsLoading && !productPending && !productError && products.length > 0 && <p className="products-end">You have reached the end of the products.</p>}
      <div className="nsp-profile-actions">

        <button
          type="button"
          className="cart-summary-button secondary"
          onClick={back}
          disabled={cartBusy}
        >
          <FaArrowLeft aria-hidden="true" />
          Explore shops
        </button>

        <button
          type="button"
          className="cart-summary-button"
          onClick={openCart}
          disabled={cartBusy}
        >
          <FaShoppingCart aria-hidden="true" />
          My Cart{count > 0 ? ` (${count})` : ""}
        </button>

      </div>
    </section>}
  </main>;
}


