import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { FaSyncAlt } from "react-icons/fa";
import "./MyOrders.css";
import { LINKS } from "../../../constants/LinksUtility";

const PAGE_SIZE = 10;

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
      setOrders(previous => Array.from(new Map(
        (reset ? data.content : [...previous, ...data.content])
          .map(order => [order.orderId, order])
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
    if (!element || loading || loadingMore || refreshing || !hasMore || error
        || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) fetchOrders();
    }, { rootMargin: "200px", threshold: 0 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fetchOrders, loading, loadingMore, refreshing, hasMore, error, orders.length]);

  const handleRefresh = () => fetchOrders(true, true);
  const handleRetry = () => nextPageRef.current === 0
    ? fetchOrders(true, orders.length > 0) : fetchOrders();

  // Display-friendly status
  const getStatusText = (status) => {
    const statusLabels = {
      PLACED: "Placed",
      CONFIRMED: "Confirmed",
      PROCESSING: "Processing",
      READY_FOR_PICKUP: "Your Order is Ready now!!",
      DELIVERED: "Delivered",
      CANCELLED: "Cancelled",
    };

    return statusLabels[status] || status || "Unknown";
  };

  const getStatusClass = (status) => {
    if (
      [
        "PLACED",
        "CONFIRMED",
        "PROCESSING",
        "READY_FOR_PICKUP",
      ].includes(status)
    ) {
      return "active";
    }

    if (status === "DELIVERED") return "delivered";
    if (status === "CANCELLED") return "cancelled";

    return "";
  };

  // Format money in Indian currency
  const formatPrice = (amount) => {
    const value = Number(amount ?? 0);

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
  };

  // Format API date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const activeStatuses = [
    "PLACED",
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_PICKUP",
  ];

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
            <h3>{error}</h3>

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
                {/* ORDER HEADER */}
                <div className="order-top">

                  <div className="order-shop-info">

                    <img
                      src={
                        order.shopProfileImage
                      }
                      alt={order.shopName || "Shop"}
                      className="order-shop-image"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "";
                      }}
                    />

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
                  {(order.items ?? []).map((item, index) => (
                    <div
                      className="order-item"
                      key={
                        item.orderItemId ??
                        `${item.productId}-${index}`
                      }
                    >
                      <div>
                        <strong>
                          {item.productName || "Product"}
                        </strong>

                        <span> × {item.quantity ?? 0}</span>

                        <p>
                          {formatPrice(item.price)} per item
                        </p>
                      </div>

                      <div>
                        {formatPrice(
                          item.itemTotal ??
                          Number(item.price ?? 0) *
                          Number(item.quantity ?? 0)
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* ORDER TOTALS */}
                <div className="order-bottom">
                  <div className="price">
                    <span>Total: </span>
                    {formatPrice(order.totalAmount)}
                  </div>

                  <div className="actions">
                    {activeStatuses.includes(order.orderStatus) && (
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() =>
                          alert(
                            `Order #${order.orderId}: ${getStatusText(
                              order.orderStatus
                            )}`
                          )
                        }
                      >
                        Track
                      </button>
                    )}

                    {order.orderStatus === "DELIVERED" && (
                      <>
                        <button
                          type="button"
                          className="btn secondary"
                          onClick={() =>
                            alert("Invoice feature is not implemented yet.")
                          }
                        >
                          Invoice
                        </button>

                        <button
                          type="button"
                          className="btn primary"
                          onClick={() =>
                            alert("Reorder feature is not implemented yet.")
                          }
                        >
                          Reorder
                        </button>
                      </>
                    )}

                    {order.orderStatus === "CANCELLED" && (
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() =>
                          alert(
                            `Order #${order.orderId} was cancelled.`
                          )
                        }
                      >
                        Details
                      </button>
                    )}
                  </div>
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
