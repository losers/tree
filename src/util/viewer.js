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

export const RELATION_LANGS = [
  { id: "western", label: "English" },
  { id: "telugu", label: "Telugu" },
  { id: "hindi", label: "Hindi" },
  { id: "tamil", label: "Tamil" },
  { id: "kannada", label: "Kannada" },
];

const RELATION_LANG_KEY = "bloodline_relation_lang";

export function loadRelationLang() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = localStorage.getItem(RELATION_LANG_KEY);
      if (saved && RELATION_LANGS.some((l) => l.id === saved)) {
        return saved;
      }
    }
  } catch (e) {
    // ignore storage errors
  }
  return "western";
}

export function saveRelationLang(lang) {
  if (!RELATION_LANGS.some((l) => l.id === lang)) return;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(RELATION_LANG_KEY, lang);
    }
  } catch (e) {
    // ignore storage errors
  }
}

export function getRelationLangLabel(lang) {
  const found = RELATION_LANGS.find((l) => l.id === lang);
  return found ? found.label : "English";
}
