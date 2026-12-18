import { useEffect } from "react";
import { createPortal } from "react-dom";
import "./Loading.css";

const Loading = ({
  message = "",
  fullscreen = true,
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
        fullscreen
          ? "gns-loader-fullscreen"
          : "gns-loader-inline"
      }`}
      role="status"
      aria-live="polite"
      aria-label={message || "Loading"}
    >
      <div className="gns-loader-content">
        <div className="gns-loader-spinner" />

        {message && (
          <p className="gns-loader-message">
            {message}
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