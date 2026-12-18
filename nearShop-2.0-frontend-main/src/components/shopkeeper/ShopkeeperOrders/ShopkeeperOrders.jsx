import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";

import {
  FaSearch,
  FaCheck,
  FaTimes,
  FaEye,
  FaTruck,
  FaBoxOpen,
  FaSyncAlt,
} from "react-icons/fa";

import "./ShopkeeperOrders.css";
import { LINKS } from "../../../constants/LinksUtility";

const BASE_API = `${LINKS.API_BASE_URL}/api/shop`;
const API = `${BASE_API}/orders`;

const PAGE_SIZE = 2;

const STATUS_TABS = [
  "ALL",
  "PLACED",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_PICKUP",
  "DELIVERED",
  "CANCELLED",
];

const STATUS_LABELS = {
  ALL: "All",
  PLACED: "New",
  CONFIRMED: "Accepted",
  PROCESSING: "Preparing",
  READY_FOR_PICKUP: "Ready for pickup",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

// Date formatter
const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Currency formatter
const formatAmount = (amount) => {
  const value = Number(amount ?? 0);

  return `₹${(Number.isFinite(value) ? value : 0)
    .toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
};

const getItems = (order) =>
  Array.isArray(order?.items) ? order.items : [];

const getErrorMessage = (error, fallback) => {
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) {
    return data;
  }

  return data?.message || fallback;
};

// Customer initials
const getInitials = (name, userId) => {
  const value = String(name ?? "").trim();

  if (!value) {
    return String(userId ?? "C")
      .slice(0, 2)
      .toUpperCase();
  }

  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
};

// Remove duplicate orders
const mergeOrders = (previous, incoming) => {
  const uniqueOrders = new Map();

  [...previous, ...incoming].forEach((order) => {
    if (order?.orderId != null) {
      uniqueOrders.set(String(order.orderId), order);
    }
  });

  return Array.from(uniqueOrders.values());
};

// Customer profile image
function CustomerAvatar({
  imageUrl,
  name,
  userId,
  className = "",
}) {
  const [failedUrl, setFailedUrl] = useState(null);

  const showImage =
    typeof imageUrl === "string" &&
    imageUrl.trim().length > 0 &&
    failedUrl !== imageUrl;

  return (
    <div className={`customer-avatar ${className}`}>
      {showImage ? (
        <img
          src={imageUrl}
          alt={name || "Customer"}
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <span>{getInitials(name, userId)}</span>
      )}
    </div>
  );
}

// Reusable status badge
function OrderStatus({ status }) {
  const value = status || "UNKNOWN";

  return (
    <span
      className={`order-status status-${value.toLowerCase()}`}
    >
      {STATUS_LABELS[value] || value.replaceAll("_", " ")}
    </span>
  );
}

export default function ShopkeeperOrders() {
  const [orders, setOrders] = useState([]);

  const [activeTab, setActiveTab] = useState("ALL");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // Pagination states
  const [page, setPage] = useState(-1);
  const [hasMore, setHasMore] = useState(true);
  const [totalElements, setTotalElements] = useState(null);

  // Error states
  const [error, setError] = useState("");
  const [paginationError, setPaginationError] =
    useState("");
  const [success, setSuccess] = useState("");

  // References
  const sentinelRef = useRef(null);
  const controllerRef = useRef(null);
  const requestIdRef = useRef(0);

  const pageRef = useRef(-1);
  const hasMoreRef = useRef(true);
  const requestLoadingRef = useRef(false);
  const actionLockRef = useRef(false);

  const filtersRef = useRef({
    status: "ALL",
    search: "",
  });

  // ================================
  // DEBOUNCED SEARCH
  // ================================

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timeout);
  }, [search]);

  // ================================
  // FETCH ORDERS FROM BACKEND
  // ================================

  const fetchOrders = useCallback(
    async (pageNumber = 0, mode = "initial") => {
      const isFirstPage = pageNumber === 0;

      // Prevent duplicate pagination requests
      if (
        !isFirstPage &&
        (
          requestLoadingRef.current ||
          !hasMoreRef.current ||
          pageNumber !== pageRef.current + 1
        )
      ) {
        return;
      }

      // Cancel the previous request when resetting
      if (isFirstPage) {
        controllerRef.current?.abort();
      }

      const controller = new AbortController();

      controllerRef.current = controller;

      const requestId = ++requestIdRef.current;

      requestLoadingRef.current = true;

      const currentFilters = {
        ...filtersRef.current,
      };

      setError("");
      setPaginationError("");

      if (isFirstPage) {
        setLoading(mode !== "refresh");
        setRefreshing(mode === "refresh");
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const response = await axios.get(API, {
          withCredentials: true,
          signal: controller.signal,

          params: {
            page: pageNumber,
            size: PAGE_SIZE,
            status: currentFilters.status,
            search: currentFilters.search,
          },
        });

        // Ignore outdated responses
        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const data = response.data;

        // Supports Spring Boot Page / Slice,
        // custom DTO and plain array responses
        const incomingOrders = Array.isArray(data)
          ? data
          : data?.content ??
          data?.orders ??
          data?.orderDTOList;

        if (!Array.isArray(incomingOrders)) {
          throw new Error("Invalid order response.");
        }

        // Determine whether another page exists
        let nextPageAvailable;

        if (typeof data?.last === "boolean") {
          nextPageAvailable = !data.last;
        } else if (
          typeof data?.isLastPage === "boolean"
        ) {
          nextPageAvailable = !data.isLastPage;
        } else if (
          typeof data?.hasNext === "boolean"
        ) {
          nextPageAvailable = data.hasNext;
        } else if (
          typeof data?.totalPages === "number"
        ) {
          nextPageAvailable =
            pageNumber + 1 < data.totalPages;
        } else {
          nextPageAvailable =
            incomingOrders.length === PAGE_SIZE;
        }

        // Empty page must terminate pagination
        if (incomingOrders.length === 0) {
          nextPageAvailable = false;
        }

        setOrders((previous) =>
          mergeOrders(
            isFirstPage ? [] : previous,
            incomingOrders
          )
        );

        pageRef.current = pageNumber;
        hasMoreRef.current = nextPageAvailable;

        setPage(pageNumber);
        setHasMore(nextPageAvailable);

        setTotalElements(
          typeof data?.totalElements === "number"
            ? data.totalElements
            : null
        );

      } catch (err) {
        if (
          controller.signal.aborted ||
          axios.isCancel(err) ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const message = getErrorMessage(
          err,
          "Unable to load orders. Please try again."
        );

        if (isFirstPage) {
          setError(message);
          hasMoreRef.current = false;
          setHasMore(false);
        } else {
          setPaginationError(message);
        }

      } finally {
        // Older requests must not change loading states
        if (requestId === requestIdRef.current) {
          requestLoadingRef.current = false;

          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    []
  );

  // ================================
  // RESET PAGINATION
  // ================================

  const resetPagination = useCallback(() => {
    pageRef.current = -1;
    hasMoreRef.current = true;

    setPage(-1);
    setHasMore(true);
    setTotalElements(null);
    setPaginationError("");
  }, []);

  // ================================
  // STATUS / SEARCH CHANGED
  // ================================

  useEffect(() => {
    filtersRef.current = {
      status: activeTab,
      search: debouncedSearch,
    };

    resetPagination();

    setOrders([]);
    setSuccess("");

    fetchOrders(0, "initial");

    return () => {
      requestIdRef.current += 1;

      controllerRef.current?.abort();

      requestLoadingRef.current = false;
    };

  }, [
    activeTab,
    debouncedSearch,
    fetchOrders,
    resetPagination,
  ]);

  // ================================
  // REFRESH ORDERS
  // ================================

  const refreshOrders = useCallback(() => {
    resetPagination();

    return fetchOrders(0, "refresh");
  }, [fetchOrders, resetPagination]);

  // ================================
  // LOAD NEXT PAGE
  // ================================

  const loadNextPage = useCallback(() => {
    if (
      requestLoadingRef.current ||
      !hasMoreRef.current ||
      pageRef.current < 0
    ) {
      return;
    }

    fetchOrders(pageRef.current + 1, "more");
  }, [fetchOrders]);

  // ================================
  // INFINITE SCROLL
  // ================================

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (
      !sentinel ||
      loading ||
      refreshing ||
      loadingMore ||
      actionLoading ||
      paginationError ||
      !hasMore ||
      page < 0
    ) {
      return;
    }

    if (!("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadNextPage();
        }
      },
      {
        root: null,
        rootMargin: "250px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();

  }, [
    page,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    actionLoading,
    paginationError,
    loadNextPage,
  ]);

  // ================================
  // MODAL MANAGEMENT
  // ================================

  const isModalOpen = Boolean(selectedOrder);

  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedOrder(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [isModalOpen]);

  // ================================
  // ACCEPT / REJECT / UPDATE STATUS
  // ================================

  const performAction = async (
    order,
    action,
    status = null
  ) => {
    if (
      actionLockRef.current ||
      order?.orderId == null
    ) {
      return;
    }

    if (!["accept", "reject", "status"].includes(action)) {
      return;
    }

    if (
      action === "status" &&
      !STATUS_TABS.includes(status)
    ) {
      return;
    }

    const orderId = order.orderId;

    const actionKey =
      `${orderId}-${action}-${status ?? ""}`;

    actionLockRef.current = true;

    setActionLoading(actionKey);
    setError("");
    setSuccess("");

    try {
      let response;

      if (action === "accept") {
        response = await axios.post(
          `${BASE_API}/${orderId}/accept`,
          {},
          { withCredentials: true }
        );

      } else if (action === "reject") {
        response = await axios.post(
          `${BASE_API}/${orderId}/reject`,
          {},
          { withCredentials: true }
        );

      } else {
        response = await axios.post(
          `${BASE_API}/${orderId}/status`,
          {},
          {
            withCredentials: true,
            params: { status },
          }
        );
      }

      // Handle application-level failures, if returned
      if (
        response.data === false ||
        response.data?.success === false
      ) {
        throw new Error("Order update failed.");
      }

      const updatedStatus =
        action === "accept"
          ? "CONFIRMED"
          : action === "reject"
            ? "CANCELLED"
            : status;

      const updateOrder = (item) => ({
        ...item,
        orderStatus: updatedStatus,
      });

      // Cancel any running list fetch before updating
      requestIdRef.current += 1;
      controllerRef.current?.abort();

      requestLoadingRef.current = false;

      const currentStatus =
        filtersRef.current.status;

      setOrders((previous) =>
        previous
          .map((item) =>
            String(item.orderId) === String(orderId)
              ? updateOrder(item)
              : item
          )
          .filter(
            (item) =>
              currentStatus === "ALL" ||
              item.orderStatus === currentStatus
          )
      );

      // Update the currently opened modal
      setSelectedOrder((previous) => {
        if (
          previous &&
          String(previous.orderId) === String(orderId)
        ) {
          return updateOrder(previous);
        }

        return previous;
      });

      setSuccess(
        `Order #${orderId} updated successfully.`
      );

      // Reload page zero because the order may have
      // moved into another status category.
      await refreshOrders();

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          `Failed to update order #${orderId}.`
        )
      );

    } finally {
      actionLockRef.current = false;
      setActionLoading(null);
    }
  };

  // ================================
  // ORDER ACTION BUTTONS
  // ================================

  const renderActions = (order, inModal = false) => {
    const status = order.orderStatus;

    const disabled = Boolean(actionLoading);

    const isBusy = (action, nextStatus = "") =>
      actionLoading ===
      `${order.orderId}-${action}-${nextStatus}`;

    return (
      <div className="order-actions">

        {!inModal && (
          <button
            type="button"
            className="order-btn view"
            onClick={() => setSelectedOrder(order)}
          >
            <FaEye /> View
          </button>
        )}

        {status === "PLACED" && (
          <>
            <button
              type="button"
              className="order-btn accept"
              disabled={disabled}
              onClick={() =>
                performAction(order, "accept")
              }
            >
              <FaCheck />

              {isBusy("accept")
                ? "Accepting..."
                : "Accept"}
            </button>

            <button
              type="button"
              className="order-btn reject"
              disabled={disabled}
              onClick={() =>
                performAction(order, "reject")
              }
            >
              <FaTimes />

              {isBusy("reject")
                ? "Rejecting..."
                : "Reject"}
            </button>
          </>
        )}

        {status === "CONFIRMED" && (
          <button
            type="button"
            className="order-btn prepare"
            disabled={disabled}
            onClick={() =>
              performAction(
                order,
                "status",
                "PROCESSING"
              )
            }
          >
            <FaBoxOpen />

            {isBusy("status", "PROCESSING")
              ? "Updating..."
              : "Start preparing"}
          </button>
        )}

        {status === "PROCESSING" && (
          <>
            <button
              type="button"
              className="order-btn delivery"
              disabled={disabled}
              onClick={() =>
                performAction(
                  order,
                  "status",
                  "READY_FOR_PICKUP"
                )
              }
            >
              <FaBoxOpen />

              {isBusy("status", "READY_FOR_PICKUP")
                ? "Updating..."
                : "Ready for pickup"}
            </button>

            <button
              type="button"
              className="order-btn complete"
              disabled={disabled}
              onClick={() =>
                performAction(
                  order,
                  "status",
                  "DELIVERED"
                )
              }
            >
              <FaTruck />

              {isBusy("status", "DELIVERED")
                ? "Updating..."
                : "Mark delivered"}
            </button>
          </>
        )}

        {status === "READY_FOR_PICKUP" && (
          <button
            type="button"
            className="order-btn complete"
            disabled={disabled}
            onClick={() =>
              performAction(
                order,
                "status",
                "DELIVERED"
              )
            }
          >
            <FaCheck />

            {isBusy("status", "DELIVERED")
              ? "Updating..."
              : "Complete order"}
          </button>
        )}

      </div>
    );
  };

  // ================================
  // JSX
  // ================================

  return (
    <main className="orders-page">

      {/* Page heading */}
      <div className="orders-heading">
        <div>
          <h2>Orders Management</h2>
          <p>Manage customer orders from your shop.</p>
        </div>

        <button
          type="button"
          className="refresh-orders"
          onClick={refreshOrders}
          disabled={
            loading ||
            refreshing ||
            Boolean(actionLoading)
          }
        >
          <FaSyncAlt
            className={refreshing ? "spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div
          className="orders-alert error-alert"
          role="alert"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          className="orders-alert success-alert"
          role="status"
        >
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* Search and status tabs */}
      <section className="orders-toolbar">

        <div className="orders-search">
          <FaSearch />

          <input
            type="search"
            placeholder="Search order ID, customer..."
            aria-label="Search orders"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          {search && (
            <button
              type="button"
              className="orders-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <FaTimes />
            </button>
          )}
        </div>

        <div className="status-tabs">
          {STATUS_TABS.map((tab) => (
            <button
              type="button"
              key={tab}
              className={
                activeTab === tab ? "active" : ""
              }
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
            >
              {STATUS_LABELS[tab]}
            </button>
          ))}
        </div>

      </section>

      {/* Order summary */}
      {!loading && (
        <div className="orders-summary">

          <span className="orders-current-status">
            {STATUS_LABELS[activeTab]} orders
          </span>

          <span>
            {totalElements !== null
              ? `Showing ${orders.length} of ${totalElements} orders`
              : `${orders.length} orders loaded`}
          </span>

        </div>
      )}

      {/* Initial loading state */}
      {loading ? (
        <div className="orders-state">
          <div className="orders-spinner" />

          <p>Loading your orders...</p>
        </div>

      ) : orders.length === 0 ? (

        <div className="orders-state empty-orders">
          <FaBoxOpen />

          <h3>
            {error
              ? "Unable to load orders"
              : "No orders found"}
          </h3>

          <p>
            {error
              ? "Please refresh and try again."
              : debouncedSearch
                ? "No orders match your search."
                : `No ${activeTab === "ALL"
                  ? ""
                  : STATUS_LABELS[activeTab].toLowerCase()
                } orders available.`}
          </p>

          <button
            type="button"
            className="refresh-orders"
            onClick={refreshOrders}
            disabled={refreshing}
          >
            <FaSyncAlt /> Refresh orders
          </button>
        </div>

      ) : (

        /* Order cards */
        <section className="orders-grid">

          {orders.map((order) => {
            const items = getItems(order);

            return (
              <article
                className="order-card"
                key={order.orderId}
              >

                {/* Card header */}
                <div className="order-card-head">
                  <div>
                    <span className="order-id-label">
                      Order ID
                    </span>

                    <h3>#{order.orderId}</h3>
                  </div>

                  <OrderStatus
                    status={order.orderStatus}
                  />
                </div>

                {/* Customer information */}
                <div className="order-customer-info">

                  <CustomerAvatar
                    imageUrl={order.profileImageUrl}
                    name={order.customerName}
                    userId={order.userId}
                  />

                  <div className="order-customer-text">
                    <span>Customer</span>

                    <strong>
                      {order.customerName ||
                        "Name not available"}
                    </strong>

                    <span>
                      Cust. ID: #{order.userId ?? "—"}
                    </span>

                    <span>Mob: {order.mobileNo ? (
                      <a
                        className="order-customer-phone"
                        href={`tel:${order.mobileNo}`}
                      >
                        {order.mobileNo}
                      </a>
                    ) : (
                      <span>Mobile not available</span>
                    )}</span>
                  </div>

                </div>

                {/* Order details */}
                <div className="order-card-details">

                  <p>
                    <span>Items</span>

                    <strong>
                      {order.totalItems ?? items.length}
                    </strong>
                  </p>

                  <p>
                    <span>Total amount</span>

                    <strong className="order-amount">
                      {formatAmount(order.totalAmount)}
                    </strong>
                  </p>

                  <p className="order-date-field">
                    <span>Ordered on</span>

                    <strong>
                      {formatDate(order.orderDate)}
                    </strong>
                  </p>

                </div>

                {/* Product preview */}
                <div className="order-item-preview">
                  <span className="order-products-heading">
                    Products ({items.length})
                  </span>

                  {items.length > 0 ? (
                    <div className="order-product-list">
                      {items.map((item, index) => (
                        <div
                          className="order-product-row"
                          key={item.id ?? index}
                        >
                          <img
                            className="order-product-image"
                            src={
                              item.productImageUrl ||
                              item.productImage ||
                              "/placeholder-product.png"
                            }
                            alt={item.productName || "Product"}
                            loading="lazy"
                            onError={(e) => {
                              const img = e.currentTarget;

                              if (!img.dataset.fallback) {
                                img.dataset.fallback = "true";
                                img.src = "/placeholder-product.png";
                              }
                            }}
                          />

                          <div className="order-product-details">
                            <h4>{item.productName || "Product"}</h4>

                            <p>Quantity: {item.quantity ?? 1}</p>
                          </div>

                          <span className="order-product-quantity">
                            × {item.quantity ?? 1}
                          </span>
                          <div className="order-product-details"><span className="desc-product">Description:- </span>
                            {typeof item.description === "string" && item.description.trim() && (
                              <p className="order-product-description">
                                {item.description.trim()}
                              </p>
                            )}
                          </div>
                        </div>

                      ))}
                    </div>
                  ) : (
                    <p className="order-products-empty">
                      No item details available
                    </p>
                  )}
                </div>

                {renderActions(order)}

              </article>
            );
          })}

        </section>
      )}

      {/* Pagination sentinel */}
      <div
        ref={sentinelRef}
        className="orders-scroll-sentinel"
        aria-hidden="true"
      />

      {/* Pagination loader */}
      {loadingMore && (
        <div
          className="orders-pagination-loader"
          role="status"
        >
          <div className="orders-spinner" />

          <span>Loading more orders...</span>
        </div>
      )}

      {/* Pagination retry */}
      {paginationError && (
        <div className="orders-pagination-error">

          <p>{paginationError}</p>

          <button
            type="button"
            className="refresh-orders"
            onClick={loadNextPage}
          >
            <FaSyncAlt /> Retry
          </button>

        </div>
      )}

      {/* Manual pagination fallback */}
      {!loading &&
        !refreshing &&
        !loadingMore &&
        !paginationError &&
        hasMore &&
        page >= 0 &&
        orders.length > 0 && (
          <div className="orders-load-more">

            <button
              type="button"
              className="refresh-orders"
              disabled={Boolean(actionLoading)}
              onClick={loadNextPage}
            >
              Load more orders
            </button>

          </div>
        )}

      {/* End of pagination */}
      {!loading &&
        !refreshing &&
        !hasMore &&
        !error &&
        orders.length > 0 && (
          <div className="orders-end-message">
            <FaCheck />
            All orders loaded
          </div>
        )}

      {/* Order details modal */}
      {selectedOrder && (
        <div
          className="order-modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <section
            className="order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-modal-title"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* Modal heading */}
            <div className="order-modal-header">

              <div>
                <span>Order details</span>

                <h3 id="order-modal-title">
                  Order #{selectedOrder.orderId}
                </h3>
              </div>

              <button
                type="button"
                className="modal-close"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
              >
                <FaTimes />
              </button>

            </div>

            {/* Status */}
            <div className="modal-status-row">

              <span>Status</span>

              <OrderStatus
                status={selectedOrder.orderStatus}
              />

            </div>

            {/* Modal messages */}
            {error && (
              <div className="orders-alert error-alert">
                {error}
              </div>
            )}

            {/* Customer details */}
            <div className="modal-info-grid">

              <div className="modal-customer-info">

                <CustomerAvatar
                  imageUrl={selectedOrder.profileImageUrl}
                  name={selectedOrder.customerName}
                  userId={selectedOrder.userId}
                  className="modal-customer-avatar"
                />

                <div>
                  <span>Customer</span>

                  <strong>
                    {selectedOrder.customerName ||
                      `Customer #${selectedOrder.userId ?? "—"}`}
                  </strong>

                  <span>
                    ID: #{selectedOrder.userId ?? "—"}
                  </span>
                </div>

              </div>

              <div>
                <span>Mobile number</span>

                <strong>
                  {selectedOrder.mobileNo || "—"}
                </strong>
              </div>

              <div>
                <span>Shop ID</span>

                <strong>
                  {selectedOrder.shopId ?? "—"}
                </strong>
              </div>

              <div>
                <span>Order date</span>

                <strong>
                  {formatDate(selectedOrder.orderDate)}
                </strong>
              </div>

              <div>
                <span>Total items</span>

                <strong>
                  {selectedOrder.totalItems ??
                    getItems(selectedOrder).length}
                </strong>
              </div>

            </div>

            {/* Products */}
            <h4 className="modal-section-title">
              Ordered products
            </h4>

            <div className="modal-items">

              {getItems(selectedOrder).map(
                (item, index) => (
                  <div
                    className="modal-item"
                    key={
                      item.orderItemId ??
                      `${item.productId ?? "item"}-${index}`
                    }
                  >

                    <div>
                      <strong>
                        {item.productName || "Product"}
                      </strong>

                      <span>
                        {formatAmount(item.price)}
                        {" × "}
                        {item.quantity ?? 0}
                      </span>
                    </div>

                    <strong>
                      {formatAmount(
                        item.itemTotal ??
                        Number(item.price ?? 0) *
                        Number(item.quantity ?? 0)
                      )}
                    </strong>

                  </div>
                )
              )}

              {getItems(selectedOrder).length === 0 && (
                <p className="modal-empty">
                  No product details available.
                </p>
              )}

            </div>

            {/* Billing */}
            <div className="modal-bill">

              <p>
                <span>Subtotal</span>

                <strong>
                  {formatAmount(selectedOrder.subtotal)}
                </strong>
              </p>

              <p>
                <span>Discount</span>

                <strong>
                  -{formatAmount(
                    selectedOrder.discountAmount
                  )}
                </strong>
              </p>

              <p>
                <span>Delivery fee</span>

                <strong>
                  {formatAmount(selectedOrder.deliveryFee)}
                </strong>
              </p>

              <p className="modal-total">

                <span>Total amount</span>

                <strong>
                  {formatAmount(selectedOrder.totalAmount)}
                </strong>

              </p>

            </div>

            {renderActions(selectedOrder, true)}

          </section>
        </div>
      )}

    </main>
  );
}