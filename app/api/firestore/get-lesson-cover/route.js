// app/api/firestore/get-lesson-cover/route.js
// One-time lesson cover generator, called lazily from the dashboard to backfill
// any lesson missing a cover. Picks a visual keyword from the lesson's strongest
// skill (vocabulary > listening > reading > title), searches Unsplash, fires the
// required download trigger, and persists `coverImage` on the lesson doc so it is
// only ever generated once. The keyword model call is hard-capped — this is a
// cosmetic detail, not worth many tokens.
//
// Input:  { userID, lessonID, stageOrder?, title? }
// Output: { coverImage }

import { db } from "@app/utils/firebaseAdmin";
import { GoogleGenAI } from "@google/genai";
import { ensureGcpCredentials } from "@app/utils/gcpAuth";

const READING = "Reading for Gist and Detail";
const LISTENING = "Listening for Gist and Detail";

const sectionsCol = (userID, lessonID) =>
  db
    .collection("users")
    .doc(userID)
    .collection("lessons")
    .doc(lessonID)
    .collection("Sections");

async function readSection(userID, lessonID, stageID) {
  const snap = await sectionsCol(userID, lessonID).doc(stageID).get();
  return snap.exists ? snap.data() : null;
}

// Vocabulary lives under the Reading section's Vocabulary subcollection.
async function readVocabWords(userID, lessonID) {
  try {
    const ref = sectionsCol(userID, lessonID)
      .doc(READING)
      .collection("Vocabulary")
      .doc("vocabulary");
    const snap = await ref.get();
    const arr = snap.exists ? snap.data()?.vocabulary : null;
    if (!Array.isArray(arr)) return [];
    return arr
      .map((v) => (v && typeof v.word === "string" ? v.word.trim() : null))
      .filter(Boolean);
  } catch {
    return [];
  }
}

const clip = (s, n = 400) =>
  typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, n) : "";

// Smallest useful context from the highest-priority skill that has content.
async function buildContext(userID, lessonID, stageOrder, title) {
  const has = (name) => Array.isArray(stageOrder) && stageOrder.includes(name);

  const words = await readVocabWords(userID, lessonID);
  if (words.length) {
    return { source: "vocabulary", text: `Vocabulary words: ${words.slice(0, 20).join(", ")}` };
  }

  if (has(LISTENING)) {
    const sec = await readSection(userID, lessonID, LISTENING);
    const t = clip(sec?.transcript || sec?.audioTranscript || sec?.s2tTranscript);
    if (t) return { source: "listening", text: `Listening transcript: ${t}` };
  }

  if (has(READING)) {
    const sec = await readSection(userID, lessonID, READING);
    const gist = typeof sec?.selectedGist === "string" ? sec.selectedGist : "";
    const t = clip(gist || sec?.textbook);
    if (t) return { source: "reading", text: `Reading passage: ${t}` };
  }

  const cleanTitle = clip(title, 80);
  if (cleanTitle) return { source: "title", text: `Lesson title: ${cleanTitle}` };
  return null;
}

async function pickKeyword(context) {
  if (!context) return null;
  try {
    ensureGcpCredentials();
    const ai = new GoogleGenAI({
      vertexai: true,
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || "us-central1",
    });
    const model = process.env.GEMINI_MODEL;
    const prompt = `Give ONE concrete, photographable image-search keyword (1-2 words, lowercase, no punctuation) for the cover image of an ESL lesson, based on the content below. Prefer a vivid, specific object, place, or scene over an abstract idea. Reply with ONLY the keyword.\n\n${context.text}`;
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { maxOutputTokens: 12, temperature: 0.3 },
    });
    let kw = (response.text ?? "").replace(/[".`\n\r]/g, " ").trim().toLowerCase();
    kw = kw.split(/\s+/).filter(Boolean).slice(0, 2).join(" ");
    return kw || null;
  } catch (e) {
    console.error("pickKeyword error:", e);
    return null;
  }
}

async function searchUnsplash(keyword) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key || !keyword) return null;
  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
      keyword,
    )}&per_page=6&content_filter=high&orientation=squarish`;
    const res = await fetch(url, { headers: { Authorization: `Client-ID ${key}` } });
    if (!res.ok) return null;
    const data = await res.json();
    const hit = Array.isArray(data?.results) ? data.results[0] : null;
    if (!hit) return null;

    // Unsplash guideline: ping the download_location when a photo is used.
    if (hit.links?.download_location) {
      fetch(hit.links.download_location, {
        headers: { Authorization: `Client-ID ${key}` },
      }).catch(() => {});
    }

    return {
      thumbUrl: hit.urls?.small || hit.urls?.regular || null,
      photographer: hit.user?.name || null,
      photographerUrl: hit.user?.links?.html || null,
      downloadLocation: hit.links?.download_location || null,
    };
  } catch (e) {
    console.error("searchUnsplash error:", e);
    return null;
  }
}

export const POST = async (request) => {
  try {
    const { userID, lessonID, stageOrder, title } = await request.json();
    if (!userID || !lessonID) {
      return Response.json({ error: "Missing userID or lessonID" }, { status: 400 });
    }

    const context = await buildContext(userID, lessonID, stageOrder, title);
    const keyword = await pickKeyword(context);
    const photo = keyword ? await searchUnsplash(keyword) : null;

    const coverImage = photo
      ? {
          source: "unsplash",
          keyword,
          keywordSource: context?.source || null,
          ...photo,
          updatedAt: Date.now(),
        }
      : {
          source: "fallback",
          keyword: keyword || null,
          keywordSource: context?.source || null,
          updatedAt: Date.now(),
        };

    await db
      .collection("users")
      .doc(userID)
      .collection("lessons")
      .doc(lessonID)
      .set({ coverImage }, { merge: true });

    return Response.json({ coverImage }, { status: 200 });
  } catch (error) {
    console.error("get-lesson-cover error:", error);
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
};
