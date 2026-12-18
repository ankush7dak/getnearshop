
// // import { useContext, useEffect, useRef, useState } from "react";
// // import axios from "axios";
// // import {
// //   FaStore,
// //   FaUser,
// //   FaMapMarkerAlt,
// //   FaClock,
// //   FaCreditCard,
// //   FaLock,
// //   FaSave,
// //   FaEdit,
// //   FaCamera,
// //   FaTimes,
// //   FaUndo,
// //   FaTruck,
// //   FaCheckCircle,
// //   FaExclamationCircle,
// // } from "react-icons/fa";

// // import "./ShopkeeperProfile.css";
// // import { LINKS } from "../../../constants/LinksUtility";
// // import Loading from "../../Loading/Loading";
// // // import {setCurrShopName} from useCustomer(customerco);

// // import { useCustomer } from "../../customer/CustomerContext/CustomerContext";
// // import { compressImage } from "../../../Utils/imageCompression";
// // const INITIAL_PROFILE = {
// //   ownerName: "",
// //   email: "",
// //   phone: "",
// //   shopName: "",
// //   shopCategory: "",
// //   shopId: "",
// //   description: "",
// //   address: "",
// //   city: "",
// //   state: "",
// //   pincode: "",
// //   openTime: "",
// //   closeTime: "",
// //   providesDelivery: false,
// //   deliveryRange: "",
// //   isActive: true,
// // };

// // const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// // export default function ShopkeeperProfile() {
// //   const [profile, setProfile] = useState(INITIAL_PROFILE);
// //   const [originalProfile, setOriginalProfile] = useState(INITIAL_PROFILE);

// //   const {setCurrShopName,setShopActive} = useCustomer();


// //   const [categories, setCategories] = useState([]);

// //   const [imageUrl, setImageUrl] = useState("");
// //   const [imagePreview, setImagePreview] = useState("");
// //   const [imageFile, setImageFile] = useState(null);

// //   const [loading, setLoading] = useState(false);
// //   const [disabled, setDisabled] = useState(true);

// //   const [error, setError] = useState("");
// //   const [success, setSuccess] = useState("");

// //   const fileInputRef = useRef(null);
// //   //hello_ak


// //   // Fetch shop profile
// //   const fetchShopProfileData = async () => {
// //     setLoading(true);
// //     setError("");

// //     try {
// //       const res = await axios.get(
// //         `${LINKS.API_BASE_URL}/api/shop/getShopProfile`,
// //         { withCredentials: true }
// //       );

// //       const userDTO = res.data.userDTO;
// //       const shopDTO = res.data.shopDTO;
      

// //       const addressParts = (shopDTO.address || "").split("$");

// //       const fetchedProfile = {
// //         ownerName: userDTO.name || "",
// //         email: userDTO.email || "",
// //         phone: userDTO.mobile || "",
// //         logoUrl : res.data.logoUrl,
// //         shopName: shopDTO.shopName || "",
// //         shopCategory: shopDTO.categoryName || "",
// //         shopId: shopDTO.id || "",

// //         description: shopDTO.description || "",

// //         address: addressParts[0] || "",
// //         city: addressParts[1] || "",
// //         state: addressParts[2] || "",
// //         pincode: addressParts[3] || "",

// //         openTime: (shopDTO.openingTime || "").substring(0, 5),
// //         closeTime: (shopDTO.closingTime || "").substring(0, 5),

// //         providesDelivery: Boolean(shopDTO.providesDelivery),
// //         deliveryRange: shopDTO.deliveryRange ?? "",

// //         isActive: shopDTO.isActive ?? true,
// //       };

// //       setProfile(fetchedProfile);
// //       setOriginalProfile(fetchedProfile);

// //       // Change this mapping if your ShopDTO uses another property.
// //      const newLogoUrl =
// //   res.data.logoUrl ||
// //   shopDTO.logoUrl ||
// //   shopDTO.logo ||
// //   shopDTO.imageUrl ||
// //   "";

// // setImageUrl(newLogoUrl);

// //       setImagePreview("");
// //       setImageFile(null);

// //     } catch (err) {
// //       console.error("Error fetching shop profile:", err);

// //       setError(
// //         err.response?.data?.message ||
// //         "Unable to load shop profile. Please try again."
// //       );
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   // Fetch shop categories
// //   const handleGetCategories = async () => {
// //     try {
// //       const response = await axios.get(
// //         `${LINKS.API_BASE_URL}/api/shop/getAllShopCategories`,
// //         { withCredentials: true }
// //       );

// //       setCategories(response.data || []);

// //     } catch (err) {
// //       console.error("Error fetching categories:", err);
// //     }
// //   };

// //   useEffect(() => {
// //     fetchShopProfileData();
// //     handleGetCategories();
// //   }, []);

// //   // Release temporary image preview URL
// //   useEffect(() => {
// //     return () => {
// //       if (imagePreview) {
// //         URL.revokeObjectURL(imagePreview);
// //       }
// //     };
// //   }, [imagePreview]);

// //   // Generic input handler
// //   const handleChange = (e) => {
// //     const { name, value, type, checked } = e.target;

// //     setProfile((prev) => ({
// //       ...prev,
// //       [name]: type === "checkbox" ? checked : value,
// //     }));

// //     setError("");
// //     setSuccess("");
// //   };

// //   // Select shop profile image
// //   const handleImageChange = async (e) => {
// //     let file = e.target.files?.[0];
// //     file = await compressImage(file);
// //     file = await compressImage(file);


// //     if (!file) return;

// //     setError("");
// //     setSuccess("");

// //     const allowedTypes = [
// //       "image/jpeg",
// //       "image/png",
// //       "image/webp",
// //     ];

// //     if (!allowedTypes.includes(file.type)) {
// //       setError("Please select a JPG, PNG or WebP image.");
// //       e.target.value = "";
// //       return;
// //     }

// //     if (file.size > MAX_IMAGE_SIZE) {
// //       setError("Image size must be less than 5 MB.");
// //       e.target.value = "";
// //       return;
// //     }

// //     setImageFile(file);
// //     setImagePreview(URL.createObjectURL(file));
// //   };

// //   // Remove selected image and restore saved image
// //   const handleCancelImage = () => {
// //     setImageFile(null);
// //     setImagePreview("");

// //     if (fileInputRef.current) {
// //       fileInputRef.current.value = "";
// //     }
// //   };

// //   // Enter edit mode
// //   const handleEdit = () => {
// //     setDisabled(false);
// //     setError("");
// //     setSuccess("");
// //   };

// //   // Cancel all changes
// //   const handleCancel = () => {
// //     setProfile(originalProfile);
// //     setImageFile(null);
// //     setImagePreview("");
// //     setDisabled(true);
// //     setError("");
// //     setSuccess("");

// //     if (fileInputRef.current) {
// //       fileInputRef.current.value = "";
// //     }
// //   };

// //   // Save profile
// //   const handleSubmit = async (e) => {
// //     e.preventDefault();

// //     if (loading) return;

// //     if (
// //       profile.providesDelivery &&
// //       (!profile.deliveryRange ||
// //         Number(profile.deliveryRange) <= 0)
// //     ) {
// //       setError("Please enter a valid delivery range.");
// //       return;
// //     }

// //     if (
// //       profile.openTime &&
// //       profile.closeTime &&
// //       profile.openTime >= profile.closeTime
// //     ) {
// //       setError("Closing time must be later than opening time.");
// //       return;
// //     }

// //     setLoading(true);
// //     setError("");
// //     setSuccess("");

// //     try {
// //       const formData = new FormData();

// //       // User details
// //       formData.append("userDTO.name", profile.ownerName);
// //       formData.append("userDTO.email", profile.email);

// //       // Shop details
// //       formData.append("shopDTO.shopName", profile.shopName);
// //       formData.append("shopDTO.description", profile.description || "");
// //       formData.append("shopDTO.categoryName", profile.shopCategory);

// //       formData.append(
// //         "shopDTO.address",
// //         [
// //           profile.address,
// //           profile.city,
// //           profile.state,
// //           profile.pincode,
// //         ].join("$")
// //       );

// //       formData.append(
// //         "shopDTO.openingTime",
// //         profile.openTime
// //       );

// //       formData.append(
// //         "shopDTO.closingTime",
// //         profile.closeTime
// //       );

// //       formData.append(
// //         "shopDTO.providesDelivery",
// //         String(profile.providesDelivery)
// //       );

// //       formData.append(
// //         "shopDTO.deliveryRange",
// //         profile.providesDelivery
// //           ? String(profile.deliveryRange)
// //           : "0"
// //       );

// //       formData.append(
// //         "shopDTO.isActive",
// //         String(profile.isActive)
// //       );

// //       // Shop logo - only append when a new image is selected
// //       if (imageFile) {
// //         formData.append("logo", imageFile);
// //       }

// //       const res = await axios.post(
// //         `${LINKS.API_BASE_URL}/api/shop/updateShopProfile`,
// //         formData,
// //         {
// //           withCredentials: true,
// //         }
// //       );
// //       setCurrShopName( profile.shopName);
// //       setShopActive(profile.isActive);

// //       setSuccess("Shop profile updated successfully!");

// //       // Refresh saved profile and image URL from backend
// //       await fetchShopProfileData();

// //       setDisabled(true);
// //       setImageFile(null);
// //       setImagePreview("");

// //       if (fileInputRef.current) {
// //         fileInputRef.current.value = "";
// //       }

// //     } catch (err) {
// //       console.error("Error updating shop profile:", err);

// //       setError(
// //         err.response?.data?.message ||
// //         "Failed to update shop profile. Please try again."
// //       );
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const displayedImage = imagePreview || imageUrl;

// //   return (
// //     <div className="shop-profile-page">

// //       {loading && <Loading />}

// //       <div className="shop-profile-header">
// //         <div>
// //           <h2>Shop Profile & Settings</h2>
// //           <p>Manage your store information and preferences.</p>
// //         </div>

// //         {disabled ? (
// //           <button
// //             type="button"
// //             className="profile-edit-btn"
// //             onClick={handleEdit}
// //             disabled={loading}
// //           >
// //             <FaEdit /> Edit Profile
// //           </button>
// //         ) : (
// //           <button
// //             type="button"
// //             className="profile-cancel-btn"
// //             onClick={handleCancel}
// //             disabled={loading}
// //           >
// //             <FaUndo /> Cancel
// //           </button>
// //         )}
// //       </div>

// //       {error && (
// //         <div className="profile-alert error-alert">
// //           <FaExclamationCircle />
// //           {error}
// //         </div>
// //       )}

// //       {success && (
// //         <div className="profile-alert success-alert">
// //           <FaCheckCircle />
// //           {success}
// //         </div>
// //       )}

// //       <form onSubmit={handleSubmit}>

// //         {/* SHOP IMAGE AND BASIC INFORMATION */}

// //         <section className="profile-card shop-image-section">

// //           <div className="shop-image-container">

// //             <div className="shop-image-wrapper">

// //               {displayedImage ? (
// //                 <img
// //                   src={displayedImage}
// //                   alt="Shop profile"
// //                   className="shop-profile-image"
// //                   onError={(e) => {
// //                     e.currentTarget.style.display = "none";
// //                   }}
// //                 />
// //               ) : (
// //                 <div className="shop-image-placeholder">
// //                   <FaStore />
// //                 </div>
// //               )}

// //               {!disabled && (
// //                 <button
// //                   type="button"
// //                   className="shop-image-edit"
// //                   onClick={() => fileInputRef.current?.click()}
// //                   title="Change shop image"
// //                 >
// //                   <FaCamera />
// //                 </button>
// //               )}

// //             </div>

// //             <input
// //               ref={fileInputRef}
// //               type="file"
// //               accept="image/jpeg,image/png,image/webp"
// //               hidden
// //               onChange={handleImageChange}
// //               disabled={disabled}
// //             />

// //             <div className="shop-image-info">
// //               <h3>{profile.shopName || "Your Shop"}</h3>
// //               <p>Shop ID: {profile.shopId || "N/A"}</p>

// //               {!disabled && (
// //                 <div className="shop-image-actions">
// //                   <button
// //                     type="button"
// //                     onClick={() => fileInputRef.current?.click()}
// //                     className="image-upload-btn"
// //                   >
// //                     <FaCamera /> Change Image
// //                   </button>

// //                   {imageFile && (
// //                     <button
// //                       type="button"
// //                       onClick={handleCancelImage}
// //                       className="image-remove-btn"
// //                     >
// //                       <FaTimes /> Undo Image
// //                     </button>
// //                   )}
// //                 </div>
// //               )}

// //               <small>JPG, PNG or WebP. Maximum size 5 MB.</small>
// //             </div>

// //           </div>

// //         </section>

// //         {/* OWNER DETAILS */}

// //         <section className="profile-card">

// //           <h3><FaUser /> Owner Details</h3>

// //           <div className="grid">

// //             <div className="form-group">
// //               <label>Owner Name</label>
// //               <input
// //                 name="ownerName"
// //                 value={profile.ownerName}
// //                 onChange={handleChange}
// //                 required
// //                 disabled={disabled}
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>Email</label>
// //               <input
// //                 type="email"
// //                 name="email"
// //                 value={profile.email}
// //                 onChange={handleChange}
// //                 required
// //                 disabled
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>Phone</label>
// //               <input
// //                 type="tel"
// //                 value={profile.phone}
// //                 disabled
// //               />
// //             </div>

// //           </div>

// //         </section>

// //         {/* SHOP DETAILS */}

// //         <section className="profile-card">

// //           <h3><FaStore /> Shop Details</h3>

// //           <div className="grid">

// //             <div className="form-group">
// //               <label>Shop Name</label>
// //               <input
// //                 name="shopName"
// //                 value={profile.shopName}
// //                 onChange={handleChange}
// //                 required
// //                 disabled={disabled}
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>Shop Category</label>

// //               <select
// //                 name="shopCategory"
// //                 value={profile.shopCategory}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //                 required
// //               >
// //                 <option value="">Select Category</option>

// //                 {categories.map((category) => (
// //                   <option key={category} value={category}>
// //                     {category}
// //                   </option>
// //                 ))}
// //               </select>
// //             </div>

// //             <div className="form-group">
// //               <label>Shop ID</label>
// //               <input
// //                 value={profile.shopId}
// //                 disabled
// //               />
// //             </div>

// //             <div className="form-group full-width">
// //               <label>Shop Description</label>
// //               <textarea
// //                 name="description"
// //                 value={profile.description}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //                 rows={3}
// //                 placeholder="Describe your shop..."
// //               />
// //             </div>

// //           </div>

// //         </section>

// //         {/* ADDRESS */}

// //         <section className="profile-card">

// //           <h3><FaMapMarkerAlt /> Shop Address</h3>

// //           <div className="grid">

// //             <div className="form-group">
// //               <label>Street Address</label>
// //               <input
// //                 name="address"
// //                 value={profile.address}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //                 required
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>City</label>
// //               <input
// //                 name="city"
// //                 value={profile.city}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //                 required
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>State</label>
// //               <input
// //                 name="state"
// //                 value={profile.state}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>Pincode</label>
// //               <input
// //                 name="pincode"
// //                 value={profile.pincode}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //                 maxLength={6}
// //                 inputMode="numeric"
// //               />
// //             </div>

// //           </div>

// //         </section>

// //         {/* BUSINESS HOURS */}

// //         <section className="profile-card">

// //           <h3><FaClock /> Business Hours</h3>

// //           <div className="grid">

// //             <div className="form-group">
// //               <label>Opening Time</label>
// //               <input
// //                 type="time"
// //                 name="openTime"
// //                 value={profile.openTime}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //               />
// //             </div>

// //             <div className="form-group">
// //               <label>Closing Time</label>
// //               <input
// //                 type="time"
// //                 name="closeTime"
// //                 value={profile.closeTime}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //               />
// //             </div>

// //           </div>

// //         </section>

// //         {/* PAYMENT INFORMATION */}

// //         <section className="profile-card">

// //           <h3><FaCreditCard /> Payment Information</h3>

// //           <p className="profile-section-note">
// //             Payment details are not connected to the current profile update API.
// //           </p>

// //           <div className="grid">

// //             <div className="form-group">
// //               <label>UPI ID</label>
// //               <input disabled placeholder="Not configured" />
// //             </div>

// //             <div className="form-group">
// //               <label>Bank Name</label>
// //               <input disabled placeholder="Not configured" />
// //             </div>

// //             <div className="form-group">
// //               <label>Account Number</label>
// //               <input disabled placeholder="Not configured" />
// //             </div>

// //           </div>

// //         </section>

// //         {/* SHOP CONTROLS */}

// //         <section className="profile-card">

// //           <h3><FaLock /> Store Controls</h3>

// //           <div className="shop-controls">

// //             <div className="control-item">

// //               <div className="control-description">
// //                 <FaTruck />
// //                 <div>
// //                   <strong>Enable Delivery</strong>
// //                   <p>Allow customers to order for home delivery.</p>
// //                 </div>
// //               </div>

// //               <input
// //                 type="checkbox"
// //                 name="providesDelivery"
// //                 checked={profile.providesDelivery}
// //                 onChange={handleChange}
// //                 disabled={disabled}
// //               />

// //             </div>

// //             {profile.providesDelivery && (
// //               <div className="form-group delivery-range">

// //                 <label>Delivery Range (KM)</label>

// //                 <input
// //                   type="number"
// //                   name="deliveryRange"
// //                   min="1"
// //                   max="100"
// //                   value={profile.deliveryRange}
// //                   onChange={handleChange}
// //                   disabled={disabled}
// //                   placeholder="Enter delivery range"
// //                 />

// //               </div>
// //             )}

// //             <div className="control-item">

// //               <div className="control-description">
// //                 <FaStore />
// //                 <div>
// //                   <strong>Vacation Mode</strong>
// //                   <p>
// //                     Temporarily stop showing your shop as available.
// //                   </p>
// //                 </div>
// //               </div>

// //               <input
// //                 type="checkbox"
// //                 checked={!profile.isActive}
// //                 onChange={(e) =>
// //                   setProfile((prev) => ({
// //                     ...prev,
// //                     isActive: !e.target.checked,
// //                   }))
// //                 }
// //                 disabled={disabled}
// //               />

// //             </div>

// //           </div>

// //         </section>

// //         {/* SAVE */}

// //         {!disabled && (
// //           <div className="profile-save-row">

// //             <button
// //               type="button"
// //               className="profile-cancel-btn"
// //               onClick={handleCancel}
// //               disabled={loading}
// //             >
// //               Cancel
// //             </button>

// //             <button
// //               type="submit"
// //               className="profile-save-btn"
// //               disabled={loading}
// //             >
// //               <FaSave /> Save Changes
// //             </button>

// //           </div>
// //         )}

// //       </form>

// //     </div>
// //   );
// // }


// import { useContext, useEffect, useRef, useState } from "react";
// import axios from "axios";
// import {
//   FaStore,
//   FaUser,
//   FaMapMarkerAlt,
//   FaClock,
//   FaCreditCard,
//   FaLock,
//   FaSave,
//   FaEdit,
//   FaCamera,
//   FaTimes,
//   FaUndo,
//   FaTruck,
//   FaCheckCircle,
//   FaExclamationCircle,
//   FaDownload,
//   FaShareAlt,
//   FaCopy,
// } from "react-icons/fa";
// import { QRCodeCanvas } from "qrcode.react";

// import "./ShopkeeperProfile.css";
// import "./ShopkeeperProfileQR.css";
// import { LINKS } from "../../../constants/LinksUtility";
// import Loading from "../../Loading/Loading";
// // import {setCurrShopName} from useCustomer(customerco);

// import { useCustomer } from "../../customer/CustomerContext/CustomerContext";
// import { compressImage } from "../../../Utils/imageCompression";

// import { Capacitor } from "@capacitor/core";
// import { Filesystem, Directory } from "@capacitor/filesystem";
// import { Share } from "@capacitor/share";
// import { Clipboard } from "@capacitor/clipboard";
// const INITIAL_PROFILE = {
//   ownerName: "",
//   email: "",
//   phone: "",
//   shopName: "",
//   shopCategory: "",
//   shopId: "",
//   description: "",
//   address: "",
//   city: "",
//   state: "",
//   pincode: "",
//   openTime: "",
//   closeTime: "",
//   providesDelivery: false,
//   deliveryRange: "",
//   isActive: true,
// };

// const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// export default function ShopkeeperProfile() {
//   const [profile, setProfile] = useState(INITIAL_PROFILE);
//   const [originalProfile, setOriginalProfile] = useState(INITIAL_PROFILE);

//   const {setCurrShopName,setShopActive} = useCustomer();


//   const [categories, setCategories] = useState([]);

//   const [imageUrl, setImageUrl] = useState("");
//   const [imagePreview, setImagePreview] = useState("");
//   const [imageFile, setImageFile] = useState(null);

//   const [loading, setLoading] = useState(false);
//   const [disabled, setDisabled] = useState(true);

//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");

//   const fileInputRef = useRef(null);
//   const qrCanvasRef = useRef(null);


//   // Fetch shop profile
//   const fetchShopProfileData = async () => {
//     setLoading(true);
//     setError("");

//     try {
//       const res = await axios.get(
//         `${LINKS.API_BASE_URL}/api/shop/getShopProfile`,
//         { withCredentials: true }
//       );

//       const userDTO = res.data.userDTO;
//       const shopDTO = res.data.shopDTO;
      

//       const addressParts = (shopDTO.address || "").split("$");

//       const fetchedProfile = {
//         ownerName: userDTO.name || "",
//         email: userDTO.email || "",
//         phone: shopDTO.mobile || "",
//         logoUrl : res.data.logoUrl,
//         shopName: shopDTO.shopName || "",
//         shopCategory: shopDTO.categoryName || "",
//         shopId: shopDTO.id || "",
//         // Prefer a permanent opaque code returned by the backend.
//         // The shop ID fallback works only if your public route supports /s/:shopId.
//         publicCode: shopDTO.publicCode || shopDTO.public_code || shopDTO.id || "",

//         description: shopDTO.description || "",

//         address: addressParts[0] || "",
//         city: addressParts[1] || "",
//         state: addressParts[2] || "",
//         pincode: addressParts[3] || "",

//         openTime: (shopDTO.openingTime || "").substring(0, 5),
//         closeTime: (shopDTO.closingTime || "").substring(0, 5),

//         providesDelivery: Boolean(shopDTO.providesDelivery),
//         deliveryRange: shopDTO.deliveryRange ?? "",

//         isActive: shopDTO.isActive ?? true,
//       };

//       setProfile(fetchedProfile);
//       setOriginalProfile(fetchedProfile);

//       // Change this mapping if your ShopDTO uses another property.
//      const newLogoUrl =
//   res.data.logoUrl ||
//   shopDTO.logoUrl ||
//   shopDTO.logo ||
//   shopDTO.imageUrl ||
//   "";

// setImageUrl(newLogoUrl);

//       setImagePreview("");
//       setImageFile(null);

//     } catch (err) {
//       console.error("Error fetching shop profile:", err);

//       setError(
//         err.response?.data?.message ||
//         "Unable to load shop profile. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fetch shop categories
//   const handleGetCategories = async () => {
//     try {
//       const response = await axios.get(
//         `${LINKS.API_BASE_URL}/api/shop/getAllShopCategories`,
//         { withCredentials: true }
//       );

//       setCategories(response.data || []);

//     } catch (err) {
//       console.error("Error fetching categories:", err);
//     }
//   };

//   useEffect(() => {
//     fetchShopProfileData();
//     handleGetCategories();
//   }, []);

//   // Release temporary image preview URL
//   useEffect(() => {
//     return () => {
//       if (imagePreview) {
//         URL.revokeObjectURL(imagePreview);
//       }
//     };
//   }, [imagePreview]);

//   // Generic input handler
//   const handleChange = (e) => {
    
//     const { name, value, type, checked } = e.target;

//     setProfile((prev) => ({
//       ...prev,
//       [name]: type === "checkbox" ? checked : value,
//     }));

//     setError("");
//     setSuccess("");
//   };

//   // Select shop profile image
//   const handleImageChange = async (e) => {
//     let file = e.target.files?.[0];
//     file = await compressImage(file);
//     file = await compressImage(file);


//     if (!file) return;

//     setError("");
//     setSuccess("");

//     const allowedTypes = [
//       "image/jpeg",
//       "image/png",
//       "image/webp",
//     ];

//     if (!allowedTypes.includes(file.type)) {
//       setError("Please select a JPG, PNG or WebP image.");
//       e.target.value = "";
//       return;
//     }

//     if (file.size > MAX_IMAGE_SIZE) {
//       setError("Image size must be less than 5 MB.");
//       e.target.value = "";
//       return;
//     }

//     setImageFile(file);
//     setImagePreview(URL.createObjectURL(file));
//   };

//   // Remove selected image and restore saved image
//   const handleCancelImage = () => {
//     setImageFile(null);
//     setImagePreview("");

//     if (fileInputRef.current) {
//       fileInputRef.current.value = "";
//     }
//   };

//   // Enter edit mode
//   const handleEdit = () => {
//     setDisabled(false);
//     setError("");
//     setSuccess("");
//   };

//   // Cancel all changes
//   const handleCancel = () => {
//     setProfile(originalProfile);
//     setImageFile(null);
//     setImagePreview("");
//     setDisabled(true);
//     setError("");
//     setSuccess("");

//     if (fileInputRef.current) {
//       fileInputRef.current.value = "";
//     }
//   };

//   // Save profile
//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (loading) return;

//     if (
//       profile.providesDelivery &&
//       (!profile.deliveryRange ||
//         Number(profile.deliveryRange) <= 0)
//     ) {
//       setError("Please enter a valid delivery range.");
//       return;
//     }

//     if (
//       profile.openTime &&
//       profile.closeTime &&
//       profile.openTime >= profile.closeTime
//     ) {
//       setError("Closing time must be later than opening time.");
//       return;
//     }

//     setLoading(true);
//     setError("");
//     setSuccess("");

//     try {
//       const formData = new FormData();

//       // User details
//       formData.append("userDTO.name", profile.ownerName);
//       formData.append("userDTO.email", profile.email);

//       // Shop details
//       formData.append("shopDTO.shopName", profile.shopName);
//       formData.append("shopDTO.description", profile.description || "");
//       formData.append("shopDTO.categoryName", profile.shopCategory);

//       formData.append(
//         "shopDTO.address",
//         [
//           profile.address,
//           profile.city,
//           profile.state,
//           profile.pincode,
//         ].join("$")
//       );

//       formData.append(
//         "shopDTO.openingTime",
//         profile.openTime
//       );

//       formData.append(
//         "shopDTO.closingTime",
//         profile.closeTime
//       );

//       formData.append(
//         "shopDTO.providesDelivery",
//         String(profile.providesDelivery)
//       );

//       formData.append(
//         "shopDTO.deliveryRange",
//         profile.providesDelivery
//           ? String(profile.deliveryRange)
//           : "0"
//       );

//       formData.append(
//         "shopDTO.isActive",
//         String(profile.isActive)
//       );
//        formData.append(
//         "shopDTO.mobile",
//         String(profile.phone)
//       );


//       // Shop logo - only append when a new image is selected
//       if (imageFile) {
//         formData.append("logo", imageFile);
//       }

//       const res = await axios.post(
//         `${LINKS.API_BASE_URL}/api/shop/updateShopProfile`,
//         formData,
//         {
//           withCredentials: true,
//         }
//       );
//       setCurrShopName( profile.shopName);
//       setShopActive(profile.isActive);

//       setSuccess("Shop profile updated successfully!");

//       // Refresh saved profile and image URL from backend
//       await fetchShopProfileData();

//       setDisabled(true);
//       setImageFile(null);
//       setImagePreview("");

//       if (fileInputRef.current) {
//         fileInputRef.current.value = "";
//       }

//     } catch (err) {
//       console.error("Error updating shop profile:", err);

//       setError(
//         err.response?.data?.message ||
//         "Failed to update shop profile. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const displayedImage = imagePreview || imageUrl;
// const isNativeApp = Capacitor.isNativePlatform();
//   // This route must be implemented in the customer-facing app as /s/:publicCode.
//   // In production, return publicCode from getShopProfile instead of exposing the DB ID.
//   const shopPublicUrl = 
//   `${LINKS.VITE_APP_URL}/api/shop/addNewCustomer/${encodeURIComponent(
//       profile.publicCode
//     )}`;
//  // Generate QR file name
// const getQRFileName = () => {
//   const shopName = (profile.shopName || "shop")
//     .replace(/[^a-z0-9]/gi, "-");

//   return `${shopName}-${profile.shopId}-QR.png`;
// };

// // Get QR image from canvas
// const getQRImage = () => {
//   const canvas = qrCanvasRef.current?.querySelector("canvas");

//   if (!canvas) {
//     throw new Error("QR code is not ready yet.");
//   }

//   return canvas.toDataURL("image/png");
// };

// // Download QR code
// const handleDownloadShopQR = async () => {
//   setError("");
//   setSuccess("");

//   try {
//     const imageData = getQRImage();
//     const fileName = getQRFileName();

//     if (isNativeApp) {
//       // Remove Base64 image prefix
//       const base64Data = imageData.split(",")[1];

//       if (
//         Capacitor.getPlatform() === "android"
//       ) {
//         const permission = await Filesystem.checkPermissions();

//         if (permission.publicStorage !== "granted") {
//           await Filesystem.requestPermissions();
//         }
//       }

//       await Filesystem.writeFile({
//         path: `GetNearShop/${fileName}`,
//         data: base64Data,
//         directory: Directory.Documents,
//         recursive: true,
//       });

//       setSuccess(
//         `QR downloaded successfully! Check Documents/GetNearShop/${fileName}`
//       );

//     } else {
//       // Website download
//       const downloadLink = document.createElement("a");

//       downloadLink.href = imageData;
//       downloadLink.download = fileName;

//       document.body.appendChild(downloadLink);
//       downloadLink.click();
//       downloadLink.remove();

//       setSuccess("QR downloaded successfully!");
//     }

//   } catch (err) {
//     console.error("QR download error:", err);

//     setError(
//       err.message || "Unable to download QR code."
//     );
//   }
// };

// // Share actual QR image
// const handleShareShopQR = async () => {
//   setError("");
//   setSuccess("");

//   if (!shopPublicUrl) return;

//   try {
//     const imageData = getQRImage();
//     const fileName = getQRFileName();

//     if (isNativeApp) {
//       const base64Data = imageData.split(",")[1];

//       // Save temporary QR image in cache
//       const result = await Filesystem.writeFile({
//         path: fileName,
//         data: base64Data,
//         directory: Directory.Cache,
//       });

//       // Open native Android share dialog
//       await Share.share({
//         title: `${profile.shopName} - GetNearShop`,
//         text: `Scan this QR code to join ${profile.shopName} on GetNearShop.\n${shopPublicUrl}`,
//         files: [result.uri],
//         dialogTitle: "Share Shop QR",
//       });

//     } else {
//       // Website sharing
//       const response = await fetch(imageData);
//       const blob = await response.blob();

//       const file = new File(
//         [blob],
//         fileName,
//         { type: "image/png" }
//       );

//       const shareData = {
//         title: `${profile.shopName} - GetNearShop`,
//         text: `Join ${profile.shopName} on GetNearShop`,
//         files: [file],
//       };

//       if (
//         navigator.share &&
//         navigator.canShare?.(shareData)
//       ) {
//         await navigator.share(shareData);

//       } else if (navigator.share) {
//         await navigator.share({
//           title: `${profile.shopName} - GetNearShop`,
//           text: `Join ${profile.shopName} on GetNearShop`,
//           url: shopPublicUrl,
//         });

//       } else {
//         await handleCopyShopLink();
//       }
//     }

//   } catch (err) {
//     const message = err?.message || "";

//     if (
//       err?.name === "AbortError" ||
//       /cancel/i.test(message)
//     ) {
//       return;
//     }

//     console.error("QR sharing error:", err);

//     setError(
//       message || "Unable to share shop QR."
//     );
//   }
// };

// // Copy shop link
// const handleCopyShopLink = async () => {
//   setError("");
//   setSuccess("");

//   if (!shopPublicUrl) return;

//   try {
//     if (isNativeApp) {
//       await Clipboard.write({
//         string: shopPublicUrl,
//       });

//     } else if (navigator.clipboard?.writeText) {
//       await navigator.clipboard.writeText(shopPublicUrl);

//     } else {
//       window.prompt("Copy your shop link:", shopPublicUrl);
//       return;
//     }

//     setSuccess("Shop link copied successfully!");

//   } catch (err) {
//     console.error("Copy link error:", err);

//     setError("Unable to copy shop link.");
//   }
// };

//   return (
//     <div className="shop-profile-page">

//       {loading && <Loading />}

//       <div className="shop-profile-header">
//         <div>
//           <h2>Shop Profile & Settings</h2>
//           <p>Manage your store information and preferences.</p>
//         </div>

//         {disabled ? (
//           <button
//             type="button"
//             className="profile-edit-btn"
//             onClick={handleEdit}
//             disabled={loading}
//           >
//             <FaEdit /> Edit Profile
//           </button>
//         ) : (
//           <button
//             type="button"
//             className="profile-cancel-btn"
//             onClick={handleCancel}
//             disabled={loading}
//           >
//             <FaUndo /> Cancel
//           </button>
//         )}
//       </div>

//       {error && (
//         <div className="profile-alert error-alert">
//           <FaExclamationCircle />
//           {error}
//         </div>
//       )}

//       {success && (
//         <div className="profile-alert success-alert">
//           <FaCheckCircle />
//           {success}
//         </div>
//       )}

//       <form onSubmit={handleSubmit}>

//         {/* SHOP IMAGE AND BASIC INFORMATION */}

//         <section className="profile-card shop-image-section">

//           <div className="shop-image-container">

//             <div className="shop-image-wrapper">

//               {displayedImage ? (
//                 <img
//                   src={displayedImage}
//                   alt="Shop profile"
//                   className="shop-profile-image"
//                   onError={(e) => {
//                     e.currentTarget.style.display = "none";
//                   }}
//                 />
//               ) : (
//                 <div className="shop-image-placeholder">
//                   <FaStore />
//                 </div>
//               )}

//               {!disabled && (
//                 <button
//                   type="button"
//                   className="shop-image-edit"
//                   onClick={() => fileInputRef.current?.click()}
//                   title="Change shop image"
//                 >
//                   <FaCamera />
//                 </button>
//               )}

//             </div>

//             <input
//               ref={fileInputRef}
//               type="file"
//               accept="image/jpeg,image/png,image/webp"
//               hidden
//               onChange={handleImageChange}
//               disabled={disabled}
//             />

//             <div className="shop-image-info">
//               <h3>{profile.shopName || "Your Shop"}</h3>
//               <p>Shop ID: {profile.shopId || "N/A"}</p>

//               {!disabled && (
//                 <div className="shop-image-actions">
//                   <button
//                     type="button"
//                     onClick={() => fileInputRef.current?.click()}
//                     className="image-upload-btn"
//                   >
//                     <FaCamera /> Change Image
//                   </button>

//                   {imageFile && (
//                     <button
//                       type="button"
//                       onClick={handleCancelImage}
//                       className="image-remove-btn"
//                     >
//                       <FaTimes /> Undo Image
//                     </button>
//                   )}
//                 </div>
//               )}

//               <small>JPG, PNG or WebP. Maximum size 5 MB.</small>
//             </div>

//           </div>

//         </section>

//         {/* SHOP QR CODE */}
//         <section className="profile-card shop-qr-section">
//           <div className="shop-qr-heading">
//             <div>
//               <h3><FaStore /> Share Your Shop</h3>
//               <p className="profile-section-note">
//                 Let customers scan this QR code to open your GetNearShop store.
//               </p>
//             </div>
//             <span className="shop-qr-tag">Your shop QR</span>
//           </div>

//           {shopPublicUrl ? (
//             <div className="shop-qr-content">
//               <div className="shop-qr-preview" ref={qrCanvasRef}>
//                 <QRCodeCanvas
//                   value={shopPublicUrl}
//                   size={220}
//                   level="H"
//                   includeMargin
//                   title={`${profile.shopName || "Shop"} GetNearShop QR code`}
//                 />
//                 <strong>{profile.shopName || "Your Shop"}</strong>
//                 <span>Scan to visit our store</span>
//               </div>

//               {/* <div className="shop-qr-actions">
//                 <button type="button" className="shop-qr-primary-btn" onClick={handleDownloadShopQR}>
//                   <FaDownload /> Download QR
//                 </button>
//                 <button type="button" className="shop-qr-secondary-btn" onClick={handleShareShopQR}>
//                   <FaShareAlt /> Share Shop
//                 </button>
//                 <button type="button" className="shop-qr-secondary-btn" onClick={handleCopyShopLink}>
//                   <FaCopy /> Copy Link
//                 </button>
//                 <p className="shop-qr-url" title={shopPublicUrl}>{shopPublicUrl}</p>
//               </div> */}
//               <div className="shop-qr-actions">

//   <button
//     type="button"
//     className="shop-qr-primary-btn"
//     onClick={handleDownloadShopQR}
//     disabled={!shopPublicUrl}
//   >
//     <FaDownload /> Download QR
//   </button>

//   <button
//     type="button"
//     className="shop-qr-secondary-btn"
//     onClick={handleShareShopQR}
//     disabled={!shopPublicUrl}
//   >
//     <FaShareAlt /> Share QR
//   </button>

//   <button
//     type="button"
//     className="shop-qr-secondary-btn"
//     onClick={handleCopyShopLink}
//     disabled={!shopPublicUrl}
//   >
//     <FaCopy /> Copy Link
//   </button>

//   <p
//     className="shop-qr-url"
//     title={shopPublicUrl}
//   >
//     {shopPublicUrl}
//   </p>

// </div>
//             </div>
//           ) : (
//             <p className="profile-section-note">
//               Your shop link will appear here once a public shop code is available from the server.
//             </p>
//           )}
//         </section>

//         {/* OWNER DETAILS */}

//         <section className="profile-card">

//           <h3><FaUser /> Owner Details</h3>

//           <div className="grid">

//             <div className="form-group">
//               <label>Owner Name</label>
//               <input
//                 name="ownerName"
//                 value={profile.ownerName}
//                 onChange={handleChange}
//                 required
//                 disabled={disabled}
//               />
//             </div>

//             <div className="form-group">
//               <label>Email</label>
//               <input
//                 type="email"
//                 name="email"
//                 value={profile.email}
//                 onChange={handleChange}
//                 required
//                 disabled
//               />
//             </div>

//             <div className="form-group">
//               <label>Phone</label>
//               <input
//                 type="tel"
//                 value={profile.phone}
//                 disabled
//               />
//             </div>

//           </div>

//         </section>

//         {/* SHOP DETAILS */}

//         <section className="profile-card">

//           <h3><FaStore /> Shop Details</h3>

//           <div className="grid">

//             <div className="form-group">
//               <label>Shop Name</label>
//               <input
//                 name="shopName"
//                 value={profile.shopName}
//                 onChange={handleChange}
//                 required
//                 disabled={disabled}
//               />
//             </div>

//             <div className="form-group">
//               <label>Shop Category</label>

//               <select
//                 name="shopCategory"
//                 value={profile.shopCategory}
//                 onChange={handleChange}
//                 disabled={disabled}
//                 required
//               >
//                 <option value="">Select Category</option>

//                 {categories.map((category) => (
//                   <option key={category} value={category}>
//                     {category}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Shop ID</label>
//               <input
//                 value={profile.shopId}
//                 disabled
//               />
//             </div>

//             <div className="form-group">
//               <label>Shop mobile no</label>
//               <input
//                 name="phone"
//                 type="tel"
//                 value={profile.phone}
//                 onChange={handleChange}
//                 disabled={disabled}
//               />
//             </div>

//             <div className="form-group full-width">
//               <label>Shop Description</label>
//               <textarea
//                 name="description"
//                 value={profile.description}
//                 onChange={handleChange}
//                 disabled={disabled}
//                 rows={3}
//                 placeholder="Describe your shop..."
//               />
//             </div>

//           </div>

//         </section>

//         {/* ADDRESS */}

//         <section className="profile-card">

//           <h3><FaMapMarkerAlt /> Shop Address</h3>

//           <div className="grid">

//             <div className="form-group">
//               <label>Street Address</label>
//               <input
//                 name="address"
//                 value={profile.address}
//                 onChange={handleChange}
//                 disabled={disabled}
//                 required
//               />
//             </div>

//             <div className="form-group">
//               <label>City</label>
//               <input
//                 name="city"
//                 value={profile.city}
//                 onChange={handleChange}
//                 disabled={disabled}
//                 required
//               />
//             </div>

//             <div className="form-group">
//               <label>State</label>
//               <input
//                 name="state"
//                 value={profile.state}
//                 onChange={handleChange}
//                 disabled={disabled}
//               />
//             </div>

//             <div className="form-group">
//               <label>Pincode</label>
//               <input
//                 name="pincode"
//                 value={profile.pincode}
//                 onChange={handleChange}
//                 disabled={disabled}
//                 maxLength={6}
//                 inputMode="numeric"
//               />
//             </div>

//           </div>

//         </section>

//         {/* BUSINESS HOURS */}

//         <section className="profile-card">

//           <h3><FaClock /> Business Hours</h3>

//           <div className="grid">

//             <div className="form-group">
//               <label>Opening Time</label>
//               <input
//                 type="time"
//                 name="openTime"
//                 value={profile.openTime}
//                 onChange={handleChange}
//                 disabled={disabled}
//               />
//             </div>

//             <div className="form-group">
//               <label>Closing Time</label>
//               <input
//                 type="time"
//                 name="closeTime"
//                 value={profile.closeTime}
//                 onChange={handleChange}
//                 disabled={disabled}
//               />
//             </div>

//           </div>

//         </section>

//         {/* PAYMENT INFORMATION */}

//         <section className="profile-card">

//           <h3><FaCreditCard /> Payment Information</h3>

//           <p className="profile-section-note">
//             Payment details are not connected to the current profile update API.
//           </p>

//           <div className="grid">

//             <div className="form-group">
//               <label>UPI ID</label>
//               <input disabled placeholder="Not configured" />
//             </div>

//             <div className="form-group">
//               <label>Bank Name</label>
//               <input disabled placeholder="Not configured" />
//             </div>

//             <div className="form-group">
//               <label>Account Number</label>
//               <input disabled placeholder="Not configured" />
//             </div>

//           </div>

//         </section>

//         {/* SHOP CONTROLS */}

//         <section className="profile-card">

//           <h3><FaLock /> Store Controls</h3>

//           <div className="shop-controls">

//             <div className="control-item">

//               <div className="control-description">
//                 <FaTruck />
//                 <div>
//                   <strong>Enable Delivery</strong>
//                   <p>Allow customers to order for home delivery.</p>
//                 </div>
//               </div>

//               <input
//                 type="checkbox"
//                 name="providesDelivery"
//                 checked={profile.providesDelivery}
//                 onChange={handleChange}
//                 disabled={disabled}
//               />

//             </div>

//             {profile.providesDelivery && (
//               <div className="form-group delivery-range">

//                 <label>Delivery Range (KM)</label>

//                 <input
//                   type="number"
//                   name="deliveryRange"
//                   min="1"
//                   max="100"
//                   value={profile.deliveryRange}
//                   onChange={handleChange}
//                   disabled={disabled}
//                   placeholder="Enter delivery range"
//                 />

//               </div>
//             )}

//             <div className="control-item">

//               <div className="control-description">
//                 <FaStore />
//                 <div>
//                   <strong>Vacation Mode</strong>
//                   <p>
//                     Temporarily stop showing your shop as available.
//                   </p>
//                 </div>
//               </div>

//               <input
//                 type="checkbox"
//                 checked={!profile.isActive}
//                 onChange={(e) =>
//                   setProfile((prev) => ({
//                     ...prev,
//                     isActive: !e.target.checked,
//                   }))
//                 }
//                 disabled={disabled}
//               />

//             </div>

//           </div>

//         </section>

//         {/* SAVE */}

//         {!disabled && (
//           <div className="profile-save-row">

//             <button
//               type="button"
//               className="profile-cancel-btn"
//               onClick={handleCancel}
//               disabled={loading}
//             >
//               Cancel
//             </button>

//             <button
//               type="submit"
//               className="profile-save-btn"
//               disabled={loading}
//             >
//               <FaSave /> Save Changes
//             </button>

//           </div>
//         )}

//       </form>

//     </div>
//   );
// }

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
  FaStore,
  FaUser,
  FaMapMarkerAlt,
  FaCrosshairs,
  FaClock,
  FaCreditCard,
  FaLock,
  FaSave,
  FaEdit,
  FaCamera,
  FaTimes,
  FaUndo,
  FaTruck,
  FaCheckCircle,
  FaExclamationCircle,
  FaDownload,
  FaShareAlt,
  FaCopy,
} from "react-icons/fa";
import { QRCodeCanvas } from "qrcode.react";

import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import { GeoSearchControl, OpenStreetMapProvider } from "leaflet-geosearch";
import L from "leaflet";
import markerIconUrl from "leaflet/dist/images/marker-icon.png";
import markerIconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import markerShadowUrl from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";
import "leaflet-geosearch/dist/geosearch.css";

import "./ShopkeeperProfile.css";
import "./ShopkeeperProfileLocation.css";
import "./ShopkeeperProfileQR.css";
import { LINKS } from "../../../constants/LinksUtility";
import Loading from "../../Loading/Loading";
// import {setCurrShopName} from useCustomer(customerco);

import { useCustomer } from "../../customer/CustomerContext/CustomerContext";
import { compressImage } from "../../../Utils/imageCompression";

import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { Clipboard } from "@capacitor/clipboard";
const INITIAL_PROFILE = {
  ownerName: "",
  email: "",
  phone: "",
  shopName: "",
  shopCategory: "",
  shopId: "",
  description: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  openTime: "",
  closeTime: "",
  providesDelivery: false,
  deliveryRange: "",
  isActive: true,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// Location picker adapted from ShopRegistration.
const INDIA_CENTER = [20.5937, 78.9629];

const shopLocationIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIconRetinaUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

function getCoordinates(latitude, longitude) {
  if (
    latitude == null || longitude == null ||
    String(latitude).trim() === "" || String(longitude).trim() === ""
  ) {
    return null;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    ? [lat, lng]
    : null;
}

function LocationSelector({ position, onSelect }) {
  useMapEvents({
    click: ({ latlng }) => onSelect(latlng.lat, latlng.lng),
  });

  return position ? (
    <Marker
      position={position}
      icon={shopLocationIcon}
      draggable
      eventHandlers={{
        dragend: (event) => {
          const { lat, lng } = event.target.getLatLng();
          onSelect(lat, lng);
        },
      }}
    />
  ) : null;
}

function SearchControl({ onSelect }) {
  const map = useMap();

  useEffect(() => {
    const control = new GeoSearchControl({
  provider: new OpenStreetMapProvider(),
  style: "bar",
  showMarker: false,
  showPopup: false,
  autoClose: false,
  retainZoomLevel: false,
  animateZoom: true,
  updateMap: true,
  searchLabel: "Search place and press Enter...",
  autoComplete: true,
  keepResult: true,
});

    const handleLocation = ({ location }) =>
      onSelect(location.y, location.x);

    map.addControl(control);
    map.on("geosearch/showlocation", handleLocation);

    return () => {
      map.off("geosearch/showlocation", handleLocation);
      map.removeControl(control);
    };
  }, [map, onSelect]);

  return null;
}

// Recenter for GPS without resetting the user's zoom on every pin movement.
function ChangeMapView({ target }) {
  const map = useMap();

  useEffect(() => {
    if (target) map.setView(target, 17);
  }, [map, target]);

  return null;
}

function ShopLocationModal({ latitude, longitude, onConfirm, onClose }) {
  const [position, setPosition] = useState(() =>
    getCoordinates(latitude, longitude)
  );
  const [gpsTarget, setGpsTarget] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const requestRef = useRef(0);
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]'
        )).filter((element) => element.tabIndex >= 0 && element.getClientRects().length);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      // Ignore any outstanding GPS response after the modal closes.
      requestRef.current++;
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const selectLocation = useCallback((latitude, longitude) => {
    // Wrap longitude if the user clicked a repeated copy of the world map.
    const lng = ((Number(longitude) + 180) % 360 + 360) % 360 - 180;
    const coordinates = getCoordinates(latitude, lng);
    if (!coordinates) return;

    requestRef.current++;
    setLocating(false);
    setLocationError("");
    setPosition(coordinates);
  }, []);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Location is unavailable. Search or select a point on the map.");
      return;
    }

    const request = ++requestRef.current;
    setLocating(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== requestRef.current) return;
        const coordinates = getCoordinates(coords.latitude, coords.longitude);
        if (!coordinates) {
          setLocating(false);
          setLocationError("Unable to determine your location. Select it on the map.");
          return;
        }
        selectLocation(...coordinates);
        setGpsTarget(coordinates);
      },
      () => {
        if (request !== requestRef.current) return;
        setLocating(false);
        setLocationError("Unable to access your location. Allow location permission, or select it manually.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  return createPortal(
    <div className="gns-shop-location-overlay">
      <div
        ref={dialogRef}
        className="gns-shop-location-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gns-shop-location-title"
      >
        <header className="gns-shop-location-header">
          <div>
            <h3 id="gns-shop-location-title">Select Shop Location</h3>
            <p>Search the address, tap the map or drag the marker to your shop.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="gns-shop-location-close"
            onClick={onClose}
            aria-label="Close location picker"
          >
            <FaTimes />
          </button>
        </header>

        <div className="gns-shop-location-toolbar">
          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={locating}
            className="gns-shop-location-secondary"
          >
            <FaCrosshairs /> {locating ? "Finding location..." : "Use Current Location"}
          </button>
          {locationError && <p role="alert" className="gns-shop-location-error">{locationError}</p>}
        </div>

        <MapContainer
          center={position || INDIA_CENTER}
          zoom={position ? 16 : 5}
          className="gns-shop-location-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ChangeMapView target={gpsTarget} />
          <SearchControl onSelect={selectLocation} />
          <LocationSelector position={position} onSelect={selectLocation} />
        </MapContainer>

        <div className="gns-shop-location-footer">
          <div className="gns-shop-location-coordinates" aria-live="polite">
            {position ? (
              <>
                <span>Latitude: <strong>{position[0].toFixed(6)}</strong></span>
                <span>Longitude: <strong>{position[1].toFixed(6)}</strong></span>
              </>
            ) : (
              <span>No location selected yet.</span>
            )}
          </div>
          <div className="gns-shop-location-actions">
            <button type="button" className="gns-shop-location-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="gns-shop-location-primary"
              disabled={!position}
              onClick={() => onConfirm(position[0], position[1])}
            >
              <FaCheckCircle /> Confirm Location
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function ShopkeeperProfile() {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [originalProfile, setOriginalProfile] = useState(INITIAL_PROFILE);

  const {setCurrShopName,setShopActive} = useCustomer();


  const [categories, setCategories] = useState([]);

  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageFile, setImageFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [disabled, setDisabled] = useState(true);
  const [showMap, setShowMap] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef(null);
  const qrCanvasRef = useRef(null);


  // Fetch shop profile
  const fetchShopProfileData = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await axios.get(
        `${LINKS.API_BASE_URL}/api/shop/getShopProfile`,
        { withCredentials: true }
      );

      const userDTO = res.data.userDTO;
      const shopDTO = res.data.shopDTO;
      

      const addressParts = (shopDTO.address || "").split("$");

      const fetchedProfile = {
        ownerName: userDTO.name || "",
        email: userDTO.email || "",
        phone: shopDTO.mobile || "",
        logoUrl : res.data.logoUrl,
        shopName: shopDTO.shopName || "",
        shopCategory: shopDTO.categoryName || "",
        shopId: shopDTO.id || "",
        // Prefer a permanent opaque code returned by the backend.
        // The shop ID fallback works only if your public route supports /s/:shopId.
        publicCode: shopDTO.publicCode || shopDTO.public_code || shopDTO.id || "",

        description: shopDTO.description || "",

        address: addressParts[0] || "",
        city: addressParts[1] || "",
        state: addressParts[2] || "",
        pincode: addressParts[3] || "",
        latitude: shopDTO.latitude ?? "",
        longitude: shopDTO.longitude ?? "",

        openTime: (shopDTO.openingTime || "").substring(0, 5),
        closeTime: (shopDTO.closingTime || "").substring(0, 5),

        providesDelivery: Boolean(shopDTO.providesDelivery),
        deliveryRange: shopDTO.deliveryRange ?? "",

        isActive: shopDTO.isActive ?? true,
      };

      setProfile(fetchedProfile);
      setOriginalProfile(fetchedProfile);

      // Change this mapping if your ShopDTO uses another property.
     const newLogoUrl =
  res.data.logoUrl ||
  shopDTO.logoUrl ||
  shopDTO.logo ||
  shopDTO.imageUrl ||
  "";

setImageUrl(newLogoUrl);

      setImagePreview("");
      setImageFile(null);

    } catch (err) {
      console.error("Error fetching shop profile:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load shop profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch shop categories
  const handleGetCategories = async () => {
    try {
      const response = await axios.get(
        `${LINKS.API_BASE_URL}/api/shop/getAllShopCategories`,
        { withCredentials: true }
      );

      setCategories(response.data || []);

    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  useEffect(() => {
    fetchShopProfileData();
    handleGetCategories();
  }, []);

  // Release temporary image preview URL
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Generic input handler
  const handleChange = (e) => {
    
    const { name, value, type, checked } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
    setSuccess("");
  };

  // Select shop profile image
  const handleImageChange = async (e) => {
    let file = e.target.files?.[0];
    file = await compressImage(file);
    file = await compressImage(file);


    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Remove selected image and restore saved image
  const handleCancelImage = () => {
    setImageFile(null);
    setImagePreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Enter edit mode
  const handleEdit = () => {
    setDisabled(false);
    setError("");
    setSuccess("");
  };

  // Map changes are applied to the profile only after confirmation.
  const closeMap = useCallback(() => setShowMap(false), []);

  const handleConfirmLocation = (latitude, longitude) => {
    if (!getCoordinates(latitude, longitude)) return;

    setProfile((prev) => ({
      ...prev,
      latitude: latitude.toFixed(6),
      longitude: longitude.toFixed(6),
    }));
    setError("");
    setSuccess("");
    closeMap();
  };

  // Cancel all changes
  const handleCancel = () => {
    closeMap();
    setProfile(originalProfile);
    setImageFile(null);
    setImagePreview("");
    setDisabled(true);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Save profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || disabled || showMap) return;

    const coordinates = getCoordinates(profile.latitude, profile.longitude);
    const hasCoordinateInput = [profile.latitude, profile.longitude].some(
      (value) => value != null && String(value).trim() !== ""
    );

    // Keep unrelated edits possible for older shops without a saved location.
    if (hasCoordinateInput && !coordinates) {
      setError("Please select a valid shop location on the map.");
      return;
    }

    if (
      profile.providesDelivery &&
      (!profile.deliveryRange ||
        Number(profile.deliveryRange) <= 0)
    ) {
      setError("Please enter a valid delivery range.");
      return;
    }

    if (
      profile.openTime &&
      profile.closeTime &&
      profile.openTime >= profile.closeTime
    ) {
      setError("Closing time must be later than opening time.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      // User details
      formData.append("userDTO.name", profile.ownerName);
      formData.append("userDTO.email", profile.email);

      // Shop details
      formData.append("shopDTO.shopName", profile.shopName);
      formData.append("shopDTO.description", profile.description || "");
      formData.append("shopDTO.categoryName", profile.shopCategory);

      formData.append(
        "shopDTO.address",
        [
          profile.address,
          profile.city,
          profile.state,
          profile.pincode,
        ].join("$")
      );

      formData.append(
        "shopDTO.openingTime",
        profile.openTime
      );

      formData.append(
        "shopDTO.closingTime",
        profile.closeTime
      );

      formData.append(
        "shopDTO.providesDelivery",
        String(profile.providesDelivery)
      );

      formData.append(
        "shopDTO.deliveryRange",
        profile.providesDelivery
          ? String(profile.deliveryRange)
          : "0"
      );

      formData.append(
        "shopDTO.isActive",
        String(profile.isActive)
      );
       formData.append(
        "shopDTO.mobile",
        String(profile.phone)
      );


      // Coordinates use the same nested ShopDTO multipart binding as the other shop fields.
      if (coordinates) {
        formData.append("shopDTO.latitude", String(coordinates[0]));
        formData.append("shopDTO.longitude", String(coordinates[1]));
      }

      // Shop logo - only append when a new image is selected
      if (imageFile) {
        formData.append("logo", imageFile);
      }

      const res = await axios.post(
        `${LINKS.API_BASE_URL}/api/shop/updateShopProfile`,
        formData,
        {
          withCredentials: true,
        }
      );
      setCurrShopName( profile.shopName);
      setShopActive(profile.isActive);

      setSuccess("Shop profile updated successfully!");
      alert("Profile updated successfully.")
      // Refresh saved profile and image URL from backend
      await fetchShopProfileData();

      setDisabled(true);
      setImageFile(null);
      setImagePreview("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

    } catch (err) {
      console.error("Error updating shop profile:", err);

      setError(
        err.response?.data?.message ||
        "Failed to update shop profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const displayedImage = imagePreview || imageUrl;
const isNativeApp = Capacitor.isNativePlatform();
  // This route must be implemented in the customer-facing app as /s/:publicCode.
  // In production, return publicCode from getShopProfile instead of exposing the DB ID.
  const shopPublicUrl = 
  `${LINKS.VITE_APP_URL}/api/shop/addNewCustomer/${encodeURIComponent(
      profile.publicCode
    )}`;
 // Generate QR file name
const getQRFileName = () => {
  const shopName = (profile.shopName || "shop")
    .replace(/[^a-z0-9]/gi, "-");

  return `${shopName}-${profile.shopId}-QR.png`;
};

// Get QR image from canvas
const getQRImage = () => {
  const canvas = qrCanvasRef.current?.querySelector("canvas");

  if (!canvas) {
    throw new Error("QR code is not ready yet.");
  }

  return canvas.toDataURL("image/png");
};

// Download QR code
const handleDownloadShopQR = async () => {
  setError("");
  setSuccess("");

  try {
    const imageData = getQRImage();
    const fileName = getQRFileName();

    if (isNativeApp) {
      // Remove Base64 image prefix
      const base64Data = imageData.split(",")[1];

      if (
        Capacitor.getPlatform() === "android"
      ) {
        const permission = await Filesystem.checkPermissions();

        if (permission.publicStorage !== "granted") {
          await Filesystem.requestPermissions();
        }
      }

      await Filesystem.writeFile({
        path: `GetNearShop/${fileName}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });

      setSuccess(
        `QR downloaded successfully! Check Documents/GetNearShop/${fileName}`
      );

    } else {
      // Website download
      const downloadLink = document.createElement("a");

      downloadLink.href = imageData;
      downloadLink.download = fileName;

      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();

      setSuccess("QR downloaded successfully!");
    }

  } catch (err) {
    console.error("QR download error:", err);

    setError(
      err.message || "Unable to download QR code."
    );
  }
};

// Share actual QR image
const handleShareShopQR = async () => {
  setError("");
  setSuccess("");

  if (!shopPublicUrl) return;

  try {
    const imageData = getQRImage();
    const fileName = getQRFileName();

    if (isNativeApp) {
      const base64Data = imageData.split(",")[1];

      // Save temporary QR image in cache
      const result = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
      });

      // Open native Android share dialog
      await Share.share({
        title: `${profile.shopName} - GetNearShop`,
        text: `Scan this QR code to join ${profile.shopName} on GetNearShop.\n${shopPublicUrl}`,
        files: [result.uri],
        dialogTitle: "Share Shop QR",
      });

    } else {
      // Website sharing
      const response = await fetch(imageData);
      const blob = await response.blob();

      const file = new File(
        [blob],
        fileName,
        { type: "image/png" }
      );

      const shareData = {
        title: `${profile.shopName} - GetNearShop`,
        text: `Join ${profile.shopName} on GetNearShop`,
        files: [file],
      };

      if (
        navigator.share &&
        navigator.canShare?.(shareData)
      ) {
        await navigator.share(shareData);

      } else if (navigator.share) {
        await navigator.share({
          title: `${profile.shopName} - GetNearShop`,
          text: `Join ${profile.shopName} on GetNearShop`,
          url: shopPublicUrl,
        });

      } else {
        await handleCopyShopLink();
      }
    }

  } catch (err) {
    const message = err?.message || "";

    if (
      err?.name === "AbortError" ||
      /cancel/i.test(message)
    ) {
      return;
    }

    console.error("QR sharing error:", err);

    setError(
      message || "Unable to share shop QR."
    );
  }
};

// Copy shop link
const handleCopyShopLink = async () => {
  setError("");
  setSuccess("");

  if (!shopPublicUrl) return;

  try {
    if (isNativeApp) {
      await Clipboard.write({
        string: shopPublicUrl,
      });

    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shopPublicUrl);

    } else {
      window.prompt("Copy your shop link:", shopPublicUrl);
      return;
    }

    setSuccess("Shop link copied successfully!");

  } catch (err) {
    console.error("Copy link error:", err);

    setError("Unable to copy shop link.");
  }
};

  return (
    <div className="shop-profile-page">

      {loading && <Loading />}

      <div className="shop-profile-header">
        <div>
          <h2>Shop Profile & Settings</h2>
          <p>Manage your store information and preferences.</p>
        </div>

        {disabled ? (
          <button
            type="button"
            className="profile-edit-btn"
            onClick={handleEdit}
            disabled={loading}
          >
            <FaEdit /> Edit Profile
          </button>
        ) : (
          <div><button
            type="button"
            className="profile-cancel-btn"
            onClick={handleCancel}
            disabled={loading}
          >
            <FaUndo /> Cancel
          </button>
           <button
              type="submit"
              className="profile-save-btn"
              disabled={loading}
              onClick={handleSubmit}
            >
              <FaSave /> Save Changes
            </button></div>

        )}
      </div>

      {error && (
        <div className="profile-alert error-alert">
          <FaExclamationCircle />
          {error}
        </div>
      )}

      {success && (
        <div className="profile-alert success-alert">
          <FaCheckCircle />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* SHOP IMAGE AND BASIC INFORMATION */}

        <section className="profile-card shop-image-section">

          <div className="shop-image-container">

            <div className="shop-image-wrapper">

              {displayedImage ? (
                <img
                  src={displayedImage}
                  alt="Shop profile"
                  className="shop-profile-image"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="shop-image-placeholder">
                  <FaStore />
                </div>
              )}

              {!disabled && (
                <button
                  type="button"
                  className="shop-image-edit"
                  onClick={() => fileInputRef.current?.click()}
                  title="Change shop image"
                >
                  <FaCamera />
                </button>
              )}

            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleImageChange}
              disabled={disabled}
            />

            <div className="shop-image-info">
              <h3>{profile.shopName || "Your Shop"}</h3>
              <p>Shop ID: {profile.shopId || "N/A"}</p>

              {!disabled && (
                <div className="shop-image-actions">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="image-upload-btn"
                  >
                    <FaCamera /> Change Image
                  </button>

                  {imageFile && (
                    <button
                      type="button"
                      onClick={handleCancelImage}
                      className="image-remove-btn"
                    >
                      <FaTimes /> Undo Image
                    </button>
                  )}
                </div>
              )}

              <small>JPG, PNG or WebP. Maximum size 5 MB.</small>
            </div>

          </div>

        </section>

        {/* SHOP QR CODE */}
        <section className="profile-card shop-qr-section">
          <div className="shop-qr-heading">
            <div>
              <h3><FaStore /> Share Your Shop</h3>
              <p className="profile-section-note">
                Let customers scan this QR code to open your GetNearShop store.
              </p>
            </div>
            <span className="shop-qr-tag">Your shop QR</span>
          </div>

          {shopPublicUrl ? (
            <div className="shop-qr-content">
              <div className="shop-qr-preview" ref={qrCanvasRef}>
                <QRCodeCanvas
                  value={shopPublicUrl}
                  size={220}
                  level="H"
                  includeMargin
                  title={`${profile.shopName || "Shop"} GetNearShop QR code`}
                />
                <strong>{profile.shopName || "Your Shop"}</strong>
                <span>Scan to visit our store</span>
              </div>

              {/* <div className="shop-qr-actions">
                <button type="button" className="shop-qr-primary-btn" onClick={handleDownloadShopQR}>
                  <FaDownload /> Download QR
                </button>
                <button type="button" className="shop-qr-secondary-btn" onClick={handleShareShopQR}>
                  <FaShareAlt /> Share Shop
                </button>
                <button type="button" className="shop-qr-secondary-btn" onClick={handleCopyShopLink}>
                  <FaCopy /> Copy Link
                </button>
                <p className="shop-qr-url" title={shopPublicUrl}>{shopPublicUrl}</p>
              </div> */}
              <div className="shop-qr-actions">

  <button
    type="button"
    className="shop-qr-primary-btn"
    onClick={handleDownloadShopQR}
    disabled={!shopPublicUrl}
  >
    <FaDownload /> Download QR
  </button>

  <button
    type="button"
    className="shop-qr-secondary-btn"
    onClick={handleShareShopQR}
    disabled={!shopPublicUrl}
  >
    <FaShareAlt /> Share QR
  </button>

  <button
    type="button"
    className="shop-qr-secondary-btn"
    onClick={handleCopyShopLink}
    disabled={!shopPublicUrl}
  >
    <FaCopy /> Copy Link
  </button>

  <p
    className="shop-qr-url"
    title={shopPublicUrl}
  >
    {shopPublicUrl}
  </p>

</div>
            </div>
          ) : (
            <p className="profile-section-note">
              Your shop link will appear here once a public shop code is available from the server.
            </p>
          )}
        </section>

        {/* OWNER DETAILS */}

        <section className="profile-card">

          <h3><FaUser /> Owner Details</h3>

          <div className="grid">

            <div className="form-group">
              <label>Owner Name</label>
              <input
                name="ownerName"
                value={profile.ownerName}
                onChange={handleChange}
                required
                disabled={disabled}
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleChange}
                required
                disabled
              />
            </div>

            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                value={profile.phone}
                disabled
              />
            </div>

          </div>

        </section>

        {/* SHOP DETAILS */}

        <section className="profile-card">

          <h3><FaStore /> Shop Details</h3>

          <div className="grid">

            <div className="form-group">
              <label>Shop Name</label>
              <input
                name="shopName"
                value={profile.shopName}
                onChange={handleChange}
                required
                disabled={disabled}
              />
            </div>

            <div className="form-group">
              <label>Shop Category</label>

              <select
                name="shopCategory"
                value={profile.shopCategory}
                onChange={handleChange}
                disabled={disabled}
                required
              >
                <option value="">Select Category</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Shop ID</label>
              <input
                value={profile.shopId}
                disabled
              />
            </div>

            <div className="form-group">
              <label>Shop mobile no</label>
              <input
                name="phone"
                type="tel"
                value={profile.phone}
                onChange={handleChange}
                disabled={disabled}
              />
            </div>

            <div className="form-group full-width">
              <label>Shop Description</label>
              <textarea
                name="description"
                value={profile.description}
                onChange={handleChange}
                disabled={disabled}
                rows={3}
                placeholder="Describe your shop..."
              />
            </div>

          </div>

        </section>

        {/* ADDRESS */}

        <section className="profile-card">

          <h3><FaMapMarkerAlt /> Shop Address</h3>

          <div className="grid">

            <div className="form-group">
              <label>Street Address</label>
              <input
                name="address"
                value={profile.address}
                onChange={handleChange}
                disabled={disabled}
                required
              />
            </div>

            <div className="form-group">
              <label>City</label>
              <input
                name="city"
                value={profile.city}
                onChange={handleChange}
                disabled={disabled}
                required
              />
            </div>

            <div className="form-group">
              <label>State</label>
              <input
                name="state"
                value={profile.state}
                onChange={handleChange}
                disabled={disabled}
              />
            </div>

            <div className="form-group">
              <label>Pincode</label>
              <input
                name="pincode"
                value={profile.pincode}
                onChange={handleChange}
                disabled={disabled}
                maxLength={6}
                inputMode="numeric"
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-profile-latitude">Latitude</label>
              <input
                id="shop-profile-latitude"
                value={profile.latitude}
                placeholder="Not selected"
                readOnly
                disabled={disabled}
              />
            </div>

            <div className="form-group">
              <label htmlFor="shop-profile-longitude">Longitude</label>
              <input
                id="shop-profile-longitude"
                value={profile.longitude}
                placeholder="Not selected"
                readOnly
                disabled={disabled}
              />
            </div>

          </div>

          {!disabled && (
            <div className="gns-shop-location-field">
              <button
                type="button"
                className="gns-shop-location-primary"
                onClick={() => setShowMap(true)}
                disabled={loading}
              >
                <FaMapMarkerAlt /> {getCoordinates(profile.latitude, profile.longitude)
                  ? "Reset Shop Location on Map"
                  : "Select Shop Location on Map"}
              </button>
              <p>Confirm your exact shop location, then save your profile changes.</p>
            </div>
          )}

        </section>

        {/* BUSINESS HOURS */}

        <section className="profile-card">

          <h3><FaClock /> Business Hours</h3>

          <div className="grid">

            <div className="form-group">
              <label>Opening Time</label>
              <input
                type="time"
                name="openTime"
                value={profile.openTime}
                onChange={handleChange}
                disabled={disabled}
              />
            </div>

            <div className="form-group">
              <label>Closing Time</label>
              <input
                type="time"
                name="closeTime"
                value={profile.closeTime}
                onChange={handleChange}
                disabled={disabled}
              />
            </div>

          </div>

        </section>

        {/* PAYMENT INFORMATION */}

        <section className="profile-card">

          <h3><FaCreditCard /> Payment Information</h3>

          <p className="profile-section-note">
            Payment details are not connected to the current profile update API.
          </p>

          <div className="grid">

            <div className="form-group">
              <label>UPI ID</label>
              <input disabled placeholder="Not configured" />
            </div>

            <div className="form-group">
              <label>Bank Name</label>
              <input disabled placeholder="Not configured" />
            </div>

            <div className="form-group">
              <label>Account Number</label>
              <input disabled placeholder="Not configured" />
            </div>

          </div>

        </section>

        {/* SHOP CONTROLS */}

        <section className="profile-card">

          <h3><FaLock /> Store Controls</h3>

          <div className="shop-controls">

            <div className="control-item">

              <div className="control-description">
                <FaTruck />
                <div>
                  <strong>Enable Delivery</strong>
                  <p>Allow customers to order for home delivery.</p>
                </div>
              </div>

              <input
                type="checkbox"
                name="providesDelivery"
                checked={profile.providesDelivery}
                onChange={handleChange}
                disabled={disabled}
              />

            </div>

            {profile.providesDelivery && (
              <div className="form-group delivery-range">

                <label>Delivery Range (KM)</label>

                <input
                  type="number"
                  name="deliveryRange"
                  min="1"
                  max="100"
                  value={profile.deliveryRange}
                  onChange={handleChange}
                  disabled={disabled}
                  placeholder="Enter delivery range"
                />

              </div>
            )}

            <div className="control-item">

              <div className="control-description">
                <FaStore />
                <div>
                  <strong>Vacation Mode</strong>
                  <p>
                    Temporarily stop showing your shop as available.
                  </p>
                </div>
              </div>

              <input
                type="checkbox"
                checked={!profile.isActive}
                onChange={(e) =>
                  setProfile((prev) => ({
                    ...prev,
                    isActive: !e.target.checked,
                  }))
                }
                disabled={disabled}
              />

            </div>

          </div>

        </section>

        {/* SAVE */}

        {!disabled && (
          <div className="profile-save-row">

            <button
              type="button"
              className="profile-cancel-btn"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={loading}
            >
              <FaSave /> Save Changes
            </button>

          </div>
        )}

      </form>

      {showMap && !disabled && (
        <ShopLocationModal
          latitude={profile.latitude}
          longitude={profile.longitude}
          onConfirm={handleConfirmLocation}
          onClose={closeMap}
        />
      )}

    </div>
  );
}
