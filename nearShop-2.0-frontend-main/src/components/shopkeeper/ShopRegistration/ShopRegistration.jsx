import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { FaCamera, FaImage, FaTrash } from "react-icons/fa";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap,
} from "react-leaflet";
import { GeoSearchControl, OpenStreetMapProvider } from "leaflet-geosearch";
import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "leaflet-geosearch/dist/geosearch.css";

import "./ShopRegistration.css";

import { LINKS } from "../../../constants/LinksUtility";
import { useNavigate } from "react-router-dom";
import Loading from "../../Loading/Loading";
import { compressImage } from "../../../Utils/imageCompression";
import { useCustomer } from "../../customer/CustomerContext/CustomerContext";

/* Fix Leaflet marker icon issue */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png",
});

const indiaCenter = [20.5937, 78.9629];

function LocationSelector({ position, onSelect }) {
  useMapEvents({ click: ({ latlng }) => onSelect(latlng.lat, latlng.lng) });
  return position ? <Marker position={position} /> : null;
}

function ChangeMapView({ center, zoom }) {
  const map = useMap();
  useEffect(() => { map.setView(center, zoom); }, [map, center, zoom]);
  return null;
}

function SearchControl({ onSelect }) {
  const map = useMap();
  useEffect(() => {
    const control = new GeoSearchControl({
      provider: new OpenStreetMapProvider(), style: "bar", showMarker: false,
      showPopup: false, autoClose: true, retainZoomLevel: false,
      animateZoom: true, searchLabel: "Search location...", keepResult: true,
    });
    const handler = ({ location }) => onSelect(location.y, location.x);
    map.addControl(control);
    map.on("geosearch/showlocation", handler);
    return () => {
      map.off("geosearch/showlocation", handler);
      map.removeControl(control);
    };
  }, [map, onSelect]);
  return null;
}

const ShopRegistration = () => {
  const navigate = useNavigate();
  const { setCurrShopName, setShopActive } = useCustomer();
  const [formData, setFormData] = useState({
    shopName: "", mobile: "", email: "", description: "", openingTime: "",
    closingTime: "", address: "", city: "", state: "", pincode: "",
    latitude: "", longitude: "", categoryName: "", logo: null,
  });
  const [loadingPincode, setLoadingPincode] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [markerPosition, setMarkerPosition] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const imageBusy = useRef(false);
  const submitting = useRef(false);
  const locationRequest = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${LINKS.API_BASE_URL}/api/shop/getAllShopCategories`, {
      signal: controller.signal, withCredentials: true,
    }).then(({ data }) => {
      if (!Array.isArray(data)) throw new Error("Invalid category response");
      setCategories(data);
    }).catch(error => {
      if (!controller.signal.aborted) {
        console.error(error);
        alert("Unable to load shop categories. Please reload the page.");
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const pin = formData.pincode;
    if (!/^\d{6}$/.test(pin)) { setLoadingPincode(false); return; }
    const controller = new AbortController();
    setLoadingPincode(true);
    axios.get(`https://api.postalpincode.in/pincode/${pin}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const office = data?.[0]?.PostOffice?.[0];
        if (data?.[0]?.Status !== "Success" || !office) {
          alert("Invalid Pincode"); return;
        }
        setFormData(prev => prev.pincode === pin ? { ...prev, city: office.District, state: office.State } : prev);
      }).catch(error => {
        if (!controller.signal.aborted) { console.error(error); alert("Unable to verify pincode. Please try again."); }
      }).finally(() => { if (!controller.signal.aborted) setLoadingPincode(false); });
    return () => controller.abort();
  }, [formData.pincode]);

  useEffect(() => {
    if (!formData.logo) { setImagePreview(null); return; }
    const url = URL.createObjectURL(formData.logo);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [formData.logo]);

  useEffect(() => {
    if (!showMap) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; locationRequest.current++; };
  }, [showMap]);

  const selectLocation = useCallback((lat, lng) => {
    locationRequest.current++;
    setMarkerPosition([lat, lng]);
    setFormData(prev => ({ ...prev, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
  }, []);

  const handleOpenMap = () => {
    setShowMap(true);
    if (markerPosition || !navigator.geolocation) return;
    const request = ++locationRequest.current;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request === locationRequest.current) selectLocation(coords.latitude, coords.longitude);
    }, error => console.warn("Location unavailable; select manually:", error),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };

  const handleChange = ({ target: { name, value } }) => {
    if (name === "mobile" && !/^\d{0,10}$/.test(value)) return;
    if (name === "pincode" && !/^\d{0,6}$/.test(value)) return;
    setFormData(prev => ({ ...prev, [name]: value, ...(name === "pincode" ? { city: "", state: "" } : {}) }));
  };

  const processShopImage = async file => {
    if (!file || !file.type.startsWith("image/")) throw new Error("Please select a valid image.");
    const compressed = await compressImage(file);
    if (!(compressed instanceof Blob)) throw new Error("Invalid compressed image.");
    const extension = compressed.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
    const logo = compressed instanceof File ? compressed : new File([compressed], `shop-logo-${Date.now()}.${extension}`, { type: compressed.type || file.type });
    setFormData(prev => ({ ...prev, logo }));
  };

  const runImageTask = async task => {
    if (imageBusy.current || submitting.current) return;
    imageBusy.current = true;
    setProcessingImage(true);
    try { await task(); }
    catch (error) {
      console.error("Image selection:", error);
      if (!/cancel/i.test(error?.message || "")) alert(error?.message || "Unable to select image.");
    } finally { imageBusy.current = false; setProcessingImage(false); }
  };

  const handleImageInput = event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void runImageTask(() => processShopImage(file));
  };

  const handleShopImage = source => {
    if (imageBusy.current || submitting.current) return;
    if (!Capacitor.isNativePlatform()) {
      (source === CameraSource.Camera ? cameraInputRef : galleryInputRef).current?.click();
      return;
    }
    void runImageTask(async () => {
      const photo = await Camera.getPhoto({
        quality: 85, allowEditing: false, resultType: CameraResultType.Uri,
        source, saveToGallery: false, width: 1200, height: 1200,
      });
      if (!photo.webPath) return;
      const response = await fetch(photo.webPath);
      if (!response.ok) throw new Error("Unable to read captured image.");
      const blob = await response.blob();
      const format = photo.format || "jpeg";
      await processShopImage(new File([blob], `shop-logo-${Date.now()}.${format}`, { type: blob.type.startsWith("image/") ? blob.type : `image/${format}` }));
    });
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (submitting.current || imageBusy.current || loadingPincode || showMap) return;
    if (!formData.shopName.trim() || !formData.address.trim()) return alert("Enter shop name and address.");
    if (!/^\d{10}$/.test(formData.mobile)) return alert("Mobile number must be 10 digits.");
    if (!/^\d{6}$/.test(formData.pincode) || !formData.city || !formData.state) return alert("Enter a valid pincode.");
    if (!formData.latitude || !formData.longitude) return alert("Select shop location on map.");
    if (!formData.categoryName || !formData.openingTime || !formData.closingTime) return alert("Select category and shop timings.");
    submitting.current = true;
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value != null) data.append(key, typeof value === "string" ? value.trim() : value);
      });
      const res = await axios.post(`${LINKS.API_BASE_URL}/api/shop/registorShop`, data, { withCredentials: true });
      if (res.data === true) {
        setShopActive(false);
        setCurrShopName(formData.shopName.trim());
        alert("Shop registration submitted successfully. Your shop is under review.");
        navigate("/shopkeeper/dashboard", { replace: true });
      } else if (res.data === false) {
        alert("Shop is already registered.");
        navigate("/shopkeeper/dashboard", { replace: true });
      } else alert("Unexpected registration response.");
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Registration failed. Please try again.");
    } finally { submitting.current = false; setLoading(false); }
  };

  return (
    <>
      
      <div className="shop-form-container">
        <h2>Shop Registration</h2>
        {loading && <Loading />}
        <form onSubmit={handleSubmit} className="shop-form">

          <div className="form-group">
            <label>Shop Name</label>
            <input type="text" name="shopName" value={formData.shopName} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Mobile Number</label>
            <input inputMode="numeric" maxLength={10} type="tel" name="mobile" value={formData.mobile} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea name="description" value={formData.description} onChange={handleChange} />
          </div>

          <div className="time-row">
            <div className="form-group">
              <label>Opening Time</label>
              <input type="time" name="openingTime" value={formData.openingTime} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Closing Time</label>
              <input type="time" name="closingTime" value={formData.closingTime} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>Address</label>
            <input type="text" name="address" value={formData.address} onChange={handleChange} required />
          </div>

          <div className="row">
            <div className="form-group">
              <label>Pincode</label>
              <input inputMode="numeric" maxLength={6} type="text" name="pincode" value={formData.pincode} onChange={handleChange} required />
              {loadingPincode && <small>Fetching city/state...</small>}
            </div>

            <div className="form-group">
              <label>City</label>
              <input type="text" value={formData.city} readOnly />
            </div>

            <div className="form-group">
              <label>State</label>
              <input type="text" value={formData.state} readOnly />
            </div>
          </div>

          <div className="row">
            <div className="form-group">
              <label>Latitude</label>
              <input type="text" value={formData.latitude} readOnly />
            </div>

            <div className="form-group">
              <label>Longitude</label>
              <input type="text" value={formData.longitude} readOnly />
            </div>
          </div>

          <div className="form-group">
            <button type="button" onClick={handleOpenMap} className="map-button">
              📍 Select Shop Location on Map
            </button>
          </div>

          <div className="form-group">
            <label>Category</label>
            <select name="categoryName" value={formData.categoryName} onChange={handleChange}  required>
              <option value="">Select Category</option>
              {categories.map((item) => {
                return <option key={item} value={item}>{item}</option>
              })}

            </select>
          </div>

          <div className="form-group">
            <label>Shop Logo</label>
            <div className="shop-image-upload">
              {imagePreview ? (
                <div className="shop-image-preview">
                  <img src={imagePreview} alt="Shop logo preview" />
                  <button type="button" className="shop-image-remove" aria-label="Remove logo" onClick={() => setFormData(prev => ({ ...prev, logo: null }))} disabled={processingImage || loading}><FaTrash /></button>
                </div>
              ) : (
                <div className="shop-image-placeholder"><FaImage /><span>Add your shop logo</span><small>Camera or Gallery</small></div>
              )}
              <div className="shop-image-actions">
                <button type="button" disabled={processingImage || loading} onClick={() => handleShopImage(CameraSource.Camera)}><FaCamera /> Take Photo</button>
                <button type="button" disabled={processingImage || loading} onClick={() => handleShopImage(CameraSource.Photos)}><FaImage /> Gallery</button>
              </div>
              {processingImage && <small>Processing image...</small>}
              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleImageInput} />
              <input ref={galleryInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageInput} />
            </div>
          </div>

          <button type="submit" disabled={loading || loadingPincode || processingImage || showMap}>
            {loading ? "Registering Shop..." : "Register Shop"}
          </button>

        </form>
      </div>

      {showMap && (
        <div className="map-modal">
          <div className="map-container">
            <div className="map-header">
              <h3>Select Shop Location</h3>
              <button type="button" onClick={() => setShowMap(false)}>Close ✖</button>
            </div>
          
            <MapContainer
              center={markerPosition || indiaCenter}
              zoom={markerPosition ? 15 : 5}
              style={{ width: "100%", height: "400px" }}
            >
              <ChangeMapView
                center={markerPosition || indiaCenter}
                zoom={markerPosition ? 15 : 5}
              />

              <TileLayer
                attribution="© OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <SearchControl onSelect={selectLocation} />
              <LocationSelector position={markerPosition} onSelect={selectLocation} />
            </MapContainer>

          </div>
        </div>
      )}
    </>
  );
};

export default ShopRegistration;