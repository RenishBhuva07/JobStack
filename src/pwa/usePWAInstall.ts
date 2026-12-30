import { useState, useEffect, useCallback } from "react";
import {
  initPWAInstallCapture,
  subscribePWAInstall,
  triggerNativeInstall,
  type PWAInstallState,
} from "./install";

export function usePWAInstall() {
  const [installState, setInstallState] = useState<PWAInstallState>(() => {
    initPWAInstallCapture();
    return {
      canInstallNative: false,
      canShowIOSGuide: false,
      isStandalone: false,
      isInstalling: false,
    };
  });

  useEffect(() => {
    initPWAInstallCapture();
    return subscribePWAInstall(setInstallState);
  }, []);

  const promptNativeInstall = useCallback(() => {
    return triggerNativeInstall();
  }, []);

  return {
    ...installState,
    canInstall: installState.canInstallNative || installState.canShowIOSGuide,
    promptNativeInstall,
  };
}
