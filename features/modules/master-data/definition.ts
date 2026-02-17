import type { FeatureDefinition } from "../../registry/types";

const definition: FeatureDefinition = {
  id: "master-data",
  label: "Anagrafiche",
  area: "master-data",
  maturity: "in-progress",
  description:
    "Gestione anagrafiche clienti, fornitori e configurazione fiscale aziendale.",
  routes: ["/anagrafiche/clienti", "/anagrafiche/fornitori", "/anagrafiche/azienda"],
  capabilities: [
    "Anagrafica azienda con regime fiscale",
    "Rubrica clienti/fornitori",
    "Validazione CF e P.IVA",
  ],
};

export default definition;
