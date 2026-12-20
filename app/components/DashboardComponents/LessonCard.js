"use client";
import React from "react";
import { stageIdentity } from "@app/components/PresentationPrep/DragAndDropSkills/stageIdentity";
import { fraunces } from "@app/utils/fonts";
import LessonThumb from "./LessonThumb";
import s from "./Dashboard.module.css";

// Shorter chip labels for the full stage names.
const SHORT_LABEL = {
  "Listening for Gist and Detail": "Listening",
  "Reading for Gist and Detail": "Reading",
  "Grammar: Running Dictation": "Grammar",
  "Effort and Attitude Score": "Effort",
  "Warm-Up: Speaking": "Warm-up",
  "Warm-Up: Board Race": "Board race",
  "Think - Pair - Share": "Think-pair-share",
  "Advantages - Disadvantages": "Adv / Disadv",
  "Speaking: Debate": "Debate",
  "Speaking: Presentation": "Presentation",
  "Speaking: Role Play": "Role play",
  "Speaking: Survey": "Survey",
  "Writing: Essay": "Essay",
};
const shortLabel = (name) => SHORT_LABEL[name] ?? name;

export default function LessonCard({ lesson, onChoose }) {
  const stages = Array.isArray(lesson.stageOrder) ? lesson.stageOrder : [];

  const choose = () => onChoose(lesson);

  return (
    <article
      className={s.card}
      role="button"
      tabIndex={0}
      onClick={choose}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          choose();
        }
      }}
    >
      <LessonThumb lesson={lesson} />

      <div className={s.body}>
        <h2 className={`${s.cardTitle} ${fraunces.className}`}>
          {lesson.title || "Untitled lesson"}
        </h2>

        <div className={s.chips}>
          {stages.map((name) => {
            const id = stageIdentity(name);
            return (
              <span
                key={name}
                className={s.chip}
                style={{
                  background: id.chipBg,
                  color: id.icon,
                  border: `1px solid ${id.accent}55`,
                }}
              >
                <i className={`ti ${id.ti}`} />
                {shortLabel(name)}
              </span>
            );
          })}
        </div>

        <div className={s.foot}>
          <span className={s.st}>
            {stages.length} section{stages.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>
    </article>
  );
}
