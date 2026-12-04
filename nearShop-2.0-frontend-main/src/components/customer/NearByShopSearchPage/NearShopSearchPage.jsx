import { useEffect, useState, useRef, useCallback } from "react";
import { FaStar, FaStore, FaSearch, FaShoppingCart, FaSyncAlt, FaArrowLeft } from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { LINKS } from "../../../constants/LinksUtility";
import "./NearShopSearchPage.css";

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
  const [prefs] = useState(readPreferences);
  const [shopSearch, setShopSearch] = useState(typeof prefs.shopSearch === "string" ? prefs.shopSearch : "");
  const [shopCategory, setShopCategory] = useState(typeof prefs.shopCategory === "string" ? prefs.shopCategory : "All");
  const [range, setRange] = useState(DISTANCES.includes(prefs.range) ? prefs.range : 500);
  const [shopPage, setShopPage] = useState(0);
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
  const cartLock = useRef(false);
  const cartRequest = useRef(null);
  const productSession = useRef(null);
  const shopId = selected?.id;
  const shopQuery = useDebounced(shopSearch.trim());
  const query = useDebounced(productQuery.trim());
  const shopPending = shopSearch.trim() !== shopQuery;
  const productPending = productQuery.trim() !== query;
  const reload = () => setRefresh(v => v + 1);

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ shopSearch, shopCategory, range })); } catch { /* Storage may be unavailable. */ }
  }, [shopSearch, shopCategory, range]);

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

  useEffect(() => {
    if (shopId != null || locating || !location || shopPending) return;
    const controller = new AbortController();
    setShopLoading(true); setShopError(""); setMoreShops(false); setShops([]);
    get("/api/customer/getShopData", { shopSearch: shopQuery, shopCategory: shopCategory === "All" ? "" : shopCategory, shopDistanceRange: range, shopPage, shopSize: SIZE, userLatitude: location.lat, userLongitude: location.lng }, controller.signal)
      .then(r => { if (controller.signal.aborted) return; const { list, more } = unpack(r.data, "shopDTOList"); setShops(list.filter(s => s?.id != null)); setMoreShops(more); })
      .catch(e => { if (!cancelled(e)) setShopError("Unable to load shops. Please try again."); })
      .finally(() => { if (!controller.signal.aborted) setShopLoading(false); });
    return () => controller.abort();
  }, [shopId, locating, location, shopPending, shopQuery, shopCategory, range, shopPage, refresh]);

  useEffect(() => {
    setSubcategories([]); setSubError("");
    if (shopId == null) return;
    const controller = new AbortController();
    get("/api/customer/getSelectedShopSubCategories", { shopId }, controller.signal).then(r => { if (!controller.signal.aborted) setSubcategories(names(r.data)); }).catch(e => { if (!cancelled(e)) setSubError("Unable to load product categories."); });
    return () => controller.abort();
  }, [shopId, refresh]);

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

  const selectShop = (shop) => { if (cartLock.current) return; setSelected(shop); setProductQuery(""); setProductCategory("All"); setProducts([]); setCart({}); };
  const back = () => { if (!cartLock.current) setSelected(null); };
  const loadingShops = locating || shopPending || (!!location && shopLoading);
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
        <div className="shop-search-input-wrap"><FaSearch aria-hidden="true" /><input type="search" aria-label="Search shops" className="shop-search-input" placeholder="Search shops by name..." value={shopSearch} onChange={e => { setShopSearch(e.target.value); setShopPage(0); }} /></div>
        <select className="shop-filter-select" aria-label="Shop category" value={shopCategory} onChange={e => { setShopCategory(e.target.value); setShopPage(0); }}><option value="All">All categories</option>{[...new Set([...categories, ...(shopCategory !== "All" ? [shopCategory] : [])])].filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select>
        <select className="shop-filter-select" aria-label="Distance" value={range} onChange={e => { setRange(Number(e.target.value)); setShopPage(0); }}>{DISTANCES.map(d => <option key={d} value={d}>Within {d} km</option>)}</select>
      </section>
      <section className="shops-section" aria-busy={loadingShops}>
        <div className="section-heading"><p>Choose a shop to explore its products.</p><span className="result-count">{loadingShops ? "Loading…" : `${shops.length} on this page`}</span></div>
        <ErrorNotice message={shopError} retry={reload} />
        {loadingShops ? <p className="products-loading" role="status">{locating ? "Getting your location…" : "Loading shops…"}</p> : location && !shopError && shops.length === 0 ? <div className="nearshop-empty"><FaStore /><h3>No shops found</h3><p>Try another search, distance or previous page.</p></div> : null}
        {location && !loadingShops && !shopError && <div className="shop-card-grid">{shops.map(shop => { const distance = distanceKm(location, shop); return <article key={shop.id} className="shop-card-near-shop"><button type="button" className="shop-card-select" onClick={() => selectShop(shop)}><span className="shop-avatar"><SafeImage src={shop.logoUrl || shop.logo_url} alt="" fallback={<FaStore aria-hidden="true" />} /></span><span className="shop-main"><span className="shop-title-row"><span className="shop-name">{shop.shopName || "Unnamed shop"}</span><span className={`shop-status ${active(shop) ? "open" : "closed"}`}>{active(shop) ? "Open" : "Closed"}</span></span><span className="category">{shop.categoryName || "Local store"}</span><span className="shop-meta"><span className="rating"><FaStar aria-hidden="true" />{shop.rating ?? "New"}</span>{distance !== null && <span className="distance">{distance} km away</span>}</span></span></button></article>; })}</div>}
        {location && <nav className="shop-pagination" aria-label="Shop pages"><button type="button" disabled={shopPage === 0 || loadingShops} onClick={() => setShopPage(p => Math.max(0, p - 1))}>Previous</button><span>Page {shopPage + 1}</span><button type="button" disabled={!moreShops || loadingShops || !!shopError} onClick={() => setShopPage(p => p + 1)}>Next</button></nav>}
      </section>
    </> : <section className="product-container" aria-label="Shop products">
      <div className="section-heading product-section-heading"><div className="selected-shop-heading"><span className="shop-avatar"><SafeImage src={selected.logoUrl || selected.logo_url} alt="" fallback={<FaStore aria-hidden="true" />} /></span><div><span className="nearshop-eyebrow">SHOP THE COLLECTION</span><h2>{selected.shopName}</h2><p>Find your favourites and add them to your cart.</p></div></div><div className="shop-heading-actions"><button type="button" className="cart-summary-button secondary" onClick={back} disabled={cartBusy}><FaArrowLeft /> Explore shops</button><button type="button" className="cart-summary-button" onClick={() => navigate("/customer/cart")} disabled={cartBusy}><FaShoppingCart /> My Cart{count > 0 ? ` (${count})` : ""}</button></div></div>
      <ErrorNotice message={subError} retry={reload} /><ErrorNotice message={cartError} retry={() => setCartRefresh(v => v + 1)} />
      <div className="product-toolbar"><div className="product-search-wrap"><FaSearch aria-hidden="true" /><input type="search" aria-label="Search products" placeholder="Search products..." value={productQuery} onChange={e => setProductQuery(e.target.value)} /></div><select className="product-category-select" aria-label="Product category" value={productCategory} onChange={e => setProductCategory(e.target.value)}><option value="All">All product categories</option>{[...new Set([...subcategories, ...(productCategory !== "All" ? [productCategory] : [])])].filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></div>
      <ErrorNotice message={productError} retry={() => productSession.current ? loadProducts(productSession.current) : setProductRefresh(v => v + 1)} />
      {!productPending && <div className="product-card-container">{products.map(product => { const id = idOf(product); const qty = Math.max(0, Number(cart[id]) || 0); const disabled = cartBusy || cartLoading || !!cartError; const canAdd = validNumber(product.price) && Number(product.price) >= 0; return <article className="product-card" key={id}><div className="product-image-wrap"><SafeImage src={product.imageLink} alt={product.name || "Product"} className="product-image" fallback={<FaShoppingCart className="product-placeholder" aria-label="No product image" />} /></div><div className="product-info"><h3>{product.name || "Unnamed product"}</h3>{product.description && <p className="product-description">{product.description}</p>}<p className="product-price">{money(product.price)}</p></div><div className="cart-controls">{qty > 0 ? <><button type="button" disabled={disabled || !canAdd} aria-label={`Remove one ${product.name}`} onClick={() => updateCart(product, "delete")}>−</button><span aria-live="polite">{qty}</span><button type="button" disabled={disabled || !canAdd} aria-label={`Add one ${product.name}`} onClick={() => updateCart(product, "add")}>+</button></> : <button type="button" className="add-to-cart-btn" disabled={disabled || !canAdd} onClick={() => updateCart(product, "add")}>Add to cart</button>}</div></article>; })}</div>}
      {(productsLoading || productPending) && <p role="status" className="products-loading">Loading products…</p>}
      {!productsLoading && !productPending && !productError && products.length === 0 && <div className="nearshop-empty product-empty"><FaSearch /><h3>No products found</h3><p>Try another search or category.</p></div>}
      {hasMore && !productPending && !productError && <div ref={sentinel} className="product-sentinel"><button type="button" className="cart-summary-button secondary" disabled={productsLoading} onClick={() => loadProducts(productSession.current)}>Load more products</button></div>}
      {!hasMore && !productsLoading && !productPending && !productError && products.length > 0 && <p className="products-end">You have reached the end of the products.</p>}
    </section>}
  </main>;
}
