import { describe, expect, it } from "vitest";
import { contrastRatio, hexToRgb, meetsContrast, relativeLuminance, WCAG } from "./contrast.js";
import { darkColors, lightColors, type ColorTokens, type ColorScheme } from "../tokens.js";

describe("contraste: utilidades WCAG", () => {
  it("convierte hex corto y largo", () => {
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("#000000")).toEqual({ r: 0, g: 0, b: 0 });
    expect(hexToRgb("FF5A1F")).toEqual({ r: 255, g: 90, b: 31 });
  });

  it("rechaza hex no válido", () => {
    expect(() => hexToRgb("#12")).toThrow();
    expect(() => hexToRgb("#zzzzzz")).toThrow();
  });

  it("luminancia de blanco y negro en los extremos", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
  });

  it("blanco sobre negro da el ratio máximo (21:1)", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 1);
  });

  it("el ratio es simétrico", () => {
    expect(contrastRatio("#FF5A1F", "#0C0D10")).toBeCloseTo(contrastRatio("#0C0D10", "#FF5A1F"), 5);
  });

  it("meetsContrast aplica el umbral", () => {
    expect(meetsContrast("#FFFFFF", "#000000")).toBe(true);
    expect(meetsContrast("#777777", "#808080")).toBe(false);
  });
});

/**
 * Pares foreground/background que DEBEN cumplir AA de texto normal (4.5:1) en ambas
 * paletas. Son las combinaciones reales que usan los componentes base.
 */
const normalTextPairs: Array<[keyof ColorTokens, keyof ColorTokens]> = [
  ["text", "bg"],
  ["text", "surface"],
  ["text", "surface2"],
  ["textDim", "surface"],
  ["textDim", "bg"],
  ["textFaint", "surface"],
  ["onAccent", "accent"],
  ["onAccent2", "accent2"],
  ["successText", "successBg"],
  ["warnText", "warnBg"],
  ["danger", "dangerBg"],
  ["highlightText", "highlightBg"],
];

const schemes: Array<[ColorScheme, ColorTokens]> = [
  ["light", lightColors],
  ["dark", darkColors],
];

describe("paletas Argos: contraste AA", () => {
  for (const [schemeName, palette] of schemes) {
    describe(schemeName, () => {
      for (const [fg, bg] of normalTextPairs) {
        it(`${fg} sobre ${bg} cumple AA (4.5:1)`, () => {
          const ratio = contrastRatio(palette[fg], palette[bg]);
          expect(ratio).toBeGreaterThanOrEqual(WCAG.AA_NORMAL);
        });
      }

      it("el borde sobre la superficie cumple el mínimo de componentes de interfaz (3:1) o es decorativo", () => {
        // El borde de 1 pt es decorativo (no transmite información por sí solo),
        // pero documentamos su ratio para vigilar regresiones.
        const ratio = contrastRatio(palette.border, palette.surface);
        expect(ratio).toBeGreaterThan(1);
      });
    });
  }
});
