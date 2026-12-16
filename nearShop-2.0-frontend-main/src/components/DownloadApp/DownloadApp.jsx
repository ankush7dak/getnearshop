import { useEffect, useState } from "react";
import { FaDownload, FaEllipsisV } from "react-icons/fa";
import { Capacitor } from "@capacitor/core";
import "./DownloadApp.css";

const DownloadApp = () => {

  const [showDownload, setShowDownload] = useState(false);

  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {

    if (isNative || !showDownload) return;

    const timer = setTimeout(() => {
      setShowDownload(false);
    }, 5000);

    return () => clearTimeout(timer);

  }, [showDownload, isNative]);

  // Hide download widget inside native applications
  if (isNative) {
    return null;
  }

  return (
    <div className="download-widget">

      {showDownload ? (
        <a
          href="/downloads/getNearShop.apk"
          download="getNearShop.apk"
          className="download-action"
          aria-label="Download NearShop App"
        >
          <FaDownload />
        </a>
      ) : (
        <button
          type="button"
          className="download-dots"
          onClick={() => setShowDownload(true)}
          aria-label="Show download button"
        >
          <FaEllipsisV />
        </button>
      )}

      <p className="download-icon">Download App</p>

    </div>
  );
};

export default DownloadApp;