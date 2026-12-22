// components/PresentationDisplay.js
"use client";
import { useEffect, useRef, useState } from "react";
import CancelIcon from "@mui/icons-material/Cancel";
import PresSectionComponentMap from "@app/utils/PresSectionComponentMap";
import { useLessonStore } from "@app/stores/useLessonStore";
import { createStageStore } from "@app/stores/useAudioTextStore";
import { StageStoreProvider } from "@app/stores/stageStore";
import { hydratePresentableStage } from "@app/utils/hydrateStages";
import "@styles/reveal-hedonic.css";
import "@styles/reveal-slide-host.css";

const isPresentable = (stage) =>
  stage && stage !== "Start Presentation" && !!PresSectionComponentMap[stage];

const PresentationDisplay = ({ includedStages }) => {
  const revealRef = useRef(null);
  const deckRef = useRef(null);
  const hidePresentation = useLessonStore((s) => s.hidePresentation);

  // One independent stage-store instance per presentable stage, so each skill
  // presents its OWN slideOrder/activities — no shared-store collision. null
  // until hydration finishes; reveal waits for it.
  const [stores, setStores] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const { currentUserID, currentLessonID } = useLessonStore.getState();
    const stages = (includedStages ?? []).filter(isPresentable);

    (async () => {
      const map = {};
      for (const stage of stages) {
        const instance = createStageStore();
        try {
          await hydratePresentableStage(
            stage,
            currentUserID,
            currentLessonID,
            instance,
          );
        } catch (e) {
          console.error("Presentation hydrate failed for", stage, e);
        }
        map[stage] = instance;
      }
      if (!cancelled) setStores(map);
    })();

    return () => {
      cancelled = true;
    };
  }, [includedStages]);

  // Init reveal only AFTER the per-section stores are hydrated, so every slide
  // exists before reveal indexes the deck.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!stores) return; // wait for hydration
    if (deckRef.current) return; // never init twice

    let cancelled = false;
    (async () => {
      const Reveal = (await import("reveal.js")).default;
      const Markdown = (
        await import("reveal.js/plugin/markdown/markdown.esm.js")
      ).default;
      if (cancelled) return;

      const deck = new Reveal(revealRef.current, {
        plugins: [Markdown],
        width: 1280,
        height: 720,
        margin: 0,
        center: false,
        minScale: 0.2,
        maxScale: 2.0,
      });
      await deck.initialize();
      deckRef.current = deck;
      deck.sync();
    })();

    return () => {
      cancelled = true;
      if (deckRef.current) {
        deckRef.current.destroy();
        deckRef.current = null;
      }
    };
  }, [stores]);

  // One resync after the deck exists (fragments rendered just after init).
  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    const t = setTimeout(() => {
      deck.sync();
      deck.layout();
      const { h, v } = deck.getIndices();
      deck.slide(h, v, -1);
    }, 0);
    return () => clearTimeout(t);
  }, [stores]);

  function renderStage(stage) {
    const Component = PresSectionComponentMap[stage];
    if (!Component) return <div key={stage}>Component not found</div>;
    const instance = stores?.[stage];
    return (
      <StageStoreProvider key={stage} value={instance}>
        <Component />
      </StageStoreProvider>
    );
  }

  return (
    <div
      className="reveal"
      ref={revealRef}
      style={{ width: "100vw", height: "100vh" }}
    >
      <button onClick={hidePresentation} className="presentation-cancel-button">
        <CancelIcon style={{ width: "100%", height: "100%" }} />
      </button>
      <div className="slides">
        {stores &&
          (includedStages ?? []).map((stage) =>
            stage === "Start Presentation" ? null : renderStage(stage),
          )}
      </div>
    </div>
  );
};

export default PresentationDisplay;
