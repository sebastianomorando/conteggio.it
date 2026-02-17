import { describe, expect, it } from "bun:test";
import { getFeatureDefinition, listFeatureDefinitions } from "../features/registry/modules";

describe("feature registry", () => {
  it("returns the configured feature modules", () => {
    const definitions = listFeatureDefinitions();

    expect(definitions.length).toBe(4);
    expect(definitions.map((item) => item.id)).toContain("electronic-invoicing-it");
  });

  it("supports lookup by id", () => {
    const definition = getFeatureDefinition("master-data");

    expect(definition).not.toBeNull();
    expect(definition?.label).toBe("Anagrafiche");
  });
});
