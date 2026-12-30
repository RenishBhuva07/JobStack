import React, { useState } from "react";
import "./PWAUpdateToast.css";

interface PWAUpdateToastProps {
  visible: boolean;
  isUpdating: boolean;
  updateError: string | null;
  hasUnsavedChanges: boolean;
  onUpdateNow: () => void;
  onLater: () => void;
}

export const PWAUpdateToast: React.FC<PWAUpdateToastProps> = ({
  visible,
  isUpdating,
  updateError,
  hasUnsavedChanges,
  onUpdateNow,
  onLater,
}) => {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  if (!visible) return null;

  const isConfirming = confirmingDiscard && hasUnsavedChanges;

  const handlePrimaryClick = () => {
    if (isUpdating) return;
    if (hasUnsavedChanges && !isConfirming) {
      setConfirmingDiscard(true);
      return;
    }
    setConfirmingDiscard(false);
    onUpdateNow();
  };

  return (
    <aside
      className="pwa-update-toast"
      id="pwa-update-toast"
      role="status"
      aria-live="polite"
      aria-label="Application update notification"
    >
      <div className="pwa-update-toast__body">
        <div className="pwa-update-toast__icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </div>

        <div className="pwa-update-toast__text">
          <h3 className="pwa-update-toast__title">
            {isConfirming ? "Discard unsaved form?" : "Update available"}
          </h3>
          <p className="pwa-update-toast__desc">
            {updateError
              ? updateError
              : isConfirming
                ? "Updating now will reload the page and clear your unsaved submission."
                : "A new version of JobStack is ready."}
          </p>
        </div>
      </div>

      <div className="pwa-update-toast__actions">
        <button
          type="button"
          className="pwa-update-toast__btn pwa-update-toast__btn--secondary"
          id="pwa-update-later-btn"
          disabled={isUpdating}
          onClick={() => {
            if (isConfirming) {
              setConfirmingDiscard(false);
            } else {
              onLater();
            }
          }}
        >
          {isConfirming ? "Cancel" : "Later"}
        </button>

        <button
          type="button"
          className="pwa-update-toast__btn pwa-update-toast__btn--primary"
          id="pwa-update-now-btn"
          disabled={isUpdating}
          onClick={handlePrimaryClick}
        >
          {isUpdating
            ? "Updating..."
            : isConfirming
              ? "Discard & Update"
              : "Update now"}
        </button>
      </div>
    </aside>
  );
};

export default PWAUpdateToast;
