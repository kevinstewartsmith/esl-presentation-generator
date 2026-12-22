// ListeningForGistandDetailPresSection.js
// Level-2 presentation for the Listening for Gist & Detail stage.
// Walks the stage's own slideOrder (from useStageStore) and renders each
// activity's section IN THE TEACHER'S ARRANGED ORDER — the same pattern as the
// StageCard dispatcher, but for reveal.js slides instead of config cards.
//
// This is the clean, slideOrder-driven version (unlike reading, which is still
// hardcoded internally for now). Registered in PresSectionComponentMap under
// "Listening for Gist and Detail".

import { useStageStore } from "@app/stores/stageStore";
import { getRegisteredStagePresSection } from "@app/components/PresentationPrep/CreatePageComponents/StageForms/_shared/Setup/stageRegistry";
//import DecodeUnscramblePresSection from "./DecodeUnscramblePresSection-legacy";
import GistPresSection from "./GistPresSection";
import DetailPresSection from "./DetailPresSection";
import "@styles/reveal-hedonic.css";
import { SlideThemeProvider } from "@app/presentation/theme/SlideThemeProvider";
// was: import DecodeUnscramblePresSection from "./DecodeUnscramblePresSection";
import ScramblePresSection from "./ScramblePresSection";
import PeerCheckPresSection from "./PeerCheckPresSection"; // ← ADD this line (line 19)
import DetailAnswersPresSection from "./DetailAnswersPresSection";
import WarmupActivityPresSection from "./WarmupActivityPresSection";
import HotSeatPresSection from "./HotSeatPresSection";
import AssignExercisesPresSection from "./AssignExercisesPresSection";
// activity type -> the section that renders its slides

const SECTION_BY_TYPE = {
  scramble: ScramblePresSection,
  gist: GistPresSection,
  detail: DetailPresSection,
  peerCheck: PeerCheckPresSection,
  warmUp: WarmupActivityPresSection,
  leadIn: WarmupActivityPresSection,
  hotSeat: HotSeatPresSection,
  assignExercises: AssignExercisesPresSection,
};

const ListeningForGistandDetailPresSection = () => {
  const slideOrder = useStageStore((s) => s.slideOrder);

  const included = (slideOrder ?? []).filter((it) => it.included);

  return (
    <SlideThemeProvider>
      {included.map((item) => {
        const Section =
          getRegisteredStagePresSection(item.type) ?? SECTION_BY_TYPE[item.type];
        return Section ? <Section key={item.id} item={item} /> : null;
      })}
    </SlideThemeProvider>
  );
};

export default ListeningForGistandDetailPresSection;
