
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import "./ShopkeeperInventory.css";

import {
  FaSearch,
  FaDownload,
  FaTrash,
  FaEyeSlash,
  FaBoxes,
  FaEdit,
  FaTimes,
  FaSave,
  FaImage,
  FaCheck,
  FaExclamationTriangle,
  FaBoxOpen,
  FaPlus
} from "react-icons/fa";

import axios from "axios";
import { LINKS } from "../../../constants/LinksUtility";
import { useNavigate } from "react-router-dom";
import { enableAndroidNotifications } from "../../Notifications/AndroidPushService";

export default function ShopkeeperInventoryPro() {
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [sort, setSort] = useState("added");

  const [selected, setSelected] = useState([]);

  const [loading, setLoading] = useState(false);
  const size = 8;
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const requestRef = useRef(null);
  const savingRef = useRef(false);
  const sentinelRef = useRef(null);
  const [retry, setRetry] = useState(0);
  const [categoryCache, setCategoryCache] = useState([]);
  const [hasMore, setHasMore] = useState(true);

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [subCategories, setSubcategories] = useState([]);
  const [enDsFilter,setEnDsFilter]= useState("10");

  const loadingRef = useRef(false);
  const pageRef = useRef(0);
  const hasMoreRef = useRef(true);

  // ---------------------------------------
  // Fetch inventory
  // ---------------------------------------
  const navigate = useNavigate();
  const nativateToAddProduct = () => {
    navigate("/shopkeeper/add-products");
  }

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchAllInventoryData = useCallback(async (pageNumber = 0) => {
    if (loadingRef.current || !hasMoreRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.get(
        `${LINKS.API_BASE_URL}/api/shop/getAllInvertoryData`,
        {
          withCredentials: true, signal: controller.signal, params: {
            page: pageNumber, size, search: debouncedSearch,
            category: category === "ALL" ? "" : category,
            enDsFilter : enDsFilter === "10" ? "" :enDsFilter
          }
        }
      );
      if (controller.signal.aborted || requestRef.current !== controller) return;
      if (!Array.isArray(data?.productDTOList)) throw new Error("Invalid inventory response");
      const items = data.productDTOList.filter(item => item?.productId != null);
      setFiltered(prev => [...new Map((pageNumber === 0 ? items : [...prev, ...items]).map(item => [item.productId, item])).values()]);
      setCategoryCache(prev => [...new Set([...prev, ...items.flatMap(item => [item.subcategoryName, item.shopSubcategoryName]).filter(Boolean)])]);
      hasMoreRef.current = items.length > 0 && (typeof data.isLastPage === "boolean" ? !data.isLastPage : items.length === size);
      setHasMore(hasMoreRef.current);
      pageRef.current = pageNumber;
    } catch (err) {
      if (!controller.signal.aborted) setError("Unable to load products. Please retry.");
    } finally {
      if (requestRef.current === controller) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [debouncedSearch, category,enDsFilter]);

  useEffect(() => {
    setFiltered([]);
    setSelected([]);
    pageRef.current = -1;
    hasMoreRef.current = true;
    loadingRef.current = false;
    setHasMore(true);
    fetchAllInventoryData(0);
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
      loadingRef.current = false;
    };
  }, [fetchAllInventoryData]);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || loading || error || !hasMore || saving || editId !== null) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) fetchAllInventoryData(pageRef.current + 1);
    }, { rootMargin: "160px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchAllInventoryData, loading, error, hasMore, saving, editId, filtered.length]);

  // ---------------------------------------
  // Fetch shop subcategories
  // ---------------------------------------

  useEffect(() => {
    const controller = new AbortController();
    const fetchAllShopSubCategories = async () => {
      try {
        const res = await axios.get(
          `${LINKS.API_BASE_URL}/api/shop/getShopSubCategories`,
          {
            signal: controller.signal,
            withCredentials: true
          }
        );

        if (!controller.signal.aborted) setSubcategories(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Subcategory fetch failed:", error);
      }
    };

    fetchAllShopSubCategories();
    return () => controller.abort();
  }, []);

  // ---------------------------------------
  // Category options
  // ---------------------------------------

  const categories = useMemo(() => {
    const names = [...categoryCache, ...subCategories.map(item => typeof item === "string" ? item : item?.name ?? item?.subcategoryName ?? item?.shopSubcategoryName), category === "ALL" ? null : category];
    return [...new Set(names.filter(name => typeof name === "string" && name.trim() && name !== "ALL"))].sort((a, b) => a.localeCompare(b));
  }, [categoryCache, subCategories, category]);

  // ---------------------------------------
  // Client-side stock filtering and sorting
  // ---------------------------------------

  const displayedItems = useMemo(() => {
    let data = [...filtered];

    if (stockFilter === "LOW") {
      data = data.filter(
        (item) => Number(item.stock) > 0 && Number(item.stock) <= 5
      );
    }

    if (stockFilter === "OUT") {
      data = data.filter((item) => Number(item.stock) <= 0);
    }

    if (sort === "price") {
      data.sort((a, b) => Number(b.price) - Number(a.price));
    }

    if (sort === "stock") {
      data.sort((a, b) => Number(b.stock) - Number(a.stock));
    }

    if (sort === "added") {
      data.sort(
        (a, b) =>
          new Date(b.added || 0) - new Date(a.added || 0)
      );
    }

    return data;
  }, [filtered, stockFilter, sort]);

  // ---------------------------------------
  // Selection
  // ---------------------------------------

  const toggleSelect = (productId) => {
    setSelected((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const selectAll = () => {
    const visibleIds = displayedItems.map((item) => item.productId);

    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selected.includes(id));

    if (allSelected) {
      setSelected((prev) =>
        prev.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelected((prev) => [
        ...new Set([...prev, ...visibleIds])
      ]);
    }
  };

  // ---------------------------------------
  // Availability toggle
  // ---------------------------------------

  // No delete endpoint was supplied. Do not pretend local removal is permanent.
  const bulkDelete = () => alert("Permanent deletion requires a backend delete endpoint.");

  // ---------------------------------------
  // Edit product
  // ---------------------------------------

  const handleEdit = (item) => {
    if (search.trim() !== debouncedSearch || loadingRef.current || savingRef.current || (editId !== null && editId !== item.productId)) return;
    setEditId(item.productId);
    setEditData({
      ...item,
      previewUrl: ""
    });

    setImageFile(null);
  };

  const handleChange = (field, value) => {
    setEditData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }

    setImageFile(file);

    event.target.value = "";
  };

  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    if (!imageFile) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // ---------------------------------------
  // Update product
  // ---------------------------------------

  const persistProduct = async (product, file = null, closeEditor = false) => {
    if (savingRef.current || loadingRef.current) return;
    const name = String(product.name ?? "").trim();
    const validNumber = value => value != null && String(value).trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
    if (!name || ![product.price, product.cost, product.stock].every(validNumber) || !Number.isSafeInteger(Number(product.stock))) {
      alert("Enter a product name, non-negative prices and a whole-number stock quantity.");
      return;
    }
    const payload = { productId: product.productId, name, price: Number(product.price), cost: Number(product.cost), description: product.description ?? "", stock: Number(product.stock), weight: product.weight, isAvailable: Boolean(product.isAvailable) };
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => { if (value != null) formData.append(key, String(value)); });
    if (file) formData.append("productImage", file);
    savingRef.current = true;
    setSaving(true);
    try {
      const { data } = await axios.post(`${LINKS.API_BASE_URL}/api/shop/updateProduct`, formData, { withCredentials: true });
      setFiltered(prev => prev.map(item => item.productId === payload.productId ? { ...item, ...payload, imageLink: data?.imageLink || item.imageLink } : item));
      if (closeEditor) cancelEdit(true);
      alert("Product updated successfully.")
      // Reload after edits because server search/category membership may have changed.
      setRetry(value => value + 1);
    } catch (err) {
      alert("Unable to update product. Please try again.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const handleUpdate = () => persistProduct(editData, imageFile, true);
  const cancelEdit = (force = false) => {
    if (savingRef.current && force !== true) return;
    setEditId(null);
    setEditData({});
    setImageFile(null);
  };

  // ---------------------------------------
  // Export inventory to CSV
  // ---------------------------------------

  const exportInventory = () => {
    if (displayedItems.length === 0) {
      alert("No products available to export.");
      return;
    }

    const headers = [
      "Product ID",
      "Product Name",
      "Category",
      "Selling Price",
      "Cost Price",
      "Stock",
      "Availability",
      "Description"
    ];

    const rows = displayedItems.map((item) => [
      item.productId,
      item.name,
      item.subcategoryName || item.shopSubcategoryName || "",
      item.price,
      item.cost,
      item.stock,
      "Available",
      item.description || ""
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/^[\s]*[=+@-]/, match => "'" + match).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nearshop-inventory.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ---------------------------------------
  // Product card
  // ---------------------------------------

  const renderProductCard = (item) => {
    const isEditing = editId === item.productId;

    const price = Number(
      isEditing ? editData.price : item.price
    ) || 0;

    const cost = Number(
      isEditing ? editData.cost : item.cost
    ) || 0;

    const stock = Number(
      isEditing ? editData.stock : item.stock
    ) || 0;

    const margin =
      price > 0
        ? (((price - cost) / price) * 100).toFixed(1)
        : "0.0";

    const isAvailable = isEditing
      ? editData.isAvailable
      : item.isAvailable;

    const stockStatus =
      stock <= 0
        ? "out"
        : stock <= 5
          ? "low"
          : "good";

    const categoryName =
      item.subcategoryName ||
      item.shopSubcategoryName ||
      "Uncategorized";

    return (
      <article
        className={`product-card ${stock <= 0 ? "product-card-out" : ""
          } ${isEditing ? "product-card-editing" : ""}`}
        key={item.productId}
      >
        {/* Card Header */}

        <div className="product-card-header">
          <label className="product-select">
            <input
              type="checkbox"
              checked={selected.includes(item.productId)}
              onChange={() => toggleSelect(item.productId)}
            />

            <span>Select</span>
          </label>

          <span className="product-id">
            ID: {item.productId}
          </span>
        </div>

        {/* Product Image */}

        <div className="product-card-image">
          <img
            key={isEditing ? previewUrl || item.imageLink : item.imageLink}
            loading="lazy"
            src={
              isEditing
                ? previewUrl || item.imageLink
                : item.imageLink
            }
            alt={item.name}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />

          <div className="image-fallback">
            <FaImage />
          </div>

          {isEditing && (
            <label className="image-upload-button">
              <FaImage />
              Change Image

              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />
            </label>
          )}

          {!isEditing && (
            <span
              className={`availability-badge ${isAvailable ? "available" : "unavailable"
                }`}
            >
              {isAvailable ? (
                <>
                  <FaCheck /> Available
                </>
              ) : (
                <>
                  <FaEyeSlash /> Unavailable
                </>
              )}
            </span>
          )}
        </div>

        {/* Product Details */}

        <div className="product-card-body">
          <div className="product-title-row">
            <div className="product-title">
              <FaBoxes className="product-title-icon" />

              {isEditing ? (
                <input
                  aria-label="Product name"
                  className="product-name-input"
                  value={editData.name || ""}
                  onChange={(event) =>
                    handleChange("name", event.target.value)
                  }
                  placeholder="Product name"
                />
              ) : (
                <h3>{item.name}</h3>
              )}
            </div>
          </div>

          <span className="product-category">
            {categoryName}
          </span>

          {/* Pricing */}

          <div className="product-pricing">
            <div className="price-block">
              <span className="price-label">
                Selling Price
              </span>

              {isEditing ? (
                <div className="price-input-wrapper">
                  <span>₹</span>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editData.price ?? ""}
                    onChange={(event) =>
                      handleChange("price", event.target.value)
                    }
                  />
                </div>
              ) : (
                <strong className="selling-price">
                  ₹{price.toLocaleString("en-IN")}
                </strong>
              )}
            </div>

            <div className="price-block">
              <span className="price-label">
                Cost Price
              </span>

              {isEditing ? (
                <div className="price-input-wrapper">
                  <span>₹</span>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editData.cost ?? ""}
                    onChange={(event) =>
                      handleChange("cost", event.target.value)
                    }
                  />
                </div>
              ) : (
                <strong className="cost-price">
                  ₹{cost.toLocaleString("en-IN")}
                </strong>
              )}
            </div>
          </div>

          {/* Margin */}

          <div className="product-margin">
            <div>
              <span>Profit Margin</span>
              <strong>{margin}%</strong>
            </div>

            <div className="margin-progress">
              <span
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Number(margin))
                  )}%`
                }}
              />
            </div>
          </div>

          {/* Stock */}

          {/* <div className="product-stock-row">
            <div className="stock-info">
              <span className="stock-label">
                Available Stock
              </span>

              {isEditing ? (
                <input
                  className="stock-input"
                  type="number"
                  min="0"
                  value={editData.stock ?? ""}
                  onChange={(event) =>
                    handleChange("stock", event.target.value)
                  }
                />
              ) : (
                <strong>{stock} units</strong>
              )}
            </div> */}

              {/* <span className={`stock-badge ${stockStatus}`}>
                {stockStatus === "out"
                  ? "Out of Stock"
                  : stockStatus === "low"
                    ? "Low Stock"
                    : "In Stock"}
              </span>
            </div> */}

          {/* Description */}

          <div className="product-description">
            <span>Description</span>

            {isEditing ? (
              <textarea
                value={editData.description || ""}
                onChange={(event) =>
                  handleChange(
                    "description",
                    event.target.value
                  )
                }
                placeholder="Product description"
                rows={3}
              />
            ) : (
              <p>
                {item.description || "No description available."}
              </p>
            )}
          </div>

          {/* Availability */}

          <div className="product-availability-row">
            <div>
              <span className="availability-title">
                Product Visibility
              </span>

              <small>
                {isAvailable
                  ? "Visible to customers"
                  : "Hidden from customers"}
              </small>
            </div>

            <button type="button" className={`availability-toggle ${isAvailable ? "active" : ""}`}
              role="switch" aria-checked={Boolean(isAvailable)} aria-label="Product visibility"
              disabled={saving || loading || (!isEditing && editId !== null)}
              onClick={() => isEditing ? handleChange("isAvailable", !isAvailable) : persistProduct({ ...item, isAvailable: !isAvailable })}>
              <span />
            </button>
          </div>
        </div>

        {/* Actions */}

        <div className="product-card-footer">
          {isEditing ? (
            <>
              <button
                className="card-action-button save-button"
                onClick={handleUpdate}
                disabled={loading || saving}
              >
                <FaSave />
                {saving ? "Saving…" : "Save Changes"}
              </button>

              <button
                className="card-action-button cancel-button"
                onClick={() => cancelEdit()}
                disabled={saving}
              >
                <FaTimes />
                Cancel
              </button>
            </>
          ) : (
            <button
              className="card-action-button edit-button"
              onClick={() => handleEdit(item)}
              disabled={loading || saving || editId !== null || search.trim() !== debouncedSearch}
            >
              <FaEdit />
              Edit Product
            </button>
          )}
        </div>
      </article>
    );
  };

  // ---------------------------------------
  // Main UI
  // ---------------------------------------

  return (
    <>

      <main className="inventory-pro">

        {/* Header */}

        <header className="inventory-header">
          <div className="inventory-heading">
            <div className="inventory-heading-icon">
              <FaBoxes />
            </div>

            <div>
              <h2>Inventory Management</h2>

              <p>
                Manage your products, pricing, and stock
              </p>
            </div>
          </div>

          {selected.length > 0 && (
            <div className="bulk-actions">
              <span>
                {selected.length} products selected
              </span>

              <button onClick={bulkDelete} disabled title="Backend delete endpoint required">
                <FaTrash />
                Delete
              </button>
            </div>
          )}
        </header>

        {/* Toolbar */}

        <section className="inventory-toolbar">
          <div className="search">
            <FaSearch />

            <input
              aria-label="Search products"
              placeholder="Search products..."
              disabled={editId !== null || saving}
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            disabled={editId !== null || saving}
            aria-label="Category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            <option value="ALL">All Categories</option>

            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            disabled={editId !== null || saving}
            aria-label="Stock filter"
            value={enDsFilter}
            onChange={(event) =>
              setEnDsFilter(event.target.value)
            }
          >
            <option value="10">All Products</option>
                        <option value="1">Available Products</option>

            <option value="0">Disabled Products</option>
          </select>

          {/* <select
            disabled={editId !== null || saving}
            aria-label="Stock filter"
            value={stockFilter}
            onChange={(event) =>
              setStockFilter(event.target.value)
            }
          >
            <option value="ALL">All Stock</option>
            <option value="LOW">Low Stock</option>
            <option value="OUT">Out of Stock</option>
          </select> */}

          {/* <select
            disabled={editId !== null || saving}
            aria-label="Sort products"
            value={sort}
            onChange={(event) =>
              setSort(event.target.value)
            }
          >
            <option value="added">Newest</option>
            <option value="price">Highest Price</option>
            <option value="stock">Highest Stock</option>
          </select> */}

          <button
            className="export-button"
            onClick={exportInventory}
          >
            <FaDownload />
            Export displayed
          </button>
          <button
            className="export-button"
            onClick={nativateToAddProduct}
          >
            <FaPlus></FaPlus>
            Add Product
          </button>
        </section>

        {/* Inventory Summary */}

        <section className="inventory-summary">
          <div className="summary-item">
            <div className="summary-icon">
              <FaBoxes />
            </div>

            <div>
              <span>Loaded Products</span>
              <strong>{filtered.length}</strong>
            </div>
          </div>

          <div className="summary-item">
            <div className="summary-icon summary-icon-green">
              <FaCheck />
            </div>

            <div>
              <span>Available</span>

              <strong>
                {
                  filtered.filter(
                    (item) => item.isAvailable
                  ).length
                }
              </strong>
            </div>
          </div>

          {/* <div className="summary-item">
            <div className="summary-icon summary-icon-orange">
              <FaExclamationTriangle />
            </div>

            <div>
              <span>Low Stock</span>

              <strong>
                {
                  filtered.filter(
                    (item) =>
                      Number(item.stock) > 0 &&
                      Number(item.stock) <= 5
                  ).length
                }
              </strong>
            </div>
          </div> */}

          {/* <div className="summary-item">
            <div className="summary-icon summary-icon-red">
              <FaBoxOpen />
            </div>

            <div>
              <span>Out of Stock</span>

              <strong>
                {
                  filtered.filter(
                    (item) => Number(item.stock) <= 0
                  ).length
                }
              </strong>
            </div>
          </div> */}
        </section>

        {/* Select All */}

        <div className="inventory-list-heading">
          <div>
            <h3>Your Products</h3>

            <p>
              {displayedItems.length} products displayed · filters and sorting apply to loaded products
            </p>
          </div>

          {/* <label className="select-all">
            <input
              type="checkbox"
              checked={
                displayedItems.length > 0 &&
                displayedItems.every((item) =>
                  selected.includes(item.productId)
                )
              }
              onChange={selectAll}
            />

            Select All
          </label> */}
        </div>

        {/* Product Cards */}

        <div
          className="product-card-container"
        >
          {displayedItems.length > 0 ? (
            <div className="product-grid">
              {displayedItems.map(renderProductCard)}
            </div>
          ) : (
            !loading && !error && !hasMore && (
              <div className="inventory-empty">
                <div className="empty-icon">
                  <FaBoxOpen />
                </div>

                <h3>No products found</h3>

                <p>
                  Try changing your search or filter options.
                </p>
              </div>
            )
          )}

          {error && <div className="inventory-error" role="alert">{error} <button type="button" onClick={() => fetchAllInventoryData(pageRef.current + 1)}>Retry</button></div>}
          <div ref={sentinelRef} className="inventory-sentinel" />
          {hasMore && !loading && !error && <button className="inventory-more" disabled={saving || editId !== null} onClick={() => fetchAllInventoryData(pageRef.current + 1)}>Load more</button>}
          {loading && (
            <div className="inventory-loading">
              Loading products...
            </div>
          )}

          {!hasMore && displayedItems.length > 0 && (
            <div className="inventory-end">
              You have reached the end of your inventory.
              <button
                className="export-button"
                onClick={nativateToAddProduct}
              >
                <FaPlus></FaPlus>
                Add More Product
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
