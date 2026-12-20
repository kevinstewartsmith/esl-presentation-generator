"use client";
// VocabularySection.js — the Vocabulary SKILL on the generalized shell.
// Pages: [ Source → Arrange → Configure ]. Hydration (reset + load from the
// Vocabulary section doc) now lives in @app/utils/hydrateStages, shared with the
// standalone /present route.

import React, { useEffect } from "react";

import StageComposer from "@app/components/PresentationPrep/CreatePageComponents/StageForms/_shared/Setup/StageComposer";
import ConfigureStageDetails from "@app/components/PresentationPrep/CreatePageComponents/StageForms/_shared/Setup/ConfigureStageDetails";
import VocabSourcePage from "./VocabSourcePage";

import { hydrateVocabStage } from "@app/utils/hydrateStages";
import { useLessonStore } from "@app/stores/useLessonStore";

const VocabularySection = ({ getSectionsLength, section }) => {
  const userID = useLessonStore((s) => s.currentUserID);
  const lessonID = useLessonStore((s) => s.currentLessonID);

  const sections = [
    <VocabSourcePage key="source" />,
    <StageComposer key="arrange" />,
    <ConfigureStageDetails key="configure" />,
  ];

  useEffect(() => {
    getSectionsLength(sections.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    hydrateVocabStage(userID, lessonID);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, lessonID]);

  return <div>{sections[section]}</div>;
};

export default VocabularySection;
