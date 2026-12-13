import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

function LogoutConfirmation({ sessionKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const confirmLogout = () => {
    localStorage.removeItem(sessionKey);
    navigate("/", { replace: true });
  };

  return (
    <>
      <button type="button" className="logout" onClick={() => setIsOpen(true)}>
        Logout
      </button>
      {isOpen && (
        <div className="logout-modal-backdrop">
          <section
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            aria-describedby="logout-modal-message"
          >
            <h2 id="logout-modal-title">Confirm Logout</h2>
            <p id="logout-modal-message">
              Are you sure you want to log out? You will need to log in again to access your dashboard.
            </p>
            <div className="logout-modal-actions">
              <button
                type="button"
                className="logout-cancel"
                ref={cancelButtonRef}
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </button>
              <button type="button" className="logout-confirm" onClick={confirmLogout}>
                Yes, Logout
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default LogoutConfirmation;
