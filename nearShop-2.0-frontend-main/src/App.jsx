import { Routes, Route } from "react-router-dom";

// Authentication
import ProtectedRoute from "./components/ProtectedRoutes/ProtectedRoute";
import Login from "./components/LoginSignup/Login";
import SignUp from "./components/LoginSignup/SignUp";
import GetNewRole from "./components/LoginSignup/getNewRole/GetNewRole";
import { Roles } from "./constants/Roles";

// Customer
import CustomerHome from "./pages/customer/CustomerHome";
import ProfilePage from "./components/customer/ProfilePage/ProfilePage";
import MyOrders from "./components/customer/MyOrders/MyOrders";
import NearShopSearchPage from "./components/customer/NearByShopSearchPage/NearShopSearchPage";
import NotificationsPage from "./components/customer/NotificationsPage/NotificationsPage";
import VisitedShops from "./components/customer/VisitedShops/VisitedShops";
import MyCart from "./components/customer/MyCart/MyCart";
import NearShopNavBar from "./components/customer/NearByShopSearchPage/NearShopNavBar/NearShopNavBar";

// Customer Context
import { CustomerProvider } from "./components/customer/CustomerContext/CustomerContext";

// Shopkeeper
import ShopkeeperDashboard from "./components/shopkeeper/ShopkeeperDashboard/ShopkeeperDashboard";
import ShopkeeperOrders from "./components/shopkeeper/ShopkeeperOrders/ShopkeeperOrders";
import ShopkeeperInventory from "./components/shopkeeper/ShopkeeperProducts/ShopkeeperInventory";
import ShopkeeperLowStock from "./components/shopkeeper/ShopkeeperLowStock/ShopkeeperLowStock";
import ShopkeeperAddProduct from "./components/shopkeeper/ShopkeeperAddProduct/ShopkeeperAddProduct";
import ShopkeeperProfile from "./components/shopkeeper/ShopkeeperProfile/ShopkeeperProfile";
import ShopRegistration from "./components/shopkeeper/ShopRegistration/ShopRegistration";
import MyCustomers from "./components/shopkeeper/ShopkeeperCustomers/MyCustomers";
import ShopkeeperTopNav from "./components/shopkeeper/ShopkeeperTopNav/ShopkeeperTopNav";

// Admin
import AdminDashboard from "./components/Admin/AdminDashboard";
import AdminNavbar from "./components/Admin/AdminNavbar";

// Common Components
import DownloadApp from "./components/DownloadApp/DownloadApp";
import Footer from "./components/Footer/Footer";
import AppUpdateManager from "./components/AppUpdateManager/AppUpdateManager";
import ScrollToTop from "./components/ScrollTop/ScrollToTop";

// Back Button Context
import { BackButtonProvider } from "./contexts/authcontext/BackButtonContext";

function App() {
  return (
    <BackButtonProvider>
      <CustomerProvider>

        <AppUpdateManager />
        <ScrollToTop />
        <Routes>

          {/* ==========================================
              CUSTOMER PROTECTED ROUTES
          ========================================== */}

          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={[Roles.customer]}>
                <NearShopNavBar />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<NearShopSearchPage />}
            />

            <Route
              path="home"
              element={<NearShopSearchPage />}
            />

            <Route
              path="nearby-shops"
              element={<CustomerHome />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="orders"
              element={<MyOrders />}
            />

            <Route
              path="notifications"
              element={<NotificationsPage />}
            />

            <Route
              path="visited-shops"
              element={<VisitedShops />}
            />

            <Route
              path="cart"
              element={<MyCart />}
            />
                      <Route
  path="notifications"
  element={<NotificationsPage />}
/>
          </Route>


          {/* ==========================================
              SHOPKEEPER PROTECTED ROUTES
          ========================================== */}

          <Route
            path="/shopkeeper"
            element={
              <ProtectedRoute allowedRoles={[Roles.shopkeeper]}>
                <ShopkeeperTopNav />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<ShopkeeperDashboard />}
            />

            <Route
              path="dashboard"
              element={<ShopkeeperDashboard />}
            />

            <Route
              path="registration"
              element={<ShopRegistration />}
            />

            <Route
              path="profile"
              element={<ShopkeeperProfile />}
            />

            <Route
              path="orders"
              element={<ShopkeeperOrders />}
            />

            <Route
              path="inventory"
              element={<ShopkeeperInventory />}
            />

            <Route
              path="add-products"
              element={<ShopkeeperAddProduct />}
            />

            <Route
              path="stocks"
              element={<ShopkeeperLowStock />}
            />

            <Route
              path="mycustomers"
              element={<MyCustomers />}
            />
                      <Route
  path="notifications"
  element={<NotificationsPage />}
/>
          </Route>



          {/* ==========================================
              ADMIN PROTECTED ROUTES
          ========================================== */}

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={[Roles.admin]}>
                <AdminNavbar />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<AdminDashboard />}
            />

            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />
            <Route
  path="notifications"
  element={<NotificationsPage />}
/>
          </Route>


          {/* ==========================================
              PUBLIC ROUTES
          ========================================== */}

          <Route path="/" element={<Login />} />

          <Route path="/login" element={<Login />} />

          <Route path="/signup" element={<SignUp />} />

          <Route
            path="/getNewRole"
            element={<GetNewRole />}
          />

          <Route
            path="/api/shop/addNewCustomer/*"
            element={<Login />}
          />

        </Routes>

        {/* Common Components */}

        <DownloadApp />
        <Footer />

      </CustomerProvider>
    </BackButtonProvider>
  );
}

export default App;