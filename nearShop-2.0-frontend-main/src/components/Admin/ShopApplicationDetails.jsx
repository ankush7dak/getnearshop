
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaCheck,
  FaTimes,
  FaHistory,
  FaStore,
  FaUser,
  FaMapMarkerAlt,
} from "react-icons/fa";

import AdminApi from "./AdminApi";
import "./Admin.css";

export default function ShopApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dialog, setDialog] = useState("");
  const [remark, setRemark] = useState("");
  const [processing, setProcessing] = useState(false);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await AdminApi.getApplication(id);
      setApplication(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load application details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplication();
  }, [id]);

  const handleDecision = async () => {
    if (!remark.trim()) {
      setError("Please enter an admin remark.");
      return;
    }

    try {
      setProcessing(true);
      setError("");

      if (dialog === "APPROVED") {
        await AdminApi.approveApplication(id, remark.trim());
      } else {
        await AdminApi.rejectApplication(id, remark.trim());
      }

      setDialog("");
      setRemark("");

      await fetchApplication();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process this application."
      );
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="admin-loading">Loading application...</div>;
  }

  if (!application) {
    return (
      <div className="admin-page">
        <div className="admin-error">
          {error || "Application not found."}
        </div>
        <button
          className="admin-secondary-btn"
          onClick={() => navigate("/admin/shop-approvals")}
        >
          Back to Applications
        </button>
      </div>
    );
  }

  const status = application.approvalStatus || "PENDING";
  const isPending = status === "PENDING";

  const fields = [
    ["Shop Name", application.shopName || application.name],
    ["Category", application.category],
    ["Subcategory", application.subCategory],
    ["Shop Email", application.shopEmail],
    ["Shop Phone", application.shopPhone],
    ["Address", application.address || application.shopAddress],
    ["City", application.city],
    ["State", application.state],
    ["Pincode", application.pincode],
    ["Owner Name", application.ownerName],
    ["Owner Email", application.ownerEmail],
    ["Owner Phone", application.ownerPhone],
    ["Applied At", application.appliedAt || application.createdAt],
  ];

  return (
    <div className="admin-page">

      <button
        className="admin-back-btn"
        onClick={() => navigate("/admin/shop-approvals")}
      >
        <FaArrowLeft /> Back to Applications
      </button>

      <div className="admin-page-heading">
        <div>
          <h1>Application Details</h1>
          <p>Application #{application.id}</p>
        </div>

        <span className={`admin-status ${status.toLowerCase()}`}>
          {status}
        </span>
      </div>

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-details-grid">

        <div className="admin-panel admin-details-main">

          <div className="admin-panel-heading">
            <div>
              <h2><FaStore /> Shop Information</h2>
              <p>Registration information submitted by the applicant.</p>
            </div>
          </div>

          {application.shopImageUrl && (
            <img
              src={application.shopImageUrl}
              alt="Shop"
              className="admin-shop-image"
            />
          )}

          <div className="admin-details-fields">
            {fields.map(([label, value]) => (
              <div className="admin-detail-field" key={label}>
                <span>{label}</span>
                <strong>
                  {value instanceof Object
                    ? "-"
                    : value || "-"}
                </strong>
              </div>
            ))}
          </div>

          <div className="admin-detail-section">
            <h3><FaUser /> Additional Information</h3>

            <p>
              Description: {application.description || "Not provided"}
            </p>

            <p>
              Delivery Available: {
                application.deliveryAvailable === true
                  ? "Yes"
                  : application.deliveryAvailable === false
                    ? "No"
                    : "Not specified"
              }
            </p>
          </div>

          {application.documents?.length > 0 && (
            <div className="admin-detail-section">
              <h3>Registration Documents</h3>

              {application.documents.map((document, index) => (
                <a
                  key={index}
                  href={document.url || document.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="admin-document-link"
                >
                  {document.name || `Document ${index + 1}`}
                </a>
              ))}
            </div>
          )}

          <div className="admin-detail-section">
            <h3><FaMapMarkerAlt /> Shop Location</h3>
            <p>
              Latitude: {application.latitude ?? "-"}
            </p>
            <p>
              Longitude: {application.longitude ?? "-"}
            </p>
          </div>

        </div>

        <div className="admin-details-side">

          <div className="admin-panel">
            <h3>Application Decision</h3>

            <p className="admin-muted">
              Review the registration before making a decision.
            </p>

            {isPending ? (
              <div className="admin-decision-actions">

                <button
                  className="admin-approve-btn"
                  onClick={() => setDialog("APPROVED")}
                >
                  <FaCheck /> Approve Application
                </button>

                <button
                  className="admin-reject-btn"
                  onClick={() => setDialog("REJECTED")}
                >
                  <FaTimes /> Reject Application
                </button>

              </div>
            ) : (
              <div className="admin-decision-result">
                <strong>{status}</strong>
                <p>{application.adminRemark || "No admin remark available."}</p>
                <small>
                  Reviewed: {
                    application.reviewedAt
                      ? new Date(application.reviewedAt).toLocaleString("en-IN")
                      : "-"
                  }
                </small>
              </div>
            )}

            <button
              className="admin-secondary-btn admin-full-btn"
              onClick={() =>
                navigate(`/admin/approval-history?applicationId=${id}`)
              }
            >
              <FaHistory /> View Decision History
            </button>
          </div>

        </div>

      </div>

      {dialog && (
        <div
          className="admin-modal-overlay"
          onClick={() => !processing && setDialog("")}
        >
          <div
            className="admin-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="admin-modal-heading">
              <h2>
                {dialog === "APPROVED"
                  ? "Approve Application"
                  : "Reject Application"}
              </h2>

              <button
                onClick={() => setDialog("")}
                disabled={processing}
              >
                <FaTimes />
              </button>
            </div>

            <p>
              {dialog === "APPROVED"
                ? "Are you sure you want to approve this shopkeeper? The shop will become eligible for customer visibility."
                : "Are you sure you want to reject this application? Please provide a reason."}
            </p>

            <label>Admin Remark <span>*</span></label>

            <textarea
              value={remark}
              onChange={e => setRemark(e.target.value)}
              placeholder="Enter your decision remarks..."
              rows={4}
              maxLength={1000}
            />

            <small>{remark.length}/1000 characters</small>

            <div className="admin-modal-actions">
              <button
                className="admin-secondary-btn"
                onClick={() => setDialog("")}
                disabled={processing}
              >
                Cancel
              </button>

              <button
                className={
                  dialog === "APPROVED"
                    ? "admin-approve-btn"
                    : "admin-reject-btn"
                }
                onClick={handleDecision}
                disabled={processing || !remark.trim()}
              >
                {processing
                  ? "Processing..."
                  : dialog === "APPROVED"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
