import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Capacitor } from "@capacitor/core";
import { AppLauncher } from "@capacitor/app-launcher";
import {
  FaArrowLeft, FaBoxOpen, FaClock, FaDirections, FaMapMarkerAlt, FaMinus,
  FaPhoneAlt, FaPlus, FaQrcode, FaSearch, FaShoppingCart, FaStar, FaStore,
  FaSyncAlt, FaTimes, FaTruck,
} from "react-icons/fa";
import { LINKS } from "../../../constants/LinksUtility";
import useBackButton from "../../../hooks/useBackButton";
import "./NearShopSearchPage.css";

const SIZE = 10;
const STORAGE_KEY = "nearShopSearchPreferences.v2";
const DISTANCES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50, 100, 200, 400, 500];
const BASE = LINKS.API_BASE_URL;
const ALL = "All";
const NO_PARAMS = {};
const SHOP_LIST = {
  path: "/api/customer/getShopData", list: "shopDTOList", page: "shopPage", size: "shopSize",
  id: shop => shop?.id ?? shop?.shopId, error: "Couldn’t load shops.",
};
const CATALOG = {
  path: "/api/customer/getShopProducts", list: "productDTOList", page: "page", size: "size",
  id: product => product?.productId ?? product?.id, error: "Couldn’t load products.",
};
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const inrWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const get = (path, params, signal) => axios.get(BASE + path, { params, signal, withCredentials: true });
const post = (path, params) => axios.post(BASE + path, null, { params, withCredentials: true });

function numeric(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function asFlag(value) {
  if ([true, 1, "1", "true"].includes(value)) return true;
  if ([false, 0, "0", "false"].includes(value)) return false;
  return null;
}

function textValue(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function stockInfo(product) {
  const value = numeric(product.stock);
  const stock = value === null ? null : Math.max(0, Math.floor(value));
  const untracked = product.stock == null || (typeof product.stock === "string" && !product.stock.trim());
  const available = asFlag(product.isAvailable) === true && (untracked || (stock !== null && stock > 0));
  return { stock, available };
}

function readPreferences() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function useDebounced(text) {
  const [value, setValue] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setValue(text), 350);
    return () => clearTimeout(timer);
  }, [text]);
  return value;
}

function coordinates(latitude, longitude) {
  const lat = numeric(latitude);
  const lng = numeric(longitude);
  return lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? { lat, lng } : null;
}

function useLocation() {
  const [result, setResult] = useState({ point: null, loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    function fail(error) {
      if (!live) return;
      const message = error?.code === 1 ? "Allow location access to find shops near you."
        : "Couldn’t get your location. Check your location settings and try again.";
      setResult({ point: null, loading: false, error: message });
    }
    setResult({ point: null, loading: true, error: "" });
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(position => {
        if (!live) return;
        const point = coordinates(position.coords.latitude, position.coords.longitude);
        if (point) setResult({ point, loading: false, error: "" });
        else fail();
      }, fail, { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false });
    } else {
      fail();
    }
    return () => { live = false; };
  }, [attempt]);
  return { ...result, retry: () => setAttempt(n => n + 1) };
}

function distanceKm(from, to) {
  if (!from || !to) return null;
  const rad = Math.PI / 180;
  const h = Math.sin((to.lat - from.lat) * rad / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lng - from.lng) * rad / 2) ** 2;
  return (12742 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))))).toFixed(2);
}

function useCategories(path, params, refresh) {
  const [options, setOptions] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    get(path, params, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(data)) throw new Error("Invalid categories");
      const values = data.map(c => textValue(typeof c === "string" ? c : c?.name ?? c?.categoryName ?? c?.subCategoryName));
      setOptions([...new Set(values.filter(name => name && name !== ALL))]);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [path, params, refresh, attempt]);
  return { options, failed, retry: () => setAttempt(n => n + 1) };
}

const emptyList = { items: [], more: false, manual: false, loading: false, error: "" };

function usePagedList(spec, params, refresh) {
  const request = useMemo(() => ({ params, refresh }), [params, refresh]);
  const sessionRef = useRef(null);
  const [state, setState] = useState(emptyList);
  const load = useCallback(async session => {
    if (!session || session !== sessionRef.current || session.busy || !session.more) return;
    const { controller, request: current } = session;
    session.busy = true;
    setState(prev => ({ ...prev, loading: true, error: "" }));
    try {
      const paging = { ...current.params, [spec.page]: session.page, [spec.size]: SIZE };
      const { data } = await get(spec.path, paging, controller.signal);
      if (controller.signal.aborted) return;
      const rows = Array.isArray(data) ? data : data?.[spec.list] ?? data?.content;
      if (!Array.isArray(rows)) throw new Error("Invalid page");
      const fresh = rows.filter(row => {
        const id = textValue(spec.id(row));
        if (!id || session.seen.has(id)) return false;
        session.seen.add(id);
        return true;
      });
      const last = asFlag(data?.isLastPage ?? data?.last);
      session.more = rows.length > 0 && (last === null ? rows.length >= SIZE : !last);
      session.page += 1;
      setState(prev => ({
        request: current, items: [...prev.items, ...fresh], more: session.more,
        // A repeated page can be advanced manually without looping the observer.
        manual: fresh.length === 0, loading: false, error: "",
      }));
    } catch {
      if (!controller.signal.aborted) setState(prev => ({ ...prev, loading: false, error: spec.error }));
    } finally {
      session.busy = false;
    }
  }, [spec]);

  useEffect(() => {
    setState({ ...emptyList, request });
    if (!request.params) return;
    const session = { request, controller: new AbortController(), seen: new Set(), page: 0, busy: false, more: true };
    sessionRef.current = session;
    load(session);
    return () => {
      session.controller.abort();
      sessionRef.current = null;
    };
  }, [request, load]);

  const next = useCallback(() => load(sessionRef.current), [load]);
  return { ...(state.request === request ? state : { ...emptyList, loading: !!params }), next };
}

function Notice({ message, retry }) {
  if (!message) return null;
  return <div className="nsp-notice" role="alert">
    <span>{message}</span>{retry && <button type="button" onClick={retry}>Retry</button>}
  </div>;
}

function MoreResults({ list, label }) {
  const ref = useRef(null);
  const { more, loading, manual, error, next } = list;
  useEffect(() => {
    if (!ref.current || !more || loading || manual || error || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) next();
    }, { rootMargin: "180px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [more, loading, manual, error, next]);
  if (error) return <Notice message={error} retry={next} />;
  if (loading) return <p className="nsp-feedback" role="status">Loading {label}…</p>;
  if (!more) return null;
  return <div className="nsp-more" ref={ref}>
    <button type="button" className="nsp-button" onClick={next}>Load more {label}</button>
  </div>;
}

function SafeImage({ src, fallback }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const url = textValue(src);
  return url && failedSrc !== url
    ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(url)} />
    : fallback;
}

function CategorySelect({ label, options, value, onChange }) {
  const choices = value !== ALL && !options.includes(value) ? [...options, value] : options;
  return <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
    <option value={ALL}>All categories</option>
    {choices.map(name => <option key={name} value={name}>{name}</option>)}
  </select>;
}

function SearchField({ label, value, onChange }) {
  return <label className="nsp-search">
    <FaSearch aria-hidden="true" />
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
  </label>;
}

function Empty({ title, hint }) {
  return <div className="nsp-empty"><FaSearch aria-hidden="true" /><h3>{title}</h3><p>{hint}</p></div>;
}

function clock(value) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(String(value ?? ""));
  if (!match || +match[1] > 23 || +match[2] > 59) return "";
  const hours = Number(match[1]);
  return `${hours % 12 || 12}:${match[2]} ${hours < 12 ? "am" : "pm"}`;
}

const dateOptions = { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" };
function reopening(shop, now) {
  if (asFlag(shop.isActive) !== false) return "";
  const value = textValue(shop.expectedReopenAt);
  if (!value) return "Reopening time unconfirmed";
  // NearShop's offset-free LocalDateTime is in Indian Standard Time.
  const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : value + "+05:30");
  if (!Number.isFinite(date.getTime())) return "Reopening time unavailable";
  if (date.getTime() <= now) return "Still closed · Contact the shop for updated hours";
  const day = date.toLocaleDateString("en-IN", dateOptions);
  const when = day === new Date(now).toLocaleDateString("en-IN", dateOptions) ? "today"
    : day === new Date(now + 86400000).toLocaleDateString("en-IN", dateOptions) ? "tomorrow" : day;
  const time = date.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
  return `Expected to open ${when} at ${time}`;
}

function ShopStatus({ shop }) {
  const open = asFlag(shop.isActive);
  return <span className={`nsp-shop-status ${open === true ? "is-open" : ""}`}>
    {open === null ? "Hours unconfirmed" : open ? "Open" : "Closed"}
  </span>;
}

function Directions({ shop, point, onError }) {
  if (!point) return <span className="nsp-no-map">Location unavailable</span>;
  const href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(`${point.lat},${point.lng}`);
  async function open(event) {
    if (!Capacitor.isNativePlatform()) return;
    event.preventDefault();
    try {
      const { completed } = await AppLauncher.openUrl({ url: href });
      if (!completed) throw new Error("Map launch failed");
    } catch {
      onError("Couldn’t open directions. Try again.");
    }
  }
  return <a className="nsp-map" href={href} target="_blank" rel="noopener noreferrer"
    onClick={open} aria-label={`Directions to ${shop.shopName || "shop"}`}>
    <FaDirections aria-hidden="true" /> Directions
  </a>;
}

function ShopCard({ shop, location, now, onSelect, onError }) {
  const point = coordinates(shop.latitude, shop.longitude);
  const distance = distanceKm(location, point);
  const opening = reopening(shop, now);
  return <article className="nsp-store-card">
    <button type="button" className="nsp-store-select" onClick={() => onSelect(shop)}>
      <span className="nsp-avatar"><SafeImage src={shop.logoUrl || shop.logo_url} fallback={<FaStore aria-hidden="true" />} /></span>
      <span className="nsp-store-text">
        <strong>{shop.shopName || "Local shop"}</strong>
        <span>{shop.categoryName || "Local store"}</span>
        <span className="nsp-store-meta">
          <ShopStatus shop={shop} />
          {distance !== null && <span>{distance} km</span>}
          {numeric(shop.rating) !== null && <span><FaStar aria-hidden="true" /> {shop.rating}</span>}
        </span>
        {opening && <span className="nsp-opening">{opening}</span>}
      </span>
    </button>
    <Directions shop={shop} point={point} onError={onError} />
  </article>;
}

function ShopQR({ shop, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const id = SHOP_LIST.id(shop);
  const value = `${window.location.origin}/api/shop/addNewCustomer/${encodeURIComponent(id)}`;
  return <dialog className="nsp-dialog" aria-labelledby="nsp-qr-title" ref={ref}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="nsp-dialog-inner">
      <button type="button" className="nsp-icon-button nsp-close" onClick={close} aria-label="Close QR code" autoFocus><FaTimes /></button>
      <h2 id="nsp-qr-title">{shop.shopName || "Shop QR code"}</h2>
      <p>Scan in GetNearShop to join this shop.</p>
      <QRCodeSVG value={value} size={220} level="M" marginSize={4} />
      <p>Shop ID {id}</p>
    </div>
  </dialog>;
}

function ShopProfile({ shop, now, openQR, qrButton }) {
  const opening = reopening(shop, now);
  const address = [shop.address, shop.city, shop.state, shop.pincode].map(textValue).filter(Boolean).join(", ");
  const phone = textValue(shop.mobile).replace(/[\s().-]/g, "");
  const hours = [clock(shop.openingTime), clock(shop.closingTime)];
  const delivery = asFlag(shop.providesDelivery);
  const distance = numeric(shop.deliveryRange);
  return <header className="nsp-profile">
    <div className="nsp-profile-head">
      <span className="nsp-avatar"><SafeImage src={shop.logoUrl || shop.logo_url} fallback={<FaStore aria-hidden="true" />} /></span>
      <div className="nsp-identity">
        {shop.categoryName && <span className="nsp-category">{shop.categoryName}</span>}
        <h1>{shop.shopName || "Local shop"}</h1>
        <ShopStatus shop={shop} />
      </div>
      <div className="nsp-contact">
        {/^[+]?\d{7,15}$/.test(phone) && <a className="nsp-button" href={`tel:${phone}`}><FaPhoneAlt aria-hidden="true" />Call shop</a>}
        <button type="button" className="nsp-button" ref={qrButton} onClick={openQR}><FaQrcode aria-hidden="true" />Shop QR</button>
      </div>
    </div>
    {opening && <p className="nsp-opening">{opening}</p>}
    <div className="nsp-profile-details">
      {hours.every(Boolean) && <span><FaClock />{hours.join(" – ")}</span>}
      {address && <span><FaMapMarkerAlt />{address}</span>}
      {delivery !== null && <span><FaTruck />{delivery ? `Home delivery${distance > 0 ? ` within ${distance} km` : ""}` : "Shop pickup"}</span>}
    </div>
    {shop.description && <p className="nsp-shop-description">{shop.description}</p>}
  </header>;
}

function readQuantities(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid cart");
  const cart = new Map();
  for (const [id, value] of Object.entries(data)) {
    const qty = numeric(value);
    if (!Number.isSafeInteger(qty) || qty < 0) throw new Error("Invalid quantity");
    if (qty) cart.set(id, qty);
  }
  return cart;
}

function useShopCart(shopId) {
  const [quantities, setQuantities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const reading = useRef(null);
  const writing = useRef(false);
  const live = useRef(false);

  const read = useCallback(async () => {
    reading.current?.abort();
    const controller = new AbortController();
    reading.current = controller;
    setLoading(true);
    setError("");
    try {
      const { data } = await get("/api/customer/getCartQuantities", { shopId }, controller.signal);
      if (!controller.signal.aborted) setQuantities(readQuantities(data));
    } catch {
      if (!controller.signal.aborted) setError("Couldn’t verify your cart quantities. Retry to update them.");
    } finally {
      if (!controller.signal.aborted) {
        reading.current = null;
        setLoading(false);
      }
    }
  }, [shopId]);

  useEffect(() => {
    live.current = true;
    read();
    return () => { live.current = false; reading.current?.abort(); };
  }, [read]);

  async function change(product, task) {
    if (writing.current || reading.current || loading || error || !quantities) return;
    const productId = CATALOG.id(product);
    if (product.shopId != null && String(product.shopId) !== String(shopId)) return;
    const qty = quantities.get(String(productId)) || 0;
    const price = numeric(product.price);
    const { stock, available } = stockInfo(product);
    if (price === null || price < 0 || (task === "delete" && qty < 1)) return;
    if (task === "add" && (!available || (stock !== null && qty >= stock))) return;
    const params = { shopId, productId, productPrice: price, cartTask: task };
    writing.current = true;
    setBusyId(String(productId));
    setNotice("");
    let cleared = false;
    try {
      const path = "/api/customer/addOrDeleteToCart";
      const result = await post(path, params);
      if (result.data === "clearCart" && live.current) {
        if (task !== "add") throw new Error("Cart belongs to another shop");
        if (!window.confirm("Your cart contains items from another shop. Clear it and add this product?")) return;
        await post("/api/customer/deleteCartItems", { shopId });
        cleared = true;
        if ((await post(path, params)).data === "clearCart") throw new Error("Shop mismatch");
      }
    } catch {
      if (live.current) setNotice(cleared
        ? "Your previous cart was cleared. Check My cart to confirm whether this item was added."
        : "Couldn’t confirm the change. Check your cart before trying again.");
    } finally {
      if (live.current) await read();
      writing.current = false;
      if (live.current) setBusyId(null);
    }
  }
  return { quantities, loading, busyId, writing, error, notice, change, read };
}

function ProductCard({ product, cart, shopId, openCart }) {
  const id = String(CATALOG.id(product));
  const name = textValue(product.name) || "Unnamed product";
  const category = textValue(product.shopSubcategoryName || product.subcategoryName);
  const weight = textValue(product.weight);
  const unit = textValue(product.unit);
  const pack = weight && unit && /^\d+(?:[.,]\d+)?$/.test(weight) ? `${weight} ${unit}` : weight || unit;
  const price = numeric(product.price);
  const priced = price !== null && price >= 0;
  const qty = cart.quantities?.get(id) || 0;
  const { available, stock } = stockInfo(product);
  const inShop = product.shopId == null || String(product.shopId) === String(shopId);
  const sellable = available && inShop;
  const locked = cart.loading || !!cart.error || cart.busyId !== null;
  const atLimit = stock !== null && qty >= stock;
  const stockLabel = !sellable ? (stock === 0 ? "Out of stock" : "Unavailable")
    : stock !== null && stock <= 5 ? `Only ${stock} left` : "";
  const updating = cart.busyId === id;
  const ready = cart.quantities !== null;

  return <article className="nsp-product" aria-label={name}>
    <div className="nsp-product-media">
      <SafeImage src={product.imageLink} fallback={<FaBoxOpen className="nsp-placeholder" aria-hidden="true" />} />
      {stockLabel && <span className={`nsp-stock ${sellable ? "is-low" : ""}`}>{stockLabel}</span>}
      <div className="nsp-product-action" aria-busy={updating}>
        {qty > 0 && (!priced || !inShop) ? <button type="button" className="nsp-cart-link" onClick={openCart} disabled={cart.busyId !== null}
          aria-label={`View ${qty} of ${name} in My cart`}>In cart · {qty}</button>
          : qty > 0 ? <div className="nsp-stepper" role="group" aria-label={`Quantity of ${name}`}>
          <button type="button" disabled={locked} aria-label={`Remove one ${name}`}
            onClick={() => cart.change(product, "delete")}><FaMinus aria-hidden="true" /></button>
          <span aria-live="polite">{qty}</span>
          <button type="button" disabled={locked || !sellable || atLimit}
            aria-label={`Add one ${name}`} title={atLimit ? "Stock limit reached" : undefined}
            onClick={() => cart.change(product, "add")}><FaPlus aria-hidden="true" /></button>
        </div> : sellable && priced ? <button type="button" className="nsp-add" disabled={locked || !ready}
          aria-label={`Add ${name} to cart`} onClick={() => cart.change(product, "add")}>
          {updating || (!ready && cart.loading) ? "…" : <><FaPlus aria-hidden="true" /> Add</>}
        </button> : null}
      </div>
    </div>
    <div className="nsp-product-body">
      {category && <span className="nsp-category">{category.replace(/_/g, " ")}</span>}
      <h3>{name}</h3>
      {/* {pack && <p className="nsp-pack">{pack}</p>} */}
      {product.description && <p className="nsp-description" title={product.description}>{product.description}</p>}
      <div className={`nsp-price ${priced ? "" : "is-missing"}`}>{priced ? (Number.isInteger(price) ? inr : inrWithPaise).format(price) : "Price unavailable"}</div>
    </div>
  </article>;
}

function ShopCatalog({ shop, now, onBack }) {
  const navigate = useNavigate();
  const id = SHOP_LIST.id(shop);
  const [qr, setQR] = useState(false);
  const qrButton = useRef(null);
  const openCart = () => navigate("/customer/cart");
  const closeQR = () => {
    setQR(false);
    requestAnimationFrame(() => qrButton.current?.focus());
  };
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [refresh, setRefresh] = useState(0);
  const search = useDebounced(query.trim());
  const pending = query.trim() !== search;
  const params = useMemo(() => pending ? null : { shopId: id, category, search }, [id, category, search, pending]);
  const list = usePagedList(CATALOG, params, refresh);
  const shopParams = useMemo(() => ({ shopId: id }), [id]);
  const categories = useCategories("/api/customer/getSelectedShopSubCategories", shopParams, refresh);
  const cart = useShopCart(id);
  const busy = cart.busyId !== null;
  const back = () => {
    if (qr) closeQR();
    else if (!cart.writing.current) onBack();
  };
  useBackButton(true, back);

  const total = cart.quantities && [...cart.quantities.values()].reduce((a, b) => a + b, 0);
  function reload() {
    if (cart.writing.current) return;
    setRefresh(n => n + 1);
    cart.read();
  }
  return <>
    <nav className="nsp-nav" aria-label="Shop navigation">
      <button type="button" className="nsp-back" onClick={back} disabled={busy}><FaArrowLeft aria-hidden="true" />Explore shops</button>
      <button type="button" className="nsp-button nsp-primary" disabled={busy} onClick={openCart}>
        <FaShoppingCart aria-hidden="true" /> My cart {total > 0 && <span className="nsp-count">{total}</span>}
      </button>
    </nav>
    <ShopProfile shop={shop} now={now} openQR={() => setQR(true)} qrButton={qrButton} />
    {qr && <ShopQR shop={shop} close={closeQR} />}
    <section aria-labelledby="nsp-catalog-title">
      <div className="nsp-heading-row">
        <h2 id="nsp-catalog-title">Products</h2>
        <button type="button" className="nsp-icon-button" onClick={reload} disabled={busy || list.loading || cart.loading}
          aria-label="Refresh catalog and cart" title="Refresh catalog and cart"><FaSyncAlt aria-hidden="true" /></button>
      </div>
      <div className="nsp-catalog-filters">
        <SearchField label="Search products" value={query} onChange={setQuery} />
        <CategorySelect label="Product category" options={categories.options} value={category} onChange={setCategory} />
      </div>
      <Notice message={categories.failed && "Couldn’t load product categories."} retry={categories.retry} />
      <Notice message={cart.error} retry={cart.read} /><Notice message={cart.notice} />
      {!!list.items.length && <div className="nsp-product-grid">
        {list.items.map(product => <ProductCard key={CATALOG.id(product)} product={product} cart={cart} shopId={id} openCart={openCart} />)}
      </div>}
      {pending ? <p className="nsp-feedback" role="status">Searching products…</p> : <MoreResults list={list} label="products" />}
      {!pending && !list.loading && !list.error && !list.more && !list.items.length &&
        <Empty title="No products found" hint={query || category !== ALL ? "Try another search or category." : "This shop hasn’t listed any products yet."} />}
    </section>
  </>;
}

export default function NearShopSearchPage() {
  const [prefs] = useState(readPreferences);
  const [query, setQuery] = useState(typeof prefs.shopSearch === "string" ? prefs.shopSearch : "");
  const [category, setCategory] = useState(typeof prefs.shopCategory === "string" ? prefs.shopCategory : ALL);
  const [range, setRange] = useState(DISTANCES.includes(prefs.range) ? prefs.range : 1);
  const [linked, setLinked] = useState(typeof prefs.searchLinkedShop === "boolean" ? prefs.searchLinkedShop : true);
  const [selected, setSelected] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [mapError, setMapError] = useState("");
  const [now, setNow] = useState(Date.now);
  const returnTo = useRef(null);
  const location = useLocation();
  const search = useDebounced(query.trim());
  const pending = search !== query.trim();
  const params = useMemo(() => location.point && !pending ? {
    shopSearch: search, shopCategory: category === ALL ? "" : category, shopDistanceRange: range,
    userLatitude: location.point.lat, userLongitude: location.point.lng, searchLinkedShop: linked,
  } : null, [location.point, pending, search, category, range, linked]);
  const list = usePagedList(SHOP_LIST, params, refresh);
  const categories = useCategories("/api/shop/getAllShopCategories", NO_PARAMS, refresh);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ shopSearch: query, shopCategory: category, range, searchLinkedShop: linked }));
    } catch { /* Browsing still works when storage is disabled. */ }
  }, [query, category, range, linked]);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  useEffect(() => {
    if (selected) {
      window.scrollTo(0, 0);
    } else if (returnTo.current) {
      const { id, y } = returnTo.current;
      returnTo.current = null;
      document.getElementById("nsp-shop-" + id)?.querySelector("button")?.focus({ preventScroll: true });
      window.scrollTo(0, y);
    }
  }, [selected]);
  function select(shop) {
    returnTo.current = { id: SHOP_LIST.id(shop), y: window.scrollY };
    setMapError("");
    setSelected(shop);
  }

  return <main className="nearshop-page">
    {selected ? <ShopCatalog key={SHOP_LIST.id(selected)} shop={selected} now={now} onBack={() => setSelected(null)} /> : <>
      <header className="nsp-heading-row">
        <h1>Local shops</h1>
        <button type="button" className="nsp-button" disabled={location.loading || list.loading}
          onClick={() => { setRefresh(n => n + 1); if (!location.point) location.retry(); }}>
          <FaSyncAlt aria-hidden="true" /> Reload
        </button>
      </header>
      <div role="group" aria-label="Shop search mode" className="nsp-tabs">
        <button type="button" aria-pressed={linked} onClick={() => setLinked(true)}>My connections</button>
        <button type="button" aria-pressed={!linked} onClick={() => setLinked(false)}>Explore shops</button>
      </div>
      <div className="nsp-shop-filters">
        <SearchField label={linked ? "Search connected shops" : "Search nearby shops"} value={query} onChange={setQuery} />
        <CategorySelect label="Shop category" options={categories.options} value={category} onChange={setCategory} />
        <select aria-label="Distance" value={range} onChange={e => setRange(Number(e.target.value))}>
          {DISTANCES.map(d => <option key={d} value={d}>Within {d} km</option>)}
        </select>
      </div>
      <Notice message={location.error} retry={location.retry} />
      <Notice message={categories.failed && "Couldn’t load shop categories."} retry={categories.retry} />
      <Notice message={mapError} />
      <section aria-label="Shop results">
        {location.loading || pending ? <p className="nsp-feedback" role="status">{location.loading ? "Getting your location…" : "Searching shops…"}</p>
          : location.point && <>
            {!!list.items.length && <>
              <p className="nsp-result-count">{list.items.length} {list.items.length === 1 ? "shop" : "shops"} loaded</p>
              <div className="nsp-store-grid">{list.items.map(shop =>
                <div key={SHOP_LIST.id(shop)} id={"nsp-shop-" + SHOP_LIST.id(shop)}>
                  <ShopCard shop={shop} location={location.point} now={now} onSelect={select} onError={setMapError} />
                </div>)}</div>
            </>}
            <MoreResults list={list} label="shops" />
            {!list.loading && !list.error && !list.more && !list.items.length &&
              <Empty title={linked ? "No connected shops found" : "No shops found"} hint="Try another search, category or distance." />}
          </>}
      </section>
    </>}
  </main>;
}
