
import { useState, useRef, useEffect } from "react";
import { Outlet } from "react-router-dom";
import {
  FaStore,
  FaClock,
  FaTimesCircle,
  FaSyncAlt,
  FaExclamationTriangle,
} from "react-icons/fa";
import axios from "axios";

import "./ShopkeeperTopNav.css";
import HamburgerMenu from "../../Hamburgers/HamburgerMenu";
import { LINKS } from "../../../constants/LinksUtility";
import { useCustomer } from "../../customer/CustomerContext/CustomerContext";
import Loading from "../../Loading/Loading";

// Normalize boolean values returned by backend
const normalizeBoolean = (value) => {
  if (value === true || value === "true" ||
      value === 1 || value === "1") {
    return true;
  }

  if (value === false || value === "false" ||
      value === 0 || value === "0") {
    return false;
  }

  return null;
};

export default function ShopkeeperTopNav() {
  const [shopOpen, setShopOpen] = useState(null);
  const [shopName, setShopName] = useState("");
  const [shopApproved, setShopApproved] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const updatingRef = useRef(false);

  const { currShopName, shopActive } = useCustomer();

  // Fetch shop approval and navigation data
  useEffect(() => {
    const controller = new AbortController();

    const fetchShopData = async () => {
      try {
        setLoading(true);
        setError("");

        // 1. Fetch shop approval status
        const profileResponse = await axios.get(
          `${LINKS.API_BASE_URL}/api/shop/getShopProfile`,
          {
            withCredentials: true,
            signal: controller.signal,
          }
        );
        console.log(profileResponse.data);
        if (controller.signal.aborted) return;

        const shop = profileResponse.data?.shopDTO;

        if (!shop) {
          throw new Error("Shop profile is unavailable.");
        }

        const status = String(shop.status ?? "")
          .trim()
          .toUpperCase();

        if (!["APPROVED", "PENDING", "REJECTED"].includes(status)) {
          throw new Error("Invalid shop approval status.");
        }

        setShopApproved(status);
        setShopName(shop.shopName ?? "");
        setRemarks(shop.appRejRemarks ?? "");

        // Pending or rejected shops cannot change status
        if (status !== "APPROVED") {
          setShopOpen(null);
          return;
        }

        // 2. Fetch navigation data only for approved shops
        const navResponse = await axios.get(
          `${LINKS.API_BASE_URL}/api/shop/getNavData`,
          {
            withCredentials: true,
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const data = navResponse.data;

        setShopName(data?.shopName ?? shop.shopName ?? "");
        setShopOpen(normalizeBoolean(data?.isActive));

      } catch (err) {
        if (
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error("Failed to fetch shop data:", err);

        setShopApproved(null);
        setShopOpen(null);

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

  }, [shopActive, currShopName, refreshKey]);

  // Refresh without reloading the entire application
  const handleRefresh = () => {
    if (loading || updatingStatus) return;

    setRefreshKey((previous) => previous + 1);
  };

  // Update shop opening/closing status
  const handleShopStatusToggle = async () => {
    if (
      loading ||
      shopApproved !== "APPROVED" ||
      shopOpen === null ||
      updatingRef.current
    ) {
      return;
    }

    const previousStatus = shopOpen;
    const newStatus = !previousStatus;

    updatingRef.current = true;
    setUpdatingStatus(true);

    try {
      const response = await axios.post(
        `${LINKS.API_BASE_URL}/api/shop/updateShopStatus`,
        {},
        {
          withCredentials: true,
          params: {
            isActive: newStatus,
          },
        }
      );

      const updatedStatus = normalizeBoolean(
        response.data?.isActive
      );

      setShopOpen(updatedStatus ?? newStatus);

    } catch (err) {
      console.error(
        "Failed to update shop status:",
        err.response?.data || err.message
      );

      setShopOpen(previousStatus);

      alert(
        err.response?.data?.message ||
        "Unable to update shop status. Please try again."
      );

    } finally {
      updatingRef.current = false;
      setUpdatingStatus(false);
    }
  };

  const isApproved = shopApproved === "APPROVED";

  return (
    <>
      {/* NAVIGATION BAR */}
      <header className="sk-topnav">

        <HamburgerMenu />

        {/* SHOP OPEN/CLOSE SWITCH */}
        {!loading && !error && isApproved && (
          <div className="sk-topnav-left">
            <div className="shop-status-container">

              <span
                className={`shop-status-label ${
                  shopOpen === null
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
                className={`shop-status-toggle ${
                  shopOpen
                    ? "is-open"
                    : "is-closed"
                }`}
                onClick={handleShopStatusToggle}
                disabled={
                  shopOpen === null ||
                  updatingStatus
                }
                role="switch"
                aria-checked={shopOpen === true}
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
          </div>
        )}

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

      {/* LOADING STATE */}
      {loading ? (
        <div
          className="sk-page-loading"
          role="status"
          aria-label="Loading shop information"
        >
          <Loading />
        </div>

      /* API ERROR STATE */
      ) : error ? (
        <div className="sk-approval-page">
          <div className="sk-approval-card">

            <div className="sk-approval-icon error">
              <FaExclamationTriangle />
            </div>

            <h2>Unable to load shop</h2>

            <p role="alert">{error}</p>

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

      /* APPROVED SHOP */
      ) : isApproved ? (
        <Outlet />

      /* PENDING OR REJECTED SHOP */
      ) : (
        <div className="sk-approval-page">

          <div className="sk-approval-card">

            <div
              className={`sk-approval-icon ${
                shopApproved === "REJECTED"
                  ? "rejected"
                  : "pending"
              }`}
            >
              {shopApproved === "REJECTED"
                ? <FaTimesCircle />
                : <FaClock />}
            </div>

            <span
              className={`sk-approval-badge ${
                shopApproved === "REJECTED"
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

            {/* ADMIN REJECTION REMARKS */}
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
      )}
    </>
  );
}
