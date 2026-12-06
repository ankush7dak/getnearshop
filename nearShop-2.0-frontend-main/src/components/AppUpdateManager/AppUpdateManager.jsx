import { useEffect, useState, useRef, useCallback } from "react";
import { App } from "@capacitor/app";
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { Browser } from "@capacitor/browser";

import "./AppUpdateManager.css";

const APP_URL = (
  import.meta.env.VITE_APP_URL || "https://getnearshop.in"
).trim().replace(/\/+$/, "");

const VERSION_URL = `${APP_URL}/downloads/version.json`;

const ALLOWED_HOSTS = [
  "getnearshop.in",
  "www.getnearshop.in"
];

// Enable temporarily for testing
const DEBUG = true;

const debug = (message) => {
  console.log("[AppUpdateManager]", message);
};

const notifyError = (message) => {
  console.error("[AppUpdateManager]", message);

  if (DEBUG) {
    alert(message);
  }
};

const isValidVersion = (version) => {
  return Number.isSafeInteger(version) && version > 0;
};

const validateDownloadUrl = (value) => {

  if (typeof value !== "string" || !value.trim()) {
    throw new Error("APK download URL is missing");
  }

  const url = new URL(value);

  if (
    url.protocol !== "https:" ||
    !ALLOWED_HOSTS.includes(url.hostname) ||
    url.username ||
    url.password ||
    !url.pathname.startsWith("/downloads/") ||
    !url.pathname.toLowerCase().endsWith(".apk")
  ) {
    throw new Error("Invalid APK download URL");
  }

  return url.href;
};

export default function AppUpdateManager() {

  const [update, setUpdate] = useState(null);
  const [forceUpdate, setForceUpdate] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const checkingRef = useRef(false);
  const mountedRef = useRef(false);
  const dismissedVersionRef = useRef(null);
  const downloadingRef = useRef(false);

  // ---------------------------------------
  // CHECK APPLICATION UPDATE
  // ---------------------------------------

  const checkUpdate = useCallback(async () => {

    if (Capacitor.getPlatform() !== "android") return;

    if (checkingRef.current) return;

    checkingRef.current = true;

    try {

      debug("Checking for application updates");
      debug(`Version URL: ${VERSION_URL}`);

      const appInfo = await App.getInfo();

      const currentVersionCode = Number(appInfo.build);

      debug(`Installed version: ${appInfo.version}`);
      debug(`Installed versionCode: ${currentVersionCode}`);

      if (!isValidVersion(currentVersionCode)) {
        throw new Error("Invalid installed versionCode");
      }

      // Native HTTP request avoids WebView CORS issues

      const response = await CapacitorHttp.get({

        url: VERSION_URL,

        params: {
          t: String(Date.now())
        },

        headers: {
          Accept: "application/json",
          "Cache-Control": "no-cache"
        },

        connectTimeout: 10000,
        readTimeout: 15000,

        responseType: "json"

      });

      debug(`HTTP status: ${response.status}`);

      if (response.status !== 200) {
        throw new Error(
          `Version check failed: HTTP ${response.status}`
        );
      }

      let data = response.data;

      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          throw new Error(
            "Server did not return valid JSON. Check version.json URL."
          );
        }
      }

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        throw new Error("Invalid version.json response");
      }

      debug(`Server response: ${JSON.stringify(data)}`);

      const latestVersionCode = Number(data.versionCode);

      const minimumVersionCode = Number(
        data.minimumVersionCode ?? 1
      );

      if (
        !isValidVersion(latestVersionCode) ||
        !isValidVersion(minimumVersionCode) ||
        minimumVersionCode > latestVersionCode
      ) {
        throw new Error("Invalid server version information");
      }

      debug(`Latest versionCode: ${latestVersionCode}`);
      debug(`Minimum versionCode: ${minimumVersionCode}`);

      if (!mountedRef.current) return;

      // No update required

      if (latestVersionCode <= currentVersionCode) {

        setUpdate(null);
        setForceUpdate(false);

        debug("Application is already up to date");

        return;
      }

      // Validate download URL

      const downloadUrl = validateDownloadUrl(
        data.downloadUrl
      );

      const mandatory =
        currentVersionCode < minimumVersionCode;

      // Respect "Remind me later" during current session

      if (
        !mandatory &&
        dismissedVersionRef.current === latestVersionCode
      ) {
        return;
      }

      setError("");

      setUpdate({
        versionCode: latestVersionCode,
        versionName: String(
          data.versionName || latestVersionCode
        ),
        downloadUrl,
        releaseNotes: String(
          data.releaseNotes ||
          "Performance improvements and bug fixes."
        )
      });

      setForceUpdate(mandatory);

      debug("New update available");
      debug(`Mandatory update: ${mandatory}`);

    } catch (err) {

      if (mountedRef.current) {
        notifyError(
          `App update check failed:\n${err.message || err}`
        );
      }

    } finally {

      checkingRef.current = false;

    }

  }, []);

  // ---------------------------------------
  // CHECK ON STARTUP AND APP RESUME
  // ---------------------------------------

  useEffect(() => {

    if (Capacitor.getPlatform() !== "android") return;

    mountedRef.current = true;

    let listener;
    let disposed = false;

    checkUpdate();

    App.addListener("appStateChange", ({ isActive }) => {

      if (isActive && !disposed) {
        checkUpdate();
      }

    }).then((handle) => {

      if (disposed) {
        handle.remove();
      } else {
        listener = handle;
      }

    }).catch((err) => {

      console.error(
        "Unable to register app state listener:",
        err
      );

    });

    return () => {

      disposed = true;
      mountedRef.current = false;

      listener?.remove();

    };

  }, [checkUpdate]);

  // ---------------------------------------
  // DOWNLOAD UPDATE
  // ---------------------------------------

  const downloadUpdate = async () => {

    if (!update || downloadingRef.current) return;

    downloadingRef.current = true;

    try {

      setDownloading(true);
      setError("");

      const downloadUrl = validateDownloadUrl(
        update.downloadUrl
      );

      await Browser.open({
        url: downloadUrl
      });

    } catch (err) {

      console.error("APK download failed:", err);

      if (mountedRef.current) {
        setError(
          "Unable to open download. Please try again."
        );
      }

    } finally {

      downloadingRef.current = false;

      if (mountedRef.current) {
        setDownloading(false);
      }

    }

  };

  // ---------------------------------------
  // DISMISS OPTIONAL UPDATE
  // ---------------------------------------

  const dismissUpdate = () => {

    if (forceUpdate) return;

    dismissedVersionRef.current = update?.versionCode;

    setUpdate(null);
    setError("");

  };

  // ---------------------------------------
  // UPDATE POPUP
  // ---------------------------------------

  if (!update) return null;

  return (

    <div className="app-update-overlay">

      <div
        className="app-update-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-update-title"
      >

        <div className="app-update-icon">
          ⬇
        </div>

        <h2 id="app-update-title">

          {forceUpdate
            ? "Update Required"
            : "New Update Available"}

        </h2>

        <span className="app-update-version">

          GetNearShop v{update.versionName}

        </span>

        <p className="app-update-description">

          {forceUpdate
            ? "Please update your application to continue."
            : "A new version of GetNearShop is available."}

        </p>

        <div className="app-update-notes">

          <strong>What's new</strong>

          <p>{update.releaseNotes}</p>

        </div>

        {error && (

          <p
            className="app-update-error"
            role="alert"
          >
            {error}
          </p>

        )}

        <button
          type="button"
          className="app-update-download"
          onClick={downloadUpdate}
          disabled={downloading}
        >

          {downloading
            ? "Opening download..."
            : "Update Now"}

        </button>

        {!forceUpdate && (

          <button
            type="button"
            className="app-update-later"
            onClick={dismissUpdate}
            disabled={downloading}
          >

            Remind me later

          </button>

        )}

      </div>

    </div>

  );

}