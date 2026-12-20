// audioStorage.js
// Shared audio-retrieval capability: get an audio blob by filename, checking
// the local IndexedDB cache first and falling back to the cloud bucket (then
// caching the downloaded blob locally so the next call is a fast local hit).
//
// This is its own single-purpose module — separate from audio SPLITTING and
// from the player COMPONENT — so both AudioSplittingUtil and SnippetPlayer can
// depend on it without depending on each other.

import { getFile, saveFile } from "@app/utils/indexedDBWrapper";

export async function getAudioBlob(fileName) {
  if (!fileName) {
    console.warn("getAudioBlob called with no fileName.");
    return null;
  }

  // 1. Local cache first — IndexedDB.
  try {
    const fileBlob = await getFile(fileName);
    if (fileBlob) {
      console.log(`File ${fileName} retrieved from IndexedDB.`);
      return fileBlob;
    }
  } catch (error) {
    // getFile throws on a missing key — fall through to the bucket.
  }

  // 2. Fall back to the bucket, then cache locally for next time.
  try {
    console.log(`File ${fileName} not in IndexedDB — fetching from bucket.`);
    const response = await fetch(
      `/api/audio?name=${encodeURIComponent(fileName)}`,
    );
    if (!response.ok) {
      throw new Error(`Bucket fetch failed for ${fileName}`);
    }
    const blob = await response.blob();
    await saveFile(fileName, blob);
    console.log(`File ${fileName} downloaded from bucket and cached.`);
    return blob;
  } catch (error) {
    console.error(`File ${fileName} not found in IndexedDB or bucket.`, error);
    return null;
  }
}

// Upload a locally-cut audio blob to the bucket so /api/audio can serve it BY
// NAME to any browser or window later (e.g. the standalone present window, or an
// older session whose IndexedDB cache was evicted). Best-effort: logs and
// resolves false on failure instead of throwing, so cutting clips never fails
// just because one upload didn't go through.
export async function uploadAudioBlobToBucket(fileName, blob) {
  if (!fileName || !(blob instanceof Blob) || blob.size === 0) return false;
  try {
    const form = new FormData();
    form.append("audio", blob, fileName);
    form.append("filePath", fileName);
    const res = await fetch(
      "/api/firestore/gc-audio-bucket/upload-to-audio-bucket",
      { method: "POST", body: form },
    );
    if (!res.ok) throw new Error(`Bucket upload failed (${res.status})`);
    return true;
  } catch (error) {
    console.error(`Bucket upload failed for ${fileName}:`, error);
    return false;
  }
}
