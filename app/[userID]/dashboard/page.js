"use client";
import React, { useState, useEffect, useMemo, useRef, use } from "react";
import { useRouter } from "next/navigation";
import LessonCard from "@app/components/DashboardComponents/LessonCard";
import LessonModal from "@app/components/DashboardComponents/lessonModal";
import LessonActionsModal from "@app/components/DashboardComponents/LessonActionsModal";
import { useLessonStore } from "@app/stores/useLessonStore";
import {
  loadLessons,
  addNewLesson,
  deleteLessonFromDB,
  fetchLessonCover,
} from "@app/utils/lessonApi";
import { fraunces } from "@app/utils/fonts";
import s from "@app/components/DashboardComponents/Dashboard.module.css";

const NEW_LESSON_STAGES = [
  "Class Rules",
  "Effort and Attitude Score",
  "Warm-Up: Speaking",
];

const PageComponent = ({ params }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lessons, setLessons] = useState([]);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(null); // lesson whose actions modal is open
  const coverTried = useRef(new Set());

  const resolvedParams = use(params);
  const userID = resolvedParams.userID;
  const setCurrentUserID = useLessonStore((st) => st.setCurrentUserID);
  const setCurrentLessonID = useLessonStore((st) => st.setCurrentLessonID);
  const clearLessonContext = useLessonStore((st) => st.clearLessonContext);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  useEffect(() => {
    setCurrentUserID(userID);
    clearLessonContext();
  }, [userID]);

  useEffect(() => {
    async function fetchAllLessons() {
      try {
        const response = await loadLessons(userID, "getAllLessons");
        if (!response.ok) throw new Error("Network response was not ok");
        setLessons(await response.json());
      } catch (error) {
        console.log(error);
      }
    }
    fetchAllLessons();
  }, []);

  // Lazy cover backfill: any lesson with no coverImage gets one generated and
  // stored once. Resolves progressively, one at a time, so we stay gentle on
  // the Unsplash rate limit and cards fill in as they come back.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const lesson of lessons) {
        if (!lesson || lesson.coverImage || coverTried.current.has(lesson.id)) {
          continue;
        }
        coverTried.current.add(lesson.id);
        try {
          const { coverImage } = await fetchLessonCover(userID, lesson);
          if (cancelled) return;
          setLessons((prev) =>
            prev.map((l) => (l.id === lesson.id ? { ...l, coverImage } : l)),
          );
        } catch (error) {
          console.log("cover backfill failed for", lesson.id, error);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessons, userID]);

  const addLesson = async (title) => {
    handleClose();
    try {
      const { id } = await addNewLesson(userID, title);
      setLessons((prev) => [
        ...prev,
        { id, title, stageOrder: NEW_LESSON_STAGES },
      ]);
    } catch (error) {
      console.error(error);
    }
  };

  function deleteLesson(lessonID) {
    if (!confirm("Are you sure you want to delete this lesson?")) return;
    setLessons((prev) => prev.filter((lesson) => lesson.id !== lessonID));
    (async () => {
      try {
        const response = await deleteLessonFromDB(userID, lessonID);
        if (!response.ok) throw new Error("Network response was not ok");
      } catch (error) {
        console.error(error);
      }
    })();
  }

  // Actions modal handlers
  const editLesson = (lesson) => {
    setChosen(null);
    setCurrentLessonID(lesson.id);
    router.push(`/${userID}/lesson/${lesson.id}`);
  };
  const presentLesson = (lesson) => {
    setChosen(null);
    window.open(`/${userID}/present/${lesson.id}`, "_blank", "noopener");
  };
  const deleteFromModal = (lesson) => {
    setChosen(null);
    deleteLesson(lesson.id);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter((lesson) => {
      const stages = Array.isArray(lesson.stageOrder)
        ? lesson.stageOrder.join(" ")
        : "";
      return `${lesson.title || ""} ${stages}`.toLowerCase().includes(q);
    });
  }, [lessons, query]);

  return (
    <div className={s.wrap}>
      <div className={s.head}>
        <div>
          <h1 className={`${s.headTitle} ${fraunces.className}`}>Your lessons</h1>
          <div className={s.sub}>
            {filtered.length} lesson{filtered.length === 1 ? "" : "s"}
          </div>
        </div>
        <div className={s.actions}>
          <label className={s.search}>
            <i className="ti ti-search" />
            <input
              className={s.searchInput}
              type="text"
              placeholder="Search lessons"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search lessons"
            />
          </label>
          <button type="button" className={s.newBtn} onClick={handleOpen}>
            <i className="ti ti-plus" />
            New lesson
          </button>
        </div>
      </div>

      <div className={s.grid}>
        {filtered.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} onChoose={setChosen} />
        ))}

        <button
          type="button"
          className={`${s.card} ${s.newCard}`}
          onClick={handleOpen}
        >
          <span className={s.newPlus}>
            <i className="ti ti-plus" />
          </span>
          <strong>New lesson</strong>
        </button>

        {filtered.length === 0 && lessons.length > 0 && (
          <div className={s.empty}>No lessons match &ldquo;{query}&rdquo;.</div>
        )}
      </div>

      <LessonModal handleClose={handleClose} open={open} addLesson={addLesson} />

      <LessonActionsModal
        lesson={chosen}
        open={!!chosen}
        onClose={() => setChosen(null)}
        onEdit={editLesson}
        onPresent={presentLesson}
        onDelete={deleteFromModal}
      />
    </div>
  );
};

const page = (props) => <PageComponent {...props} />;

export default page;
