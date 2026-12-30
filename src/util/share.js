import axios from "axios";
import ProdData from "@/data.js";

const tokenCache = {};

export function buildTargetPath(type, params = {}) {
  const qs = new URLSearchParams();
  let sub = "";

  switch (type) {
    case "tree":
      sub = "";
      break;
    case "events":
      sub = "events";
      if (params.filter) qs.set("filter", String(params.filter));
      break;
    case "family_timeline":
      sub = "timeline";
      if (params.category) qs.set("category", String(params.category));
      if (params.order) qs.set("order", String(params.order));
      break;
    case "person_timeline":
      sub = params.memberId ? `timeline/${encodeURIComponent(String(params.memberId))}` : "timeline";
      break;
    case "relation":
      sub = "relation-finder";
      if (params.p1) qs.set("p1", String(params.p1));
      if (params.p2) qs.set("p2", String(params.p2));
      if (params.lang) qs.set("lang", String(params.lang));
      break;
    case "small_tree":
      sub = "partial-tree";
      if (params.memberId) qs.set("member", String(params.memberId));
      break;
    case "member":
      sub = params.memberId ? encodeURIComponent(String(params.memberId)) : "";
      break;
    case "quiz":
      sub = "quiz";
      if (params.mode) qs.set("mode", String(params.mode));
      if (params.count) qs.set("count", String(params.count));
      break;
    case "stories":
      sub = "stories";
      break;
    case "story":
      sub = params.storyId ? `stories/${encodeURIComponent(String(params.storyId))}` : "stories";
      break;
    default:
      sub = "";
  }

  const queryStr = qs.toString();
  const base = sub ? `/${sub}` : "";
  return queryStr ? `${base}?${queryStr}` : base;
}

export function buildShareUrl(surname, token, { type = "tree", params = {} } = {}) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://bloodline.losers.org.in";
  const target = buildTargetPath(type, params);
  return `${origin}/app/s/${encodeURIComponent(surname)}/${encodeURIComponent(token)}${target}`;
}

export async function getShareToken(surname) {
  if (tokenCache[surname]) return tokenCache[surname];
  const res = await axios.get(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}/token`);
  const token = res.data && res.data.share_token;
  if (!token) throw new Error("Could not get share link");
  tokenCache[surname] = token;
  return token;
}

export async function getShareInfo(surname) {
  const res = await axios.get(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}/info`);
  const token = (res.data && res.data.share_token) || null;
  if (token) tokenCache[surname] = token;
  else delete tokenCache[surname];
  return token;
}

export async function resetShareToken(surname) {
  const res = await axios.post(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}/reset`);
  const token = res.data && res.data.share_token;
  if (!token) throw new Error("Could not reset share link");
  tokenCache[surname] = token;
  return token;
}

export async function revokeShareToken(surname) {
  await axios.delete(`${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}`);
  delete tokenCache[surname];
}

export async function redeemShareToken(surname, token) {
  const res = await axios.post(
    `${ProdData.getHostURL()}/share/${encodeURIComponent(surname)}/access/${encodeURIComponent(token)}`
  );
  if (res.data && res.data.success) {
    tokenCache[surname] = token;
  }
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
