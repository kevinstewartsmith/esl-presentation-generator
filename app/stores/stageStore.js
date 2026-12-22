"use client";
// stageStore.js
// Context-aware access to a stage's machinery store. Presentation provides a
// PER-SECTION instance here (via createStageStore), so Listening, Vocabulary and
// Reading can each present their own slideOrder/activities at the same time.
// When no provider is present — the entire builder, which edits one section at a
// time — reads fall back to the shared singleton, so the editing flow is
// unchanged.

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { useAudioTextStore } from "./useAudioTextStore";

export const StageStoreContext = createContext(null);
export const StageStoreProvider = StageStoreContext.Provider;

export function useStageStore(selector) {
  const store = useContext(StageStoreContext);
  return useStore(store ?? useAudioTextStore, selector);
}
