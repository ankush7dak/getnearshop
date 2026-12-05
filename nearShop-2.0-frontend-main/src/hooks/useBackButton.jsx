import { useEffect, useRef } from "react";

import { useBackButtonContext } from "../contexts/authcontext/BackButtonContext";

export default function useBackButton(isActive, onBack) {

  const { registerBackHandler } = useBackButtonContext();

  const callbackRef = useRef(onBack);

  callbackRef.current = onBack;

  useEffect(() => {

    if (!isActive) return;

    const unregister = registerBackHandler(() => {
      return callbackRef.current?.();
    });

    return unregister;

  }, [isActive, registerBackHandler]);

}