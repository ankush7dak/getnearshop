import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback
} from "react";
import { Capacitor } from "@capacitor/core";

import { useNavigate } from "react-router-dom";

import {
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from "./NotificationService";

import {
  initializeAndroidNotifications,
  enableAndroidNotifications
} from "./AndroidPushService";

import { createAndroidNotificationChannels } from
  "./AndroidNotificationChannels";

import {
  initializeWebNotifications,
  enableWebNotifications
} from "./WebPushService";

import {
  enableNotificationSound
} from "./NotificationSound";

import "./NotificationContext.css";

const NotificationContext = createContext(null);


// ========================================================
// NOTIFICATION PROVIDER
// ========================================================

export const NotificationProvider = ({
  children,
  authenticated,
  userId
}) => {

  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);

  const [latestNotification, setLatestNotification] =
    useState(null);

  const [toast, setToast] = useState(null);

  const [pushEnabled, setPushEnabled] =
    useState(false);

  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("gns_sound_enabled") === "true"
);

  const [pushLoading, setPushLoading] =
    useState(false);

  const [initialized, setInitialized] =
    useState(false);

  const [permissionDenied, setPermissionDenied] =
    useState(false);

  const [notificationError, setNotificationError] =
    useState("");

  const isAndroid =
    Capacitor.getPlatform() === "android";

  const isWeb =
    !Capacitor.isNativePlatform();
    


  // ======================================================
  // REFRESH UNREAD NOTIFICATION COUNT
  // ======================================================

  const refreshUnreadCount = useCallback(async () => {

    if (!authenticated) return;

    try {

      const count = await getUnreadCount();

      setUnreadCount(count);

    } catch (error) {

      console.error(
        "[NOTIFICATION] Unable to fetch unread count",
        error
      );
    }

  }, [authenticated, userId]);


  // ======================================================
  // OPEN NOTIFICATION
  // ======================================================

  const openNotification = useCallback(
    async (data) => {

      if (!data) return;

      try {

        const notificationId =
          data.notificationId || data.id;

        if (notificationId) {

          await markNotificationAsRead(
            notificationId
          );
        }

      } catch (error) {

        console.error(
          "[NOTIFICATION] Mark as read failed",
          error
        );
      }

      await refreshUnreadCount();

      setToast(null);

      const route = data.redirectUrl;

      if (

        typeof route === "string" &&

        route.startsWith("/") &&

        !route.startsWith("//") &&

        !route.includes("\\")

      ) {

        navigate(route);
      }

    },

    [navigate, refreshUnreadCount]
  );


  // ======================================================
  // RECEIVE FOREGROUND NOTIFICATION
  // ======================================================

  const receiveNotification = useCallback(
    (notification) => {

      console.log(
        "[NOTIFICATION] Foreground notification received",
        notification?.notificationId
      );

      setLatestNotification(notification);

      setToast(notification);

      refreshUnreadCount();

    },

    [refreshUnreadCount]
  );


  // ======================================================
  // ENABLE PUSH NOTIFICATIONS
  // ======================================================

  const enableNotifications = async () => {

    if (!authenticated || !initialized || pushLoading) {

      return false;
    }

    setPushLoading(true);

    setNotificationError("");

    try {

      console.log(
        "[NOTIFICATION] Enable notifications started",
        Capacitor.getPlatform()
      );

      // Check website notification support.

      if (isWeb) {

        if (
          typeof window.Notification === "undefined"
        ) {

          setNotificationError(
            "Your browser does not support notifications."
          );

          return false;
        }

        if (Notification.permission === "denied") {

          setPermissionDenied(true);

          setNotificationError(
            "Notifications are blocked. Please allow notifications from your browser site settings."
          );

          return false;
        }

        // Request permission directly from user click.

        if (Notification.permission === "default") {

          const permission =
            await Notification.requestPermission();

          console.log(
            "[WEB PUSH] Permission result:",
            permission
          );

          if (permission !== "granted") {

            setPermissionDenied(
              permission === "denied"
            );

            setNotificationError(
              "Notification permission was not granted."
            );

            return false;
          }
        }
      }

      // Register device according to platform.

      const enabled = isAndroid

        ? await enableAndroidNotifications(true)

        : isWeb

          ? await enableWebNotifications(false)

          : false;

      setPushEnabled(enabled);

      console.log(
        "[NOTIFICATION] Push registration result:",
        enabled
      );

      if (enabled) {

        setPermissionDenied(false);

        setNotificationError("");

        console.log(
          "[NOTIFICATION] Device registration successful"
        );

      } else {

        setNotificationError(
          "Unable to register notifications. Please check your connection and browser settings."
        );
      }

      return enabled;

    } catch (error) {

      console.error(
        "[NOTIFICATION] Enable notifications failed",
        error
      );

      setPushEnabled(false);

      setNotificationError(
        error.message ||
        "Unable to enable notifications."
      );

      return false;

    } finally {

      setPushLoading(false);
    }
  };


  // ======================================================
  // ENABLE NOTIFICATION SOUND
  // ======================================================

  const enableSound = async () => {

    try {

      const enabled =
        await enableNotificationSound();

      setSoundEnabled(enabled);

      if (enabled) {
        localStorage.setItem("gns_sound_enabled", "true");
      }

      console.log(
        "[NOTIFICATION] Sound enabled:",
        enabled
      );

      return enabled;

    } catch (error) {

      console.error(
        "[NOTIFICATION] Unable to enable sound",
        error
      );

      return false;
    }
  };


  // ======================================================
  // INITIALIZE NOTIFICATION SYSTEM
  // ======================================================

  useEffect(() => {

    console.log("[NOTIFICATION CONTEXT] IN", {
        authenticated,
        userId,
        isAndroid,
        isWeb,
        platform: Capacitor.getPlatform()
    });

    if (!authenticated) {

        console.warn(
            "[NOTIFICATION CONTEXT] Initialization skipped",
            {
                authenticated,
                userId
            }
        );

        setUnreadCount(0);
        setToast(null);
        setLatestNotification(null);
        setPushEnabled(false);
        setPushLoading(false);
        setInitialized(false);
        setSoundEnabled(
            localStorage.getItem("gns_sound_enabled") === "true"
        );
        setPermissionDenied(false);
        setNotificationError("");

        return;
    }

    let disposed = false;

    let cleanup;

    setInitialized(false);

    setPushEnabled(false);

    setPushLoading(true);

    setNotificationError("");

    const start = async () => {

      try {

        console.log(
          "[NOTIFICATION] Initialization started",
          {
            authenticated,
            userId,
            platform: Capacitor.getPlatform(),
            isAndroid,
            isWeb
          }
        );


        // ================================================
        // INITIALIZE ANDROID
        // ================================================

        if (isAndroid) {

          await createAndroidNotificationChannels();

          if (disposed) return;

          cleanup =
            await initializeAndroidNotifications(

              receiveNotification,

              openNotification

            );

        }


        // ================================================
        // INITIALIZE WEBSITE
        // ================================================

        else if (isWeb) {

          cleanup =
            await initializeWebNotifications(

              receiveNotification

            );

          if (
            typeof window.Notification !== "undefined"
          ) {

            console.log(
              "[WEB PUSH] Current permission:",
              Notification.permission
            );

            if (!disposed) {

              setPermissionDenied(
                Notification.permission === "denied"
              );
            }
          }
        }

        if (disposed) {

          await cleanup?.();
          cleanup = undefined;

          return;
        }


        // ================================================
        // AUTOMATIC DEVICE REGISTRATION
        // ================================================

        let enabled = false;

        if (isAndroid) {
          enabled = await enableAndroidNotifications(true);
        } else if (isWeb) {
          const permission =
            typeof window.Notification === "undefined"
              ? "unsupported"
              : Notification.permission;

          console.log("[WEB PUSH] Permission on initialization:", permission);

          if (permission === "granted") {
            enabled = await enableWebNotifications(false);
          }

          if (!disposed) {
            setPermissionDenied(permission === "denied");

            if (permission === "unsupported") {
              setNotificationError("Your browser does not support notifications.");
            } else if (permission === "granted" && !enabled) {
              setNotificationError("Permission is granted, but automatic device registration failed. Please retry.");
            }
          }
        }

        if (!disposed) {
          setPushEnabled(enabled);
          setSoundEnabled(
            localStorage.getItem("gns_sound_enabled") === "true"
          );

          if (enabled) {
            setPermissionDenied(false);
            setNotificationError("");
          }

          console.log("[NOTIFICATION] Automatic registration:", enabled);
        }

      } catch (error) {

        console.error(
          "[NOTIFICATION] Initialization failed",
          error
        );

        if (!disposed) {

          setPushEnabled(false);

          setNotificationError(
            error.message ||
            "Notification initialization failed."
          );
        }

      } finally {

        if (!disposed) {

          setInitialized(true);

          setPushLoading(false);
        }
      }
    };

    start();

    refreshUnreadCount();


    // ====================================================
    // REFRESH UNREAD COUNT EVERY 60 SECONDS
    // ====================================================

    const interval = setInterval(() => {

      if (
        document.visibilityState === "visible"
      ) {

        refreshUnreadCount();
      }

    }, 60000);


    // ====================================================
    // REFRESH WHEN USER RETURNS TO WEBSITE
    // ====================================================

    window.addEventListener(

      "focus",

      refreshUnreadCount

    );


    // ====================================================
    // CLEANUP
    // ====================================================

    return () => {

      disposed = true;

      const removeListeners = cleanup;
      cleanup = undefined;

      Promise.resolve().then(() => removeListeners?.()).catch(error => {
        console.error("[NOTIFICATION] Cleanup failed", error);
      });

      clearInterval(interval);

      window.removeEventListener(

        "focus",

        refreshUnreadCount

      );
    };

  }, [

    authenticated,

    userId,

    isAndroid,

    isWeb,

    refreshUnreadCount,

    receiveNotification,

    openNotification

  ]);


  // ======================================================
  // AUTO CLOSE NOTIFICATION TOAST
  // ======================================================

  useEffect(() => {

    if (!toast) return;

    const timeout = setTimeout(() => {

      setToast(null);

    }, 8000);

    return () => clearTimeout(timeout);

  }, [toast]);


  // ======================================================
  // MARK ALL NOTIFICATIONS AS READ
  // ======================================================

  const readAll = async () => {

    await markAllNotificationsAsRead();

    await refreshUnreadCount();
  };


  // ======================================================
  // RENDER
  // ======================================================

  return (

    <NotificationContext.Provider

      value={{

        unreadCount,

        latestNotification,

        pushEnabled,

        soundEnabled,

        pushLoading,

        initialized,

        permissionDenied,

        notificationError,

        isAndroid,

        isWeb,

        refreshUnreadCount,

        enableNotifications,

        enableSound,

        openNotification,

        readAll

      }}

    >

      {children}


      {/* ============================================= */}
      {/* ENABLE NOTIFICATION BANNER                    */}
      {/* ============================================= */}

      {authenticated &&
        initialized &&
        (isAndroid || isWeb) &&
        !pushEnabled && (

        <div className="gns-push-banner">

          <div className="gns-push-banner-icon">

            🔔

          </div>

          <div className="gns-push-banner-content">

            <strong>

              Enable Notifications

            </strong>

            <p>

              Get instant alerts for orders,
              order updates and customer activities.

            </p>

            {permissionDenied && (

              <span className="gns-push-error">

                Notifications are blocked.
                Please enable them in your browser
                or device settings.

              </span>
            )}

            {!permissionDenied &&
              notificationError && (

              <span className="gns-push-error">

                {notificationError}

              </span>
            )}

          </div>

          <button

            type="button"

            className="gns-push-enable-btn"

            onClick={enableNotifications}

            disabled={pushLoading}

          >

            {pushLoading

              ? "Enabling..."

              : "Enable"

            }

          </button>

        </div>

      )}


      {/* ============================================= */}
      {/* ENABLE WEBSITE SOUND                          */}
      {/* ============================================= */}

      {authenticated &&
        isWeb &&
        pushEnabled &&
        !soundEnabled && (

        <button

          type="button"

          className="gns-enable-sound-btn"

          onClick={enableSound}

        >

          🔊 Enable Notification Sound

        </button>

      )}


      {/* ============================================= */}
      {/* IN-APP NOTIFICATION TOAST                     */}
      {/* ============================================= */}

      {toast && (

        <div className="gns-notification-toast">

          <button

            className="gns-toast-content"

            onClick={() =>
              openNotification(toast)
            }

          >

            <strong>

              {toast.title}

            </strong>

            <span>

              {toast.message}

            </span>

          </button>

          <button

            className="gns-toast-close"

            onClick={() => setToast(null)}

            aria-label="Close notification"

          >

            ×

          </button>

        </div>

      )}

    </NotificationContext.Provider>

  );
};


// ========================================================
// CUSTOM NOTIFICATION HOOK
// ========================================================

export const useNotifications = () => {

  const context = useContext(NotificationContext);

  if (!context) {

    throw new Error(

      "NotificationProvider is missing"

    );
  }

  return context;
};