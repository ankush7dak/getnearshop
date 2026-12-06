import { useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { FaTimes } from "react-icons/fa";

import "./FooterModal.css";

export default function FooterModal({
  title,
  children,
  onClose
}) {

  const dialogRef = useRef(null);
  const titleId = useId();

  const onCloseRef = useRef(onClose);
  const historyIdRef = useRef(null);
  const closingRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus = document.activeElement;

    const historyId = `footer-modal-${titleId}`;

    historyIdRef.current = historyId;
    closingRef.current = false;

    document.body.style.overflow = "hidden";

    dialog.showModal();

    // Add a history entry for modal back navigation.

    if (
      window.history.state?.footerModal !== historyId
    ) {
      window.history.pushState(
        {
          ...window.history.state,
          footerModal: historyId
        },
        "",
        window.location.href
      );
    }

    const handlePopState = () => {
      if (
        window.history.state?.footerModal !== historyId
      ) {
        onCloseRef.current();
      }
    };

    window.addEventListener(
      "popstate",
      handlePopState
    );

    return () => {

      window.removeEventListener(
        "popstate",
        handlePopState
      );

      document.body.style.overflow =
        previousOverflow;

      if (dialog.open) {
        dialog.close();
      }

      previousFocus?.focus?.();

    };

  }, [titleId]);

  const handleClose = () => {

    if (closingRef.current) return;

    closingRef.current = true;

    if (
      window.history.state?.footerModal ===
      historyIdRef.current
    ) {
      window.history.back();
    } else {
      onCloseRef.current();
    }

  };

  const handleCancel = (event) => {
    event.preventDefault();
    handleClose();
  };

  const handleOutsideClick = (event) => {

    if (event.target !== event.currentTarget) {
      return;
    }

    const rect =
      event.currentTarget.getBoundingClientRect();

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) {
      handleClose();
    }

  };

  return createPortal(

    <dialog
      ref={dialogRef}
      className="gns-modal"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleOutsideClick}
    >

      <div className="gns-modal-header">

        <h2 id={titleId}>
          {title}
        </h2>

        <button
          type="button"
          className="gns-modal-close"
          onClick={handleClose}
          aria-label="Close popup"
        >
          <FaTimes />
        </button>

      </div>

      <div className="gns-modal-body">
        {children}
      </div>

      <div className="gns-modal-footer">

        <button
          type="button"
          className="gns-modal-close-button"
          onClick={handleClose}
        >
          Close
        </button>

      </div>

    </dialog>,

    document.body

  );
}