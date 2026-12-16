import {
  getMessaging,
  getToken,
  onMessage,
  isSupported
} from "firebase/messaging";

import { Capacitor } from "@capacitor/core";


import { registerDevice } from "./NotificationService";

import { playNotificationSound } from "./NotificationSound";



// ========================================================
// CHECK WEB PLATFORM
// ========================================================

const isWeb = () => {

  return Capacitor.getPlatform() === "web";

};


// ========================================================
// WAIT FOR SPECIFIC SERVICE WORKER
// ========================================================

const waitForServiceWorker = async (registration) => {

  const startTime = Date.now();

  while (!registration.active) {

    if (Date.now() - startTime > 15000) {

      throw new Error(
        "Firebase service worker activation timed out"
      );

    }

    await new Promise(resolve =>
      setTimeout(resolve, 200)
    );

  }

  return registration;

};


// ========================================================
// ENABLE WEB PUSH NOTIFICATIONS
// ========================================================

export const enableWebNotifications = async (
  requestPermission = false
) => {

  if (!isWeb()) return false;

  let stage = "INITIALIZATION";

  console.log("[WEB PUSH] IN - enableWebNotifications");

  try {

    // Check browser support

    stage = "BROWSER_SUPPORT";

    if (
      !window.isSecureContext ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    ) {

      console.warn(
        "[WEB PUSH] Browser notifications not supported"
      );

      return false;

    }


    // Check permission

    stage = "PERMISSION";

    let permission = Notification.permission;

    if (
      requestPermission &&
      permission === "default"
    ) {

      permission =
        await Notification.requestPermission();

    }

    if (permission !== "granted") {

      console.warn(
        "[WEB PUSH] Notification permission not granted"
      );

      return false;

    }


    // Check Firebase support

    stage = "FIREBASE_SUPPORT";

    if (!(await isSupported())) {

      console.warn(
        "[WEB PUSH] Firebase messaging not supported"
      );

      return false;

    }


    // Validate VAPID key

    stage = "VAPID_VALIDATION";

    const vapidKey =
      import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();

    if (
      !vapidKey ||
      !/^B[A-Za-z0-9_-]{86}$/.test(vapidKey)
    ) {

      throw new Error(
        "Invalid Firebase VAPID public key"
      );

    }


    // Register service worker

    stage = "SERVICE_WORKER_REGISTRATION";

    const registration =
      await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
      );


    // Wait for Firebase service worker

    stage = "SERVICE_WORKER_ACTIVATION";

    await waitForServiceWorker(registration);


    // Generate FCM token

    stage = "FCM_TOKEN_GENERATION";

    const { firebaseApp } = await import("./firebaseConfig");
    const messaging = getMessaging(firebaseApp);

    const token = await getToken(messaging, {

      vapidKey,

      serviceWorkerRegistration: registration

    });

    if (!token) {

      throw new Error("Firebase returned an empty FCM token");

    }

    console.log(
      "[WEB PUSH] FCM token generated successfully"
    );


    // Register token with backend

    stage = "BACKEND_DEVICE_REGISTRATION";

    const response =
      await registerDevice(token, "WEB");

    console.log(
      "[WEB PUSH] Backend registration successful",
      {
        status: response?.status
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

  if (!isWeb()) return () => {};

  console.log(
    "[WEB PUSH] IN - initializeWebNotifications"
  );

  try {

    if (!(await isSupported())) {

      return () => {};

    }

    const { firebaseApp } = await import("./firebaseConfig");
    const messaging = getMessaging(firebaseApp);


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


        // Update notification context

        Promise.resolve()
          .then(() => onReceived?.(notification))
          .catch(error => {

            console.error(
              "[WEB PUSH] Notification callback failed",
              error
            );

          });


        // Play notification sound

        if (document.visibilityState === "visible") {

          Promise.resolve()
            .then(() =>
              playNotificationSound(notification.type)
            )
            .catch(error => {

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
      error
    );

    throw error;

  } finally {

    console.log(
      "[WEB PUSH] OUT - initializeWebNotifications"
    );

  }

};
