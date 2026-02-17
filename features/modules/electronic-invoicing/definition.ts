import type { FeatureDefinition } from "../../registry/types";

const definition: FeatureDefinition = {
  id: "electronic-invoicing-it",
  label: "Fatturazione Elettronica",
  area: "electronic-invoicing",
  maturity: "in-progress",
  description:
    "Emissione e monitoraggio fatture elettroniche XML FatturaPA verso SDI.",
  routes: ["/fatture/nuova", "/fatture/inviate", "/fatture/ricevute", "/fatture/sdi"],
  capabilities: [
    "Builder XML FatturaPA",
    "Validazioni sintattiche preliminari",
    "Tracking stati SDI",
  ],
  dependsOn: ["master-data"],
};

export default definition;
