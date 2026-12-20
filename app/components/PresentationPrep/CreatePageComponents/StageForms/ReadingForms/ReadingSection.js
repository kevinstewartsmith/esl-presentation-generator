"use client";
// ReadingSection.js
// The Reading SKILL on the GENERALIZED shell (sibling of VocabularySection).
// Pages: [ Source → Review → Arrange → Configure ]. Hydration (reset + load from
// the Reading section doc) now lives in @app/utils/hydrateStages so the builder
// and the standalone /present route share one source of truth.

import React, { useEffect } from "react";

import StageComposer from "@app/components/PresentationPrep/CreatePageComponents/StageForms/_shared/Setup/StageComposer";
import ConfigureStageDetails from "@app/components/PresentationPrep/CreatePageComponents/StageForms/_shared/Setup/ConfigureStageDetails";
import ReadingContent from "@app/components/PresentationPrep/ReadingContent";
import ReadingReview from "@app/components/PresentationPrep/CreatePageComponents/StageForms/ReadingForms/ReadingReview";

import { readingForGistandDetailStage } from "@app/utils/SectionIDs";
import { hydrateReadingStage } from "@app/utils/hydrateStages";
import { useLessonStore } from "@app/stores/useLessonStore";

const ReadingSection = ({ getSectionsLength, section }) => {
  const userID = useLessonStore((s) => s.currentUserID);
  const lessonID = useLessonStore((s) => s.currentLessonID);

  const sections = [
    <ReadingContent key="source" stageID={readingForGistandDetailStage} />,
    <ReadingReview key="review" />,
    <StageComposer key="arrange" />,
    <ConfigureStageDetails key="configure" />,
  ];

  useEffect(() => {
    getSectionsLength(sections.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    hydrateReadingStage(userID, lessonID);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, lessonID]);

  return <div>{sections[section]}</div>;
};

export default ReadingSection;
