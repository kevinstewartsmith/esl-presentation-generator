// app/utils/hydrateStages.js
// Single source of truth for loading a stage's data from Firestore into its
// store(s). Each stage's Section component calls its hydrator on mount (edit
// pipeline), and the standalone /present route calls them up front so the deck
// has data without walking the builder.
//
// NOTE: Reading, Listening and Vocabulary share one useAudioTextStore (keyed by
// currentSectionId), so a single deck can only show one of those three at a
// time — the last one hydrated wins the shared store. Grammar and
// Think-Pair-Share use their own stores and are independent.

import {
  getCompleteReadingStageDataFromDB,
  getCompleteListeningStageDataFromDB,
  getCompleteVocabStageDataFromDB,
  getCompleteGrammarStageDataFromDB,
} from "@app/utils/GetStageData";
import {
  readingForGistandDetailStage,
  listeningForGistandDetailStage,
  vocabularyStage,
  thinkPairShareStage,
} from "@app/utils/SectionIDs";
import { buildReadingItemsFromStrings } from "@app/components/FinalPresentationSections/readingDetailModel";
import { useAudioTextStore } from "@app/stores/useAudioTextStore";
import { useReadingStore } from "@app/stores/useReadingStore";
import { useVocabStore } from "@app/stores/useVocabStore";
import { useGrammarStore } from "@app/stores/useGrammarStore";
import { useThinkPairShareStore } from "@app/stores/useThinkPairShareStore";

export async function hydrateReadingStage(userID, lessonID, audioStore = useAudioTextStore) {
  const audio = audioStore.getState();
  const reading = useReadingStore.getState();

  audio.resetAudioStore();
  reading.resetReadingStore();
  audio.setCurrentSectionId(readingForGistandDetailStage);

  const data = await getCompleteReadingStageDataFromDB(userID, lessonID);

  // Shared stage machinery
  audio.setHydratedSlideOrder(data?.slideOrder || []);
  audio.setHydratedStageActivities(data?.stageActivities || {});
  audio.setHydratedDetailConfig(data?.detailConfig || {});
  audio.setHydratedScrambleConfig(data?.scrambleConfig || {});
  audio.setHydratedGist(data?.gistOptions || [], data?.selectedGist || null);

  // Reading's own source
  reading.setHydratedTextbook(data?.textbook || null);
  reading.setHydratedQuestions(data?.questions || null);
  reading.setHydratedAnswers(data?.answers || null);
  if (Array.isArray(data?.readingItems) && data.readingItems.length) {
    reading.setHydratedReadingItems(data.readingItems);
  } else {
    const built = buildReadingItemsFromStrings({
      questions: data?.questions || null,
      answers: data?.answers || null,
    });
    if (built.length) reading.setReadingItems(built);
    else reading.setHydratedReadingItems([]);
  }
  reading.setHydratedInputTexts(data?.inputTexts || {});
  reading.setHydratedReadingVocab(data?.readingVocab || []);
  reading.setHydratedImagePaths(data?.imagePathsByCategory || {});
  reading.setHydratedDiscussions(data?.discussionForms || data?.discussions || {});
  reading.setHydratedIncluded(data?.included || {});
  reading.setHasAttemptedReadingHydration(true);
  return data;
}

export async function hydrateListeningStage(userID, lessonID, audioStore = useAudioTextStore) {
  const audio = audioStore.getState();

  audio.resetAudioStore();
  audio.setCurrentSectionId(listeningForGistandDetailStage);

  const data = await getCompleteListeningStageDataFromDB(userID, lessonID);

  audio.setHydratedS2tTranscript(data?.s2tTranscript || "");
  audio.setHydratedWordTimeArray(data?.wordTimeArray || []);
  audio.setHydratedAudioQuestions(data?.audioQuestions || []);
  audio.setHydratedAudioAnswers(data?.audioAnswers || []);
  audio.setHydratedOcrTranscript(data?.audioTranscript || "");
  audio.setHydratedComprehensionItems(data?.comprehensionItems || []);
  audio.setHydratedSlideOrder(data?.slideOrder || []);
  audio.setHydratedDetailConfig(data?.detailConfig || {});
  audio.setHydratedDetailRatings(data?.detailRatings || {});
  audio.setHydratedScrambleConfig(data?.scrambleConfig || {});
  audio.setHydratedStageActivities(data?.stageActivities || {});
  audio.setHydratedImagePaths(data?.imagePathsByCategory || {});
  audio.setHydratedGist(data?.gistOptions || [], data?.selectedGist || null);
  audio.setHydratedSelectedAudioFileName(data?.audioFileName || "");
  audio.setHasAttemptedAudioHydration(true);
  audio.setHydratedInputTexts(data?.inputTexts || {});
  return data;
}

export async function hydrateVocabStage(userID, lessonID, audioStore = useAudioTextStore) {
  const audio = audioStore.getState();
  const vocab = useVocabStore.getState();

  audio.resetAudioStore();
  vocab.resetVocabStore();
  audio.setCurrentSectionId(vocabularyStage);

  const data = await getCompleteVocabStageDataFromDB(userID, lessonID);

  // Shared stage machinery
  audio.setHydratedSlideOrder(data?.slideOrder || []);
  audio.setHydratedStageActivities(data?.stageActivities || {});
  audio.setHydratedDetailConfig(data?.detailConfig || {});
  audio.setHydratedScrambleConfig(data?.scrambleConfig || {});

  // Vocab's own source
  vocab.setHydratedVocabInputs(data?.vocabInputs || {});
  vocab.setHydratedImagePaths(data?.imagePathsByCategory || {});
  vocab.setHydratedScreenshotWords(data?.screenshotWords || []);
  vocab.setHydratedVocabQuestions(data?.vocabQuestions || "");
  vocab.setHydratedVocabAnswers(data?.vocabAnswers || "");
  return data;
}

export async function hydrateGrammarStage(userID, lessonID) {
  const grammar = useGrammarStore.getState();

  grammar.resetGrammarStore();

  const data = await getCompleteGrammarStageDataFromDB(userID, lessonID);

  grammar.setHydratedGrammarExercises(data?.grammarExercises || []);
  grammar.setHydratedAims(data?.aims || []);
  grammar.setHydratedDictationSentences(data?.dictationSentences || []);
  grammar.setHydratedInputTexts(data?.inputTexts || {});
  grammar.setHydratedImagePaths(data?.imagePathsByCategory || {});
  grammar.setHasAttemptedGrammarHydration(true);
  return data;
}

export async function hydrateThinkPairShareStage(userID, lessonID) {
  const tps = useThinkPairShareStore.getState();
  try {
    const res = await fetch(
      `/api/firestore/think-pair-share/get-think-pair-share?userID=${userID}&lessonID=${lessonID}&stageID=${encodeURIComponent(
        thinkPairShareStage,
      )}`,
    );
    const json = await res.json();
    tps.setHydratedThinkPhase(json?.ThinkPhase || []);
    return json;
  } catch (error) {
    console.error("hydrateThinkPairShareStage error:", error);
    tps.setHydratedThinkPhase([]);
    return null;
  }
}

const HYDRATORS = {
  [readingForGistandDetailStage]: hydrateReadingStage,
  [listeningForGistandDetailStage]: hydrateListeningStage,
  [vocabularyStage]: hydrateVocabStage,
  "Grammar: Running Dictation": hydrateGrammarStage,
  [thinkPairShareStage]: hydrateThinkPairShareStage,
};

// Hydrate every presentable stage in a lesson, in order. Runs sequentially; for
// the shared-store stages the last one in `stages` wins the audio store.
export async function hydrateIncludedStages(userID, lessonID, stages = []) {
  for (const stage of stages) {
    const fn = HYDRATORS[stage];
    if (!fn) continue;
    try {
      await fn(userID, lessonID);
    } catch (error) {
      console.error("hydrate failed for", stage, error);
    }
  }
}

// Presentation dispatcher: hydrate ONE presentable stage. For the shared-store
// skills (reading/listening/vocab) the audio machinery is written into the
// supplied per-section `instance`; grammar and think-pair-share use their own
// (already per-lesson) singleton stores, so the instance is ignored for them.
export async function hydratePresentableStage(stageName, userID, lessonID, instance) {
  switch (stageName) {
    case readingForGistandDetailStage:
      return hydrateReadingStage(userID, lessonID, instance);
    case listeningForGistandDetailStage:
      return hydrateListeningStage(userID, lessonID, instance);
    case vocabularyStage:
      return hydrateVocabStage(userID, lessonID, instance);
    case "Grammar: Running Dictation":
      return hydrateGrammarStage(userID, lessonID);
    case thinkPairShareStage:
      return hydrateThinkPairShareStage(userID, lessonID);
    default:
      return null;
  }
}
