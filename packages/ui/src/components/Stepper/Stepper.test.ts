import { describe, expect, it } from "vitest";
import { applyStep } from "./Stepper.types.js";

describe("applyStep", () => {
  it("suma y resta dentro del rango", () => {
    expect(applyStep(5, 1, 0, 10)).toBe(6);
    expect(applyStep(5, -2, 0, 10)).toBe(3);
  });
  it("acota al mínimo y al máximo", () => {
    expect(applyStep(0, -1, 0, 10)).toBe(0);
    expect(applyStep(10, 5, 0, 10)).toBe(10);
  });
});
