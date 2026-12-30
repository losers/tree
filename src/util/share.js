import axios from "axios";
import ProdData from "@/data.js";

export const SHARE_TARGETS = [
  { value: "tree", label: "Family Tree", icon: "icofont-tree" },
  { value: "events", label: "Events", icon: "icofont-ui-calendar" },
  { value: "family_timeline", label: "Family Timeline", icon: "icofont-sand-clock" },
  { value: "relation", label: "Find Relation", icon: "icofont-search-2" },
  { value: "small_tree", label: "Small Tree", icon: "icofont-site-map" },
  { value: "quiz", label: "Family Quiz", icon: "icofont-brain" },
];

export const SHARE_TARGET_LABELS = {
  tree: "Family Tree",
  events: "Events",
  family_timeline: "Family Timeline",
  person_timeline: "Person Timeline",
  relation: "Relation",
  small_tree: "Small Tree",
  member: "Member Profile",
  quiz: "Quiz",
};

export function buildShareUrl(token) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://bloodline.losers.org.in";
  return `${origin}/app/s/${token}`;
}

export async function createShareLink(surname, { type, params = {}, label = "", expiresInDays = null } = {}) {
  const payload = { type, params, label };
  if (expiresInDays !== null && expiresInDays !== "" && expiresInDays !== undefined) {
    payload.expiresInDays = Number(expiresInDays);
  }
  const res = await axios.post(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}`, payload);
  const link = res.data && res.data.link;
  if (!link || !link.token) {
    throw new Error("Could not create share link");
  }
  return { ...link, url: buildShareUrl(link.token) };
}

export async function listShareLinks(surname) {
  const res = await axios.get(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}`);
  const links = (res.data && res.data.links) || [];
  return links.map((l) => ({ ...l, url: buildShareUrl(l.token) }));
}

export async function revokeShareLink(surname, linkId) {
  const res = await axios.delete(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}/${encodeURIComponent(linkId)}`);
  return res.data;
}

export async function redeemShareToken(token) {
  const res = await axios.post(`${ProdData.getHostURL()}/share/access/${encodeURIComponent(token)}`);
  return res.data;
}

export async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand("copy");
    return true;
  } finally {
    document.body.removeChild(ta);
  }
}
