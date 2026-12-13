import {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";

import {
  FaBell,
  FaCheckDouble,
  FaShoppingCart,
  FaCheckCircle,
  FaTimesCircle,
  FaUserPlus,
  FaTruck,
  FaExclamationTriangle
} from "react-icons/fa";

import { getNotifications } from "../../services/NotificationService";

import { useNotifications } from "../../Notifications/NotificationContext";

import "./NotificationsPage.css";

const PAGE_SIZE = 7;


// ========================================================
// NOTIFICATION ICON
// ========================================================

const getNotificationIcon = (type) => {

  switch (type) {

    case "NEW_ORDER":
    case "ORDER_PLACED":
    case "ORDER_REMINDER":
      return <FaShoppingCart />;

    case "ORDER_ACCEPTED":
    case "SHOP_APPROVED":
      return <FaCheckCircle />;

    case "ORDER_REJECTED":
    case "ORDER_CANCELLED":
    case "SHOP_REJECTED":
      return <FaTimesCircle />;

    case "NEW_CUSTOMER":
    case "CUSTOMER_JOINED":
    case "ADDED_TO_SHOP":
      return <FaUserPlus />;

    case "ORDER_DELIVERED":
    case "OUT_FOR_DELIVERY":
      return <FaTruck />;

    case "LOW_STOCK":
      return <FaExclamationTriangle />;

    default:
      return <FaBell />;
  }
};


// ========================================================
// NOTIFICATION PAGE
// ========================================================

export default function NotificationsPage() {

  const {

    unreadCount,

    latestNotification,

    openNotification,

    readAll

  } = useNotifications();


  const [notifications, setNotifications] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [hasMore, setHasMore] =
    useState(true);

  const [error, setError] =
    useState("");

  const [markingAll, setMarkingAll] =
    useState(false);


  // ======================================================
  // PAGINATION REFS
  // ======================================================

  const pageRef = useRef(0);

  const loadingRef = useRef(false);

  const hasMoreRef = useRef(true);

  const observerRef = useRef(null);

  const generationRef = useRef(0);

  const mountedRef = useRef(false);


  // ======================================================
  // FETCH NOTIFICATIONS
  // ======================================================

  const loadNotifications = useCallback(async (
    reset = false
  ) => {

    if (!mountedRef.current) return;

    if (
      !reset &&
      (
        loadingRef.current ||
        !hasMoreRef.current
      )
    ) {
      return;
    }

    if (reset) {

      generationRef.current += 1;

      pageRef.current = 0;

      hasMoreRef.current = true;

      setHasMore(true);

      setNotifications([]);
    }

    const generation = generationRef.current;

    const currentPage = pageRef.current;

    loadingRef.current = true;

    setLoading(true);

    setError("");

    try {

      console.log(
        "[NOTIFICATIONS] Fetching page:",
        currentPage
      );

      const response = await getNotifications(
        currentPage,
        PAGE_SIZE
      );

      // Ignore outdated or unmounted requests.

      if (
        !mountedRef.current ||
        generation !== generationRef.current
      ) {
        return;
      }

      if (!Array.isArray(response)) {

        throw new Error(
          "Invalid notification response"
        );
      }

      const newNotifications = response;


      // ==================================================
      // APPEND WITHOUT DUPLICATES
      // ==================================================

      setNotifications(previous => {

        const merged = new Map();

        for (const notification of previous) {

          merged.set(
            String(notification.id),
            notification
          );
        }

        for (const notification of newNotifications) {

          merged.set(
            String(notification.id),
            notification
          );
        }

        return Array.from(merged.values());
      });


      // ==================================================
      // CHECK LAST PAGE
      // ==================================================

      const more =
        newNotifications.length === PAGE_SIZE;

      hasMoreRef.current = more;

      setHasMore(more);

      pageRef.current = currentPage + 1;

      console.log(
        "[NOTIFICATIONS] Loaded:",
        newNotifications.length,
        "Next page:",
        pageRef.current
      );

    } catch (error) {

      if (
        mountedRef.current &&
        generation === generationRef.current
      ) {

        console.error(
          "[NOTIFICATIONS] Fetch failed",
          error
        );

        setError(
          "Unable to load notifications. Please try again."
        );
      }

    } finally {

      if (
        mountedRef.current &&
        generation === generationRef.current
      ) {

        loadingRef.current = false;

        setLoading(false);
      }
    }

  }, []);


  // ======================================================
  // INITIAL LOAD
  // ======================================================

  useEffect(() => {

    mountedRef.current = true;

    loadNotifications(true);

    return () => {

      mountedRef.current = false;

      generationRef.current += 1;

      loadingRef.current = false;

      observerRef.current?.disconnect();
    };

  }, [loadNotifications]);


  // ======================================================
  // REFRESH WHEN A NEW NOTIFICATION ARRIVES
  // ======================================================

  useEffect(() => {

    if (!latestNotification) return;

    loadNotifications(true);

  }, [latestNotification, loadNotifications]);


  // ======================================================
  // INFINITE SCROLL OBSERVER
  // ======================================================

  const lastNotificationRef = useCallback(
    (node) => {

      observerRef.current?.disconnect();

      if (
        !node ||
        loading ||
        !hasMore ||
        error
      ) {
        return;
      }

      observerRef.current =
        new IntersectionObserver(

          (entries) => {

            if (
              entries[0]?.isIntersecting &&
              hasMoreRef.current &&
              !loadingRef.current
            ) {

              loadNotifications();
            }
          },

          {
            root: null,
            rootMargin: "150px",
            threshold: 0
          }
        );

      observerRef.current.observe(node);

    },

    [
      loading,
      hasMore,
      error,
      loadNotifications
    ]
  );


  // ======================================================
  // OPEN SINGLE NOTIFICATION
  // ======================================================

  const handleNotificationClick = async (
    notification
  ) => {

    await openNotification({

      ...notification,

      notificationId: notification.id

    });

    // Refresh authoritative data if the page remains open.

    if (mountedRef.current) {

      loadNotifications(true);
    }
  };


  // ======================================================
  // MARK ALL AS READ
  // ======================================================

  const handleReadAll = async () => {

    if (markingAll) return;

    setMarkingAll(true);

    try {

      await readAll();

      setNotifications(previous =>

        previous.map(notification => ({

          ...notification,

          isRead: true

        }))
      );

    } catch (error) {

      console.error(
        "Unable to mark notifications as read",
        error
      );

    } finally {

      setMarkingAll(false);
    }
  };


  // ======================================================
  // RENDER
  // ======================================================

  return (

    <div className="gns-notifications-page">

      <div className="gns-notifications-header">

        <div>

          <h2>

            <FaBell /> Notifications

          </h2>

          <p>

            {unreadCount} unread notifications

          </p>

        </div>

        <button

          type="button"

          className="gns-read-all-btn"

          disabled={
            unreadCount === 0 || markingAll
          }

          onClick={handleReadAll}

        >

          <FaCheckDouble />

          {markingAll
            ? "Updating..."
            : "Mark all as read"}

        </button>

      </div>


      {/* NOTIFICATION LIST */}

      <div className="gns-notifications-list">

        {notifications.map(notification => (

          <button

            type="button"

            key={notification.id}

            className={`
              gns-notification-card
              ${!notification.isRead
                ? "gns-notification-unread"
                : ""}
            `}

            onClick={() =>
              handleNotificationClick(notification)
            }

          >

            <div className="gns-notification-type-icon">

              {getNotificationIcon(
                notification.type
              )}

            </div>

            <div className="gns-notification-details">

              <div className="gns-notification-title">

                {notification.title}

              </div>

              <p className="gns-notification-message">

                {notification.message}

              </p>

              <span className="gns-notification-time">

                {notification.createdAt

                  ? new Date(
                      notification.createdAt
                    ).toLocaleString("en-IN")

                  : ""}

              </span>

            </div>

            {!notification.isRead && (

              <span className="gns-unread-dot" />

            )}

          </button>

        ))}


        {/* INFINITE SCROLL TRIGGER */}

        {hasMore && !error && (

          <div

            ref={lastNotificationRef}

            className="gns-notification-scroll-trigger"

          />

        )}


        {/* LOADING INDICATOR */}

        {loading && (

          <div className="gns-notifications-loading">

            <div className="gns-notification-spinner" />

            <span>

              Loading notifications...

            </span>

          </div>

        )}


        {/* ERROR STATE */}

        {error && (

          <div className="gns-notification-load-error">

            <p>{error}</p>

            <button

              type="button"

              onClick={() => loadNotifications()}

            >

              Try again

            </button>

          </div>

        )}


        {/* EMPTY STATE */}

        {!loading &&
          !error &&
          notifications.length === 0 && (

          <div className="gns-notification-empty">

            <FaBell />

            <h3>No notifications yet</h3>

            <p>

              Your orders and important updates
              will appear here.

            </p>

          </div>

        )}


        {/* END OF LIST */}

        {!hasMore &&
          !loading &&
          notifications.length > 0 && (

          <div className="gns-notification-list-end">

            You're all caught up!

          </div>

        )}

      </div>

    </div>
  );
}