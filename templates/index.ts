import { createFatturaOrdinariaTemplate } from "./fatturapa/ordinaria";

export const templateRegistry = {
  fatturaOrdinaria: createFatturaOrdinariaTemplate,
};

export type TemplateRegistryKey = keyof typeof templateRegistry;

export const createTemplate = (template: TemplateRegistryKey) =>
  templateRegistry[template]();
