import { useContext } from "react";

import { AuthContext } from
    "../../contexts/authcontext/AuthProvider";

import { NotificationProvider } from
    "../Notifications/NotificationContext";

export default function AuthenticatedNotificationWrapper({
    children
}) {

    const { user, loading } = useContext(AuthContext);

    const authenticated = !loading && !!user;

    console.log("[NOTIFICATION WRAPPER]", {
        user,
        authenticated,
        loading
    });

    return (

        <NotificationProvider
            authenticated={authenticated}
            userId={null}
        >

            {children}

        </NotificationProvider>

    );
}