/**
 * stories.js
 * Shared helpers, constants, HTML sanitizer, and localStorage draft manager
 * for the Bloodline Stories module.
 */

export const STORY_MOODS = [
  { id: "Memory", label: "Memory", icon: "icofont-star" },
  { id: "Childhood", label: "Childhood", icon: "icofont-ui-home" },
  { id: "Tradition", label: "Tradition", icon: "icofont-fire-alt" },
  { id: "Travel", label: "Travel", icon: "icofont-travelling" },
  { id: "Funny", label: "Funny", icon: "icofont-laughing" },
  { id: "Milestone", label: "Milestone", icon: "icofont-badge" },
];

export const STORY_PROMPTS = [
  { title: "A childhood festival memory", mood: "Childhood" },
  { title: "How our parents met", mood: "Memory" },
  { title: "A family trip we never forgot", mood: "Travel" },
  { title: "A tradition passed down to us", mood: "Tradition" },
  { title: "The funniest family moment", mood: "Funny" },
];

const ALLOWED_TAGS = new Set([
  "p", "br", "div", "span",
  "b", "strong", "i", "em", "u", "s", "strike",
  "h1", "h2", "h3", "h4",
  "blockquote", "ul", "ol", "li", "hr", "a",
]);

function isSafeUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return false;
  let normalized = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code > 32 && code !== 127) {
      normalized += raw[i];
    }
  }
  normalized = normalized.toLowerCase();
  return (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("mailto:")
  );
}

/**
 * Sanitizes rich-text HTML using the browser's DOMParser when available,
 * stripping scripts, styles, iframes, inline styles, and event handlers.
 */
export function sanitizeStoryHtml(input) {
  if (!input) return "";

  if (typeof DOMParser === "undefined") {
    return String(input)
      .replace(/<\s*(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/\son\w+="[^"]*"/gi, "");
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${String(input)}</div>`, "text/html");
  const root = doc.body.firstChild;
  if (!root) return "";

  const cleanNode = (node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 8) {
        // Comment
        node.removeChild(child);
        continue;
      }
      if (child.nodeType !== 1) continue;

      const tag = child.tagName.toLowerCase();
      if (
        tag === "script" ||
        tag === "style" ||
        tag === "iframe" ||
        tag === "object" ||
        tag === "embed" ||
        tag === "svg" ||
        tag === "math" ||
        tag === "form"
      ) {
        node.removeChild(child);
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        cleanNode(child);
        while (child.firstChild) {
          node.insertBefore(child.firstChild, child);
        }
        node.removeChild(child);
        continue;
      }

      // Remove all attributes except safe href on <a>
      const attrs = Array.from(child.attributes);
      const hrefVal = tag === "a" ? child.getAttribute("href") : "";
      for (const attr of attrs) {
        child.removeAttribute(attr.name);
      }
      if (tag === "a" && isSafeUrl(hrefVal)) {
        child.setAttribute("href", hrefVal.trim());
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener noreferrer");
      }

      cleanNode(child);
    }
  };

  cleanNode(root);
  return root.innerHTML.trim();
}

export function stripHtmlToText(html) {
  return String(html || "")
    .replace(/<\s*br\s*\/?\s*>/gi, " ")
    .replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(htmlOrText) {
  const text = stripHtmlToText(htmlOrText);
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function computeReadTime(htmlOrText) {
  const words = countWords(htmlOrText);
  return Math.max(1, Math.round(words / 200));
}

export function formatStoryDate(dateStr) {
  if (!dateStr) return "";
  const parts = String(dateStr).split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (parts.length === 3) {
    const y = parts[0];
    const m = months[parseInt(parts[1], 10) - 1] || "";
    const d = parseInt(parts[2], 10);
    if (d && m && y) return `${d} ${m} ${y}`;
  }
  if (parts.length === 2) {
    const y = parts[0];
    const m = months[parseInt(parts[1], 10) - 1] || "";
    if (m && y) return `${m} ${y}`;
  }
  return dateStr;
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return "";
  const ts = typeof timestamp === "number" ? timestamp : new Date(timestamp).getTime();
  if (!ts || isNaN(ts)) return "";
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 15) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "yesterday";
  if (diffDay < 30) return `${diffDay}d ago`;
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/* -------------------------------------------------------------------------- */
/* Local Draft Storage (per family surname)                                    */
/* -------------------------------------------------------------------------- */

function getDraftsKey(surname) {
  return `bloodline_story_drafts_${surname || "default"}`;
}

export function loadDraftMap(surname) {
  if (!surname) return {};
  try {
    if (typeof window === "undefined" || !window.localStorage) return {};
    const raw = localStorage.getItem(getDraftsKey(surname));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeDraftMap(surname, map) {
  if (!surname) return false;
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    const keys = Object.keys(map || {});
    if (keys.length === 0) {
      localStorage.removeItem(getDraftsKey(surname));
    } else {
      localStorage.setItem(getDraftsKey(surname), JSON.stringify(map));
    }
    return true;
  } catch (e) {
    return false;
  }
}

export function listNewDrafts(surname) {
  const map = loadDraftMap(surname);
  return Object.keys(map)
    .filter((k) => !k.startsWith("edit:"))
    .map((k) => map[k])
    .filter(Boolean)
    .sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
}

export function getDraft(surname, draftKey) {
  if (!draftKey) return null;
  const map = loadDraftMap(surname);
  return map[draftKey] || null;
}

export function saveDraft(surname, draftKey, data) {
  if (!surname || !draftKey) return false;
  const map = loadDraftMap(surname);
  map[draftKey] = {
    draftKey,
    story_id: data.story_id || null,
    title: data.title || "",
    content_html: data.content_html || "",
    story_date: data.story_date || "",
    author_id: data.author_id || "",
    author_name: data.author_name || "",
    tagged_members: Array.isArray(data.tagged_members) ? data.tagged_members : [],
    mood: data.mood || "Memory",
    updated_at: Date.now(),
  };
  return writeDraftMap(surname, map);
}

export function deleteDraft(surname, draftKey) {
  if (!surname || !draftKey) return;
  const map = loadDraftMap(surname);
  if (Object.prototype.hasOwnProperty.call(map, draftKey)) {
    delete map[draftKey];
    writeDraftMap(surname, map);
  }
}

export function createDraftId() {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getMoodMeta(moodId) {
  return STORY_MOODS.find((m) => m.id === moodId) || STORY_MOODS[0];
}
