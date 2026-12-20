"use client";
import React, { useState, useEffect, useMemo, use } from "react";
import LessonCard from "@app/components/DashboardComponents/LessonCard";
import LessonModal from "@app/components/DashboardComponents/lessonModal";
import { useLessonStore } from "@app/stores/useLessonStore";
import {
  loadLessons,
  addNewLesson,
  deleteLessonFromDB,
} from "@app/utils/lessonApi";
import { fraunces } from "@app/utils/fonts";
import s from "@app/components/DashboardComponents/Dashboard.module.css";

const NEW_LESSON_STAGES = [
  "Class Rules",
  "Effort and Attitude Score",
  "Warm-Up: Speaking",
];

const PageComponent = ({ params }) => {
  const [open, setOpen] = useState(false);
  const [lessons, setLessons] = useState([]);
  const [query, setQuery] = useState("");

  const resolvedParams = use(params);
  const userID = resolvedParams.userID;
  const setCurrentUserID = useLessonStore((st) => st.setCurrentUserID);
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
          <LessonCard
            key={lesson.id}
            deleteLesson={deleteLesson}
            lesson={lesson}
            userID={userID}
          />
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
    </div>
  );
};

const page = (props) => <PageComponent {...props} />;

export default page;
