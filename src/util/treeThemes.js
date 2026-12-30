/**
 * treeThemes.js
 * Simple layout settings for the family tree
 */

export const BORDER_STYLES = [
  { id: "clean", label: "Thin Line" },
  { id: "double", label: "Double Line" },
  { id: "dashed", label: "Dashed" },
  { id: "none", label: "None" },
];

export const BG_DETAILINGS = [
  { id: "none", label: "None" },
  { id: "dots", label: "Dots" },
  { id: "grid", label: "Grid" },
];

export const CANVAS_FRAMES = [
  { id: "none", label: "None" },
  { id: "ornate-gold", label: "Classic Frame" },
  { id: "heritage-filigree", label: "Simple Border" },
  { id: "art-deco", label: "Modern Frame" },
  { id: "mahogany-wood", label: "Wood Frame" },
];

export const DEFAULT_CUSTOMIZATION = {
  hasBox: true,
  boxOrientation: "vertical",
  cardStyle: "fade-box",
  boxRadius: 10,
  boxBorderStyle: "clean",
  photoSize: 60,
  photoRadius: 50,
  imageBorderStyle: "clean",
  nodeHGap: 18,
  nodeVGap: 48,
  mateGap: 20,
  bgDetailing: "none",
  canvasFrame: "none",
  bgAnimation: false,
};

const STORAGE_KEY = "bloodline_tree_custom_v6";

export function computeCardStyle(hasBox, boxOrientation) {
  if (!hasBox) return "classic";
  return boxOrientation === "horizontal" ? "side-box" : "fade-box";
}

export function loadSavedCustomization() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.hasBox === undefined) {
          parsed.hasBox = parsed.cardStyle && parsed.cardStyle !== "classic";
          parsed.boxOrientation = parsed.cardStyle === "side-box" ? "horizontal" : "vertical";
        }
        parsed.cardStyle = computeCardStyle(parsed.hasBox, parsed.boxOrientation);
        parsed.bgAnimation = false;
        return { ...DEFAULT_CUSTOMIZATION, ...parsed };
      }
    }
  } catch (e) {
    console.error("Error loading tree settings:", e);
  }
  return { ...DEFAULT_CUSTOMIZATION };
}

export function saveCustomizationToStorage(customization) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      customization.cardStyle = computeCardStyle(customization.hasBox, customization.boxOrientation);
      customization.bgAnimation = false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customization));
    }
  } catch (e) {
    console.error("Error saving tree settings:", e);
  }
}

export function generateTreeCssVars(customization) {
  const photoSize = Number(customization.photoSize) || 60;
  const photoRadius = customization.photoRadius !== undefined ? Number(customization.photoRadius) : 50;
  const boxRadius = customization.boxRadius !== undefined ? Number(customization.boxRadius) : 10;
  const nodeHGap = Number(customization.nodeHGap) || 18;
  const nodeVGap = Number(customization.nodeVGap) || 48;
  const mateGap = Number(customization.mateGap) || 20;
  const cardStyle = computeCardStyle(customization.hasBox, customization.boxOrientation);

  let cardWidth = `${photoSize + 40}px`;
  if (cardStyle === "side-box") {
    cardWidth = `${photoSize + 110}px`;
  } else if (cardStyle === "classic") {
    cardWidth = `${Math.max(photoSize + 24, 88)}px`;
  }

  const mateLineTop = `${photoSize / 2 + 10}px`;

  return {
    "--tree-photo-size": `${photoSize}px`,
    "--tree-photo-radius": `${photoRadius}%`,
    "--tree-box-radius": `${boxRadius}px`,
    "--tree-card-width": cardWidth,
    "--tree-node-h-gap": `${nodeHGap}px`,
    "--tree-node-v-gap": `${nodeVGap}px`,
    "--tree-mate-gap": `${mateGap}px`,
    "--tree-mate-line-top": mateLineTop,
    "--tree-connector-width": "2px",
    "--tree-connector-color": "var(--border-strong)",
    "--tree-connector-glow": "none",
    "--tree-card-bg": "var(--surface)",
    "--tree-text-color": "var(--text)",
    "--tree-text-shadow": "none",
    "--tree-accent-color": "var(--primary)",
  };
}
