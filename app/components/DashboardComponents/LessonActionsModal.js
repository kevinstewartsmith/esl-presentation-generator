"use client";
import React, { useEffect } from "react";
import { fraunces } from "@app/utils/fonts";
import s from "./Dashboard.module.css";

export default function LessonActionsModal({
  lesson,
  open,
  onClose,
  onEdit,
  onPresent,
  onDelete,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !lesson) return null;

  return (
    <div
      className={s.backdrop}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className={s.modal} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={s.modalClose}
          onClick={onClose}
          aria-label="Close"
        >
          <i className="ti ti-x" />
        </button>

        <h2 className={`${s.modalTitle} ${fraunces.className}`}>
          {lesson.title || "Untitled lesson"}
        </h2>
        <p className={s.modalSub}>What would you like to do?</p>

        <div className={s.choiceRow}>
          <button type="button" className={s.choice} onClick={() => onEdit(lesson)}>
            <span className={s.choiceIcon}>
              <i className="ti ti-pencil" />
            </span>
            <span className={s.choiceLabel}>Edit Lesson</span>
            <span className={s.choiceSub}>Open the builder</span>
          </button>

          <button
            type="button"
            className={`${s.choice} ${s.choicePrimary}`}
            onClick={() => onPresent(lesson)}
          >
            <span className={s.choiceIcon}>
              <i className="ti ti-presentation" />
            </span>
            <span className={s.choiceLabel}>Present</span>
            <span className={s.choiceSub}>Opens in a new window</span>
          </button>
        </div>

        <button
          type="button"
          className={s.modalDelete}
          onClick={() => onDelete(lesson)}
        >
          <i className="ti ti-trash" />
          Delete lesson
        </button>
      </div>
    </div>
  );
}
