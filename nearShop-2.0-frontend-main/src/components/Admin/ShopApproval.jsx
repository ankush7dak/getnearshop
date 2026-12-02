
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FaSearch, FaEye, FaSyncAlt } from "react-icons/fa";

import AdminApi from "./AdminApi";
import "./Admin.css";

export default function ShopApproval() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const validStatuses = ["ALL", "PENDING", "APPROVED", "REJECTED"];

  const initialStatus = searchParams.get("status")?.toUpperCase();
  const [status, setStatus] = useState(
    validStatuses.includes(initialStatus) ? initialStatus : "PENDING"
  );

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await AdminApi.getApplications("ALL");

      const list = Array.isArray(data)
        ? data
        : data?.content || data?.applications || [];

      setApplications(list);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to fetch shop applications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (status === "ALL") {
      setSearchParams({});
    } else {
      setSearchParams({ status });
    }
  }, [status]);

  const filteredApplications = useMemo(() => {
    return applications.filter(item => {
      const matchesStatus =
        status === "ALL" ||
        item.approvalStatus === status;

      const query = search.toLowerCase();

      const matchesSearch = [
        item.shopName,
        item.name,
        item.ownerName,
        item.ownerEmail,
        item.category,
        item.id,
      ].some(value =>
        String(value || "").toLowerCase().includes(query)
      );

      return matchesStatus && matchesSearch;
    });
  }, [applications, status, search]);

  const tabs = [
    { label: "All", value: "ALL" },
    { label: "Pending", value: "PENDING" },
    { label: "Approved", value: "APPROVED" },
    { label: "Rejected", value: "REJECTED" },
  ];

  return (
    <div className="admin-page">

      <div className="admin-page-heading">
        <div>
          <h1>Shopkeeper Applications</h1>
          <p>Review and manage shopkeeper registration requests.</p>
        </div>

        <button
          className="admin-secondary-btn"
          onClick={fetchApplications}
          disabled={loading}
        >
          <FaSyncAlt /> Refresh
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-panel">

        <div className="admin-filter-section">

          <div className="admin-tabs">
            {tabs.map(tab => (
              <button
                key={tab.value}
                className={status === tab.value ? "active" : ""}
                onClick={() => setStatus(tab.value)}
              >
                {tab.label}
                <span>
                  {tab.value === "ALL"
                    ? applications.length
                    : applications.filter(
                        item => item.approvalStatus === tab.value
                      ).length}
                </span>
              </button>
            ))}
          </div>

          <div className="admin-search">
            <FaSearch />
            <input
              type="text"
              placeholder="Search shop, owner, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

        </div>

        {loading ? (
          <div className="admin-loading">Loading applications...</div>
        ) : filteredApplications.length === 0 ? (
          <div className="admin-empty">
            No applications found for this filter.
          </div>
        ) : (
          <div className="admin-table-wrapper">

            <table className="admin-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Shop Details</th>
                  <th>Owner Details</th>
                  <th>Category</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map(item => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>

                    <td>
                      <strong>
                        {item.shopName || item.name || "-"}
                      </strong>
                      <small>{item.address || item.shopAddress || "-"}</small>
                    </td>

                    <td>
                      <strong>{item.ownerName || "-"}</strong>
                      <small>{item.ownerEmail || item.email || "-"}</small>
                    </td>

                    <td>{item.category || "-"}</td>

                    <td>
                      {item.appliedAt || item.createdAt
                        ? new Date(
                            item.appliedAt || item.createdAt
                          ).toLocaleDateString("en-IN")
                        : "-"}
                    </td>

                    <td>
                      <span
                        className={`admin-status ${
                          item.approvalStatus?.toLowerCase()
                        }`}
                      >
                        {item.approvalStatus || "PENDING"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="admin-view-btn"
                        onClick={() =>
                          navigate(`/admin/shop-approvals/${item.id}`)
                        }
                      >
                        <FaEye /> Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        )}

      </div>
    </div>
  );
}
