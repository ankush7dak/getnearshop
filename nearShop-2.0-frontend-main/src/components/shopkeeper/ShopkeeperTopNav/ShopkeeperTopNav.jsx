import {
  useState,
  useRef,
  useEffect,
} from "react";

import { Outlet } from "react-router-dom";

import {
  FaStore,
  FaClock,
  FaTimesCircle,
  FaSyncAlt,
  FaExclamationTriangle,
  FaPen,
} from "react-icons/fa";

import axios from "axios";

import "./ShopkeeperTopNav.css";

import HamburgerMenu from "../../Hamburgers/HamburgerMenu";

import { LINKS } from "../../../constants/LinksUtility";

import { useCustomer } from "../../customer/CustomerContext/CustomerContext";

import Loading from "../../Loading/Loading";

import ShopRegistration from "../ShopRegistration/ShopRegistration";

import ReopenShopModal from "./ReopenShopModal/ReopenShopModal";
import NotificationBell from "../../Notifications/NotificationBell";


const normalizeBoolean = (value) => {
  if (
    value === true ||
    value === "true" ||
    value === 1 ||
    value === "1"
  ) {
    return true;
  }

  if (
    value === false ||
    value === "false" ||
    value === 0 ||
    value === "0"
  ) {
    return false;
  }

  return null;
};


// Format expected reopening time
const formatReopenTime = (value, now) => {
  if (!value) {
    return "Reopening time not decided";
  }

  // Backend returns LocalDateTime in IST
  const date = new Date(
    `${value}+05:30`
  );

  if (Number.isNaN(date.getTime())) {
    return "Reopening time unavailable";
  }

  if (date.getTime() <= now) {
    return "Expected reopening time passed";
  }

  const timeZone = "Asia/Kolkata";

  const dateFormatter =
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

  const today = dateFormatter.format(
    new Date(now)
  );

  const tomorrow = dateFormatter.format(
    new Date(now + 86400000)
  );

  const reopenDate =
    dateFormatter.format(date);

  const time = date.toLocaleTimeString(
    "en-IN",
    {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }
  );

  if (reopenDate === today) {
    return `Reopens today, ${time}`;
  }

  if (reopenDate === tomorrow) {
    return `Reopens tomorrow, ${time}`;
  }

  const formattedDate =
    date.toLocaleDateString("en-IN", {
      timeZone,
      day: "numeric",
      month: "short",
      ...(date.getFullYear() !==
        new Date(now).getFullYear()
        ? { year: "numeric" }
        : {}),
    });

  return `Reopens ${formattedDate}, ${time}`;
};


export default function ShopkeeperTopNav() {

  const [shopOpen, setShopOpen] =
    useState(null);

  const [shopName, setShopName] =
    useState("");

  const [shopApproved, setShopApproved] =
    useState(null);

  const [remarks, setRemarks] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [updatingStatus, setUpdatingStatus] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [shopRegistered, setShopRegistered] =
    useState(false);


  // NEW STATES

  const [
    expectedReopenAt,
    setExpectedReopenAt,
  ] = useState(null);

  const [
    showReopenModal,
    setShowReopenModal,
  ] = useState(false);

  const [
    editingReopenTime,
    setEditingReopenTime,
  ] = useState(false);

  const [now, setNow] =
    useState(Date.now());


  const updatingRef = useRef(false);

  const mutationVersionRef = useRef(0);

  const { currShopName, shopActive } =
    useCustomer();


  // Refresh displayed time every 30 seconds
  useEffect(() => {
    if (shopOpen !== false) return;

    const updateTime = () => {
      setNow(Date.now());
    };

    updateTime();

    const interval = setInterval(
      updateTime,
      30000
    );

    document.addEventListener(
      "visibilitychange",
      updateTime
    );

    return () => {
      clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        updateTime
      );
    };

  }, [shopOpen]);


  // FETCH SHOP DATA

  useEffect(() => {

    const controller = new AbortController();

    const fetchVersion =
      mutationVersionRef.current;

    const fetchShopData = async () => {

      try {

        setLoading(true);
        setError("");

        const profileResponse = await axios.get(
          `${LINKS.API_BASE_URL}/api/shop/getShopProfile`,
          {
            withCredentials: true,
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const shop =
          profileResponse.data?.shopDTO;
        console.log(shop + 'shop check');
        // No registered shop
        if (!shop || shop.id == null) {

          setShopRegistered(false);
          setShopApproved(null);
          setShopOpen(null);
          setShopName("");
          setExpectedReopenAt(null);

          return;
        }

        setShopRegistered(true);

        const status = String(
          shop.status ?? ""
        ).trim().toUpperCase();

        if (
          ![
            "APPROVED",
            "PENDING",
            "REJECTED",
          ].includes(status)
        ) {
          throw new Error(
            "Invalid shop approval status."
          );
        }

        setShopApproved(status);
        setShopName(shop.shopName ?? "");
        setRemarks(shop.appRejRemarks ?? "");

        if (status !== "APPROVED") {

          setShopOpen(null);
          setExpectedReopenAt(null);

          return;
        }

        const navResponse = await axios.get(
          `${LINKS.API_BASE_URL}/api/shop/getNavData`,
          {
            withCredentials: true,
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const data = navResponse.data;

        setShopName(
          data?.shopName ??
          shop.shopName ??
          ""
        );

        // Prevent old fetches from overwriting
        // a recently saved shop status
        if (
          fetchVersion ===
          mutationVersionRef.current &&
          !updatingRef.current
        ) {

          const active =
            normalizeBoolean(data?.isActive);

          setShopOpen(active);

          setExpectedReopenAt(
            active === false
              ? data?.expectedReopenAt ?? null
              : null
          );
        }

      } catch (err) {

        if (
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error(
          "Failed to fetch shop data:",
          err
        );

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to fetch shop details."
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    };

    fetchShopData();

    return () => controller.abort();

  }, [
    shopActive,
    currShopName,
    refreshKey,
  ]);


  // REFRESH SHOP DATA

  const handleRefresh = () => {

    if (
      loading ||
      updatingRef.current
    ) {
      return;
    }

    setRefreshKey(
      (previous) => previous + 1
    );
  };


  // COMMON API FOR OPEN, CLOSE AND UPDATE TIME

  // const saveShopStatus = async (
  //   isActive,
  //   reopenAt = null
  // ) => {

  //   if (
  //     loading ||
  //     shopApproved !== "APPROVED" ||
  //     updatingRef.current
  //   ) {
  //     throw new Error(
  //       "Shop status is currently unavailable."
  //     );
  //   }

  //   updatingRef.current = true;

  //   mutationVersionRef.current += 1;

  //   setUpdatingStatus(true);

  //   try {

  //     const response = await axios.post(
  //       `${LINKS.API_BASE_URL}/api/shop/updateShopStatus`,
  //       {
  //         // isActive: isActive,

  //         // expectedReopenAt:
  //         //   isActive ? null : reopenAt,
  //       },
  //       {
  //         withCredentials: true,
  //         params: {isActive: isActive,

  //         ...(!isActive && reopenAt
  //           ? { dateTime: reopenAt }
  //           : {})},
  //       }
  //     );
  const saveShopStatus = async (
    isActive,
    reopenAt = null
  ) => {

    if (
      loading ||
      shopApproved !== "APPROVED" ||
      updatingRef.current
    ) {
      throw new Error(
        "Shop status is currently unavailable."
      );
    }

    updatingRef.current = true;

    mutationVersionRef.current += 1;

    setUpdatingStatus(true);

    try {

      const response = await axios.post(
        `${LINKS.API_BASE_URL}/api/shop/updateShopStatus`,
        null,
        {
          withCredentials: true,

          params: {
            isActive: isActive,

            ...(!isActive && reopenAt
              ? { dateTime: reopenAt }
              : {}),
          },
        }
      );

      // Backend returns true or false directly
      const updatedStatus = normalizeBoolean(
        response.data
      );

      if (updatedStatus === null) {
        throw new Error(
          "Invalid shop status response."
        );
      }

      setShopOpen(updatedStatus);

      setExpectedReopenAt(
        updatedStatus ? null : reopenAt
      );

      setNow(Date.now());

    } catch (err) {

      console.error(
        "Shop status update failed:",
        err
      );

      throw new Error(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        "Unable to update shop status."
      );

    } finally {

      updatingRef.current = false;

      mutationVersionRef.current += 1;

      setUpdatingStatus(false);
    }
  };

  //     const updatedStatus =
  //       normalizeBoolean(
  //         response.data?.isActive
  //       );

  //     if (updatedStatus === null) {
  //       throw new Error(
  //         "Invalid shop status response."
  //       );
  //     }

  //     setShopOpen(updatedStatus);

  //     setExpectedReopenAt(
  //       updatedStatus
  //         ? null
  //         : response.data?.expectedReopenAt
  //           ?? null
  //     );

  //     setNow(Date.now());

  //   } catch (err) {

  //     console.error(
  //       "Shop status update failed:",
  //       err
  //     );

  //     throw new Error(
  //       err.response?.data?.message ||
  //       err.response?.data?.detail ||
  //       err.message ||
  //       "Unable to update shop status."
  //     );

  //   } finally {

  //     updatingRef.current = false;

  //     mutationVersionRef.current += 1;

  //     setUpdatingStatus(false);
  //   }
  // };


  // HANDLE OPEN/CLOSE SWITCH

  const handleShopStatusToggle = async () => {

    if (
      loading ||
      error ||
      shopApproved !== "APPROVED" ||
      shopOpen === null ||
      updatingRef.current
    ) {
      return;
    }

    // If currently open, show closing popup
    if (shopOpen === true) {

      setEditingReopenTime(false);
      setShowReopenModal(true);

      return;
    }

    // If currently closed, open immediately
    try {

      await saveShopStatus(true, null);

    } catch (err) {

      alert(err.message);
    }
  };


  // SAVE REOPENING TIME AND CLOSE SHOP

  const handleSaveReopenTime = async (
    reopenAt
  ) => {

    await saveShopStatus(
      false,
      reopenAt
    );

    setShowReopenModal(false);
    setEditingReopenTime(false);
  };


  // EDIT EXISTING REOPENING TIME

  const handleEditReopenTime = () => {

    if (
      shopOpen !== false ||
      loading ||
      error ||
      updatingRef.current
    ) {
      return;
    }

    setEditingReopenTime(true);
    setShowReopenModal(true);
  };


  // DISMISS MODAL WITHOUT SAVING

  const handleCloseModal = () => {

    if (updatingRef.current) return;

    setShowReopenModal(false);
    setEditingReopenTime(false);
  };


  const isApproved =
    shopApproved === "APPROVED";

  const reopeningMessage =
    formatReopenTime(
      expectedReopenAt,
      now
    );

  const reopeningOverdue =
    Boolean(expectedReopenAt) &&
    new Date(
      `${expectedReopenAt}+05:30`
    ).getTime() <= now;


  return (
    <>

      {/* NAVIGATION BAR */}

      <header className="sk-topnav">

        <HamburgerMenu />

        {!loading && !error && isApproved && (

          <div className="sk-topnav-left">

            <div className="sk-status-wrapper">

              <div className="shop-status-container">

                <span
                  className={`shop-status-label ${shopOpen === null
                      ? "unavailable"
                      : shopOpen
                        ? "open"
                        : "closed"
                    }`}
                >
                  {shopOpen === null
                    ? "Unavailable"
                    : shopOpen
                      ? "Open"
                      : "Closed"}
                </span>

                <button
                  type="button"

                  className={`shop-status-toggle ${shopOpen
                      ? "is-open"
                      : "is-closed"
                    }`}

                  onClick={
                    handleShopStatusToggle
                  }

                  disabled={
                    shopOpen === null ||
                    updatingStatus ||
                    showReopenModal
                  }

                  role="switch"

                  aria-checked={
                    shopOpen === true
                  }

                  aria-label="Shop opening status"

                  aria-busy={updatingStatus}

                  title={
                    shopOpen
                      ? "Click to close shop"
                      : "Click to open shop"
                  }
                >

                  <span className="shop-status-toggle-circle">

                    {updatingStatus && (
                      <span className="status-spinner" />
                    )}

                  </span>

                </button>

                {updatingStatus && (
                  <span className="status-saving">
                    Updating...
                  </span>
                )}

              </div>


              {/* EXPECTED REOPENING TIME */}

              {shopOpen === false && (

                <button
                  type="button"

                  className={`sk-reopen-info ${reopeningOverdue
                      ? "overdue"
                      : ""
                    }`}

                  onClick={
                    handleEditReopenTime
                  }

                  disabled={updatingStatus}

                  title="Edit expected reopening time"

                  aria-label={
                    `Edit reopening time: ${reopeningMessage}`
                  }
                >

                  <FaClock className="sk-reopen-clock" />

                  <span className="sk-reopen-text">
                    {reopeningMessage}
                  </span>

                  <FaPen className="sk-reopen-edit" />

                </button>

              )}

            </div>

          </div>

        )}

        <NotificationBell
  route="/shopkeeper/notifications"
/>
        {/* SHOP NAME */}

        <div className="sk-shop-identity">

          <h2
            className="shopname"
            title={shopName}
          >
            {loading
              ? "Loading..."
              : shopName || "My Shop"}
          </h2>

          <FaStore className="logo-icon" />

        </div>

      </header>


      {/* REOPENING MODAL */}

      <ReopenShopModal

        isOpen={showReopenModal}

        isEditing={editingReopenTime}

        currentReopenAt={expectedReopenAt}

        saving={updatingStatus}

        onClose={handleCloseModal}

        onSave={handleSaveReopenTime}

      />


      {/* MAIN CONTENT */}

      {loading ? (

        <div
          className="sk-page-loading"
          role="status"
          aria-label="Loading shop information"
        >
          <Loading />
        </div>

      ) : error ? (

        <div className="sk-approval-page">

          <div className="sk-approval-card">

            <div className="sk-approval-icon error">
              <FaExclamationTriangle />
            </div>

            <h2>Unable to load shop</h2>

            <p>{error}</p>

            <button
              type="button"
              className="sk-refresh-btn"
              onClick={handleRefresh}
            >
              <FaSyncAlt />
              Try again
            </button>

          </div>

        </div>

      ) : isApproved ? (

        <main className="main-content" data-scroll-container>
          <Outlet />
        </main>

      ) : shopRegistered ? (

        <div className="sk-approval-page">

          <div className="sk-approval-card">

            <div
              className={`sk-approval-icon ${shopApproved === "REJECTED"
                  ? "rejected"
                  : "pending"
                }`}
            >
              {shopApproved === "REJECTED"
                ? <FaTimesCircle />
                : <FaClock />}
            </div>

            <span
              className={`sk-approval-badge ${shopApproved === "REJECTED"
                  ? "rejected"
                  : "pending"
                }`}
            >
              {shopApproved === "REJECTED"
                ? "Application rejected"
                : "Pending approval"}
            </span>

            <h2>
              {shopApproved === "REJECTED"
                ? "Shop application rejected"
                : "Your shop is under review"}
            </h2>

            <p>
              {shopApproved === "REJECTED"
                ? "Your shop application could not be approved. Please review the admin remarks."
                : "Your shop registration has been submitted successfully. Once approved by our admin, you can start managing your shop."}
            </p>

            {shopApproved === "REJECTED" && (

              <div className="sk-admin-remarks">

                <strong>Admin remarks</strong>

                <p>
                  {remarks || "No remarks provided."}
                </p>

              </div>

            )}

            <button
              type="button"
              className="sk-refresh-btn"
              onClick={handleRefresh}
            >
              <FaSyncAlt />
              Check approval status
            </button>

            <div className="sk-approval-footer">
              GetNearShop · Shopkeeper Portal
            </div>

          </div>

        </div>

      ) : (

        <ShopRegistration />

      )}

    </>
  );
}