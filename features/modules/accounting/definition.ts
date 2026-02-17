import type { FeatureDefinition } from "../../registry/types";

const definition: FeatureDefinition = {
  id: "accounting-ledger",
  label: "Prima Nota e Contabilita",
  area: "accounting",
  maturity: "planned",
  description:
    "Registrazioni in prima nota, piano dei conti e scritture IVA agganciate a fatture attive/passive.",
  routes: ["/contabilita/prima-nota", "/contabilita/piano-dei-conti", "/contabilita/iva"],
  capabilities: [
    "Scritture contabili manuali e automatiche",
    "Scadenzario e riconciliazione",
    "Sezionali IVA",
  ],
  dependsOn: ["master-data"],
};

export default definition;
