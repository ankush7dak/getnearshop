import { FaBell } from "react-icons/fa";

import { useNavigate } from "react-router-dom";

import { useNotifications } from "./NotificationContext";

import "./../customer/NotificationsPage/NotificationsPage.css"
export default function NotificationBell({
  route
}) {

  const navigate = useNavigate();

  const { unreadCount } = useNotifications();

  return (

    <button

      className="gns-notification-bell"

      aria-label={`Notifications, ${unreadCount} unread`}

      onClick={() => navigate(route)}

    >

      <FaBell />

      {unreadCount > 0 && (

        <span className="gns-notification-badge">

          {unreadCount > 99 ? "99+" : unreadCount}

        </span>

      )}

    </button>
  );
}