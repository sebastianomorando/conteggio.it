import type { AppConfig } from "./types";

export const createDefaultAppConfig = (): AppConfig => ({
  locale: "it-IT",
  defaultCurrency: "EUR",
  openApiSdi: {
    baseUrl: "https://api.openapi.com",
  },
});

export const redactAppConfigSecrets = (config: AppConfig): AppConfig => ({
  ...config,
  openApiSdi: {
    ...config.openApiSdi,
    apiKey: config.openApiSdi.apiKey ? "***" : undefined,
    webhookSecret: config.openApiSdi.webhookSecret ? "***" : undefined,
  },
});
