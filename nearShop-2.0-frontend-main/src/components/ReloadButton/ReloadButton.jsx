
import React, { useState } from "react";
import { FaSyncAlt } from "react-icons/fa";
import "./ReloadButton.css";

const ReloadButton = ({ onReload, title = "Reload Page" }) => {
  const [loading, setLoading] = useState(false);

  const handleReload = async () => {
    if (loading) return;

    setLoading(true);

    try {
      if (onReload) {
        await onReload();
      } else {
        window.location.reload();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      className={`reload-btn ${loading ? "loading" : ""}`}
      onClick={handleReload}
      disabled={loading}
      title={title}
      aria-label={title}
    >
      <FaSyncAlt />
    </button>
  );
};

export default ReloadButton;
