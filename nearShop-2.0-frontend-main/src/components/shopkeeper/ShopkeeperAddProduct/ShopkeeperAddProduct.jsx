import { useCallback, useEffect, useRef, useState } from "react";
import { FaCamera, FaFolderOpen, FaImage, FaPlus, FaSave, FaTimes } from "react-icons/fa";
import axios from "axios";
import { LINKS } from "../../../constants/LinksUtility";
import AddSubCategoryModal from "./AddSubCategoryModal/AddSubCategoryModal";
import { compressImage } from "../../../Utils/imageCompression";
import "./ShopkeeperAddProduct.css";

const initialForm = () => ({
  name: "", shopSubcategoryName: "", description: "", price: "",
  cost: "", stock: "", weight: "", isAvailable: true, productImage: null,
});
const MAX_IMAGE_SIZE = 20 * 1024 * 1024;
const IMAGE_EXTENSION = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

function responseMessage(value, fallback) {
  if (typeof value === "string" && value.trim()) return value;
  for (const key of ["message", "errorMessage", "error", "detail"]) {
    if (typeof value?.[key] === "string" && value[key].trim()) return value[key];
  }
  return fallback;
}

export default function ShopkeeperAddProduct() {
  const [form, setForm] = useState(initialForm);
  const [subcategories, setSubcategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [preview, setPreview] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [imageError, setImageError] = useState("");
  const [notice, setNotice] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraRequestRef = useRef(0);
  const imageRequestRef = useRef(0);
  const categoryRequestRef = useRef(null);
  const savingRef = useRef(false);
  const processingRef = useRef(false);
  const dragDepthRef = useRef(0);
  const mountedRef = useRef(false);
  const uploadRef = useRef(null);

  const closeCamera = useCallback(() => {
    ++cameraRequestRef.current;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
    setCameraReady(false);
  }, []);

  const fetchSubCategories = useCallback(async () => {
    categoryRequestRef.current?.abort();
    const controller = new AbortController();
    categoryRequestRef.current = controller;
    setCategoriesLoading(true);
    setCategoryError("");
    try {
      const { data } = await axios.get(
        `${LINKS.API_BASE_URL}/api/shop/getShopSubCategories`,
        { withCredentials: true, signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (!Array.isArray(data)) throw new Error("Unexpected subcategory response");
      const names = [...new Set(data.filter((name) => typeof name === "string" && name.trim()))];
      setSubcategories(names);
      setForm((previous) => previous.shopSubcategoryName && !names.includes(previous.shopSubcategoryName)
        ? { ...previous, shopSubcategoryName: "" } : previous);
    } catch (error) {
      if (!controller.signal.aborted) {
        setCategoryError("Could not load subcategories. Please retry.");
        console.error("Subcategory request failed:", error);
      }
    } finally {
      if (!controller.signal.aborted) setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchSubCategories();
    return () => {
      mountedRef.current = false;
      categoryRequestRef.current?.abort();
      ++imageRequestRef.current;
      ++cameraRequestRef.current;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [fetchSubCategories]);

  useEffect(() => {
    if (!form.productImage) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(form.productImage);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.productImage]);

  const handleChange = ({ target: { name, value, type, checked } }) => {
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
    setNotice(null);
  };

  const clearFileInputs = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const processImage = async (file) => {
    if (!file || savingRef.current) return;
    const request = ++imageRequestRef.current;
    setImageError("");
    setNotice(null);
    processingRef.current = false;
    setCompressing(false);

    if (!(file.type.startsWith("image/") || (!file.type && IMAGE_EXTENSION.test(file.name))) ||
        file.type === "image/svg+xml" || /\.svgz?$/i.test(file.name)) {
      setImageError("Choose a valid photo such as JPG, PNG or WebP (not SVG).");
      return;
    }
    if (!file.size || file.size > MAX_IMAGE_SIZE) {
      setImageError("Choose a non-empty image no larger than 20 MB.");
      return;
    }

    processingRef.current = true;
    setCompressing(true);
    try {
      // Compress exactly once using the existing NearShop utility.
      const result = await compressImage(file);
      if (!(result instanceof Blob) || !result.size || !result.type.startsWith("image/")) {
        throw new Error("Invalid image compression result");
      }
      const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" })[result.type] || result.type.split("/")[1];
      const stem = (file.name || "product-image").replace(/\.[^.]+$/, "") || "product-image";
      const compressed = new File([result], `${stem}.${ext}`, { type: result.type, lastModified: Date.now() });
      if (request !== imageRequestRef.current || !mountedRef.current) return;
      setForm((previous) => ({ ...previous, productImage: compressed }));
    } catch (error) {
      if (request !== imageRequestRef.current || !mountedRef.current) return;
      console.error("Image processing failed:", error);
      setImageError("Unable to process this photo. Try a JPG, PNG or WebP image.");
    } finally {
      if (request === imageRequestRef.current && mountedRef.current) {
        processingRef.current = false;
        setCompressing(false);
      }
    }
  };

  const handleImageUpload = (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = ""; // Allow selecting the same file again.
    if (file) {
      closeCamera();
      void processImage(file);
    }
  };

  const removeImage = () => {
    ++imageRequestRef.current;
    processingRef.current = false;
    setCompressing(false);
    setImageError("");
    setForm((previous) => ({ ...previous, productImage: null }));
    clearFileInputs();
  };

  const resetForm = () => {
    closeCamera();
    removeImage();
    setForm(initialForm());
    dragDepthRef.current = 0;
    setDragging(false);
    setNotice(null);
  };

  const openWebcam = async () => {
    if (savingRef.current || processingRef.current || cameraOpen) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setImageError("Live camera requires a supported browser and HTTPS. Try Take photo or Choose file.");
      return;
    }
    closeCamera();
    const request = ++cameraRequestRef.current;
    setImageError("");
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      if (request !== cameraRequestRef.current || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (!videoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        closeCamera();
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    } catch (error) {
      if (request !== cameraRequestRef.current || !mountedRef.current) return;
      closeCamera();
      setImageError("Could not open the camera. Check camera permissions or use Take photo / Choose file.");
    }
  };

  const captureWebcam = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || savingRef.current) return;
    const request = cameraRequestRef.current;
    setCameraReady(false);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas not available");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (request !== cameraRequestRef.current || !mountedRef.current) return;
        if (!blob) {
          setCameraReady(true);
          setImageError("Could not capture photo. Please try again.");
          return;
        }
        closeCamera();
        void processImage(new File([blob], `product-${Date.now()}.jpg`, { type: "image/jpeg" }));
      }, "image/jpeg", 0.9);
    } catch (error) {
      setCameraReady(true);
      setImageError("Could not capture photo. Please try again.");
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    if (savingRef.current) return;
    const file = event.dataTransfer.files?.[0];
    if (file) { closeCamera(); void processImage(file); }
  };

  const handlePaste = (event) => {
    if (savingRef.current) return;
    const item = Array.from(event.clipboardData?.items || []).find((entry) => entry.kind === "file" && entry.type.startsWith("image/"));
    const file = item?.getAsFile();
    if (file) { event.preventDefault(); closeCamera(); void processImage(file); }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current || processingRef.current || cameraOpen || showModal) return;
    setNotice(null);
    const requiredText = [form.name, form.shopSubcategoryName, form.description];
    const price = Number(form.price);
    const cost = Number(form.cost);
    const stock = Number(100);
    const isAvailable = true;
    const invalidNumber = [form.price, form.cost].some((value) => String(value).trim() === "") ||
      !Number.isFinite(price) || price < 0 || !Number.isFinite(cost) || cost < 0 || !Number.isSafeInteger(stock) || stock < 0;
    if (requiredText.some((value) => !value.trim()) || invalidNumber) {
      setNotice({ type: "error", message: "Complete all required fields. Prices must be non-negative and stock must be a non-negative whole number." });
      return;
    }
    if (!form.productImage) {
      setImageError("Please upload or capture a product image.");
      uploadRef.current?.focus();
      return;
    }
    if (imageError) {
      setNotice({ type: "error", message: "Resolve the image error before saving, or keep your previously selected image by dismissing the error." });
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(), shopSubcategoryName: form.shopSubcategoryName,
        description: form.description.trim(), price, cost, stock,
        weight: "any", 
        isAvailable: form.isAvailable,
        productImage: form.productImage,
      };
      const data = new FormData();
      Object.entries(payload).forEach(([key, value]) => data.append(key, value));
      const response = await axios.post(`${LINKS.API_BASE_URL}/api/shop/addProduct`, data, { withCredentials: true });
      if (!mountedRef.current) return;
      resetForm();
      alert("Product added successfully");
      setNotice({ type: "success", message: responseMessage(response.data, "Product added successfully.") });
    } catch (error) {
      if (!mountedRef.current) return;
      console.error("Add product failed:", error);
      setNotice({ type: "error", message: responseMessage(error.response?.data, "Unable to add product. Please try again.") });
    } finally {
      savingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  return (
    <>
      {showModal && <div className="sap-modal-host"><AddSubCategoryModal setShowModal={setShowModal} refreshSubCategories={fetchSubCategories} /></div>}
      <main className={`add-product-page${showModal ? " sap-modal-open" : ""}`} aria-hidden={showModal || undefined}>
        <header className="page-header">
          <span className="sap-header-icon"><FaPlus /></span>
          <div><h2>Add New Product</h2><p>Create a new product listing for your store.</p></div>
        </header>
        <form className="product-form" onSubmit={handleSubmit} onReset={(event) => { event.preventDefault(); if (!savingRef.current) resetForm(); }} aria-busy={saving}>
          {notice && <div className={`sap-notice sap-notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.message}</div>}
          <fieldset className="sap-fieldset" disabled={saving || showModal}>
            <div className="sap-content">
              <section className="image-section" aria-labelledby="sap-image-heading">
                <h3 id="sap-image-heading">Product image <span>*</span></h3>
                <div ref={uploadRef} tabIndex={saving || showModal ? -1 : 0} className={`upload-box${dragging ? " is-dragging" : ""}`} aria-label="Drop or paste a product image" onPaste={handlePaste}
                  onDragEnter={(event) => { event.preventDefault(); if (!savingRef.current) { ++dragDepthRef.current; setDragging(true); } }}
                  onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
                  onDragLeave={(event) => { event.preventDefault(); dragDepthRef.current = Math.max(0, dragDepthRef.current - 1); if (!dragDepthRef.current) setDragging(false); }}
                  onDrop={handleDrop}>
                  {cameraOpen ? (
                    <div className="sap-camera-view">
                      <video ref={videoRef} autoPlay muted playsInline onCanPlay={() => setCameraReady(true)} aria-label="Live camera preview" />
                      {!cameraReady && <span className="sap-camera-wait">Waiting for camera…</span>}
                      <div className="sap-camera-actions">
                        <button type="button" onClick={captureWebcam} disabled={!cameraReady}><FaCamera /> Capture</button>
                        <button type="button" onClick={closeCamera}><FaTimes /> Close</button>
                      </div>
                    </div>
                  ) : preview ? (
                    <><img src={preview} alt="Selected product preview" onError={() => { removeImage(); setImageError("This image cannot be previewed. Please choose another photo."); }} />
                    <button type="button" className="sap-remove-image" onClick={removeImage} aria-label="Remove product image"><FaTimes /></button></>
                  ) : <button type="button" className="sap-upload-placeholder" onClick={() => fileInputRef.current?.click()}><FaImage /><strong>Upload product image</strong><span>Click to browse or drop a photo here</span></button>}
                  {compressing && <div className="sap-image-processing" role="status"><span className="sap-spinner" /> Processing image…</div>}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} hidden />
                <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageUpload} hidden />
                <div className="sap-upload-modes">
                  <button type="button" onClick={() => fileInputRef.current?.click()} disabled={cameraOpen}><FaFolderOpen /> Choose file / gallery</button>
                  <button type="button" onClick={() => cameraInputRef.current?.click()} disabled={cameraOpen}><FaCamera /> Take photo</button>
                  <button type="button" onClick={openWebcam} disabled={cameraOpen || compressing}><FaCamera /> Live camera / webcam</button>
                </div>
                <p className="sap-image-hint">JPG, PNG or WebP recommended · Up to 20 MB before compression. On desktop, drop or paste an image here.</p>
                {form.productImage && <p className="sap-image-meta">{form.productImage.name} · {(form.productImage.size / 1024).toFixed(1)} KB <button type="button" onClick={removeImage}>Remove</button></p>}
                {imageError && <p className="sap-error" role="alert">{imageError} {form.productImage && <button type="button" onClick={() => setImageError("")}>Dismiss</button>}</p>}
              </section>
              <section className="sap-details" aria-labelledby="sap-details-heading">
                <h3 id="sap-details-heading">Product details</h3>
                <div className="form-grid">
                  <div className="sap-field full"><label htmlFor="sap-name">Product name *</label><input id="sap-name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Product name..." required /></div>
                  <div className="sap-field full">
                    <div className="sub-category-1"><label htmlFor="sap-category">Subcategory *</label><button type="button" className="btn-add-category" onClick={() => { closeCamera(); setShowModal(true); }}><FaPlus /> Add new</button></div>
                    <select id="sap-category" name="shopSubcategoryName" value={form.shopSubcategoryName} onChange={handleChange} required disabled={categoriesLoading}>
                      <option value="">{categoriesLoading ? "Loading subcategories…" : "Select subcategory"}</option>
                      {subcategories.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                    </select>
                    {categoryError && <p className="sap-error" role="alert">{categoryError} <button type="button" onClick={fetchSubCategories}>Retry</button></p>}
                  </div>
                  <div className="sap-field"><label htmlFor="sap-price">Selling price (₹) *</label><input id="sap-price" type="number" inputMode="decimal" name="price" min="0" step="0.01" value={form.price} onChange={handleChange} placeholder="0.00" required /></div>
                  <div className="sap-field"><label htmlFor="sap-cost">Cost price (₹) *</label><input id="sap-cost" type="number" inputMode="decimal" name="cost" min="0" step="0.01" value={form.cost} onChange={handleChange} placeholder="0.00" required /></div>
                  {/* <div className="sap-field"><label htmlFor="sap-stock">Stock quantity *</label><input id="sap-stock" type="number" inputMode="numeric" name="stock" min="0" step="1" value={form.stock} onChange={handleChange} placeholder="0" required /></div> */}
                  {/* <div className="sap-field"><label htmlFor="sap-weight">Weight / size *</label><input id="sap-weight" name="weight" value={form.weight} onChange={handleChange} placeholder="e.g. 500 g / 1 kg" required /></div> */}
                  <div className="sap-field full"><label htmlFor="sap-description">Product description *</label><textarea id="sap-description" name="description" rows={4} value={form.description} onChange={handleChange} placeholder="Describe your product weight(gm/kg), usage...." required /></div>
                </div>
              </section>
            </div>
            <footer className="form-footer">
              <label className="toggle"><input type="checkbox" name="isAvailable" checked={form.isAvailable} onChange={handleChange} /><span className="sap-switch" aria-hidden="true" /><span><strong>Available for sale</strong><small>{form.isAvailable ? "Visible to customers" : "Hidden from customers"}</small></span></label>
              <div className="btn-group">
                <button type="reset" className="cancel"><FaTimes /> Reset</button>
                <button type="submit" className="save" disabled={saving || compressing || cameraOpen || categoriesLoading}>{saving ? <><span className="sap-spinner" /> Saving…</> : <><FaSave /> Save Product</>}</button>
              </div>
            </footer>
          </fieldset>
        </form>
      </main>
    </>
  );
}
