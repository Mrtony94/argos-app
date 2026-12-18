import { describe, expect, it } from "vitest";
import { ARGOS_CORE_BOOTSTRAP } from "./index.js";

describe("@argos/core bootstrap", () => {
  it("exporta el marcador de bootstrap", () => {
    expect(ARGOS_CORE_BOOTSTRAP).toBe(true);
  });
});
