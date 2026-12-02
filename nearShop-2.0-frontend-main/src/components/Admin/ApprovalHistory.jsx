
import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  FaHistory,
  FaCheckCircle,
  FaTimesCircle,
  FaArrowLeft,
  FaSyncAlt,
} from "react-icons/fa";

import AdminApi from "./AdminApi";
import "./Admin.css";

export default function ApprovalHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const applicationId = searchParams.get("applicationId");

  useEffect(() => {
    fetchHistory();
  }, [applicationId]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const data = applicationId
        ? await AdminApi.getApprovalHistory(applicationId)
        : await AdminApi.getAllHistory();

      const list = Array.isArray(data)
        ? data
        : data?.content || data?.history || [];

      setHistory(list);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load approval history."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-page">

      <div className="admin-page-heading">
        <div>
          <h1>Approval History</h1>
          <p>
            Complete record of shopkeeper application decisions.
            {applicationId && ` Application #${applicationId}`}
          </p>
        </div>

        <button
          className="admin-secondary-btn"
          onClick={fetchHistory}
          disabled={loading}
        >
          <FaSyncAlt /> Refresh
        </button>
      </div>

      {applicationId && (
        <button
          className="admin-back-btn"
          onClick={() =>
            navigate(`/admin/shop-approvals/${applicationId}`)
          }
        >
          <FaArrowLeft /> Back to Application
        </button>
      )}

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-panel">

        <div className="admin-panel-heading">
          <div>
            <h2><FaHistory /> Decision Records</h2>
            <p>Every approval and rejection is recorded.</p>
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Loading history...</div>
        ) : history.length === 0 ? (
          <div className="admin-empty">
            No approval or rejection history available.
          </div>
        ) : (
          <div className="admin-history-list">

            {history.map((item, index) => {
              const approved = item.action === "APPROVED";

              return (
                <div
                  className="admin-history-item"
                  key={item.id || index}
                >

                  <div className={`admin-history-icon ${approved ? "approved" : "rejected"}`}>
                    {approved
                      ? <FaCheckCircle />
                      : <FaTimesCircle />}
                  </div>

                  <div className="admin-history-content">

                    <div className="admin-history-top">
                      <div>
                        <h3>
                          {approved
                            ? "Application Approved"
                            : "Application Rejected"}
                        </h3>

                        <p>
                          {item.shopName ||
                            `Application #${item.shopId}`}
                        </p>
                      </div>

                      <span className={`admin-status ${approved ? "approved" : "rejected"}`}>
                        {item.action}
                      </span>
                    </div>

                    <div className="admin-history-meta">
                      <span>
                        Admin: {item.adminName || item.adminEmail || item.adminId || "-"}
                      </span>

                      <span>
                        {item.actionDate
                          ? new Date(item.actionDate).toLocaleString("en-IN")
                          : "-"}
                      </span>
                    </div>

                    <div className="admin-history-remark">
                      <strong>Admin Remark:</strong>
                      <p>{item.remark || "No remark provided."}</p>
                    </div>

                    <div className="admin-history-status">
                      <span>
                        {item.previousStatus || "-"}
                      </span>
                      <span>→</span>
                      <strong>{item.newStatus || item.action}</strong>
                    </div>

                    {item.shopId && (
                      <button
                        className="admin-text-btn"
                        onClick={() =>
                          navigate(`/admin/shop-approvals/${item.shopId}`)
                        }
                      >
                        View Application
                      </button>
                    )}

                  </div>
                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}
