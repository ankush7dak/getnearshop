import { useEffect } from "react";
import { createPortal } from "react-dom";
import { FaStore } from "react-icons/fa";
import "./Loading.css";

const Loading = ({
  message = "Getting things ready...",
  fullscreen = true,
  showBrand = true,
}) => {

  useEffect(() => {
    if (!fullscreen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [fullscreen]);

  const loader = (
    <div
      className={`gns-loader-overlay ${
        fullscreen ? "gns-loader-fullscreen" : "gns-loader-inline"
      }`}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="gns-loader-card">

        {/* Animated spinner */}
        <div className="gns-loader-animation">
          <div className="gns-loader-ring" />

          <div className="gns-loader-icon">
            <FaStore aria-hidden="true" />
          </div>
        </div>

        {/* Application branding */}
        {showBrand && (
          <div className="gns-loader-brand">
            <span>GET</span>NEAR<span>SHOP</span>
          </div>
        )}

        {/* Loading message */}
        <p className="gns-loader-message">
          {message}
        </p>

        {/* Animated progress bar */}
        <div
          className="gns-loader-progress"
          aria-hidden="true"
        >
          <div className="gns-loader-progress-bar" />
        </div>

        {showBrand && (
          <p className="gns-loader-tagline">
            Your neighbourhood, connected.
          </p>
        )}

      </div>
    </div>
  );

  return fullscreen
    ? createPortal(loader, document.body)
    : loader;
};

export default Loading;