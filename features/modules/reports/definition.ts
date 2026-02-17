import type { FeatureDefinition } from "../../registry/types";

const definition: FeatureDefinition = {
  id: "reports",
  label: "Reportistica",
  area: "reporting",
  maturity: "planned",
  description:
    "Cruscotti per andamento fatturato, IVA, scadenzario e indicatori di cassa.",
  routes: ["/report/fatturato", "/report/iva", "/report/scadenze"],
  capabilities: [
    "Report periodici esportabili",
    "KPI contabili",
    "Filtri per cliente, centro di costo, periodo",
  ],
  dependsOn: ["accounting-ledger", "electronic-invoicing-it"],
};

export default definition;
