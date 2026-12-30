export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PWAInstallState {
  canInstallNative: boolean;
  canShowIOSGuide: boolean;
  isStandalone: boolean;
  isInstalling: boolean;
}

type InstallListener = (state: PWAInstallState) => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
let promptInFlight = false;
let confirmedInstalled = false;

const listeners = new Set<InstallListener>();

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    nav.standalone === true
  );
}

function checkIsEligibleIOSSafari(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent;
  const isIOSDevice =
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isIOSDevice) return false;

  const isSafari =
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  return isSafari;
}

function getSnapshot(): PWAInstallState {
  const isStandalone = checkIsStandalone() || confirmedInstalled;
  const canInstallNative = !isStandalone && deferredPrompt !== null;
  const canShowIOSGuide =
    !isStandalone && !canInstallNative && checkIsEligibleIOSSafari();

  return {
    canInstallNative,
    canShowIOSGuide,
    isStandalone,
    isInstalling: promptInFlight,
  };
}

function notify() {
  const snapshot = getSnapshot();
  listeners.forEach((listener) => listener(snapshot));
}

export function initPWAInstallCapture(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    const promptEvent = event as BeforeInstallPromptEvent;
    if (typeof promptEvent.prompt !== "function") return;
    promptEvent.preventDefault();
    deferredPrompt = promptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    confirmedInstalled = true;
    promptInFlight = false;
    notify();
  });

  try {
    const standaloneMedia = window.matchMedia("(display-mode: standalone)");
    standaloneMedia.addEventListener("change", notify);
  } catch {
    // Ignore older environments
  }
}

export function subscribePWAInstall(listener: InstallListener): () => void {
  listeners.add(listener);
  listener(getSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

export async function triggerNativeInstall(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  if (!deferredPrompt || promptInFlight) {
    return "unavailable";
  }

  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  promptInFlight = true;
  notify();

  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") {
      confirmedInstalled = true;
    }
    return outcome;
  } catch {
    return "unavailable";
  } finally {
    promptInFlight = false;
    notify();
  }
}
