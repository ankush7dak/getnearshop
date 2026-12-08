import React, { useContext } from "react";
import { NavLink } from "react-router-dom";
import { createPortal } from "react-dom";

import {
  FaHome,
  FaShoppingCart,
  FaClipboardList,
  FaUser,
  FaBoxOpen,
  FaUsers,
  FaStore,
  FaChartBar,
  FaTachometerAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import "./HamburgerMenu.css";

import { HOME_BY_ROLE } from "../../constants/HomeByRole";
import { AuthContext } from "../../contexts/authcontext/AuthProvider";
import Logout from "../LoginSignup/Logout";

const menuItems = {
  customer: [
    {
      name: "Home",
      label: "Home",
      path: HOME_BY_ROLE.customer,
      icon: FaHome,
      end: true,
    },
    {
      name: "My Cart",
      label: "My Cart",
      path: "/customer/cart",
      icon: FaShoppingCart,
    },
    {
      name: "My Orders",
      label: "Orders",
      path: "/customer/orders",
      icon: FaClipboardList,
    },
    {
      name: "My Profile",
      label: "Profile",
      path: "/customer/profile",
      icon: FaUser,
    },
    {
      name: "Logout",
      label: "Logout",
      icon: FaSignOutAlt,
    },
  ],

  shopkeeper: [
    {
      name: "Home",
      label: "Home",
      path: HOME_BY_ROLE.shopkeeper,
      icon: FaHome,
      end: true,
    },
    {
      name: "Products",
      label: "Products",
      path: "/shopkeeper/inventory",
      icon: FaBoxOpen,
    },
    {
      name: "My Customers",
      label: "Customers",
      path: "/shopkeeper/mycustomers",
      icon: FaUsers,
    },
    {
      name: "Orders",
      label: "Orders",
      path: "/shopkeeper/orders",
      icon: FaClipboardList,
    },
    {
      name: "Profile",
      label: "Profile",
      path: "/shopkeeper/profile",
      icon: FaUser,
    },
    {
      name: "Logout",
      label: "Logout",
      icon: FaSignOutAlt,
    },
  ],

  superadmin: [
    {
      name: "Dashboard",
      label: "Dashboard",
      path: "/",
      icon: FaTachometerAlt,
      end: true,
    },
    {
      name: "Users",
      label: "Users",
      path: "/users",
      icon: FaUsers,
    },
    {
      name: "Shops",
      label: "Shops",
      path: "/shops",
      icon: FaStore,
    },
    {
      name: "Reports",
      label: "Reports",
      path: "/reports",
      icon: FaChartBar,
    },
    {
      name: "Logout",
      label: "Logout",
      icon: FaSignOutAlt,
    },
  ],
};

const HamburgerMenu = () => {
  const { user } = useContext(AuthContext);

  const role = user;
  const items = menuItems[role] || [];

  // =====================================
  // DESKTOP MENU ITEMS
  // =====================================

  const renderDesktopItem = (item) => {
    if (item.name === "Logout") {
      return (
        <span className="navbar-logout">
          <Logout />
        </span>
      );
    }

    return (
      <NavLink
        to={item.path}
        end={item.end}
        className={({ isActive }) =>
          `navbar-link ${isActive ? "active" : ""}`
        }
      >
        {item.name}
      </NavLink>
    );
  };

  // =====================================
  // MOBILE MENU ITEMS
  // =====================================

  const renderMobileItem = (item) => {
    const Icon = item.icon;

    if (item.name === "Logout") {
      return (
        <div className="gns-bottom-logout">

          <span
            className="gns-bottom-icon"
            aria-hidden="true"
          >
            <Icon />
          </span>

          <span
            className="gns-bottom-label"
            aria-hidden="true"
          >
            Logout
          </span>

          <div className="gns-bottom-logout-action">
            <Logout />
          </div>

        </div>
      );
    }

    return (
      <NavLink
        to={item.path}
        end={item.end}
        aria-label={item.name}
        className={({ isActive }) =>
          `gns-bottom-link ${isActive ? "active" : ""}`
        }
      >
        <span className="gns-bottom-icon">
          <Icon aria-hidden="true" />
        </span>

        <span className="gns-bottom-label">
          {item.label}
        </span>
      </NavLink>
    );
  };

  return (
    <>
      {/* DESKTOP NAVIGATION */}

      <nav
        className="responsive-navbar"
        aria-label="Desktop navigation"
      >
        <div className="desktop-nav">

          <img
            src="/getNearShopLogo.png"
            alt="GetNearShop Logo"
            className="navbar-logo"
          />

          <ul>
            {items.map((item) => (
              <li key={item.name}>
                {renderDesktopItem(item)}
              </li>
            ))}
          </ul>

        </div>
      </nav>

      {/* MOBILE BOTTOM NAVIGATION */}

      {items.length > 0 &&
        createPortal(
          <nav
            className="gns-bottom-nav"
            aria-label="Mobile navigation"
          >
            {items.map((item) => (
              <div
                className="gns-bottom-item"
                key={item.name}
              >
                {renderMobileItem(item)}
              </div>
            ))}
          </nav>,
          document.body
        )}
    </>
  );
};

export default HamburgerMenu;