import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "./context/ThemeContext.tsx";
import { initPWAInstallCapture } from "./pwa/install.ts";
import { registerServiceWorker } from "./pwa/registerSW.ts";
import "./index.css";
import App from "./App.tsx";

initPWAInstallCapture();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);

registerServiceWorker();
