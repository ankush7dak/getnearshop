
import React, { useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  FaStore,
  FaTachometerAlt,
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaUserShield
} from "react-icons/fa";

import "./AdminNavbar.css";
import { LINKS } from "../../constants/LinksUtility";

export default function AdminNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navigate = useNavigate();
  const menuRef = useRef(null);

  // Close mobile menu on outside click
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  // Close menu on Escape
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      await axios.post(
        `${LINKS.API_BASE_URL}/auth/logout`,
        {},
        { withCredentials: true }
      );

      setMenuOpen(false);

      // Clear any application-specific authentication state here
      navigate("/login", { replace: true });

    } catch (error) {
      console.error("Admin logout failed:", error);
      alert("Unable to logout. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="container">
        <header className="admin-navbar" ref={menuRef}>

        {/* Brand */}
        <div
          className="admin-nav-brand"
          onClick={() => {
            closeMenu();
            navigate("/admin/dashboard");
          }}
        >
          <FaStore className="admin-brand-icon" />
          <span>GETNEARSHOP</span>
          <small>ADMIN</small>
        </div>

        {/* Desktop Navigation */}
        <div className="admin-nav-links">
          <NavLink
            to="/admin/dashboard"
            end
            className={({ isActive }) =>
              isActive ? "admin-nav-link active" : "admin-nav-link"
            }
          >
            <FaTachometerAlt />
            Dashboard
          </NavLink>
        </div>

        {/* Desktop Profile */}
        <div className="admin-nav-right">
          <div className="admin-profile">
            <FaUserShield />
            <span>Administrator</span>
          </div>

          <button
            className="admin-logout-btn"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <FaSignOutAlt />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>

        {/* Mobile Toggle */}
        <button
          className="admin-mobile-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle admin menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </button>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="admin-mobile-menu">

            <NavLink
              to="/admin/dashboard"
              end
              onClick={closeMenu}
              className={({ isActive }) =>
                isActive ? "active" : ""
              }
            >
              <FaTachometerAlt />
              Dashboard
            </NavLink>

            <div className="admin-mobile-profile">
              <FaUserShield />
              Administrator
            </div>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <FaSignOutAlt />
              {loggingOut ? "Logging out..." : "Logout"}
            </button>

          </div>
        )}

      </header>

      {/* Admin Pages */}
      <main className="admin-main-content">
        <Outlet />
      </main>
      </div>
    </>
  );
}
