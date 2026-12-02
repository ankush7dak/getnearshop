
import React, { useEffect, useMemo, useState } from "react";
import "./AdminDashboard.css";
import { LINKS } from "../../constants/LinksUtility";
import axios from "axios";

const initialApplications = [
  {
    id: 1001,
    applicationNo: "NS1001",
    shopName: "Fresh Mart",
    ownerName: "Rahul Kumar",
    email: "rahul@gmail.com",
    phone: "9876543210",
    category: "Grocery",
    address: "Tower Chowk",
    city: "Gaya",
    state: "Bihar",
    pincode: "823001",
    description: "A local grocery store providing daily essentials.",
    submittedDate: "26 Nov 2026",
    status: "PENDING",
    history: []
  },
  {
    id: 1002,
    applicationNo: "NS1002",
    shopName: "Sharma General Store",
    ownerName: "Amit Sharma",
    email: "amit@gmail.com",
    phone: "9876543211",
    category: "General Store",
    address: "Civil Lines",
    city: "Gaya",
    state: "Bihar",
    pincode: "823001",
    description: "General store offering household products.",
    submittedDate: "25 Nov 2026",
    status: "APPROVED",
    history: [
      { status: "APPROVED", date: "26 Nov 2026", reason: "Application verified" }
    ]
  },
  {
    id: 1003,
    applicationNo: "NS1003",
    shopName: "City Fashion",
    ownerName: "Rohit Singh",
    email: "rohit@gmail.com",
    phone: "9876543212",
    category: "Clothing",
    address: "Station Road",
    city: "Gaya",
    state: "Bihar",
    pincode: "823002",
    description: "Retail clothing and fashion accessories.",
    submittedDate: "24 Nov 2026",
    status: "REJECTED",
    history: [
      { status: "REJECTED", date: "25 Nov 2026", reason: "Incomplete application documents" }
    ]
  },
  {
    id: 1004,
    applicationNo: "NS1004",
    shopName: "Daily Needs Store",
    ownerName: "Suresh Kumar",
    email: "suresh@gmail.com",
    phone: "9876543213",
    category: "Grocery",
    address: "AP Colony",
    city: "Gaya",
    state: "Bihar",
    pincode: "823001",
    description: "Daily groceries and household essentials.",
    submittedDate: "23 Nov 2026",
    status: "PENDING",
    history: []
  }
];

const filters = ["PENDING", "ALL", "APPROVED", "REJECTED"];

const formatStatus = (status) =>
  status.charAt(0) + status.slice(1).toLowerCase();

export default function AdminDashboard() {
  const [applications, setApplications] = useState(initialApplications);
  const [activeFilter, setActiveFilter] = useState("PENDING");
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading,setLoading] = useState(false);
  const [reload,setReload] = useState(false);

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
    setConfirmation({ id: application.shopId, status });
  };

const fetchApplications = async () => {
  try {
    setLoading(true);
    //setApiError("");

    const response = await axios.get(
      `${LINKS.API_BASE_URL}/api/admin/shop-applications`,
      {
        withCredentials: true,
        params :{activeFilter : activeFilter}
      }
    );

    setApplications(response.data);

  } catch (error) {
    console.error(error);

    setApiError(
      error.response?.data?.message ||
      "Unable to fetch applications."
    );

  } finally {
    setLoading(false);
  }
};
useEffect(()=>{
    fetchApplications();
},[reload,activeFilter]);

  
const updateStatus = async () => {
  if (!confirmation) return;

  if (
    confirmation.status === "REJECTED" &&
    !reason.trim()
  ) {
    setError("Please provide a rejection reason.");
    return;
  }

  setError("");

  const action =
    confirmation.status === "APPROVED"
      ? "APPROVED"
      : "REJECTED";

  const remark =
    reason.trim() ||
    "Application verified and approved.";

  try {
    const response = await axios.post(
      `${LINKS.API_BASE_URL}/api/admin/shop-applications/${confirmation.id}/${action}`,
      {
        
      },
      {
        withCredentials: true,
        params :{remark :remark},
       
      }
    );
    if(response.data == "APPROVED" || response.data == "REJECTED"){
        setReload(!reload);
        fetchApplications();
    }

    const now = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    // Update UI only after successful API response
    setApplications(previous =>
      previous.map(application => {
        if (application.shopId !== confirmation.id) {
          return application;
        }

        return {
          ...application,
          status: confirmation.status,
          history: [
            ...(application.history || []),
            {
              status: confirmation.status,
              date: now,
              reason: remark
            }
          ]
        };
      })
    );

    setConfirmation(null);
    setExpandedId(null);
    setReason("");

    console.log("Application status updated:", response.data);

  } catch (err) {
    console.error("Status update failed:", err);

    setError(
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Unable to update application status. Please try again."
    );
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
            <span className="application-count">
              {filteredApplications.length} Results
            </span>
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

          {/* List */}
          <div className="application-list">

            {filteredApplications.length === 0 ? (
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
                          {application.shopName.charAt(0).toUpperCase()}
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
                        <p>{application.city}, {application.state}</p>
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
                              <p>{value}</p>
                            </div>
                          ))}
                        </div>

                        <div className="detail-description">
                          <label>Shop Description</label>
                          <p>{application.description}</p>
                        </div>

                        <div className="detail-description">
                          <label>Complete Address</label>
                          <p>
                            {application.address}, {application.city},{" "}
                            {application.state} - {application.pincode}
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
                        ) : (
                          <div className={`final-status-message ${application.status.toLowerCase()}`}>
                            {application.status === "APPROVED"
                              ? "✓ This application has been approved."
                              : "× This application has been rejected."}
                          </div>
                        )}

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
              setConfirmation(null);
            }
          }}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
          >
            <div className="modal-icon">
              {confirmation.status === "APPROVED" ? "✓" : "!"}
            </div>

            <h3 id="confirmation-title">
              {confirmation.status === "APPROVED"
                ? "Approve Application?"
                : "Reject Application?"}
            </h3>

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
                  maxLength={500}
                />
                {error && <small className="modal-error">{error}</small>}
              </div>
            )}

            <div className="modal-actions">
              <button
                className="cancel-btn"
                onClick={() => setConfirmation(null)}
              >
                Cancel
              </button>

              <button
                className={confirmation.status === "APPROVED" ? "approve-btn" : "reject-btn"}
                onClick={updateStatus}
              >
                Confirm {formatStatus(confirmation.status)}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
