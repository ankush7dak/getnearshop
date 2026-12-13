import {
  getMessaging,
  getToken,
  onMessage,
  isSupported
} from "firebase/messaging";

import { firebaseApp } from
  "../firebase/firebaseConfig";

import { registerDevice } from
  "./NotificationService";

import { playNotificationSound } from
  "./NotificationSound";


// ========================================================
// ENABLE WEB PUSH NOTIFICATIONS
// ========================================================

export const enableWebNotifications = async (
  requestPermission = true
) => {

  let stage = "INITIALIZATION";

  console.log(
    "[WEB PUSH] IN - enableWebNotifications"
  );

  try {

    // ====================================================
    // CHECK BROWSER SUPPORT
    // ====================================================

    stage = "BROWSER_SUPPORT";

    console.log("[WEB PUSH] Browser information", {
      origin: window.location.origin,
      secureContext: window.isSecureContext,
      notificationSupported: "Notification" in window,
      serviceWorkerSupported: "serviceWorker" in navigator
    });

    if (
      !window.isSecureContext ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    ) {

      console.error(
        "[WEB PUSH] Browser does not support notifications"
      );

      return false;
    }


    // ====================================================
    // CHECK NOTIFICATION PERMISSION
    // ====================================================

    stage = "PERMISSION";

    let permission = Notification.permission;

    console.log(
      "[WEB PUSH] Current permission:",
      permission
    );

    if (
      requestPermission &&
      permission === "default"
    ) {

      permission =
        await Notification.requestPermission();
    }

    console.log(
      "[WEB PUSH] Final permission:",
      permission
    );

    if (permission !== "granted") {

      console.warn(
        "[WEB PUSH] Permission not granted"
      );

      return false;
    }


    // ====================================================
    // CHECK FIREBASE SUPPORT
    // ====================================================

    stage = "FIREBASE_SUPPORT";

    const supported = await isSupported();

    console.log(
      "[WEB PUSH] Firebase supported:",
      supported
    );

    if (!supported) {

      return false;
    }


    // ====================================================
    // VALIDATE VAPID KEY
    // ====================================================

    stage = "VAPID_VALIDATION";

    const vapidKey =
      import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();

    console.log(
      "[WEB PUSH] VAPID key length:",
      vapidKey?.length || 0
    );

    if (
      !vapidKey ||
      !/^B[A-Za-z0-9_-]{86}$/.test(vapidKey)
    ) {

      throw new Error(
        "Invalid Firebase VAPID public key"
      );
    }


    // ====================================================
    // FIREBASE CONFIGURATION
    // ====================================================

    console.log("[WEB PUSH] Firebase configuration", {
      projectId: firebaseApp.options.projectId,
      appId: firebaseApp.options.appId,
      messagingSenderId:
        firebaseApp.options.messagingSenderId
    });


    // ====================================================
    // REGISTER SERVICE WORKER
    // ====================================================

    stage = "SERVICE_WORKER_REGISTRATION";

    console.log(
      "[WEB PUSH] Registering service worker"
    );

    const registration =
      await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
      );

    console.log(
      "[WEB PUSH] Service worker registered",
      registration.scope
    );


    // ====================================================
    // WAIT FOR SERVICE WORKER ACTIVATION
    // ====================================================

    stage = "SERVICE_WORKER_ACTIVATION";

    let timeoutId;

    try {

      await Promise.race([

        navigator.serviceWorker.ready,

        new Promise((_, reject) => {

          timeoutId = setTimeout(() => {

            reject(
              new Error(
                "Service worker activation timed out"
              )
            );

          }, 15000);
        })

      ]);

    } finally {

      clearTimeout(timeoutId);
    }

    console.log(
      "[WEB PUSH] Service worker state:",
      registration.active?.state
    );

    if (!registration.active) {

      throw new Error(
        "Firebase service worker is not active"
      );
    }


    // ====================================================
    // GENERATE FCM TOKEN
    // ====================================================

    stage = "FCM_TOKEN_GENERATION";

    const messaging =
      getMessaging(firebaseApp);

    console.log(
      "[WEB PUSH] Requesting Firebase FCM token"
    );

    const token = await getToken(messaging, {

      vapidKey,

      serviceWorkerRegistration: registration

    });

    if (!token) {

      throw new Error(
        "Firebase returned an empty FCM token"
      );
    }

    console.log(
      "[WEB PUSH] FCM token generated | length:",
      token.length
    );


    // ====================================================
    // REGISTER DEVICE IN BACKEND
    // ====================================================

    stage = "BACKEND_DEVICE_REGISTRATION";

    console.log(
      "[WEB PUSH] Calling backend registration API"
    );

    const response =
      await registerDevice(token, "WEB");

    console.log(
      "[WEB PUSH] Backend registration successful",
      {
        status: response.status
      }
    );

    return true;

  } catch (error) {

    console.error(
      "[WEB PUSH] FAILED",
      {
        stage,
        code: error.code,
        message: error.message,
        httpStatus: error.response?.status
      }
    );

    // Allow NotificationContext to display the error.
    throw error;

  } finally {

    console.log(
      "[WEB PUSH] OUT - enableWebNotifications"
    );
  }
};


// ========================================================
// INITIALIZE FOREGROUND NOTIFICATIONS
// ========================================================

export const initializeWebNotifications = async (
  onReceived
) => {

  console.log(
    "[WEB PUSH] IN - initializeWebNotifications"
  );

  try {

    if (!(await isSupported())) {

      console.warn(
        "[WEB PUSH] Firebase messaging not supported"
      );

      return () => {};
    }

    const messaging =
      getMessaging(firebaseApp);

    const unsubscribe = onMessage(
      messaging,
      (payload) => {

        console.log(
          "[WEB PUSH] Foreground notification received",
          payload.data?.notificationId
        );

        const notification = {

          ...payload.data,

          title:
            payload.notification?.title ||
            payload.data?.title ||
            "GetNearShop",

          message:
            payload.notification?.body ||
            payload.data?.message ||
            "You have a new notification"

        };

        // Update notification toast and bell icon.

        onReceived?.(notification);

        // Play notification sound independently.

        if (
          document.visibilityState === "visible"
        ) {

          Promise.resolve()
            .then(() =>
              playNotificationSound(
                notification.type
              )
            )
            .catch((error) => {

              console.error(
                "[WEB PUSH] Sound playback failed",
                error
              );

            });
        }
      }
    );

    console.log(
      "[WEB PUSH] Foreground listener initialized"
    );

    return () => {

      unsubscribe();

      console.log(
        "[WEB PUSH] Foreground listener removed"
      );
    };

  } catch (error) {

    console.error(
      "[WEB PUSH] Initialization failed",
      error.message
    );

    throw error;

  } finally {

    console.log(
      "[WEB PUSH] OUT - initializeWebNotifications"
    );
  }
};