import { useEffect, useState } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import axios from "axios";

import "./AppUpdateManager.css";

const VERSION_URL = `${import.meta.env.VITE_APP_URL}` + "/downloads/version.json";

export default function AppUpdateManager() {

  const [update, setUpdate] = useState(null);
  const [forceUpdate, setForceUpdate] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const checkUpdate = async () => {

    if (Capacitor.getPlatform() !== "android") return;

    try {

      const appInfo = await App.getInfo();

      const currentVersionCode = Number(appInfo.build);

      const { data } = await axios.get(VERSION_URL, {
        params: {
          t: Date.now()
        },
        timeout: 10000
      });

      const latestVersionCode = Number(data.versionCode);
      const minimumVersionCode = Number(
        data.minimumVersionCode ?? 1
      );

      if (
        !Number.isInteger(currentVersionCode) ||
        !Number.isInteger(latestVersionCode) ||
        !Number.isInteger(minimumVersionCode) ||
        minimumVersionCode > latestVersionCode
      ) {
        throw new Error("Invalid version information");
      }

      console.log("Installed version:", currentVersionCode);
      console.log("Latest version:", latestVersionCode);

      if (latestVersionCode > currentVersionCode) {

        const downloadUrl = new URL(data.downloadUrl);

        if (
          downloadUrl.protocol !== "https:" ||
          downloadUrl.hostname !== "getnearshop.in" ||
          !downloadUrl.pathname.startsWith("/downloads/") ||
          !downloadUrl.pathname.endsWith(".apk")
        ) {
          throw new Error("Invalid download URL");
        }

        setUpdate(data);

        setForceUpdate(
          currentVersionCode < minimumVersionCode
        );

      } else {

        setUpdate(null);
        setForceUpdate(false);

      }

    } catch (error) {
      console.error("App update check failed:", error);
    }
  };

  useEffect(() => {
    checkUpdate();
  }, []);

  const downloadUpdate = async () => {

    if (!update || downloading) return;

    try {

      setDownloading(true);
      setError("");

      await Browser.open({
        url: update.downloadUrl
      });

    } catch (error) {

      console.error("Download failed:", error);
      setError("Unable to download. Please try again.");

    } finally {

      setDownloading(false);

    }
  };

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
          <p className="app-update-error">
            {error}
          </p>
        )}

        <button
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
            className="app-update-later"
            onClick={() => setUpdate(null)}
          >
            Remind me later
          </button>
        )}

      </div>

    </div>
  );
}