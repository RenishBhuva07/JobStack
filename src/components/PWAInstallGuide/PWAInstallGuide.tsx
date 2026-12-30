import React, { useEffect, useRef } from "react";
import { JobStackIcon } from "../common/JobStackLogo";
import "./PWAInstallGuide.css";

interface PWAInstallGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallGuide: React.FC<PWAInstallGuideProps> = ({
  isOpen,
  onClose,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow =
        previousOverflow === "hidden" ? "" : previousOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="pwa-guide-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
    >
      <div
        ref={sheetRef}
        className="pwa-guide-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pwa-guide-header">
          <div className="pwa-guide-brand">
            <div className="pwa-guide-logo-wrap" aria-hidden="true">
              <JobStackIcon size={22} />
            </div>
            <div>
              <h2 id="pwa-install-guide-title" className="pwa-guide-title">
                Install JobStack
              </h2>
              <p className="pwa-guide-desc">
                Keep your favorite career platforms one tap away.
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="pwa-guide-close-btn"
            onClick={onClose}
            aria-label="Close installation guide"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <ol className="pwa-guide-steps">
          <li className="pwa-guide-step">
            <span className="pwa-guide-step-num" aria-hidden="true">
              1
            </span>
            <span className="pwa-guide-step-text">Open the Share menu.</span>
            <span className="pwa-guide-step-icon" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </span>
          </li>

          <li className="pwa-guide-step">
            <span className="pwa-guide-step-num" aria-hidden="true">
              2
            </span>
            <span className="pwa-guide-step-text">
              Select Add to Home Screen.
            </span>
            <span className="pwa-guide-step-icon" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <line x1="12" y1="8" x2="12" y2="16" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </span>
          </li>

          <li className="pwa-guide-step">
            <span className="pwa-guide-step-num" aria-hidden="true">
              3
            </span>
            <span className="pwa-guide-step-text">Tap Add to confirm.</span>
          </li>
        </ol>

        <button
          type="button"
          className="pwa-guide-confirm-btn"
          onClick={onClose}
        >
          Got it
        </button>
      </div>
    </div>
  );
};

export default PWAInstallGuide;
