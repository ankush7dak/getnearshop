// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import "./Logout.css"; // import the CSS file
// import { LINKS } from "../../constants/LinksUtility";
// import Loading from "../Loading/Loading";

// const Logout = () => {
//   const navigate = useNavigate();
//   const [error, setError] = useState("");
//   const [loader, setLoader] = useState(false);
//   const [loading, setLoading] = useState(false);

//   const handleLogout = async () => {
//     setLoader(true);
//     setError("");
//     setLoading(true);
//     try {
//       const res = await axios.post(
//         `${LINKS.API_BASE_URL}/auth/logout`,
//         {},
//         { withCredentials: true }
//       );
//       console.log(res.data);
//       navigate("/login");
//     } catch (err) {
//       console.error(err);
//       setError("Something went wrong during logout");
//     } finally {
//       setLoader(false);
//     }
//     setLoading(false);
//   };

//   return (
//     <>
      
//       {error && <p style={{ color: "red" }}>{error}</p>}
//       <button className="logout" onClick={handleLogout} disabled={loader}>
//         {loader ? "Logging out..." : "Logout"}
//       </button>
//     </>
//   );
// };

// export default Logout;

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import "./Logout.css";
import { LINKS } from "../../constants/LinksUtility";
import Loading from "../Loading/Loading";

import { unregisterDevice } from "../services/NotificationService";

const Logout = () => {

  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {

    if (loading) return;

    setLoading(true);
    setError("");

    try {

      // Step 1: Unregister notification device
      try {

        await unregisterDevice();

      } catch (notificationError) {

        console.warn(
          "Notification unregistration failed:",
          notificationError
        );

      }

      // Step 2: Logout from backend
      await axios.post(
        `${LINKS.API_BASE_URL}/auth/logout`,
        {},
        {
          withCredentials: true
        }
      );

      // Step 3: Clear AuthContext state here
      // Use your existing authentication context method.

      // Step 4: Navigate to login
      navigate("/login", {
        replace: true
      });

    } catch (err) {

      console.error("Logout failed:", err);

      setError(
        err.response?.data?.message ||
        "Something went wrong during logout. Please try again."
      );

    } finally {

      setLoading(false);

    }
  };

  return (
    <>
      {loading && <Loading />}

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      <button
        type="button"
        className="logout"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? "Logging out..." : "Logout"}
      </button>
    </>
  );
};

export default Logout;