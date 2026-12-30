export interface ServiceWorkerState {
  registration: ServiceWorkerRegistration | null;
  waitingWorker: ServiceWorker | null;
  waitingVersion: string | null;
  isUpdating: boolean;
  updateError: string | null;
  error: Error | null;
}

type UpdateListener = (state: ServiceWorkerState) => void;

const UPDATE_CHECK_THROTTLE_MS = 30 * 60 * 1000;

const state: ServiceWorkerState = {
  registration: null,
  waitingWorker: null,
  waitingVersion: null,
  isUpdating: false,
  updateError: null,
  error: null,
};

const listeners = new Set<UpdateListener>();
let registered = false;
let controllerListenerAttached = false;
let visibilityListenerAttached = false;
let lastUpdateCheck = 0;

function notify() {
  const snapshot = { ...state };
  listeners.forEach((listener) => listener(snapshot));
}

function queryWorkerVersion(worker: ServiceWorker): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const channel = new MessageChannel();
      const timer = setTimeout(() => resolve(null), 1000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timer);
        const ver = event.data && typeof event.data.version === "string"
          ? event.data.version
          : null;
        resolve(ver);
      };
      worker.postMessage({ type: "GET_VERSION" }, [channel.port2]);
    } catch {
      resolve(null);
    }
  });
}

async function setWaitingWorker(worker: ServiceWorker | null) {
  state.waitingWorker = worker;
  state.updateError = null;
  if (worker) {
    state.waitingVersion = await queryWorkerVersion(worker);
    worker.addEventListener("statechange", () => {
      if (worker.state === "redundant" && state.waitingWorker === worker) {
        state.waitingWorker = null;
        state.waitingVersion = null;
        state.isUpdating = false;
        notify();
      }
    });
  } else {
    state.waitingVersion = null;
  }
  notify();
}

export function subscribeServiceWorkerUpdates(
  listener: UpdateListener,
): () => void {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function getServiceWorkerRegistration(): ServiceWorkerRegistration | null {
  return state.registration;
}

export function applyServiceWorkerUpdate(): Promise<boolean> {
  const waiting = state.waitingWorker || state.registration?.waiting || null;
  if (!waiting || state.isUpdating) {
    return Promise.resolve(false);
  }

  state.isUpdating = true;
  state.updateError = null;
  notify();

  return new Promise((resolve) => {
    let settled = false;

    const cleanup = () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      clearTimeout(timeoutId);
    };

    const onControllerChange = () => {
      if (settled) return;
      settled = true;
      cleanup();
      state.isUpdating = false;
      state.waitingWorker = null;
      state.waitingVersion = null;
      notify();
      resolve(true);
    };

    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      state.isUpdating = false;
      state.updateError = "Update timed out. Please refresh manually.";
      notify();
      resolve(false);
    }, 8000);

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    try {
      waiting.postMessage({ type: "SKIP_WAITING" });
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        state.isUpdating = false;
        state.updateError = "Could not activate update.";
        notify();
        resolve(false);
      }
    }
  });
}

function trackInstalling(
  worker: ServiceWorker,
  registration: ServiceWorkerRegistration,
) {
  worker.addEventListener("statechange", () => {
    if (worker.state === "installed" && navigator.serviceWorker.controller) {
      void setWaitingWorker(registration.waiting || worker);
    }
  });
}

export function registerServiceWorker(): void {
  if (
    registered ||
    !import.meta.env.PROD ||
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !window.isSecureContext
  ) {
    return;
  }

  registered = true;

  const startRegistration = () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        state.registration = registration;
        lastUpdateCheck = Date.now();

        if (registration.waiting) {
          void setWaitingWorker(registration.waiting);
        }

        if (registration.installing) {
          trackInstalling(registration.installing, registration);
        }

        registration.addEventListener("updatefound", () => {
          if (registration.installing) {
            trackInstalling(registration.installing, registration);
          }
        });

        if (!controllerListenerAttached) {
          controllerListenerAttached = true;
          navigator.serviceWorker.addEventListener("controllerchange", () => {
            if (!state.isUpdating) {
              state.waitingWorker = null;
              state.waitingVersion = null;
              notify();
            }
          });
        }

        if (!visibilityListenerAttached) {
          visibilityListenerAttached = true;
          document.addEventListener("visibilitychange", () => {
            if (
              document.visibilityState === "visible" &&
              Date.now() - lastUpdateCheck >= UPDATE_CHECK_THROTTLE_MS
            ) {
              lastUpdateCheck = Date.now();
              registration.update().catch(() => {});
            }
          });
        }

        notify();
      })
      .catch((err: unknown) => {
        state.error = err instanceof Error ? err : new Error(String(err));
        notify();
      });
  };

  if (document.readyState === "complete") {
    startRegistration();
  } else {
    window.addEventListener("load", startRegistration, { once: true });
  }
}
