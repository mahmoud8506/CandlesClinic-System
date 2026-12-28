/**
 * The 13 themes, defined once. `shared/rules.json` names them (id + Arabic label +
 * dark flag); this file owns the colour tokens, and applying a theme writes them
 * onto <html> as CSS custom properties so the whole UI follows.
 */
import type { ClinicRules } from "../../core/src/rules";

export interface ThemeTokens {
  bg: string; surface: string; surface2: string; ink: string;
  muted: string; line: string; accent: string; accentDeep: string;
  /** Icon tiles keep the pastel pink of the approved mock-up whatever the accent is. */
  tileBg?: string; tileInk?: string;
}

export const THEME_TOKENS: Record<string, ThemeTokens> = {
  base:            { bg: "#FDF9FA", surface: "#FFFFFF", surface2: "#F7ECEF", ink: "#26111A", muted: "#6C515C", line: "#E9D6DC", accent: "#6B2145", accentDeep: "#4E1730", tileBg: "#FCE8F0", tileInk: "#6B2145" },
  "pink-gold":     { bg: "#FBF1F4", surface: "#FFFFFF", surface2: "#FBE9EF", ink: "#2B2028", muted: "#8B7079", line: "#F0DDE4", accent: "#B02A5B", accentDeep: "#8E2149" },
  mint:            { bg: "#F1F8F4", surface: "#FFFFFF", surface2: "#E7F4EE", ink: "#22302B", muted: "#6F857D", line: "#DCEBE3", accent: "#4E9C86", accentDeep: "#3C7A69" },
  mauve:           { bg: "#F7F2F9", surface: "#FFFFFF", surface2: "#EFE7F3", ink: "#2A2331", muted: "#7E7189", line: "#E6DCEC", accent: "#7C5C93", accentDeep: "#63476F" },
  "black-gold":    { bg: "#121212", surface: "#1B1B1B", surface2: "#232323", ink: "#F3ECDD", muted: "#A79E90", line: "#2E2E2E", accent: "#C9A227", accentDeep: "#9C7C1C" },
  midnight:        { bg: "#0E1726", surface: "#17243B", surface2: "#1E2E48", ink: "#EAF1FA", muted: "#8FA6C4", line: "#24354F", accent: "#7FA8DC", accentDeep: "#5B87BE" },
  "lavender-silver": { bg: "#F5F3FA", surface: "#FFFFFF", surface2: "#ECE9F6", ink: "#282435", muted: "#77728C", line: "#E3DFF0", accent: "#8A82AE", accentDeep: "#6E668F" },
  "turquoise-cream": { bg: "#FAF6EE", surface: "#FFFFFF", surface2: "#EAF4F2", ink: "#24302F", muted: "#6E807E", line: "#DDEBEA", accent: "#2E9C97", accentDeep: "#237C78" },
  "nude-beige":    { bg: "#F8F2EA", surface: "#FFFFFF", surface2: "#F1E6D9", ink: "#332A23", muted: "#8B7A6B", line: "#EADCCB", accent: "#C39A7B", accentDeep: "#A87F62" },
  "berry-cream":   { bg: "#FBF3F1", surface: "#FFFFFF", surface2: "#F6E3E1", ink: "#2C2022", muted: "#8B7275", line: "#F0DAD8", accent: "#8E2B3E", accentDeep: "#71212F" },
  olive:           { bg: "#F5F6EE", surface: "#FFFFFF", surface2: "#E9EDDC", ink: "#272B20", muted: "#737B62", line: "#DFE4CE", accent: "#6E7B3F", accentDeep: "#56612F" },
  "grey-blush":    { bg: "#F3F3F5", surface: "#FFFFFF", surface2: "#ECECEF", ink: "#2A2A2E", muted: "#77777F", line: "#E1E1E6", accent: "#C4798C", accentDeep: "#A85F72" },
  mono:            { bg: "#F7F7F7", surface: "#FFFFFF", surface2: "#EFEFEF", ink: "#111111", muted: "#6E6E6E", line: "#E2E2E2", accent: "#1F1F1F", accentDeep: "#000000" },
};

export function tokens(id: string): ThemeTokens {
  return THEME_TOKENS[id] ?? THEME_TOKENS.base;
}

export function applyTheme(id: string): void {
  const t = tokens(id);
  const root = document.documentElement;
  root.setAttribute("data-theme", id);
  root.style.setProperty("--bg", t.bg);
  root.style.setProperty("--surface", t.surface);
  root.style.setProperty("--surface-2", t.surface2);
  root.style.setProperty("--ink", t.ink);
  root.style.setProperty("--muted", t.muted);
  root.style.setProperty("--line", t.line);
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--accent-deep", t.accentDeep);
  root.style.setProperty("--tile-bg", t.tileBg ?? t.surface2);
  root.style.setProperty("--tile-ink", t.tileInk ?? t.accent);
}

export function themeList(rules: ClinicRules) {
  return rules.themes.map((t) => ({ ...t, tokens: tokens(t.id) }));
}
