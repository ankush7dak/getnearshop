// import React, {
//   useState,
//   useContext,
//   useEffect
// } from "react";

// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Capacitor } from "@capacitor/core";

// import {
//   FaStore,
//   FaMapMarkerAlt,
//   FaClock,
//   FaShoppingBag,
//   FaQrcode,
//   FaChartLine,
//   FaBoxes,
//   FaUsers,
//   FaAndroid,
//   FaArrowRight,
//   FaCheckCircle,
//   FaMobileAlt,
//   FaGlobe,
//   FaTruck,
//   FaSearch
// } from "react-icons/fa";

// import { HOME_BY_ROLE } from "../../constants/HomeByRole";
// import { LINKS } from "../../constants/LinksUtility";

// import { AuthContext } from "../../contexts/authcontext/AuthProvider";

// import Loading from "../Loading/Loading";
// import GoogleSignIn from "./GoogleSignIn";

// import "./LoginSignup.css";
// // import "./LoginPage.css";

// const API = (LINKS.API_BASE_URL || "").replace(/\/+$/, "");

// const WEBSITE_URL = "https://getnearshop.in";

// const APP_DOWNLOAD_URL =
//   `${WEBSITE_URL}/downloads/getnearshop.apk`;

// // Enable whenever mobile/password login is required
// const ENABLE_MOBILE_LOGIN = false;

// const normalizeRole = (role) =>
//   String(role || "").trim().toLowerCase();

// const isValidRole = (role) =>
//   Object.prototype.hasOwnProperty.call(HOME_BY_ROLE, role);

// const customerFeatures = [
//   {
//     icon: FaMapMarkerAlt,
//     title: "Discover Nearby Shops",
//     description:
//       "Find local shops around you based on location, distance and category."
//   },
//   {
//     icon: FaClock,
//     title: "Live Shop Availability",
//     description:
//       "Know whether a shop is open, closed or when it will open next."
//   },
//   {
//     icon: FaShoppingBag,
//     title: "Browse & Order Products",
//     description:
//       "Explore available products, check prices and place orders directly."
//   },
//   {
//     icon: FaTruck,
//     title: "Track Your Orders",
//     description:
//       "Stay updated on your order from placement to delivery."
//   },
//   {
//     icon: FaQrcode,
//     title: "Connect With Shops",
//     description:
//       "Scan a shop's QR code to connect with your favourite local business."
//   },
//   {
//     icon: FaSearch,
//     title: "Find What You Need",
//     description:
//       "Search shops and products across multiple business categories."
//   }
// ];

// const shopkeeperFeatures = [
//   {
//     icon: FaStore,
//     title: "Digital Shop Profile",
//     description:
//       "Create an online presence and make your shop discoverable to nearby customers."
//   },
//   {
//     icon: FaBoxes,
//     title: "Inventory Management",
//     description:
//       "Manage products, prices, stock, categories and product availability."
//   },
//   {
//     icon: FaShoppingBag,
//     title: "Order Management",
//     description:
//       "Receive, accept and manage customer orders from one place."
//   },
//   {
//     icon: FaChartLine,
//     title: "Business Dashboard",
//     description:
//       "Monitor revenue, products, incoming orders and low-stock items."
//   },
//   {
//     icon: FaUsers,
//     title: "Customer Management",
//     description:
//       "Connect with customers and build lasting business relationships."
//   },
//   {
//     icon: FaClock,
//     title: "Manage Shop Availability",
//     description:
//       "Update your shop's open or closed status and expected reopening time."
//   }
// ];


// // Resolve destination for an authenticated user
// const getUserDestination = async (role, signal) => {
//   if (!isValidRole(role)) {
//     throw new Error("Invalid user role received from server");
//   }

//   if (role === "shopkeeper") {
//     const response = await axios.get(
//       `${API}/api/shop/isShopRegistered`,
//       {
//         withCredentials: true,
//         signal
//       }
//     );

//     const isNotRegistered =
//       response.data === 0 ||
//       response.data === "0" ||
//       response.data === false ||
//       response.data === "false";

//     if (isNotRegistered) {
//       return "/shopkeeper/registration";
//     }
//   }

//   return HOME_BY_ROLE[role];
// };


// // Reusable feature card
// const FeatureCard = ({ feature }) => {
//   const Icon = feature.icon;

//   return (
//     <article className="gns-login-feature-card">

//       <div className="gns-login-feature-icon">
//         <Icon aria-hidden="true" />
//       </div>

//       <div>
//         <h3>{feature.title}</h3>
//         <p>{feature.description}</p>
//       </div>

//     </article>
//   );
// };


// const Login = () => {

//   const [mobile, setMobile] = useState("");
//   const [password, setPassword] = useState("");
//   const [loginRole, setLoginRole] = useState("customer");

//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [checkingAuth, setCheckingAuth] = useState(true);

//   const [showMobileLogin, setShowMobileLogin] = useState(false);
//   const [showPassword, setShowPassword] = useState(false);

//   const [featureTab, setFeatureTab] = useState("customer");

//   const { setUser } = useContext(AuthContext);

//   const navigate = useNavigate();

//   const isNativeApp = Capacitor.isNativePlatform();


//   // Check existing JWT authentication
//   useEffect(() => {

//     const controller = new AbortController();

//     const checkAuthentication = async () => {

//       try {

//         const response = await axios.get(
//           `${API}/auth/getUserRole`,
//           {
//             withCredentials: true,
//             signal: controller.signal
//           }
//         );

//         const role = normalizeRole(response.data);

//         if (!isValidRole(role)) return;

//         const destination = await getUserDestination(
//           role,
//           controller.signal
//         );

//         if (controller.signal.aborted) return;

//         setUser(role);

//         navigate(destination, {
//           replace: true
//         });

//       } catch (err) {

//         if (
//           err.code !== "ERR_CANCELED" &&
//           err.response?.status !== 401 &&
//           err.response?.status !== 403
//         ) {
//           console.error("Session check failed:", err.message);
//         }

//       } finally {

//         if (!controller.signal.aborted) {
//           setCheckingAuth(false);
//         }

//       }
//     };

//     checkAuthentication();

//     return () => controller.abort();

//   }, [navigate, setUser]);


//   // Mobile and password authentication
//   const handleLogin = async (e) => {

//     e.preventDefault();

//     if (loading || checkingAuth) return;

//     setError("");
//     setLoading(true);

//     try {

//       const loginResponse = await axios.post(
//         `${API}/auth/login`,
//         {
//           mobile: mobile.trim(),
//           password,
//           loginRole
//         },
//         {
//           withCredentials: true
//         }
//       );

//       if (loginResponse.data !== "Login Successful") {
//         throw new Error(
//           typeof loginResponse.data === "string"
//             ? loginResponse.data
//             : "Login failed"
//         );
//       }

//       const roleResponse = await axios.get(
//         `${API}/auth/getUserRole`,
//         {
//           withCredentials: true
//         }
//       );

//       const actualRole = normalizeRole(roleResponse.data);

//       if (!isValidRole(actualRole)) {
//         throw new Error("Invalid user role received from server");
//       }

//       if (actualRole !== normalizeRole(loginRole)) {

//         // Clear the session created with the wrong role
//         await axios.post(
//           `${API}/auth/logout`,
//           null,
//           { withCredentials: true }
//         ).catch(() => {});

//         setUser(null);

//         throw new Error(
//           "Selected role does not match your account"
//         );
//       }

//       const destination = await getUserDestination(actualRole);

//       setUser(actualRole);

//       navigate(destination, {
//         replace: true
//       });

//     } catch (err) {

//       if (err.response?.status === 401) {

//         setError("Invalid mobile number or password.");

//       } else if (err.response?.status === 403) {

//         setError("You are not authorized to access this account.");

//       } else {

//         const data = err.response?.data;

//         setError(
//           typeof data === "string"
//             ? data
//             : data?.message ||
//               err.message ||
//               "Unable to connect to server."
//         );
//       }

//     } finally {

//       setLoading(false);

//     }
//   };


//   const activeFeatures =
//     featureTab === "customer"
//       ? customerFeatures
//       : shopkeeperFeatures;


//   return (

//     <main className="gns-login-page">

//       {(loading || checkingAuth) && <Loading />}


//       {/* ================= HEADER ================= */}

//       <header className="gns-login-header">

//         <a
//           href={WEBSITE_URL}
//           className="gns-login-brand"
//         >
//           <FaStore aria-hidden="true" />

//           <span>
//             Get<span>Near</span>Shop
//           </span>
//         </a>

//         <span className="gns-login-header-tagline">
//           Go Local. Grow Local.
//         </span>

//       </header>


//       {/* ================= HERO SECTION ================= */}

//       <section className="gns-login-hero">

//         {/* Introduction */}

//         <div className="gns-login-introduction">

//           <div className="gns-login-eyebrow">
//             <FaMapMarkerAlt />
//             Your local marketplace
//           </div>

//           <h1>
//             Your neighbourhood shops.
//             <span> Now closer than ever.</span>
//           </h1>

//           <p className="gns-login-description">
//             GetNearShop connects customers with nearby local
//             businesses, making everyday shopping smarter,
//             easier and more convenient.
//           </p>

//           <p className="gns-login-description-secondary">
//             Discover local shops, check their availability,
//             explore products and place orders. Give your local
//             business a digital identity and connect with
//             customers around you.
//           </p>


//           <div className="gns-login-highlights">

//             <div>
//               <FaCheckCircle />
//               Discover nearby shops
//             </div>

//             <div>
//               <FaCheckCircle />
//               Real-time shop status
//             </div>

//             <div>
//               <FaCheckCircle />
//               Easy ordering
//             </div>

//             <div>
//               <FaCheckCircle />
//               Digital shop management
//             </div>

//           </div>


//           <a
//             href="#gns-login-features"
//             className="gns-login-explore"
//           >
//             Explore GetNearShop
//             <FaArrowRight />
//           </a>

//         </div>


//         {/* ================= LOGIN CARD ================= */}

//         <div className="gns-login-card-wrapper">

//           <section className="gns-login-card">

//             <div className="gns-login-logo-container">

//               <img
//                 src="/getNearShopLogo.png"
//                 alt="GetNearShop Logo"
//                 className="gns-login-logo"
//               />

//             </div>

//             <h2>Welcome to GetNearShop</h2>

//             <p className="gns-login-card-subtitle">
//               Sign in or create your account to get started.
//             </p>


//             {/* Role information */}

//             <div className="gns-login-role-information">

//               <div>

//                 <FaShoppingBag />

//                 <section>
//                   <strong>Customer</strong>
//                   <span>
//                     Discover and shop locally.
//                   </span>
//                 </section>

//               </div>

//               <div>

//                 <FaStore />

//                 <section>
//                   <strong>Shopkeeper</strong>
//                   <span>
//                     Register and manage your business.
//                   </span>
//                 </section>

//               </div>

//             </div>


//             <p className="gns-login-role-guide">
//               Select the appropriate role when signing in.
//               Business owners should choose
//               <strong> Shopkeeper.</strong>
//             </p>


//             {/* Existing Google Authentication */}

//             <div className="gns-login-google">

//               <GoogleSignIn />

//             </div>


//             {error && (
//               <p
//                 className="gns-login-error"
//                 role="alert"
//               >
//                 {error}
//               </p>
//             )}


//             {/* Optional mobile login */}

//             {ENABLE_MOBILE_LOGIN && (

//               <>

//                 <div className="gns-login-divider">
//                   <span>OR</span>
//                 </div>

//                 <button
//                   type="button"
//                   className="gns-login-mobile-toggle"
//                   onClick={() => {
//                     setShowMobileLogin((prev) => !prev);
//                     setError("");
//                   }}
//                   aria-expanded={showMobileLogin}
//                 >

//                   <FaMobileAlt />

//                   {showMobileLogin
//                     ? "Hide mobile login"
//                     : "Continue with mobile number"}

//                 </button>


//                 {showMobileLogin && (

//                   <form
//                     className="gns-login-mobile-form"
//                     onSubmit={handleLogin}
//                   >

//                     <label htmlFor="gns-mobile">
//                       Mobile Number
//                     </label>

//                     <input
//                       id="gns-mobile"
//                       type="tel"
//                       autoComplete="tel"
//                       inputMode="tel"
//                       placeholder="Enter mobile number"
//                       value={mobile}
//                       onChange={(e) => setMobile(e.target.value)}
//                       required
//                       disabled={loading || checkingAuth}
//                     />


//                     <label htmlFor="gns-password">
//                       Password
//                     </label>

//                     <div className="gns-login-password-wrapper">

//                       <input
//                         id="gns-password"
//                         type={showPassword ? "text" : "password"}
//                         autoComplete="current-password"
//                         placeholder="Enter password"
//                         value={password}
//                         onChange={(e) => setPassword(e.target.value)}
//                         required
//                         disabled={loading || checkingAuth}
//                       />

//                       <button
//                         type="button"
//                         onClick={() =>
//                           setShowPassword((prev) => !prev)
//                         }
//                         aria-controls="gns-password"
//                       >
//                         {showPassword ? "Hide" : "Show"}
//                       </button>

//                     </div>


//                     <label htmlFor="gns-role">
//                       Login As
//                     </label>

//                     <select
//                       id="gns-role"
//                       value={loginRole}
//                       onChange={(e) => setLoginRole(e.target.value)}
//                       disabled={loading || checkingAuth}
//                     >
//                       <option value="customer">
//                         Customer
//                       </option>

//                       <option value="shopkeeper">
//                         Shopkeeper
//                       </option>

//                     </select>


//                     <button
//                       type="submit"
//                       className="gns-login-submit"
//                       disabled={loading || checkingAuth}
//                     >
//                       {loading ? "Signing in..." : "Sign In"}
//                     </button>


//                     <button
//                       type="button"
//                       className="gns-login-text-button"
//                       onClick={() => navigate("/signup")}
//                     >
//                       Don't have an account? Sign Up
//                     </button>


//                     <button
//                       type="button"
//                       className="gns-login-text-button"
//                       onClick={() => navigate("/getNewRole")}
//                     >
//                       Want to add another role?
//                     </button>

//                   </form>

//                 )}

//               </>

//             )}


//             {/* Download app only on website */}

//             {!isNativeApp && (

//               <div className="gns-login-download-section">

//                 <p>Take your local marketplace with you.</p>

//                 <a
//                   href={APP_DOWNLOAD_URL}
//                   className="gns-login-download-button"
//                 >

//                   <FaAndroid />

//                   <div>
//                     <small>Available for Android</small>
//                     <strong>Download App</strong>
//                   </div>

//                   <FaArrowRight />

//                 </a>

//               </div>

//             )}


//             <div className="gns-login-trust">

//               <FaCheckCircle />

//               Secure sign-in. Simple experience.

//             </div>

//           </section>

//         </div>

//       </section>


//       {/* ================= FEATURES ================= */}

//       <section
//         id="gns-login-features"
//         className="gns-login-features"
//       >

//         <div className="gns-login-section-heading">

//           <span>BUILT FOR EVERYONE</span>

//           <h2>
//             One platform. Two powerful experiences.
//           </h2>

//           <p>
//             Whether you are shopping locally or running a
//             business, GetNearShop makes it simpler.
//           </p>

//         </div>


//         <div
//           className="gns-login-feature-tabs"
//           aria-label="GetNearShop features"
//         >

//           <button
//             type="button"
//             className={
//               featureTab === "customer" ? "active" : ""
//             }
//             onClick={() => setFeatureTab("customer")}
//             aria-pressed={featureTab === "customer"}
//           >
//             <FaShoppingBag />
//             For Customers
//           </button>

//           <button
//             type="button"
//             className={
//               featureTab === "shopkeeper" ? "active" : ""
//             }
//             onClick={() => setFeatureTab("shopkeeper")}
//             aria-pressed={featureTab === "shopkeeper"}
//           >
//             <FaStore />
//             For Shopkeepers
//           </button>

//         </div>


//         <div className="gns-login-feature-grid">

//           {activeFeatures.map((feature) => (

//             <FeatureCard
//               key={feature.title}
//               feature={feature}
//             />

//           ))}

//         </div>

//       </section>


//       {/* ================= HOW IT WORKS ================= */}

//       <section className="gns-login-how-it-works">

//         <div className="gns-login-section-heading">

//           <span>SIMPLE AND CONVENIENT</span>

//           <h2>Get started in three simple steps</h2>

//         </div>


//         <div className="gns-login-steps">

//           <article>
//             <div className="gns-login-step-number">01</div>
//             <h3>Sign In</h3>
//             <p>
//               Sign in using your Google account and choose
//               your preferred role.
//             </p>
//           </article>

//           <article>
//             <div className="gns-login-step-number">02</div>
//             <h3>Discover or Register</h3>
//             <p>
//               Discover nearby shops as a customer or
//               submit your business for registration as a shopkeeper.
//             </p>
//           </article>

//           <article>
//             <div className="gns-login-step-number">03</div>
//             <h3>Shop or Grow</h3>
//             <p>
//               Start shopping locally or manage your
//               registered business digitally after approval.
//             </p>
//           </article>

//         </div>

//       </section>


//       {/* ================= BRAND MESSAGE ================= */}

//       <section className="gns-login-brand-message">

//         <FaStore />

//         <h2>
//           Small Shops. Bigger Opportunities.
//         </h2>

//         <p>
//           Our mission is to empower local businesses with
//           digital technology while helping customers discover
//           the shops they know and trust.
//         </p>

//         <strong>
//           Support local businesses. Strengthen local communities.
//         </strong>

//       </section>


//       {/* ================= FOOTER ================= */}

//       <footer className="gns-login-footer">

//         <div>

//           <strong>GetNearShop</strong>

//           <p>
//             Connecting local businesses with local customers.
//           </p>

//         </div>

//         <a href={WEBSITE_URL}>

//           <FaGlobe />

//           getnearshop.in

//         </a>

//         <p>
//           © {new Date().getFullYear()} GetNearShop.
//           All rights reserved.
//         </p>

//       </footer>

//     </main>

//   );
// };

// export default Login;

import React, {
  useState,
  useContext,
  useEffect
} from "react";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Capacitor } from "@capacitor/core";

import {
  FaStore,
  FaMapMarkerAlt,
  FaClock,
  FaShoppingBag,
  FaQrcode,
  FaChartLine,
  FaBoxes,
  FaUsers,
  FaAndroid,
  FaArrowRight,
  FaCheckCircle,
  FaMobileAlt,
  FaGlobe,
  FaTruck,
  FaSearch
} from "react-icons/fa";

import { HOME_BY_ROLE } from "../../constants/HomeByRole";
import { LINKS } from "../../constants/LinksUtility";

import { AuthContext } from "../../contexts/authcontext/AuthProvider";

import Loading from "../Loading/Loading";
import GoogleSignIn from "./GoogleSignIn";

import "./LoginSignup.css";
// import "./LoginPage.css";

const API = (LINKS.API_BASE_URL || "").replace(/\/+$/, "");

const WEBSITE_URL = "https://getnearshop.in";

const APP_DOWNLOAD_URL =
  `${WEBSITE_URL}/downloads/getNearShop.apk`;

// Enable whenever mobile/password login is required
const ENABLE_MOBILE_LOGIN = false;

const normalizeRole = (role) =>
  String(role || "").trim().toLowerCase();

const isValidRole = (role) =>
  Object.prototype.hasOwnProperty.call(HOME_BY_ROLE, role);

const customerFeatures = [
  {
    icon: FaMapMarkerAlt,
    title: "Discover Nearby Shops",
    description:
      "Find local shops around you based on location, distance and category."
  },
  {
    icon: FaClock,
    title: "Live Shop Availability",
    description:
      "Know whether a shop is open, closed or when it will open next."
  },
  {
    icon: FaShoppingBag,
    title: "Browse & Order Products",
    description:
      "Explore available products, check prices and place orders directly."
  },
  {
    icon: FaTruck,
    title: "Track Your Orders",
    description:
      "Stay updated on your order from placement to delivery."
  },
  {
    icon: FaQrcode,
    title: "Connect With Shops",
    description:
      "Scan a shop's QR code to connect with your favourite local business."
  },
  {
    icon: FaSearch,
    title: "Find What You Need",
    description:
      "Search shops and products across multiple business categories."
  }
];

const shopkeeperFeatures = [
  {
    icon: FaStore,
    title: "Digital Shop Profile",
    description:
      "Create an online presence and make your shop discoverable to nearby customers."
  },
  {
    icon: FaBoxes,
    title: "Inventory Management",
    description:
      "Manage products, prices, stock, categories and product availability."
  },
  {
    icon: FaShoppingBag,
    title: "Order Management",
    description:
      "Receive, accept and manage customer orders from one place."
  },
  {
    icon: FaChartLine,
    title: "Business Dashboard",
    description:
      "Monitor revenue, products, incoming orders and low-stock items."
  },
  {
    icon: FaUsers,
    title: "Customer Management",
    description:
      "Connect with customers and build lasting business relationships."
  },
  {
    icon: FaClock,
    title: "Manage Shop Availability",
    description:
      "Update your shop's open or closed status and expected reopening time."
  }
];


// Resolve destination for an authenticated user
const getUserDestination = async (role, signal) => {
  if (!isValidRole(role)) {
    throw new Error("Invalid user role received from server");
  }

  if (role === "shopkeeper") {
    const response = await axios.get(
      `${API}/api/shop/isShopRegistered`,
      {
        withCredentials: true,
        signal
      }
    );

    const isNotRegistered =
      response.data === 0 ||
      response.data === "0" ||
      response.data === false ||
      response.data === "false";

    if (isNotRegistered) {
      return "/shopkeeper/registration";
    }
  }

  return HOME_BY_ROLE[role];
};


// Reusable feature card
const FeatureCard = ({ feature }) => {
  const Icon = feature.icon;

  return (
    <article className="gns-login-feature-card">

      <div className="gns-login-feature-icon">
        <Icon aria-hidden="true" />
      </div>

      <div>
        <h3>{feature.title}</h3>
        <p>{feature.description}</p>
      </div>

    </article>
  );
};


const Login = () => {

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [loginRole, setLoginRole] = useState("customer");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [showMobileLogin, setShowMobileLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [featureTab, setFeatureTab] = useState("customer");

  const { setUser } = useContext(AuthContext);

  const navigate = useNavigate();

  const isNativeApp = Capacitor.isNativePlatform();


  // Check existing JWT authentication
  useEffect(() => {

    const controller = new AbortController();

    const checkAuthentication = async () => {

      try {

        const response = await axios.get(
          `${API}/auth/getUserRole`,
          {
            withCredentials: true,
            signal: controller.signal
          }
        );

        const role = normalizeRole(response.data);

        if (!isValidRole(role)) return;

        const destination = await getUserDestination(
          role,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setUser(role);

        navigate(destination, {
          replace: true
        });

      } catch (err) {

        if (
          err.code !== "ERR_CANCELED" &&
          err.response?.status !== 401 &&
          err.response?.status !== 403
        ) {
          console.error("Session check failed:", err.message);
        }

      } finally {

        if (!controller.signal.aborted) {
          setCheckingAuth(false);
        }

      }
    };

    checkAuthentication();

    return () => controller.abort();

  }, [navigate, setUser]);


  // Mobile and password authentication
  const handleLogin = async (e) => {

    e.preventDefault();

    if (loading || checkingAuth) return;

    setError("");
    setLoading(true);

    try {

      const loginResponse = await axios.post(
        `${API}/auth/login`,
        {
          mobile: mobile.trim(),
          password,
          loginRole
        },
        {
          withCredentials: true
        }
      );

      if (loginResponse.data !== "Login Successful") {
        throw new Error(
          typeof loginResponse.data === "string"
            ? loginResponse.data
            : "Login failed"
        );
      }

      const roleResponse = await axios.get(
        `${API}/auth/getUserRole`,
        {
          withCredentials: true
        }
      );

      const actualRole = normalizeRole(roleResponse.data);

      if (!isValidRole(actualRole)) {
        throw new Error("Invalid user role received from server");
      }

      if (actualRole !== normalizeRole(loginRole)) {

        // Clear the session created with the wrong role
        await axios.post(
          `${API}/auth/logout`,
          null,
          { withCredentials: true }
        ).catch(() => {});

        setUser(null);

        throw new Error(
          "Selected role does not match your account"
        );
      }

      const destination = await getUserDestination(actualRole);

      setUser(actualRole);

      navigate(destination, {
        replace: true
      });

    } catch (err) {

      if (err.response?.status === 401) {

        setError("Invalid mobile number or password.");

      } else if (err.response?.status === 403) {

        setError("You are not authorized to access this account.");

      } else {

        const data = err.response?.data;

        setError(
          typeof data === "string"
            ? data
            : data?.message ||
              err.message ||
              "Unable to connect to server."
        );
      }

    } finally {

      setLoading(false);

    }
  };


  const activeFeatures =
    featureTab === "customer"
      ? customerFeatures
      : shopkeeperFeatures;


  return (

    <main className="gns-login-page">

      {(loading || checkingAuth) && <Loading />}


      {/* ================= HEADER ================= */}

      <header className="gns-login-header">

        <a
          href={WEBSITE_URL}
          className="gns-login-brand"
        >
          <FaStore aria-hidden="true" />

          <span>
            Get<span>Near</span>Shop
          </span>
        </a>

        <span className="gns-login-header-tagline">
          Go Local. Grow Local.
        </span>

      </header>


      {/* ================= HERO SECTION ================= */}

      <section className="gns-login-hero">

        {/* Introduction */}

        <div className="gns-login-introduction">

          <div className="gns-login-eyebrow">
            <FaMapMarkerAlt />
            Your local marketplace
          </div>

          <h1>
            Your neighbourhood shops.
            <span> Now closer than ever.</span>
          </h1>

          <p className="gns-login-description">
            GetNearShop connects customers with nearby local
            businesses, making everyday shopping smarter,
            easier and more convenient.
          </p>

          <p className="gns-login-description-secondary">
            Discover local shops, check their availability,
            explore products and place orders. Give your local
            business a digital identity and connect with
            customers around you.
          </p>


          <div className="gns-login-highlights">

            <div>
              <FaCheckCircle />
              Discover nearby shops
            </div>

            <div>
              <FaCheckCircle />
              Real-time shop status
            </div>

            <div>
              <FaCheckCircle />
              Easy ordering
            </div>

            <div>
              <FaCheckCircle />
              Digital shop management
            </div>

          </div>


          <a
            href="#gns-login-features"
            className="gns-login-explore"
          >
            Explore GetNearShop
            <FaArrowRight />
          </a>

        </div>


        {/* ================= LOGIN CARD ================= */}

        <div className="gns-login-card-wrapper">

          <section className="gns-login-card">

            <div className="gns-login-logo-container">

              <img
                src="/getNearShopLogo.png"
                alt="GetNearShop Logo"
                className="gns-login-logo"
              />

            </div>

            <h2>Welcome to GetNearShop</h2>

            <p className="gns-login-card-subtitle">
              Sign in or create your account to get started.
            </p>


            {/* Role information */}

            

            {/* Existing Google Authentication */}

            <div className="gns-login-google">

              <GoogleSignIn />

            </div>
            <div className="gns-login-role-information">

              <div>

                <FaShoppingBag />

                <section>
                  <strong>Customer</strong>
                  <span>
                    Discover and shop locally.
                  </span>
                </section>

              </div>

              <div>

                <FaStore />

                <section>
                  <strong>Shopkeeper</strong>
                  <span>
                    Register and manage your business.
                  </span>
                </section>

              </div>

            </div>


            <p className="gns-login-role-guide">
              Click Continue with Google to choose your role.
              Business owners should choose
              <strong> Shopkeeper.</strong>
            </p>



            {error && (
              <p
                className="gns-login-error"
                role="alert"
              >
                {error}
              </p>
            )}


            {/* Optional mobile login */}

            {ENABLE_MOBILE_LOGIN && (

              <>

                <div className="gns-login-divider">
                  <span>OR</span>
                </div>

                <button
                  type="button"
                  className="gns-login-mobile-toggle"
                  onClick={() => {
                    setShowMobileLogin((prev) => !prev);
                    setError("");
                  }}
                  aria-expanded={showMobileLogin}
                >

                  <FaMobileAlt />

                  {showMobileLogin
                    ? "Hide mobile login"
                    : "Continue with mobile number"}

                </button>


                {showMobileLogin && (

                  <form
                    className="gns-login-mobile-form"
                    onSubmit={handleLogin}
                  >

                    <label htmlFor="gns-mobile">
                      Mobile Number
                    </label>

                    <input
                      id="gns-mobile"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="Enter mobile number"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      required
                      disabled={loading || checkingAuth}
                    />


                    <label htmlFor="gns-password">
                      Password
                    </label>

                    <div className="gns-login-password-wrapper">

                      <input
                        id="gns-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading || checkingAuth}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword((prev) => !prev)
                        }
                        aria-controls="gns-password"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>

                    </div>


                    <label htmlFor="gns-role">
                      Login As
                    </label>

                    <select
                      id="gns-role"
                      value={loginRole}
                      onChange={(e) => setLoginRole(e.target.value)}
                      disabled={loading || checkingAuth}
                    >
                      <option value="customer">
                        Customer
                      </option>

                      <option value="shopkeeper">
                        Shopkeeper
                      </option>

                    </select>


                    <button
                      type="submit"
                      className="gns-login-submit"
                      disabled={loading || checkingAuth}
                    >
                      {loading ? "Signing in..." : "Sign In"}
                    </button>


                    <button
                      type="button"
                      className="gns-login-text-button"
                      onClick={() => navigate("/signup")}
                    >
                      Don't have an account? Sign Up
                    </button>


                    <button
                      type="button"
                      className="gns-login-text-button"
                      onClick={() => navigate("/getNewRole")}
                    >
                      Want to add another role?
                    </button>

                  </form>

                )}

              </>

            )}


            {/* Download app only on website */}

            {!isNativeApp && (

              <div className="gns-login-download-section">

                <p>Take your local marketplace with you.</p>

                <a
                  href={APP_DOWNLOAD_URL}
                                    download="getNearShop.apk"

                  className="gns-login-download-button"
                >

                  <FaAndroid />

                  <div>
                    <small>Available for Android</small>
                    <strong>Download App</strong>
                  </div>

                  <FaArrowRight />

                </a>

              </div>

            )}


            <div className="gns-login-trust">

              <FaCheckCircle />

              Secure sign-in. Simple experience.

            </div>

          </section>

        </div>

      </section>


      {/* ================= FEATURES ================= */}

      <section
        id="gns-login-features"
        className="gns-login-features"
      >

        <div className="gns-login-section-heading">

          <span>BUILT FOR EVERYONE</span>

          <h2>
            One platform. Two powerful experiences.
          </h2>

          <p>
            Whether you are shopping locally or running a
            business, GetNearShop makes it simpler.
          </p>

        </div>


        <div
          className="gns-login-feature-tabs"
          aria-label="GetNearShop features"
        >

          <button
            type="button"
            className={
              featureTab === "customer" ? "active" : ""
            }
            onClick={() => setFeatureTab("customer")}
            aria-pressed={featureTab === "customer"}
          >
            <FaShoppingBag />
            For Customers
          </button>

          <button
            type="button"
            className={
              featureTab === "shopkeeper" ? "active" : ""
            }
            onClick={() => setFeatureTab("shopkeeper")}
            aria-pressed={featureTab === "shopkeeper"}
          >
            <FaStore />
            For Shopkeepers
          </button>

        </div>


        <div className="gns-login-feature-grid">

          {activeFeatures.map((feature) => (

            <FeatureCard
              key={feature.title}
              feature={feature}
            />

          ))}

        </div>

      </section>


      {/* ================= HOW IT WORKS ================= */}

      <section className="gns-login-how-it-works">

        <div className="gns-login-section-heading">

          <span>SIMPLE AND CONVENIENT</span>

          <h2>Get started in three simple steps</h2>

        </div>


        <div className="gns-login-steps">

          <article>
            <div className="gns-login-step-number">01</div>
            <h3>Sign In</h3>
            <p>
              Sign in using your Google account and choose
              your preferred role.
            </p>
          </article>

          <article>
            <div className="gns-login-step-number">02</div>
            <h3>Discover or Register</h3>
            <p>
              Discover nearby shops as a customer or
              submit your business for registration as a shopkeeper.
            </p>
          </article>

          <article>
            <div className="gns-login-step-number">03</div>
            <h3>Shop or Grow</h3>
            <p>
              Start shopping locally or manage your
              registered business digitally after approval.
            </p>
          </article>

        </div>

      </section>


      {/* ================= BRAND MESSAGE ================= */}

      <section className="gns-login-brand-message">

        <FaStore />

        <h2>
          Small Shops. Bigger Opportunities.
        </h2>

        <p>
          Our mission is to empower local businesses with
          digital technology while helping customers discover
          the shops they know and trust.
        </p>

        <strong>
          Support local businesses. Strengthen local communities.
        </strong>

      </section>


      {/* ================= FOOTER ================= */}

      <footer className="gns-login-footer">

        <div>

          <strong>GetNearShop</strong>

          <p>
            Connecting local businesses with local customers.
          </p>

        </div>

        <a href={WEBSITE_URL}>

          <FaGlobe />

          getnearshop.in

        </a>

        <p>
          © {new Date().getFullYear()} GetNearShop.
          All rights reserved.
        </p>

      </footer>

    </main>

  );
};

export default Login;