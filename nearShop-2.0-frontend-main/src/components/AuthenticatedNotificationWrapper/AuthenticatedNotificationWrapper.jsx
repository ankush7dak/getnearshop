import { useContext } from "react";

import { AuthContext } from "../../contexts/authcontext/AuthProvider";

import { NotificationProvider } from "../Notifications/NotificationContext";

export default function AuthenticatedNotificationWrapper({
  children
}) {

  const auth = useContext(AuthContext);

  const user = auth?.user ?? null;

  const isAuthenticated = auth?.isAuthenticated ?? false;

  if (!auth) {
    console.warn("AuthContext is not available");
  }

  return (
    <NotificationProvider
      authenticated={Boolean(isAuthenticated)}
      userId={user?.id}
    >
      {children}
    </NotificationProvider>
  );
}