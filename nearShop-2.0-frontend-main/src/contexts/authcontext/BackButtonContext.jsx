import {
  createContext,
  useContext,
  useRef,
  useEffect,
  useCallback,
  useMemo
} from "react";

import {
  useNavigate,
  useLocation
} from "react-router-dom";

import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";


const BackButtonContext = createContext(null);


// Pages from which Android application should exit
const ROOT_PAGES = new Set([
  "/",
  "/login",

  "/customer",
  "/customer/home",

  "/shopkeeper",
  "/shopkeeper/dashboard",

  "/admin",
  "/admin/dashboard"
]);


// Normalize current URL
const normalizePath = (path) => {
  return path.replace(/\/+$/, "").toLowerCase() || "/";
};


// Get role-based home page
const getHomePage = (pathname) => {

  if (
    pathname === "/customer" ||
    pathname.startsWith("/customer/")
  ) {
    return "/customer/home";
  }

  if (
    pathname === "/shopkeeper" ||
    pathname.startsWith("/shopkeeper/")
  ) {
    return "/shopkeeper/dashboard";
  }

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return "/admin/dashboard";
  }

  return "/login";
};


export function BackButtonProvider({ children }) {

  const navigate = useNavigate();
  const location = useLocation();

  // Registered popup and modal handlers
  const handlersRef = useRef([]);

  // Prevent multiple back operations
  const handlingBackRef = useRef(false);

  const currentPath = normalizePath(location.pathname);


  // ==========================================
  // REGISTER BACK BUTTON HANDLER
  // ==========================================

  const registerBackHandler = useCallback((handler) => {

    if (typeof handler !== "function") {
      return () => {};
    }

    const id = Symbol("back-handler");

    handlersRef.current.push({
      id,
      handler
    });

    // Remove handler when popup closes or unmounts
    return () => {
      handlersRef.current = handlersRef.current.filter(
        (item) => item.id !== id
      );
    };

  }, []);


  // ==========================================
  // CENTRALIZED BACK BUTTON LOGIC
  // ==========================================

  const handleBack = useCallback(async () => {

    if (handlingBackRef.current) return;

    handlingBackRef.current = true;

    try {

      const isAndroid =
        Capacitor.getPlatform() === "android";


      // ----------------------------------------
      // 1. Close active popup or modal first
      // ----------------------------------------

      const handlers = handlersRef.current;

      if (handlers.length > 0) {

        const latestHandler =
          handlers[handlers.length - 1];

        await latestHandler.handler();

        return;
      }


      // ----------------------------------------
      // 2. Exit Android app from root pages
      // ----------------------------------------

      if (
        isAndroid &&
        ROOT_PAGES.has(currentPath)
      ) {
        await CapacitorApp.exitApp();
        return;
      }


      // ----------------------------------------
      // 3. Navigate to previous page
      // ----------------------------------------

      const historyIndex =
        window.history.state?.idx;

      if (
        typeof historyIndex === "number" &&
        historyIndex > 0
      ) {
        navigate(-1);
        return;
      }


      // ----------------------------------------
      // 4. Fallback to role-based home page
      // ----------------------------------------

      const homePage = getHomePage(currentPath);

      if (currentPath !== homePage) {
        navigate(homePage, {
          replace: true
        });
      }

    } catch (error) {

      console.error(
        "Back button handling failed:",
        error
      );

    } finally {

      handlingBackRef.current = false;

    }

  }, [navigate, currentPath]);


  // ==========================================
  // ANDROID HARDWARE BACK BUTTON LISTENER
  // ==========================================

  useEffect(() => {

    // Website and iOS remain unaffected
    if (Capacitor.getPlatform() !== "android") {
      return;
    }

    let active = true;

    const listenerPromise = CapacitorApp.addListener(
      "backButton",
      () => {
        if (active) {
          void handleBack();
        }
      }
    );

    listenerPromise.catch((error) => {
      console.error(
        "Failed to register back button:",
        error
      );
    });


    // Cleanup listener
    return () => {

      active = false;

      listenerPromise
        .then((listener) => listener.remove())
        .catch((error) => {
          console.error(
            "Back button cleanup failed:",
            error
          );
        });

    };

  }, [handleBack]);


  const contextValue = useMemo(() => ({
    registerBackHandler,
    handleBack
  }), [
    registerBackHandler,
    handleBack
  ]);


  return (
    <BackButtonContext.Provider value={contextValue}>
      {children}
    </BackButtonContext.Provider>
  );
}


// ==========================================
// CUSTOM CONTEXT HOOK
// ==========================================

export function useBackButtonContext() {

  const context = useContext(BackButtonContext);

  if (!context) {
    throw new Error(
      "useBackButtonContext must be used inside BackButtonProvider"
    );
  }

  return context;
}