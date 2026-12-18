import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { FaSyncAlt } from "react-icons/fa";
import "./MyOrders.css";
import { LINKS } from "../../../constants/LinksUtility";

const PAGE_SIZE = 5;

const statusLabels = {
  PLACED: "Placed", CONFIRMED: "Confirmed", PROCESSING: "Processing",
  READY_FOR_PICKUP: "Ready for pickup", OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered", CANCELLED: "Cancelled",
};
const activeStatuses = ["PLACED", "CONFIRMED", "PROCESSING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"];
const getStatusText = status => statusLabels[status] || status || "Unknown";
function getStatusClass(status) {
  if (activeStatuses.includes(status)) return "active";
  if (status === "DELIVERED") return "delivered";
  return status === "CANCELLED" ? "cancelled" : "";
}

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
function numeric(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function formatPrice(value) {
  const n = numeric(value);
  return n === null ? "—" : currency.format(n);
}
function itemTotal(item) {
  const total = numeric(item.itemTotal);
  const price = numeric(item.price);
  const quantity = numeric(item.quantity);
  return total ?? (price !== null && quantity !== null ? price * quantity : null);
}
function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" :
    date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function OrderImage({ src, alt }) {
  const [failed, setFailed] = useState(null);
  if (typeof src !== "string" || !src.trim() || failed === src) return null;
  return <img src={src} alt={alt} className="order-shop-image" loading="lazy"
    onError={() => setFailed(src)} />;
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const sentinelRef = useRef(null);
  const nextPageRef = useRef(0);
  const requestRef = useRef(null);
  const busyRef = useRef(false);
  const moreRef = useRef(false);
  const seenIds = useRef(new Set());
  const [manualOnly, setManualOnly] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchOrders = useCallback(async (reset = false, refresh = false) => {
    if (!reset && (busyRef.current || !moreRef.current)) return;
    if (reset) requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    busyRef.current = true;
    const page = reset ? 0 : nextPageRef.current;
    setError("");
    if (reset) {
      nextPageRef.current = 0;
      moreRef.current = false;
      setHasMore(false);
      setLoadingMore(false);
      setRefreshing(refresh);
      setLoading(!refresh);
      if (!refresh) setOrders([]);
    } else {
      setLoadingMore(true);
    }
    try {
      const { data } = await axios.get(
        `${LINKS.API_BASE_URL}/api/customer/my-orders`,
        {
          withCredentials: true,
          signal: controller.signal,
          params: { page, size: PAGE_SIZE, status: activeTab,
            search: debouncedSearch, sort },
        }
      );
      if (controller.signal.aborted || requestRef.current !== controller) return;
      if (!Array.isArray(data?.content) || typeof data.last !== "boolean") {
        throw new Error("Invalid pagination response");
      }
      if (data.content.some(order => !order || order.orderId == null)) {
        throw new Error("Order response contains a missing order ID");
      }
      if (reset) seenIds.current.clear();
      const before = seenIds.current.size;
      data.content.forEach(order => seenIds.current.add(String(order.orderId)));
      setManualOnly(seenIds.current.size === before);
      setOrders(previous => Array.from(new Map(
        (reset ? data.content : [...previous, ...data.content])
          .map(order => [String(order.orderId), order])
      ).values()));
      nextPageRef.current = page + 1;
      moreRef.current = !data.last && data.content.length > 0;
      setHasMore(moreRef.current);
    } catch (err) {
      if (controller.signal.aborted || requestRef.current !== controller) return;
      console.error("Failed to fetch orders:", err);
      setError(err.response?.status === 401
        ? "Please log in to view your orders."
        : "Unable to load orders. Please try again.");
    } finally {
      if (requestRef.current === controller && !controller.signal.aborted) {
        busyRef.current = false;
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, [activeTab, debouncedSearch, sort]);

  useEffect(() => {
    fetchOrders(true);
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
      busyRef.current = false;
    };
  }, [fetchOrders]);

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || manualOnly || loading || loadingMore || refreshing || !hasMore || error
        || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) fetchOrders();
    }, { rootMargin: "200px", threshold: 0 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [manualOnly, fetchOrders, loading, loadingMore, refreshing, hasMore, error, orders.length]);

  const handleRefresh = () => fetchOrders(true, true);
  const handleRetry = () => nextPageRef.current === 0
    ? fetchOrders(true, orders.length > 0) : fetchOrders();

  return (
    <div className="customer-orders-container">
      <div className="nearshop-orders-page">
        <div className="orders-page-header">
          <h2 className="page-title">My Orders</h2>
          <button type="button" className="orders-refresh-btn"
            onClick={handleRefresh} disabled={loading || refreshing}
            aria-label="Refresh orders">
            <FaSyncAlt className={refreshing ? "orders-spinning" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* FILTER BAR */}
        <div className="orders-toolbar">
          <div className="tabs">
            {["All", "Active", "Delivered", "Cancelled"].map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  className={
                    activeTab === tab ? "tab active" : "tab"
                  }
                  aria-pressed={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          <div className="filters">
            <input
              type="search"
              aria-label="Search orders or products"
              placeholder="Search orders or products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              aria-label="Sort orders"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>

          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="empty-orders">
            <div className="orders-spinner" aria-hidden="true" />
            <h3>Loading orders...</h3>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="empty-orders">
            <h3 role="alert">{error}</h3>

            <button
              type="button"
              className="btn primary"
              onClick={handleRetry}
            >
              Retry
            </button>
          </div>
        )}

        {/* ORDER LIST */}
        {!loading && (
          <div className="orders-list">
            {orders.length === 0 && !error && !refreshing && (
              <div className="empty-orders">
                <h3>
                  {activeTab === "All" && !debouncedSearch
                    ? "No orders yet"
                    : "No orders found"}
                </h3>

                <p>
                  {activeTab === "All" && !debouncedSearch
                    ? "Your orders will appear here after you place an order."
                    : "Try adjusting your search or filters."}
                </p>
              </div>
            )}

            {orders.map((order) => (
              <div className="order-card" key={order.orderId}>
                {/* ORDER HEADER */}
                <div className="order-top">

                  <div className="order-shop-info">

                    <OrderImage src={order.shopProfileImage} alt={order.shopName || "Shop"} />

                    <div className="order-shop-details">
                      <h4>
                        {order.shopName || `Shop #${order.shopId}`}
                      </h4>

                      <p>Shop ID: {order.shopId}</p>
                      <p>Order ID: {order.orderId}</p>

                      <p className="order-date">
                        {formatDate(order.orderDate)}
                      </p>
                    </div>

                  </div>

                  <span
                    className={`status-badge ${getStatusClass(
                      order.orderStatus
                    )}`}
                  >
                    {getStatusText(order.orderStatus)}
                  </span>

                </div>

                {/* ORDER ITEMS */}
                <div className="order-middle">
                  <div className="items">Ordered Items</div>
                  {(Array.isArray(order.items) ? order.items.filter(Boolean) : []).map((item, index) => (
                    <div
                      className="order-item"
                      key={
                        item.orderItemId ??
                        `${item.productId}-${index}`
                      }
                    >
                      <OrderImage src={item.productImageUrl} alt={item.productName || "Product"} />
                      <div className="item-copy">
                        <strong>{item.productName || "Product"}</strong>
                        <p>{formatPrice(item.price)} each · Qty {item.quantity ?? "—"}</p>
                        {item.description && <p>{item.description}</p>}
                      </div>
                      <strong className="item-amount">{formatPrice(itemTotal(item))}</strong>
                    </div>
                  ))}
                </div>

                {/* ORDER TOTALS */}
                <div className="order-bottom">
                  <div className="price">
                    <span>Total: </span>
                    {formatPrice(order.totalAmount)}
                  </div>

                  <details className="order-breakdown">
                    <summary>Order details</summary>
                    <dl>
                      <dt>Status</dt><dd>{getStatusText(order.orderStatus)}</dd>
                      <dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd>
                      <dt>Delivery fee</dt><dd>{formatPrice(order.deliveryFee)}</dd>
                      {numeric(order.discountAmount) !== null && <>
                        <dt>Discount</dt><dd>{formatPrice(order.discountAmount)}</dd>
                      </>}
                      {order.couponCode && <><dt>Coupon</dt><dd>{order.couponCode}</dd></>}
                    </dl>
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}
        {!loading && (
          <div className="orders-pagination" aria-live="polite">
            {loadingMore && <div className="orders-loading-more">
              <div className="orders-spinner" aria-hidden="true" /> Loading more orders...
            </div>}
            {hasMore && !error && <div ref={sentinelRef} className="orders-scroll-sentinel" />}
            {hasMore && !loadingMore && !refreshing && !error && (
              <button type="button" className="btn secondary" onClick={() => fetchOrders()}>
                Load more orders
              </button>
            )}
            {!hasMore && !error && !refreshing && orders.length > 0 && (
              <p className="orders-end-message">All {orders.length} orders loaded</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
