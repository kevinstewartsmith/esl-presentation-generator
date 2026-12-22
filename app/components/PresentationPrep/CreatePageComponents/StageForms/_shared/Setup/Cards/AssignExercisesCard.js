// AssignExercisesCard.js
// Configure card for the "Assign exercises" activity (book seatwork). Top-level
// card (uses CardShell). Config persists under stageActivities[item.id].config.
//
// PREFILL: exercise / book / page / answers are pulled from the lesson's
// vocabulary SOURCE (useVocabStore — vocabInputs + extracted vocabAnswers) that
// the teacher submitted in step 1, so they don't retype it. Fields stay
// editable (overrides), and "Pull from source" re-syncs if the source changes.
//
// config shape:
//   { exercise, book, page, talkMode: "quiet"|"silent", answerInNotebook,
//     timeLimitMin, dialogue: [{speaker,text}], answers: [string] }
//
// NOTE: optional exercise-image and answers-image previews are a planned
// follow-up (cross-context image serving, like the audio clips).

"use client";

import { useEffect, useMemo } from "react";
import { useAudioTextStore } from "@app/stores/useAudioTextStore";
import { useVocabStore } from "@app/stores/useVocabStore";
import CardShell from "./CardShell";

const DEFAULT_DIALOGUE = [
  { speaker: "A", text: "What did you put for number ___?" },
  { speaker: "B", text: "I put..." },
];

function safeParse(str) {
  if (!str || typeof str !== "string") return null;
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

// Extracted answers may be plain strings or objects ({number, answer/text}).
function toAnswerText(a) {
  if (a == null) return "";
  if (typeof a === "string") return a.trim();
  if (typeof a === "object") {
    const body = a.answer ?? a.text ?? a.value ?? "";
    const num = a.number ?? a.num ?? a.q ?? "";
    return [num !== "" ? `${num}.` : "", String(body)].join(" ").trim();
  }
  return String(a).trim();
}

function defaultConfig(source) {
  return {
    exercise: source?.exercise || "",
    book: source?.book || "",
    page: source?.page || "",
    talkMode: "quiet",
    answerInNotebook: true,
    timeLimitMin: 10,
    dialogue: DEFAULT_DIALOGUE.map((d) => ({ ...d })),
    answers: source?.answers?.length ? [...source.answers] : [],
  };
}

export default function AssignExercisesCard({ item, position }) {
  const stageActivities = useAudioTextStore((s) => s.stageActivities);
  const updateStageActivityConfig = useAudioTextStore(
    (s) => s.updateStageActivityConfig,
  );

  // The lesson's vocabulary source (submitted in step 1).
  const vocabInputs = useVocabStore((s) => s.vocabInputs) ?? {};
  const vocabAnswers = useVocabStore((s) => s.vocabAnswers) ?? "";

  const source = useMemo(() => {
    const parsed = safeParse(vocabAnswers);
    const raw = Array.isArray(parsed?.answers) ? parsed.answers : [];
    return {
      exercise: vocabInputs.exercise || "",
      book: vocabInputs.book || "",
      page: vocabInputs.page || "",
      answers: raw.map(toAnswerText).filter(Boolean),
    };
  }, [vocabInputs, vocabAnswers]);

  const cfg = stageActivities?.[item.id]?.config ?? {};
  const dialogue = Array.isArray(cfg.dialogue) ? cfg.dialogue : [];
  const answers = Array.isArray(cfg.answers) ? cfg.answers : [];

  // Seed once, prefilled from the source.
  useEffect(() => {
    if (!stageActivities?.[item.id]?.config) {
      updateStageActivityConfig(item.id, defaultConfig(source));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const set = (patch) => updateStageActivityConfig(item.id, patch);

  const hasSource =
    !!(source.exercise || source.book || source.page || source.answers.length);
  const pullFromSource = () =>
    set({
      exercise: source.exercise || cfg.exercise || "",
      book: source.book || cfg.book || "",
      page: source.page || cfg.page || "",
      answers: source.answers.length ? [...source.answers] : answers,
    });

  const setLine = (i, patch) =>
    set({ dialogue: dialogue.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const addLine = () =>
    set({
      dialogue: [
        ...dialogue,
        { speaker: dialogue.length % 2 === 0 ? "A" : "B", text: "" },
      ],
    });
  const removeLine = (i) => set({ dialogue: dialogue.filter((_, j) => j !== i) });

  const setAnswer = (i, val) =>
    set({ answers: answers.map((a, j) => (j === i ? val : a)) });
  const addAnswer = () => set({ answers: [...answers, ""] });
  const removeAnswer = (i) => set({ answers: answers.filter((_, j) => j !== i) });

  return (
    <CardShell
      position={position}
      label="Assign exercises"
      right={
        hasSource ? (
          <button style={styles.pull} onClick={pullFromSource} title="Refill from the vocabulary source">
            ↻ Pull from source
          </button>
        ) : null
      }
    >
      {hasSource ? (
        <div style={styles.srcNote}>
          Prefilled from your vocabulary source — edit anything below.
        </div>
      ) : (
        <div style={styles.srcNoteMuted}>
          Add a vocabulary source (step 1) and these will prefill automatically.
        </div>
      )}

      {/* THE TASK */}
      <div style={styles.sectionLabel}>The task</div>
      <div style={styles.taskGrid}>
        <Field label="Exercise #">
          <input
            style={styles.input}
            value={cfg.exercise ?? ""}
            onChange={(e) => set({ exercise: e.target.value })}
            placeholder="e.g. 3"
          />
        </Field>
        <Field label="Book">
          <input
            style={styles.input}
            value={cfg.book ?? ""}
            onChange={(e) => set({ book: e.target.value })}
            placeholder="e.g. Think 3"
          />
        </Field>
        <Field label="Page">
          <input
            style={styles.input}
            value={cfg.page ?? ""}
            onChange={(e) => set({ page: e.target.value })}
            placeholder="e.g. 42"
          />
        </Field>
      </div>

      {/* RULES */}
      <div style={{ ...styles.sectionLabel, marginTop: "18px" }}>Rules</div>
      <div style={styles.segRow}>
        <button
          style={{
            ...styles.seg,
            ...((cfg.talkMode ?? "quiet") === "quiet" ? styles.segOn : {}),
          }}
          onClick={() => set({ talkMode: "quiet" })}
        >
          Quiet talking
        </button>
        <button
          style={{
            ...styles.seg,
            ...(cfg.talkMode === "silent" ? styles.segOn : {}),
          }}
          onClick={() => set({ talkMode: "silent" })}
        >
          No talking
        </button>
      </div>
      <div style={styles.rowBetween}>
        <span style={styles.lbl}>Answer in notebook</span>
        <Toggle
          on={cfg.answerInNotebook ?? true}
          onToggle={() =>
            set({ answerInNotebook: !(cfg.answerInNotebook ?? true) })
          }
        />
      </div>
      <div style={styles.rowBetween}>
        <span style={styles.lbl}>
          Time limit <span style={styles.hint}>(0 = none)</span>
        </span>
        <span style={styles.minWrap}>
          <input
            type="number"
            min="0"
            max="60"
            style={styles.numInput}
            value={cfg.timeLimitMin ?? 0}
            onChange={(e) =>
              set({ timeLimitMin: parseInt(e.target.value, 10) || 0 })
            }
          />
          <span style={styles.minLbl}>min</span>
        </span>
      </div>

      {/* PEER CHECK DIALOGUE */}
      <div style={{ ...styles.sectionLabel, marginTop: "18px" }}>
        Peer-check dialogue
      </div>
      <div style={styles.dlist}>
        {dialogue.map((line, i) => (
          <div key={i} style={styles.drow}>
            <button
              style={styles.spk}
              onClick={() =>
                setLine(i, { speaker: line.speaker === "A" ? "B" : "A" })
              }
              title="Toggle speaker"
            >
              {line.speaker ?? "A"}
            </button>
            <input
              style={styles.input}
              value={line.text ?? ""}
              onChange={(e) => setLine(i, { text: e.target.value })}
              placeholder="Use ___ for a blank the students fill in"
            />
            <button
              style={styles.mini}
              onClick={() => removeLine(i)}
              disabled={dialogue.length <= 1}
              title="Remove line"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button style={styles.add} onClick={addLine}>
        + Add line
      </button>

      {/* ANSWERS */}
      <div style={{ ...styles.sectionLabel, marginTop: "18px" }}>
        Answers <span style={styles.hint}>(shown on the final slide)</span>
      </div>
      <div style={styles.dlist}>
        {answers.map((a, i) => (
          <div key={i} style={styles.drow}>
            <span style={styles.ansNum}>{i + 1}</span>
            <input
              style={styles.input}
              value={a}
              onChange={(e) => setAnswer(i, e.target.value)}
              placeholder="Type or paste the answer"
            />
            <button
              style={styles.mini}
              onClick={() => removeAnswer(i)}
              title="Remove"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button style={styles.add} onClick={addAnswer}>
        + Add answer
      </button>

      <div style={styles.todo}>
        Image previews (the exercise and an answer key) are coming next.
      </div>
    </CardShell>
  );
}

function Field({ label, children }) {
  return (
    <label style={styles.field}>
      <span style={styles.fieldLbl}>{label}</span>
      {children}
    </label>
  );
}

function Toggle({ on, onToggle }) {
  return (
    <button
      style={{ ...styles.toggle, ...(on ? styles.toggleOn : {}) }}
      onClick={onToggle}
      aria-pressed={on}
    >
      <span style={{ ...styles.knob, ...(on ? styles.knobOn : {}) }} />
    </button>
  );
}

const styles = {
  pull: {
    font: "inherit",
    fontSize: "12.5px",
    fontWeight: 600,
    color: "#0f6e56",
    background: "#e6f0ee",
    border: "1px solid #2f7d76",
    borderRadius: "8px",
    padding: "5px 10px",
    cursor: "pointer",
  },
  srcNote: {
    fontSize: "12.5px",
    color: "#0f6e56",
    background: "#e6f0ee",
    border: "1px solid #bfe0d8",
    borderRadius: "8px",
    padding: "8px 11px",
    marginBottom: "14px",
  },
  srcNoteMuted: {
    fontSize: "12.5px",
    color: "#8a857c",
    background: "#faf9f6",
    border: "1px solid #e6e3db",
    borderRadius: "8px",
    padding: "8px 11px",
    marginBottom: "14px",
  },
  sectionLabel: {
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.07em",
    textTransform: "uppercase",
    color: "#8a857c",
    marginBottom: "8px",
  },
  hint: {
    fontWeight: 400,
    textTransform: "none",
    color: "#b8b3a8",
    letterSpacing: 0,
  },
  taskGrid: { display: "flex", gap: "10px", flexWrap: "wrap" },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    flex: "1 1 120px",
  },
  fieldLbl: { fontSize: "12px", fontWeight: 600, color: "#6f6b63" },
  input: {
    font: "inherit",
    fontSize: "14px",
    color: "#1c1c1e",
    border: "1px solid #e6e3db",
    borderRadius: "8px",
    padding: "8px 11px",
    background: "#fff",
    width: "100%",
    boxSizing: "border-box",
  },
  segRow: { display: "flex", gap: "8px", marginBottom: "12px" },
  seg: {
    font: "inherit",
    fontSize: "13px",
    fontWeight: 600,
    color: "#6f6b63",
    border: "1px solid #e6e3db",
    background: "#fbfaf7",
    borderRadius: "9px",
    padding: "8px 14px",
    cursor: "pointer",
  },
  segOn: { background: "#e6f0ee", borderColor: "#2f7d76", color: "#0f6e56" },
  rowBetween: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    padding: "8px 0",
  },
  lbl: { fontSize: "14px", fontWeight: 600, color: "#1c1c1e" },
  minWrap: { display: "flex", alignItems: "center", gap: "7px" },
  numInput: {
    font: "inherit",
    fontSize: "14px",
    width: "64px",
    border: "1px solid #e6e3db",
    borderRadius: "8px",
    padding: "7px 9px",
    background: "#fff",
    textAlign: "right",
  },
  minLbl: { fontSize: "13px", color: "#6f6b63" },
  dlist: { display: "flex", flexDirection: "column", gap: "8px" },
  drow: { display: "flex", alignItems: "center", gap: "8px" },
  spk: {
    width: "30px",
    height: "30px",
    flex: "0 0 auto",
    borderRadius: "7px",
    border: "1px solid #e6e3db",
    background: "#fff",
    fontWeight: 700,
    color: "#2f7d76",
    cursor: "pointer",
    font: "inherit",
  },
  ansNum: {
    width: "24px",
    textAlign: "center",
    flex: "0 0 auto",
    fontWeight: 700,
    color: "#2f7d76",
    fontVariantNumeric: "tabular-nums",
  },
  mini: {
    width: "30px",
    height: "30px",
    flex: "0 0 auto",
    borderRadius: "7px",
    border: "1px solid #e6e3db",
    background: "#fff",
    color: "#6f6b63",
    fontSize: "15px",
    cursor: "pointer",
  },
  add: {
    marginTop: "8px",
    border: "1px dashed #cfcabf",
    background: "transparent",
    color: "#6f6b63",
    borderRadius: "9px",
    padding: "8px 12px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    font: "inherit",
  },
  toggle: {
    width: "46px",
    height: "27px",
    borderRadius: "999px",
    background: "#d5d1c7",
    border: 0,
    position: "relative",
    cursor: "pointer",
    flex: "0 0 auto",
  },
  toggleOn: { background: "#2f7d76" },
  knob: {
    position: "absolute",
    top: "3px",
    left: "3px",
    width: "21px",
    height: "21px",
    borderRadius: "50%",
    background: "#fff",
    transition: "left .15s",
  },
  knobOn: { left: "22px" },
  todo: {
    marginTop: "16px",
    fontSize: "12px",
    fontStyle: "italic",
    color: "#b8b3a8",
    borderTop: "1px solid #f0eee8",
    paddingTop: "12px",
  },
};
