// AssignExercisesPresSection.js
// Deck section for the "Assign exercises" activity. Three slides:
//   1. Instructions (task + rules bullets)
//   2. Partner check (editable A/B dialogue)
//   3. Answers (only if any were entered)
// Reads its config from the per-section stage store (useStageStore) under
// stageActivities[item.id].config, like the other slideOrder activities.

import { useStageStore } from "@app/stores/stageStore";
import { useSlideComponent } from "@app/presentation/theme/SlideThemeProvider";

const DEFAULT_DIALOGUE = [
  { speaker: "A", text: "What did you put for number ___?" },
  { speaker: "B", text: "I put..." },
];

export default function AssignExercisesPresSection({ item }) {
  const stageActivities = useStageStore((s) => s.stageActivities);
  const cfg = stageActivities?.[item?.id]?.config ?? {};

  const Instruction = useSlideComponent("scrambleInstruction");
  const PartnerCheck = useSlideComponent("partnerCheck");
  const AnswerList = useSlideComponent("answerList");
  if (!Instruction) return null;

  const ex = String(cfg.exercise ?? "").trim();
  const book = String(cfg.book ?? "").trim();
  const page = String(cfg.page ?? "").trim();

  const task = ["Complete Vocabulary Exercise" + (ex ? ` ${ex}` : "")];
  if (book) task.push(`in ${book}`);
  if (page) task.push(`p. ${page}`);

  const lines = [task.join(" ")];
  lines.push(cfg.talkMode === "silent" ? "No talking" : "Quiet talking only");
  if (cfg.answerInNotebook ?? true) lines.push("Answer in your notebook");
  const tl = Number(cfg.timeLimitMin);
  if (tl > 0) lines.push(`Time limit: ${tl} minute${tl === 1 ? "" : "s"}`);

  const dialogue =
    Array.isArray(cfg.dialogue) && cfg.dialogue.length
      ? cfg.dialogue
      : DEFAULT_DIALOGUE;
  const answers = (Array.isArray(cfg.answers) ? cfg.answers : [])
    .map((a) => String(a ?? "").trim())
    .filter(Boolean);

  return (
    <>
      <section className="slide-full">
        <Instruction
          title="Assign exercise"
          lines={lines}
          numbered={false}
          allPrimary
        />
      </section>

      {PartnerCheck && (
        <section className="slide-full">
          <PartnerCheck
            title="Partner Check"
            timeLimit="1 minute"
            dialogue={dialogue}
          />
        </section>
      )}

      {AnswerList && answers.length > 0 && (
        <section className="slide-full">
          <AnswerList
            title="Answers"
            items={answers.map((a) => ({ question: "", answer: a }))}
          />
        </section>
      )}
    </>
  );
}
