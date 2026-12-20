"use client";
// GrammarSection.js — the Grammar skill (Running Dictation) on the create page.
// Pages: [ Source (GrammarSource) -> Build (GrammarBuild) ]. Hydration (reset +
// load from the Grammar section doc) now lives in @app/utils/hydrateStages,
// shared with the standalone /present route.

import React, { useEffect } from "react";
import GrammarSource from "./GrammarSource";
import GrammarBuild from "./GrammarBuild";
import { hydrateGrammarStage } from "@app/utils/hydrateStages";
import { useLessonStore } from "@app/stores/useLessonStore";

const GrammarSection = ({ getSectionsLength, section }) => {
  const userID = useLessonStore((s) => s.currentUserID);
  const lessonID = useLessonStore((s) => s.currentLessonID);

  const sections = [
    <GrammarSource key="source" />,
    <GrammarBuild key="build" />,
  ];

  useEffect(() => {
    getSectionsLength(sections.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    hydrateGrammarStage(userID, lessonID);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, lessonID]);

  return <div>{sections[section]}</div>;
};

export default GrammarSection;
