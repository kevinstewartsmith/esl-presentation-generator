"use client";
import React from "react";
import { stageIdentity } from "@app/components/PresentationPrep/DragAndDropSkills/stageIdentity";
import s from "./Dashboard.module.css";

// The "chamber" of bundled learning motifs used when a lesson has no Unsplash
// cover. Inline SVGs — no external files, no licensing. Picked deterministically
// per lesson so a given lesson always shows the same one.
const MOTIFS = ["book", "board", "pencil", "globe", "chat", "bulb"];

function hashString(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Which skill colours the fallback tile (first match wins).
const SKILL_PRIORITY = [
  "Reading for Gist and Detail",
  "Listening for Gist and Detail",
  "Grammar: Running Dictation",
  "Vocabulary",
  "Speaking: Debate",
  "Speaking: Presentation",
  "Speaking: Role Play",
  "Speaking: Survey",
  "Writing: Essay",
];

function dominantIdentity(stageOrder = []) {
  for (const name of SKILL_PRIORITY) {
    if (stageOrder.includes(name)) return stageIdentity(name);
  }
  return stageOrder.length ? stageIdentity(stageOrder[0]) : stageIdentity("");
}

function Motif({ id }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  switch (id) {
    case "board":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="13" rx="1.5" />
          <path d="M7 9h8M7 12h5" />
          <path d="M9 17v3M15 17v3" />
        </svg>
      );
    case "pencil":
      return (
        <svg {...common}>
          <path d="M5 19l1-4L16 5l3 3L9 18l-4 1z" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c2.5 2 2.5 14 0 16M12 4c-2.5 2-2.5 14 0 16" />
        </svg>
      );
    case "chat":
      return (
        <svg {...common}>
          <path d="M4 5h16v10H9l-4 4V5z" />
          <path d="M8 9h8M8 12h5" />
        </svg>
      );
    case "bulb":
      return (
        <svg {...common}>
          <path d="M9 18h6M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.9 1 1 1.6h5c.1-.6.5-1.2 1-1.6A6 6 0 0 0 12 3z" />
        </svg>
      );
    case "book":
    default:
      return (
        <svg {...common}>
          <path d="M3 5c3-1.4 6-1.4 9 0 3-1.4 6-1.4 9 0v14c-3-1.4-6-1.4-9 0-3-1.4-6-1.4-9 0V5z" />
          <path d="M12 5v14" />
        </svg>
      );
  }
}

export default function LessonThumb({ lesson }) {
  const cover = lesson.coverImage;

  if (cover && cover.source === "unsplash" && cover.thumbUrl) {
    const credit = cover.photographer
      ? `Photo: ${cover.photographer} / Unsplash`
      : "Photo via Unsplash";
    return (
      <div className={s.thumb}>
        <img
          className={s.thumbImg}
          src={cover.thumbUrl}
          alt=""
          title={credit}
          loading="lazy"
        />
        <span className={s.thumbTint} aria-hidden="true" />
      </div>
    );
  }

  const id = dominantIdentity(
    Array.isArray(lesson.stageOrder) ? lesson.stageOrder : [],
  );
  const motif = MOTIFS[hashString(lesson.id || lesson.title || "") % MOTIFS.length];

  return (
    <div className={s.thumb} style={{ background: id.chipBg, color: id.icon }}>
      <Motif id={motif} />
    </div>
  );
}
