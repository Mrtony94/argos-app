import { describe, expect, it } from "vitest";
import { badgeColors, buttonColors, DISABLED_OPACITY, radius } from "./styleUtils.js";
import { contrastRatio, WCAG } from "../a11y/contrast.js";
import { darkColors, lightColors, type ColorScheme, type ColorTokens } from "../tokens.js";

const schemes: Array<[ColorScheme, ColorTokens]> = [
  ["light", lightColors],
  ["dark", darkColors],
];

describe("buttonColors", () => {
  it("accent usa el naranja con tinta encima", () => {
    const s = buttonColors("accent", lightColors, "light");
    expect(s.backgroundColor).toBe(lightColors.accent);
    expect(s.color).toBe(lightColors.onAccent);
  });

  it("ghost lleva borde de 1 pt", () => {
    expect(buttonColors("ghost", lightColors, "light").borderWidth).toBe(1);
  });

  it("todas las variantes de botón cumplen AA de texto en ambos esquemas", () => {
    for (const [scheme, c] of schemes) {
      for (const variant of ["accent", "dark", "ghost", "danger"] as const) {
        const s = buttonColors(variant, c, scheme);
        const ratio = contrastRatio(s.color, s.backgroundColor);
        expect(ratio, `${variant}/${scheme}`).toBeGreaterThanOrEqual(WCAG.AA_NORMAL);
      }
    }
  });
});

describe("badgeColors", () => {
  it("todas las variantes de badge cumplen AA de texto en ambos esquemas", () => {
    for (const [scheme, c] of schemes) {
      for (const variant of ["ok", "warn", "off", "hot", "danger"] as const) {
        const s = badgeColors(variant, c);
        const ratio = contrastRatio(s.color, s.backgroundColor);
        expect(ratio, `${variant}/${scheme}`).toBeGreaterThanOrEqual(WCAG.AA_NORMAL);
      }
    }
  });
});

describe("helpers", () => {
  it("radius devuelve el valor del token", () => {
    expect(radius("2xl")).toBe(16);
    expect(radius("pill")).toBe(999);
  });

  it("la opacidad de deshabilitado es < 1", () => {
    expect(DISABLED_OPACITY).toBeLessThan(1);
  });
});
