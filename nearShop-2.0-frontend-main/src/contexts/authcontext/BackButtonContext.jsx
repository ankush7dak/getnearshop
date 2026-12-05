import {
  createContext,
  useContext,
  useRef,
  useEffect,
  useCallback
} from "react";

import {
  useNavigate,
  useLocation
} from "react-router-dom";

import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

const BackButtonContext = createContext(null);

export function BackButtonProvider({ children }) {

  const navigate = useNavigate();
  const location = useLocation();

  const handlersRef = useRef([]);
  const handlingRef = useRef(false);
  const locationRef = useRef(location);

  locationRef.current = location;

  // Register a page-level back action
  const registerBackHandler = useCallback((handler) => {

    const id = Symbol("back-handler");

    handlersRef.current.push({
      id,
      handler
    });

    // Remove handler when popup closes or component unmounts
    return () => {
      handlersRef.current = handlersRef.current.filter(
        item => item.id !== id
      );
    };

  }, []);

  // Global back button handler
  const handleBack = useCallback(async () => {

    if (handlingRef.current) return;

    handlingRef.current = true;

    try {

      const handlers = handlersRef.current;

      // Close the most recently opened popup first
      if (handlers.length > 0) {

        const lastHandler = handlers[handlers.length - 1];

        await lastHandler.handler();

        return;
      }

      // React Router history check
      const historyIndex = window.history.state?.idx ?? 0;

      if (historyIndex > 0) {
        navigate(-1);
        return;
      }

      // Get latest role instead of stale role
      const role = localStorage.getItem("role");

      const homeByRole = {
        customer: "/customer/home",
        shopkeeper: "/shopkeeper/dashboard",
        admin: "/admin/dashboard",
        superadmin: "/admin/dashboard"
      };

      const homePath = homeByRole[role] || "/login";

      if (locationRef.current.pathname !== homePath) {

        navigate(homePath, {
          replace: true
        });

      }

    } catch (error) {

      console.error("Back button error:", error);

    } finally {

      handlingRef.current = false;

    }

  }, [navigate]);

  useEffect(() => {

    // Only Android supports the hardware backButton event
    if (Capacitor.getPlatform() !== "android") return;

    let listener;
    let disposed = false;

    CapacitorApp.addListener("backButton", handleBack)
      .then(handle => {

        if (disposed) {
          handle.remove();
        } else {
          listener = handle;
        }

      })
      .catch(error => {
        console.error("Back listener error:", error);
      });

    return () => {

      disposed = true;
      listener?.remove();

    };

  }, [handleBack]);

  return (
    <BackButtonContext.Provider
      value={{
        registerBackHandler,
        handleBack
      }}
    >
      {children}
    </BackButtonContext.Provider>
  );
}

export function useBackButtonContext() {

  const context = useContext(BackButtonContext);

  if (!context) {
    throw new Error(
      "useBackButtonContext must be used inside BackButtonProvider"
    );
  }

  return context;
}