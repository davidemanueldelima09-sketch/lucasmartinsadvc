import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

/** Tokens de cor (#rrggbb) do primeiro bloco com o seletor. */
function tokens(selector: string) {
  const start = css.indexOf(selector);
  const block = css.slice(css.indexOf("{", start), css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each([["claro", ":root,"], ["escuro", ".dark {"]])("contraste dos textos no tema %s", (_, selector) => {
  const t = tokens(selector);
  const cases = ["foreground", "muted", "subtle"].flatMap((text) =>
    ["background", "surface", "surface-2", "surface-3", "sidebar"].map((bg) => [text, bg] as const));

  it.each(cases)("%s sobre %s tem pelo menos 4,5:1", (text, bg) => {
    expect(contrast(t[text], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
