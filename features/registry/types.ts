export type FeatureArea =
  | "master-data"
  | "accounting"
  | "electronic-invoicing"
  | "reporting"
  | "integrations";

export type FeatureMaturity = "planned" | "in-progress" | "ready";

export interface FeatureDefinition {
  id: string;
  label: string;
  area: FeatureArea;
  description: string;
  maturity: FeatureMaturity;
  routes: string[];
  capabilities: string[];
  dependsOn?: string[];
}
