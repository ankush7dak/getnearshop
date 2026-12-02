
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FaStore,
  FaChartPie,
  FaHistory,
  FaClock,
  FaCheckCircle,
  FaSignOutAlt,
  FaBars,
  FaTimes,
} from "react-icons/fa";
import { useState } from "react";
import axios from "axios";

import { LINKS } from "../../constants/LinksUtility";
import "./Admin.css";

export default function AdminLayout() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const logout = async () => {
    try {
      await axios.post(
        `${LINKS.API_BASE_URL}/auth/logout`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      navigate("/login");
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="admin-layout">

      <aside className={`admin-sidebar ${menuOpen ? "active" : ""}`}>

        <div className="admin-brand">
          <div className="admin-brand-icon">
            <FaStore />
          </div>
          <div>
            <h2>GETNEARSHOP</h2>
            <span>ADMIN PANEL</span>
          </div>

          <button
            className="admin-mobile-close"
            onClick={closeMenu}
          >
            <FaTimes />
          </button>
        </div>

        <div className="admin-profile">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <span>Super Admin</span>
          </div>
        </div>

        <nav className="admin-nav">

          <p className="admin-nav-heading">MAIN MENU</p>

          <NavLink
            to="/admin"
            end
            onClick={closeMenu}
          >
            <FaChartPie />
            Dashboard
          </NavLink>

          <NavLink
            to="/admin/shop-approvals"
            onClick={closeMenu}
          >
            <FaClock />
            Shop Applications
          </NavLink>

          <NavLink
            to="/admin/approval-history"
            onClick={closeMenu}
          >
            <FaHistory />
            Approval History
          </NavLink>

          <p className="admin-nav-heading">MANAGEMENT</p>

          <NavLink
            to="/admin/shop-approvals?status=APPROVED"
            onClick={closeMenu}
          >
            <FaCheckCircle />
            Approved Shops
          </NavLink>

        </nav>

        <button className="admin-logout" onClick={logout}>
          <FaSignOutAlt />
          Logout
        </button>

      </aside>

      {menuOpen && (
        <div
          className="admin-overlay"
          onClick={closeMenu}
        />
      )}

      <main className="admin-main">

        <header className="admin-topbar">
          <button
            className="admin-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <FaBars />
          </button>

          <div>
            <h3>Admin Dashboard</h3>
            <span>Manage your NearShop platform</span>
          </div>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>

      </main>

    </div>
  );
}
