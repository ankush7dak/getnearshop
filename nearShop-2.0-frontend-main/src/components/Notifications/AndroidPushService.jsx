import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { registerDevice } from "./NotificationService";
import { createAndroidNotificationChannels } from "./AndroidNotificationChannels";

const isAndroid = () => Capacitor.getPlatform() === "android";
let activeSession = null;

const completeRegistration = (session, success) => {
  const pending = session.pending;
  if (!pending) return;
  session.pending = null;
  clearTimeout(pending.timeout);
  pending.resolve(success);
};

const invoke = (callback, data) => {
  Promise.resolve().then(() => callback?.(data)).catch(error => {
    console.error("[ANDROID PUSH] Callback failed", error);
  });
};

const normalize = (notification) => ({
  ...notification.data,
  title: notification.title || notification.data?.title || "GetNearShop",
  message: notification.body || notification.data?.message || "You have a new notification"
});

// Attach listeners once per authenticated session, BEFORE calling enable.
export const initializeAndroidNotifications = async (onReceived, onClicked) => {
  if (!isAndroid()) return async () => {};
  if (activeSession) throw new Error("Android push listeners already initialized");

  const session = { listeners: [], pending: null, ready: false, closed: false };
  activeSession = session;
  const isActive = () => activeSession === session && !session.closed;
  const cleanup = async () => {
    session.closed = true;
    if (activeSession === session) activeSession = null;
    completeRegistration(session, false);
    await Promise.allSettled(session.listeners.splice(0).map(listener => listener.remove()));
  };

  try {
    await createAndroidNotificationChannels();
    session.listeners.push(await PushNotifications.addListener("registration", async token => {
      if (!isActive()) return;
      const pending = session.pending;
      try {
        if (!token?.value) throw new Error("Empty Android FCM token");
        await registerDevice(token.value, "ANDROID");
        if (isActive() && session.pending === pending) completeRegistration(session, true);
        console.log("[ANDROID PUSH] Backend device registration succeeded");
      } catch (error) {
        console.error("[ANDROID PUSH] Device registration failed", error);
        if (isActive() && session.pending === pending) completeRegistration(session, false);
      }
    }));
    session.listeners.push(await PushNotifications.addListener("registrationError", error => {
      if (!isActive()) return;
      console.error("[ANDROID PUSH] FCM registration failed", error);
      completeRegistration(session, false);
    }));
    session.listeners.push(await PushNotifications.addListener("pushNotificationReceived", notification => {
      if (isActive()) invoke(onReceived, normalize(notification));
      // The native notification channel handles sound; do not play browser audio here.
    }));
    session.listeners.push(await PushNotifications.addListener("pushNotificationActionPerformed", action => {
      if (isActive()) invoke(onClicked, normalize(action.notification));
    }));
    session.ready = true;
    console.log("[ANDROID PUSH] Listeners initialized");
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
};

// Request permission and return true only after backend registration succeeds.
export const enableAndroidNotifications = async (requestPermission = true) => {
  if (!isAndroid()) return false;
  const session = activeSession;
  if (!session?.ready || session.closed) {
    console.error("[ANDROID PUSH] Initialize listeners before enabling push");
    return false;
  }
  try {
    let permission = await PushNotifications.checkPermissions();
    if (requestPermission && ["prompt", "prompt-with-rationale"].includes(permission.receive)) {
      permission = await PushNotifications.requestPermissions();
    }
    if (permission.receive !== "granted" || activeSession !== session || session.closed) return false;
    if (session.pending) return session.pending.promise;

    let resolve;
    const promise = new Promise(r => { resolve = r; });
    const pending = { promise, resolve, timeout: null };
    session.pending = pending;
    pending.timeout = setTimeout(() => {
      if (session.pending === pending) {
        console.error("[ANDROID PUSH] Registration timed out");
        completeRegistration(session, false);
      }
    }, 30000);
    try {
      await PushNotifications.register();
    } catch (error) {
      console.error("[ANDROID PUSH] Register failed", error);
      if (session.pending === pending) completeRegistration(session, false);
    }
    return promise;
  } catch (error) {
    console.error("[ANDROID PUSH] Enable failed", error);
    return false;
  }
};

// Optional compatibility with imports of the older channel helper.
export const createAndroidChannels = createAndroidNotificationChannels;
