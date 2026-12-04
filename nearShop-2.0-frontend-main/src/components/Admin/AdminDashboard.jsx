
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./AdminDashboard.css";
import { LINKS } from "../../constants/LinksUtility";
import axios from "axios";

const filters = ["PENDING", "ALL", "APPROVED", "REJECTED"];

const formatStatus = (status = "UNKNOWN") =>
  status.charAt(0) + status.slice(1).toLowerCase();

const errorMessage = (err, fallback) => {
  const data = err.response?.data;
  return data?.message || data?.error || (typeof data === "string" && data.trim() ? data : fallback);
};

const normalizeApplication = (app) => ({
  ...app,
  shopId: app.shopId ?? app.id,
  shopName: String(app.shopName || "Unnamed shop"),
  status: String(app.status || "UNKNOWN").toUpperCase(),
  applicationNo: app.applicationNo ?? app.shopId ?? app.id,
  history: Array.isArray(app.history) ? app.history.filter(Boolean).map(item => ({
    ...item, status: String(item.status || "UNKNOWN").toUpperCase()
  })) : []
});

export default function AdminDashboard() {
  const [applications, setApplications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("PENDING");
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const requestRef = useRef(null);
  const mutationRef = useRef(null);
  const submittingRef = useRef(false);

  const counts = useMemo(() => ({
    TOTAL: applications.length,
    PENDING: applications.filter(a => a.status === "PENDING").length,
    APPROVED: applications.filter(a => a.status === "APPROVED").length,
    REJECTED: applications.filter(a => a.status === "REJECTED").length
  }), [applications]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter(application => {
      const matchesStatus =
        activeFilter === "ALL" ||
        application.status === activeFilter;

      const searchableFields = [
        application.shopName,
        application.ownerName,
        application.applicationNo,
        application.email,
        application.phone,
        application.city,
        application.category
      ];

      const matchesSearch =
        !query ||
        searchableFields.some(value =>
          String(value || "").toLowerCase().includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [applications, activeFilter, search]);

  const selectFilter = filter => {
    setActiveFilter(filter);
    setExpandedId(null);
  };

  const openConfirmation = (application, status) => {
    setError("");
    setReason("");
    setConfirmation({ id: application.shopId, status, shopName: application.shopName });
  };

  const fetchApplications = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setApiError("");
    try {
      const response = await axios.get(
        `${LINKS.API_BASE_URL}/api/admin/shop-applications`,
        { withCredentials: true, params: { activeFilter: "ALL" }, signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      const rows = Array.isArray(response.data) ? response.data : response.data?.content;
      if (!Array.isArray(rows)) throw new Error("Invalid application response");
      const normalized = rows.filter(Boolean).map(normalizeApplication);
      if (normalized.some(app => app.shopId == null)) throw new Error("Missing shop identifier");
      setApplications(normalized);
    } catch (err) {
      if (!controller.signal.aborted) setApiError(errorMessage(err, "Unable to fetch applications. Please retry."));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
    return () => {
      requestRef.current?.abort();
      mutationRef.current?.abort();
    };
  }, [fetchApplications]);

  const closeConfirmation = useCallback(() => {
    if (submittingRef.current) return;
    setConfirmation(null);
    setReason("");
    setError("");
  }, []);

  useEffect(() => {
    if (!confirmation) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = event => { if (event.key === "Escape") closeConfirmation(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [confirmation, closeConfirmation]);

  const updateStatus = async () => {
    if (!confirmation || submittingRef.current) return;
    const { id, status: action } = confirmation;
    if (action === "REJECTED" && !reason.trim()) {
      setError("Please provide a rejection reason.");
      return;
    }
    const remark = reason.trim() || "Application verified and approved.";
    if (remark.length > 255) {
      setError("Reason must be 255 characters or fewer.");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    setNotice("");
    const controller = new AbortController();
    mutationRef.current = controller;
    try {
      const response = await axios.post(
        `${LINKS.API_BASE_URL}/api/admin/shop-applications/${encodeURIComponent(id)}/${action}`,
        {},
        { withCredentials: true, params: { remark }, signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (String(response.data).trim() !== action) {
        setError("Server did not confirm the requested status. Refresh and verify before retrying.");
        return;
      }
      // Reflect only the status confirmed by the server; history comes from GET.
      setApplications(previous => previous.map(app => app.shopId === id ? { ...app, status: action } : app));
      setConfirmation(null);
      setExpandedId(null);
      setReason("");
      setNotice(`Application ${action.toLowerCase()} successfully.`);
      await fetchApplications();
    } catch (err) {
      if (!controller.signal.aborted) setError(errorMessage(err, "Unable to confirm status update. Refresh before retrying."));
    } finally {
      submittingRef.current = false;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  };

  const getHistory = application => application.history || [];

  return (
    <div className="admin-dashboard">

      {/* Header */}
      <header className="admin-header">
        <div className="admin-brand">
          <div className="admin-brand-icon">N</div>
          <div>
            <h2>GETNEARSHOP</h2>
            <p>Administration Portal</p>
          </div>
        </div>

        <div className="admin-user">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <span>Super Admin</span>
          </div>
        </div>
      </header>

      <main className="admin-content">

        {/* Welcome */}
        <section className="admin-welcome">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>Shopkeeper Applications</h1>
            <p>Review, manage and verify shopkeeper registrations.</p>
          </div>

          <div className="total-applications">
            <span>Total Applications</span>
            <strong>{counts.TOTAL}</strong>
          </div>
        </section>

        {/* Statistics */}
        <section className="admin-stats">

          <button
            className={`stat-card pending-stat ${activeFilter === "PENDING" ? "stat-active" : ""}`}
            onClick={() => selectFilter("PENDING")}
          >
            <div className="stat-top">
              <span>Pending Review</span>
              <span className="stat-symbol">◷</span>
            </div>
            <strong>{counts.PENDING}</strong>
            <small>Awaiting admin action</small>
          </button>

          <button
            className={`stat-card approved-stat ${activeFilter === "APPROVED" ? "stat-active" : ""}`}
            onClick={() => selectFilter("APPROVED")}
          >
            <div className="stat-top">
              <span>Approved</span>
              <span className="stat-symbol">✓</span>
            </div>
            <strong>{counts.APPROVED}</strong>
            <small>Verified shopkeepers</small>
          </button>

          <button
            className={`stat-card rejected-stat ${activeFilter === "REJECTED" ? "stat-active" : ""}`}
            onClick={() => selectFilter("REJECTED")}
          >
            <div className="stat-top">
              <span>Rejected</span>
              <span className="stat-symbol">×</span>
            </div>
            <strong>{counts.REJECTED}</strong>
            <small>Rejected applications</small>
          </button>

        </section>

        {/* Application Management */}
        <section className="applications-section">

          <div className="applications-heading">
            <div>
              <h2>Registration Requests</h2>
              <p>Manage all shopkeeper applications in one place.</p>
            </div>
            <div className="admin-heading-actions">
              <button type="button" className="admin-refresh" disabled={loading || submitting} onClick={fetchApplications}>
                {loading ? "Refreshing…" : "↻ Refresh"}
              </button>
              <span className="application-count">
                {filteredApplications.length} Results
              </span>
            </div>
          </div>

          {/* Filters */}
          <div className="admin-toolbar">
            <div className="admin-filters">
              {filters.map(filter => (
                <button
                  key={filter}
                  onClick={() => selectFilter(filter)}
                  className={`filter-chip ${activeFilter === filter ? "filter-active" : ""}`}
                >
                  {formatStatus(filter)}
                  {filter !== "ALL" && (
                    <span>{counts[filter]}</span>
                  )}
                  {filter === "ALL" && (
                    <span>{counts.TOTAL}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="admin-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search applications..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {notice && <div className="admin-notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice("")}>×</button></div>}
          {apiError && <div className="admin-api-error" role="alert">{apiError}<button onClick={fetchApplications} disabled={loading || submitting}>Retry</button></div>}
          {/* List */}
          <div className="application-list">

            {loading ? (
              <div role="status" aria-label="Loading applications">
                {[1, 2, 3].map(i => <div key={i} className="admin-skeleton"><span /><span /><span /></div>)}
              </div>
            ) : apiError ? (
              <p className="admin-list-warning">Refresh to view current application data.</p>
            ) : filteredApplications.length === 0 ? (
              <div className="admin-empty">
                <div>⌕</div>
                <h3>No applications found</h3>
                <p>Try changing the filter or search keywords.</p>
                <button onClick={() => {
                  setSearch("");
                  selectFilter("ALL");
                }}>
                  Clear Filters
                </button>
              </div>
            ) : (
              filteredApplications.map(application => {
                const expanded = expandedId === application.shopId;

                return (
                  <article
                    className={`application-card ${expanded ? "application-expanded" : ""}`}
                    key={application.shopId}
                  >

                    <div className="application-top">
                      <div className="shop-heading">
                        <div className="shop-avatar">
                          <span>
                            {application.shopName?.charAt(0).toUpperCase() || "S"}
                          </span>

                          {application.logoUrl && (
                            <img
                              key={application.logoUrl}
                              src={application.logoUrl}
                              alt={application.shopName || "Shop logo"}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                        </div>

                        <div>
                          <h3>{application.shopName}</h3>
                          <p>
                            #{application.applicationNo}
                            <span> · </span>
                            {application.submittedDate}
                          </p>
                        </div>
                      </div>

                      <span className={`status-badge ${application.status.toLowerCase()}`}>
                        <span className="status-dot"></span>
                        {formatStatus(application.status)}
                      </span>
                    </div>

                    <div className="application-basic">
                      <div>
                        <label>OWNER</label>
                        <p>{application.ownerName}</p>
                      </div>

                      <div>
                        <label>LOCATION</label>
                        <p>{[application.city, application.state].filter(Boolean).join(", ") || "—"}</p>
                      </div>

                      <div>
                        <label>CATEGORY</label>
                        <p>{application.category}</p>
                      </div>
                    </div>

                    <button
                      className="view-details-btn"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(
                        expanded ? null : application.shopId
                      )}
                    >
                      {expanded ? "Hide Application Details" : "View Full Application Details"}
                      <span className={expanded ? "arrow-up" : ""}>⌄</span>
                    </button>

                    {expanded && (
                      <div className="application-details">

                        <h4>Applicant Information</h4>

                        <div className="details-grid">
                          {[
                            ["Application ID", application.applicationNo],
                            ["Shop Name", application.shopName],
                            ["Owner Name", application.ownerName],
                            ["Email Address", application.email],
                            ["Phone Number", application.phone],
                            ["Category", application.category],
                            ["City", application.city],
                            ["State", application.state],
                            ["PIN Code", application.pincode],
                            ["Submitted Date", application.submittedDate]
                          ].map(([label, value]) => (
                            <div className="detail-item" key={label}>
                              <label>{label}</label>
                              <p>{value ?? "—"}</p>
                            </div>
                          ))}
                        </div>

                        <div className="detail-description">
                          <label>Shop Description</label>
                          <p>{application.description || "—"}</p>
                        </div>

                        <div className="detail-description">
                          <label>Complete Address</label>
                          <p>
                            {[application.address, application.city, application.state, application.pincode].filter(Boolean).join(", ") || "—"}
                          </p>
                        </div>

                        {/* History */}
                        <div className="approval-history">
                          <h4>Approval History</h4>

                          {getHistory(application).length === 0 ? (
                            <p className="no-history">
                              No previous approval or rejection activity.
                            </p>
                          ) : (
                            getHistory(application).map((item, index) => (
                              <div className="history-item" key={index}>
                                <span className={`history-marker ${item.status.toLowerCase()}`}>
                                  {item.status === "APPROVED" ? "✓" : "×"}
                                </span>
                                <div>
                                  <strong>{formatStatus(item.status)}</strong>
                                  <p>{item.reason}</p>
                                  <small>{item.date}</small>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {application.status === "PENDING" ? (
                          <div className="application-actions">
                            <button
                              className="reject-btn"
                              onClick={() => openConfirmation(application, "REJECTED")}
                            >
                              × Reject Application
                            </button>

                            <button
                              className="approve-btn"
                              onClick={() => openConfirmation(application, "APPROVED")}
                            >
                              ✓ Approve Application
                            </button>
                          </div>
                        ) : ["APPROVED", "REJECTED"].includes(application.status) ? (
                          <div className={`final-status-message ${application.status.toLowerCase()}`}>
                            {application.status === "APPROVED"
                              ? "✓ This application has been approved."
                              : "× This application has been rejected."}
                          </div>
                        ) : <p>Unknown application status. Contact support.</p>}

                      </div>
                    )}

                  </article>
                );
              })
            )}

          </div>
        </section>
      </main>

      <footer className="admin-footer">
        <strong>GETNEARSHOP</strong>
        <span>Admin Management System</span>
      </footer>

      {/* Confirmation Modal */}
      {confirmation && (
        <div
          className="admin-modal-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              closeConfirmation();
            }
          }}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
          >
            <div className={`modal-icon ${confirmation.status.toLowerCase()}`}>
              {confirmation.status === "APPROVED" ? "✓" : "!"}
            </div>

            <h3 id="confirmation-title">
              {confirmation.status === "APPROVED"
                ? "Approve Application?"
                : "Reject Application?"}
            </h3>

            <p className="modal-shop-name">{confirmation.shopName}</p>
            <p>
              {confirmation.status === "APPROVED"
                ? "This shopkeeper will be approved and can access shopkeeper features."
                : "Please provide a reason for rejecting this shopkeeper application."}
            </p>

            {confirmation.status === "REJECTED" && (
              <div className="rejection-input">
                <label htmlFor="rejection-reason">Rejection Reason *</label>
                <textarea
                  id="rejection-reason"
                  value={reason}
                  onChange={e => {
                    setReason(e.target.value);
                    setError("");
                  }}
                  placeholder="Explain why this application is rejected..."
                  rows={3}
                  maxLength={255}
                  disabled={submitting}
                />
                <small className="reason-counter">{reason.length}/255</small>
              </div>
            )}

            {error && <p className="modal-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button
                className="cancel-btn"
                onClick={closeConfirmation}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                className={confirmation.status === "APPROVED" ? "approve-btn" : "reject-btn"}
                onClick={updateStatus}
                disabled={submitting}
              >
                {submitting ? "Submitting…" : `Confirm ${confirmation.status === "APPROVED" ? "Approval" : "Rejection"}`}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
