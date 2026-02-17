import accounting from "../modules/accounting/definition";
import electronicInvoicing from "../modules/electronic-invoicing/definition";
import masterData from "../modules/master-data/definition";
import reports from "../modules/reports/definition";
import type { FeatureDefinition } from "./types";

const compareFeatureDefinitions = (
  left: FeatureDefinition,
  right: FeatureDefinition
): number => {
  const byArea = left.area.localeCompare(right.area, "it", {
    sensitivity: "base",
  });

  if (byArea !== 0) {
    return byArea;
  }

  return left.label.localeCompare(right.label, "it", {
    sensitivity: "base",
  });
};

const featureDefinitions = [masterData, accounting, electronicInvoicing, reports].sort(
  compareFeatureDefinitions
);

const featureDefinitionMap = new Map<string, FeatureDefinition>(
  featureDefinitions.map((definition) => [definition.id, definition])
);

export const listFeatureDefinitions = (): FeatureDefinition[] => [
  ...featureDefinitions,
];

export const getFeatureDefinition = (id: string): FeatureDefinition | null =>
  featureDefinitionMap.get(id) || null;
