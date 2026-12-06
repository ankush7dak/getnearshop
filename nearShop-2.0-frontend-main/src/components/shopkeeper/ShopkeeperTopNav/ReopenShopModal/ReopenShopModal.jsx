import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";

import {
  FaClock,
  FaTimes,
  FaCalendarAlt,
  FaSave,
} from "react-icons/fa";

import "./ReopenShopModal.css";

// Format a date in Indian local time
const formatLocalDateTime = (date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return (
    `${values.year}-${values.month}-${values.day}` +
    `T${values.hour}:${values.minute}`
  );
};

const parseIST = (value) =>
  new Date(`${value}:00+05:30`);

export default function ReopenShopModal({
  isOpen,
  isEditing = false,
  currentReopenAt,
  saving = false,
  onClose,
  onSave,
}) {
  const [selectedOption, setSelectedOption] =
    useState("1hour");

  const [customDateTime, setCustomDateTime] =
    useState("");

  const [error, setError] = useState("");

  const dialogRef = useRef(null);

  // Initialize whenever modal opens
  useEffect(() => {
    if (!isOpen) return;

    setError("");

    if (isEditing && currentReopenAt) {
      setSelectedOption("custom");
      setCustomDateTime(
        currentReopenAt.slice(0, 16)
      );

    } else if (isEditing) {
      setSelectedOption("unknown");
      setCustomDateTime("");

    } else {
      setSelectedOption("1hour");

      setCustomDateTime(
        formatLocalDateTime(
          new Date(Date.now() + 60 * 60 * 1000)
        )
      );
    }
  }, [isOpen, isEditing, currentReopenAt]);

  // Focus and keyboard accessibility
  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement;
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      previousFocus?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        onClose();
      }

      if (event.key === "Tab") {
        const elements =
          dialogRef.current?.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), [tabindex="0"]'
          );

        if (!elements?.length) return;

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (
          event.shiftKey &&
          (
            document.activeElement === first ||
            document.activeElement === dialogRef.current
          )
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () =>
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const options = [
    {
      value: "1hour",
      label: "After 1 hour",
    },
    {
      value: "2hours",
      label: "After 2 hours",
    },
    {
      value: "4hours",
      label: "After 4 hours",
    },
    {
      value: "tomorrow",
      label: "Tomorrow at 9 AM",
    },
    {
      value: "custom",
      label: "Custom date & time",
    },
    {
      value: "unknown",
      label: "Not decided yet",
    },
  ];

  const getReopenTime = () => {
    const now = new Date();

    switch (selectedOption) {

      case "1hour":
        return formatLocalDateTime(
          new Date(now.getTime() + 3600000)
        );

      case "2hours":
        return formatLocalDateTime(
          new Date(now.getTime() + 7200000)
        );

      case "4hours":
        return formatLocalDateTime(
          new Date(now.getTime() + 14400000)
        );

      case "tomorrow": {
        const tomorrow = new Date(
          now.getTime() + 86400000
        );

        return (
          formatLocalDateTime(tomorrow)
            .split("T")[0] + "T09:00"
        );
      }

      case "custom":
        return customDateTime;

      case "unknown":
        return null;

      default:
        return null;
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");

    const reopenAt = getReopenTime();

    if (selectedOption !== "unknown") {
      if (!reopenAt) {
        setError("Please select a reopening time.");
        return;
      }

      const selectedDate = parseIST(reopenAt);

      if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate.getTime() <= Date.now()
      ) {
        setError(
          "Reopening time must be in the future."
        );
        return;
      }
    }

    try {
      await onSave(
        reopenAt ? `${reopenAt}:00` : null
      );
    } catch (err) {
      setError(
        err.message ||
        "Unable to save reopening time."
      );
    }
  };

  return createPortal(
    <div
      className="rsm-overlay"
      onClick={() => !saving && onClose()}
    >
      <div
        className="rsm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rsm-title"
        tabIndex={-1}
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="rsm-close"
          onClick={onClose}
          disabled={saving}
          aria-label="Close popup"
        >
          <FaTimes />
        </button>

        <div className="rsm-icon">
          <FaClock />
        </div>

        <h2 id="rsm-title">
          {isEditing
            ? "Update reopening time"
            : "Close your shop"}
        </h2>

        <p className="rsm-description">
          {isEditing
            ? "Let your customers know when you expect to reopen."
            : "When are you planning to reopen your shop?"}
        </p>

        <form onSubmit={handleSave}>

          <div className="rsm-options">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                aria-pressed={
                  selectedOption === option.value
                }
                className={`rsm-option ${
                  selectedOption === option.value
                    ? "selected"
                    : ""
                }`}
                onClick={() => {
                  setSelectedOption(option.value);
                  setError("");
                }}
              >
                {option.label}
              </button>
            ))}
          </div>

          {selectedOption === "custom" && (
            <div className="rsm-custom-time">

              <label htmlFor="rsm-reopen-time">
                <FaCalendarAlt />
                Expected reopening time (IST)
              </label>

              <input
                id="rsm-reopen-time"
                type="datetime-local"
                min={formatLocalDateTime(new Date())}
                value={customDateTime}
                onChange={(event) => {
                  setCustomDateTime(
                    event.target.value
                  );
                  setError("");
                }}
                disabled={saving}
                required
              />

            </div>
          )}

          <div className="rsm-info">
            Your shop will remain closed until you
            manually open it again.
          </div>

          {error && (
            <div className="rsm-error" role="alert">
              {error}
            </div>
          )}

          <div className="rsm-actions">

            <button
              type="button"
              className="rsm-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rsm-save"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="rsm-spinner" />
                  Saving...
                </>
              ) : (
                <>
                  <FaSave />
                  {isEditing
                    ? "Update time"
                    : "Save & Close"}
                </>
              )}
            </button>

          </div>

        </form>
      </div>
    </div>,
    document.body
  );
}