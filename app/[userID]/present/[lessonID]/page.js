"use client";
// Standalone presentation window. Loads the lesson's stage order, hydrates every
// presentable stage's store up front (via the shared hydrators), then renders the
// reveal deck full-window. Opened in a new window by the dashboard's Present action.

import React, { useEffect, useRef, useState, use } from "react";
import dynamic from "next/dynamic";
import { useLessonStore } from "@app/stores/useLessonStore";
import { hydrateIncludedStages } from "@app/utils/hydrateStages";
import PresSectionComponentMap from "@app/utils/PresSectionComponentMap";

const PresentationDisplay = dynamic(
  () => import("@app/components/PresentationDisplay"),
  { ssr: false },
);

const PresentPageComponent = ({ params }) => {
  const resolvedParams = use(params);
  const { userID, lessonID } = resolvedParams;

  const setCurrentUserID = useLessonStore((s) => s.setCurrentUserID);
  const setCurrentLessonID = useLessonStore((s) => s.setCurrentLessonID);
  const showPresentation = useLessonStore((s) => s.showPresentation);
  const presentationIsShowing = useLessonStore((s) => s.presentationIsShowing);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [stages, setStages] = useState([]);
  const shownRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setCurrentUserID(userID);
    setCurrentLessonID(lessonID);

    (async () => {
      try {
        const res = await fetch(
          `/api/firestore/get-stage-order?userID=${userID}&lessonID=${lessonID}`,
        );
        const data = await res.json();
        const root = Array.isArray(data?.root) ? data.root : [];
        const presentable = root.filter((s) => PresSectionComponentMap[s]);
        await hydrateIncludedStages(userID, lessonID, presentable);
        if (cancelled) return;
        setStages(presentable);
        showPresentation(true);
        setReady(true);
      } catch (e) {
        if (cancelled) return;
        console.error("present: failed to load", e);
        setError("Couldn't load this lesson.");
        setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, lessonID]);

  // Once the deck is up, closing it (the X -> hidePresentation) closes the window.
  useEffect(() => {
    if (ready && stages.length) shownRef.current = true;
  }, [ready, stages]);
  useEffect(() => {
    if (shownRef.current && !presentationIsShowing) window.close();
  }, [presentationIsShowing]);

  if (!ready) return <div style={styles.center}>Preparing presentation…</div>;
  if (error) return <div style={styles.center}>{error}</div>;
  if (stages.length === 0) {
    return (
      <div style={styles.center}>
        This lesson has no presentable sections yet. Add a Reading, Listening,
        Vocabulary, Grammar, or Think-Pair-Share stage, then present.
      </div>
    );
  }
  return <PresentationDisplay includedStages={stages} />;
};

const styles = {
  center: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    fontFamily: "system-ui, sans-serif",
    color: "#6f6b63",
    fontSize: "15px",
    padding: "40px",
    textAlign: "center",
  },
};

const page = (props) => <PresentPageComponent {...props} />;
export default page;
