/**
 * viewer.js
 * Stores the optional "currently viewing person" strictly in localStorage,
 * scoped per family surname.
 */

export function getViewerStorageKey(surname) {
  const key = surname ? String(surname).trim() : "default";
  return `bloodline_viewer_${key}`;
}

export function loadViewerId(surname) {
  if (!surname) return null;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const value = localStorage.getItem(getViewerStorageKey(surname));
      return value ? String(value) : null;
    }
  } catch (e) {
    // ignore storage errors
  }
  return null;
}

export function saveViewerId(surname, memberId) {
  if (!surname) return;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const storageKey = getViewerStorageKey(surname);
      if (memberId !== null && memberId !== undefined && String(memberId) !== "") {
        localStorage.setItem(storageKey, String(memberId));
      } else {
        localStorage.removeItem(storageKey);
      }
    }
  } catch (e) {
    // ignore storage errors
  }
}
