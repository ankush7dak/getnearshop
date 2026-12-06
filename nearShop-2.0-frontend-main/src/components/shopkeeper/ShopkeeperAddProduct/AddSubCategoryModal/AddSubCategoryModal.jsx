import { useState } from "react";
import axios from "axios";
import { FaTimes, FaLayerGroup, FaCheck } from "react-icons/fa";

import { LINKS } from "../../../../constants/LinksUtility";
import Loading from "../../../Loading/Loading";

import "./AddSubCategoryModal.css";

function AddSubCategoryModal({
    setShowModal,
    refreshSubCategories
}) {
    const [name, setName] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        if (!name.trim()) {
            setError("Please enter a subcategory name.");
            return;
        }

        setLoading(true);
        setError("");

        const payload = {
            name: name.trim(),
            isActive: isActive
        };

        try {
            const response = await axios.post(
                `${LINKS.API_BASE_URL}/api/shop/addShopSubCategory`,
                payload,
                { withCredentials: true }
            );

            await refreshSubCategories();

            alert(response.data);

            setShowModal(false);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to add subcategory. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const closeModal = () => {
        if (!loading) {
            setShowModal(false);
        }
    };

    return (
        <div
            className="asc-overlay"
            onClick={closeModal}
        >
            <div
                className="asc-modal"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="asc-title"
            >
                {loading && <Loading />}

                <div className="asc-header">

                    <div className="asc-header-icon">
                        <FaLayerGroup />
                    </div>

                    <button
                        type="button"
                        className="asc-close-btn"
                        onClick={closeModal}
                        disabled={loading}
                        aria-label="Close modal"
                    >
                        <FaTimes />
                    </button>

                    <h2 id="asc-title">Add Subcategory</h2>

                    <p>
                        Organize your products into categories
                        for easier shopping.
                    </p>

                </div>

                <form
                    className="asc-form"
                    onSubmit={handleSubmit}
                >
                    <div className="asc-form-group">

                        <label htmlFor="subcategory-name">
                            Subcategory Name
                            <span className="asc-required"> *</span>
                        </label>

                        <input
                            id="subcategory-name"
                            type="text"
                            placeholder="e.g. Rice, Snacks, Beverages"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setError("");
                            }}
                            maxLength={100}
                            disabled={loading}
                            autoComplete="off"
                            required
                        />

                        <small>
                            Enter a unique name for your subcategory.
                        </small>

                    </div>

                    <label className="asc-status-card">

                        <div className="asc-status-content">
                            <strong>Active Status</strong>

                            <span>
                                Make this subcategory active
                            </span>
                        </div>

                        <div className="asc-switch">
                            <input
                                type="checkbox"
                                checked={isActive}
                                disabled={loading}
                                onChange={(e) =>
                                    setIsActive(e.target.checked)
                                }
                            />

                            <span className="asc-slider"></span>
                        </div>

                    </label>

                    {error && (
                        <div className="asc-error" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="asc-actions">

                        <button
                            type="button"
                            className="asc-cancel-btn"
                            onClick={closeModal}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="asc-save-btn"
                            disabled={loading || !name.trim()}
                        >
                            <FaCheck />

                            {loading
                                ? "Saving..."
                                : "Add Subcategory"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
}

export default AddSubCategoryModal;