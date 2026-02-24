import { computed, signal } from "@preact/signals";
import { AuthClient } from "../authClient";
import { parseFatturaElettronicaXml } from "../../domain/fatturapa/xmlParser";
import type {
  AuthUserProfile,
  CompanySummary,
  CounterpartyRecord,
  InvoiceDraft,
  InvoiceDraftStatus,
} from "../types";

export type SessionState = "booting" | "guest" | "authenticated";

const authClient = new AuthClient("");

export const sessionState = signal<SessionState>("booting");
export const profile = signal<AuthUserProfile | null>(null);
export const companies = signal<CompanySummary[]>([]);
export const counterparties = signal<CounterpartyRecord[]>([]);
export const drafts = signal<InvoiceDraft[]>([]);
export const apiToken = signal<string | null>(null);
export const logs = signal<string[]>([]);
export const pendingRequests = signal(0);
export const routeLoading = signal(false);

export const isBusy = computed(() => pendingRequests.value > 0 || routeLoading.value);
export const defaultCompany = computed(
  () => companies.value.find((company) => company.is_default) || null
);

export const statusOptions: InvoiceDraftStatus[] = [
  "draft",
  "validated",
  "ready-to-send",
  "sent",
];

export const pushLog = (message: string): void => {
  const line = `[${new Date().toISOString()}] ${message}`;
  logs.value = [line, ...logs.value].slice(0, 120);
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Errore non gestito";

const isUnauthorizedError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  return error.message.includes("(401") || error.message.includes("Unauthorized");
};

const runTracked = async <T,>(task: () => Promise<T>): Promise<T> => {
  pendingRequests.value += 1;
  try {
    return await task();
  } finally {
    pendingRequests.value = Math.max(0, pendingRequests.value - 1);
  }
};

const clearSessionData = (): void => {
  profile.value = null;
  companies.value = [];
  counterparties.value = [];
  drafts.value = [];
  apiToken.value = null;
};

export const fetchProfile = async (silent: boolean = false): Promise<AuthUserProfile | null> => {
  try {
    const data = await authClient.getProfile();
    profile.value = data;
    sessionState.value = "authenticated";
    return data;
  } catch (error) {
    if (isUnauthorizedError(error)) {
      clearSessionData();
      sessionState.value = "guest";
      if (!silent) {
        pushLog("Sessione non attiva: effettua il login.");
      }
      return null;
    }

    if (!silent) {
      pushLog(`Errore caricamento profilo: ${toErrorMessage(error)}`);
    }
    return null;
  }
};

export const fetchCompanies = async (silent: boolean = false): Promise<CompanySummary[]> => {
  try {
    const data = await authClient.listCompanies();
    companies.value = data;
    return data;
  } catch (error) {
    if (!silent) {
      pushLog(`Errore caricamento aziende: ${toErrorMessage(error)}`);
    }
    return [];
  }
};

export const fetchCounterparties = async (input?: {
  q?: string;
  role?: "supplier" | "customer";
  companyId?: string;
  limit?: number;
  silent?: boolean;
  writeToStore?: boolean;
}): Promise<CounterpartyRecord[]> => {
  const silent = input?.silent ?? false;
  const writeToStore = input?.writeToStore ?? true;

  try {
    const data = await authClient.listCounterparties({
      q: input?.q,
      role: input?.role,
      companyId: input?.companyId,
      limit: input?.limit,
    });
    if (writeToStore) {
      counterparties.value = data;
    }
    return data;
  } catch (error) {
    if (!silent) {
      pushLog(`Errore caricamento controparti: ${toErrorMessage(error)}`);
    }
    return [];
  }
};

export const fetchDrafts = async (silent: boolean = false): Promise<InvoiceDraft[]> => {
  try {
    const data = await authClient.listInvoiceDrafts(40);
    drafts.value = data;
    return data;
  } catch (error) {
    if (!silent) {
      pushLog(`Errore caricamento bozze: ${toErrorMessage(error)}`);
    }
    return [];
  }
};

export const fetchApiToken = async (silent: boolean = false): Promise<string | null> => {
  try {
    const data = await authClient.getApiToken();
    apiToken.value = data.api_token;
    return data.api_token;
  } catch (error) {
    if (!silent) {
      pushLog(`Errore lettura API token: ${toErrorMessage(error)}`);
    }
    return null;
  }
};

export const bootstrapSession = async (): Promise<void> => {
  await runTracked(async () => {
    const currentProfile = await fetchProfile(true);
    if (!currentProfile) {
      sessionState.value = "guest";
      return;
    }

    const backgroundTasks: Promise<unknown>[] = [
      fetchCompanies(true),
      fetchCounterparties({ silent: true, limit: 80 }),
      fetchDrafts(true),
    ];

    if (currentProfile.role === "admin") {
      backgroundTasks.push(fetchApiToken(true));
    } else {
      apiToken.value = null;
    }

    await Promise.all(backgroundTasks);
  });
};

export const handleLogin = async (username: string, password: string): Promise<boolean> => {
  try {
    await runTracked(async () => {
      await authClient.login(username, password);
      pushLog(`Login eseguito: ${username}`);
      await bootstrapSession();
    });
    return true;
  } catch (error) {
    pushLog(`Errore login: ${toErrorMessage(error)}`);
    return false;
  }
};

export const handleRegister = async (
  username: string,
  email: string,
  password: string
): Promise<boolean> => {
  try {
    await runTracked(async () => {
      await authClient.register({ username, email, password });
      pushLog(`Utente registrato: ${username}`);
    });
    return true;
  } catch (error) {
    pushLog(`Errore registrazione: ${toErrorMessage(error)}`);
    return false;
  }
};

export const handleLogout = async (): Promise<void> => {
  try {
    await runTracked(async () => {
      await authClient.logout();
    });
  } catch (error) {
    pushLog(`Errore logout: ${toErrorMessage(error)}`);
  } finally {
    clearSessionData();
    sessionState.value = "guest";
    pushLog("Logout completato");
  }
};


export const generateApiTokenAction = async (): Promise<boolean> => {
  if (profile.value?.role !== "admin") {
    pushLog("Solo un admin puo generare token API");
    return false;
  }

  try {
    await runTracked(async () => {
      const data = await authClient.generateApiToken();
      apiToken.value = data.api_token;
    });
    pushLog("Token API generato");
    return true;
  } catch (error) {
    pushLog(`Errore generazione API token: ${toErrorMessage(error)}`);
    return false;
  }
};

export const revokeApiTokenAction = async (): Promise<boolean> => {
  if (profile.value?.role !== "admin") {
    pushLog("Solo un admin puo revocare token API");
    return false;
  }

  try {
    await runTracked(async () => {
      await authClient.revokeApiToken();
      apiToken.value = null;
    });
    pushLog("Token API revocato");
    return true;
  } catch (error) {
    pushLog(`Errore revoca API token: ${toErrorMessage(error)}`);
    return false;
  }
};

export const createCompanyAction = async (name: string, vatCode: string): Promise<boolean> => {
  if (!name.trim()) {
    pushLog("Nome azienda obbligatorio");
    return false;
  }

  try {
    await runTracked(async () => {
      const created = await authClient.createCompany({
        name: name.trim(),
        vat_code: vatCode.trim() || undefined,
      });
      pushLog(`Azienda creata: ${created.name}`);
      await fetchCompanies(true);
      await fetchProfile(true);
    });
    return true;
  } catch (error) {
    pushLog(`Errore creazione azienda: ${toErrorMessage(error)}`);
    return false;
  }
};

export const setDefaultCompanyAction = async (companyId: string): Promise<boolean> => {
  try {
    await runTracked(async () => {
      await authClient.setDefaultCompany(companyId);
      await fetchCompanies(true);
      await fetchProfile(true);
    });
    pushLog("Azienda predefinita aggiornata");
    return true;
  } catch (error) {
    pushLog(`Errore aggiornamento azienda predefinita: ${toErrorMessage(error)}`);
    return false;
  }
};

export const createInvoiceDraftAction = async (
  payload: unknown,
  status: InvoiceDraftStatus
): Promise<boolean> => {
  try {
    await runTracked(async () => {
      const created = await authClient.createInvoiceDraft({ payload, status });
      pushLog(`Bozza creata: ${created.id} (${created.status})`);
      await fetchDrafts(true);
      await fetchCounterparties({ silent: true, limit: 80 });
    });
    return true;
  } catch (error) {
    pushLog(`Errore creazione bozza: ${toErrorMessage(error)}`);
    return false;
  }
};

export const updateInvoiceDraftAction = async (
  id: string,
  payload: unknown,
  status: InvoiceDraftStatus
): Promise<boolean> => {
  try {
    await runTracked(async () => {
      const updated = await authClient.updateInvoiceDraft({ id, payload, status });
      pushLog(`Bozza aggiornata: ${updated.id} (${updated.status})`);
      await fetchDrafts(true);
      await fetchCounterparties({ silent: true, limit: 80 });
    });
    return true;
  } catch (error) {
    pushLog(`Errore aggiornamento bozza ${id}: ${toErrorMessage(error)}`);
    return false;
  }
};

export const importInvoiceDraftFromXmlAction = async (
  xmlContent: string,
  status: InvoiceDraftStatus = "draft"
): Promise<boolean> => {
  try {
    const payload = parseFatturaElettronicaXml(xmlContent);
    return await createInvoiceDraftAction(payload, status);
  } catch (error) {
    pushLog(`Errore import XML fattura: ${toErrorMessage(error)}`);
    return false;
  }
};

export interface BulkXmlImportEntry {
  fileName: string;
  xmlContent: string;
}

export interface BulkXmlImportFailure {
  fileName: string;
  reason: string;
}

export interface BulkXmlImportResult {
  total: number;
  imported: number;
  failed: number;
  failures: BulkXmlImportFailure[];
}

export const importInvoiceDraftsFromXmlBatchAction = async (
  entries: BulkXmlImportEntry[],
  status: InvoiceDraftStatus = "draft"
): Promise<BulkXmlImportResult> => {
  if (entries.length === 0) {
    return {
      total: 0,
      imported: 0,
      failed: 0,
      failures: [],
    };
  }

  try {
    return await runTracked(async () => {
      let imported = 0;
      const failures: BulkXmlImportFailure[] = [];

      for (const entry of entries) {
        try {
          const payload = parseFatturaElettronicaXml(entry.xmlContent);
          await authClient.createInvoiceDraft({ payload, status });
          imported += 1;
        } catch (error) {
          const reason = toErrorMessage(error);
          failures.push({
            fileName: entry.fileName,
            reason,
          });
          pushLog(`Import XML fallito (${entry.fileName}): ${reason}`);
        }
      }

      await Promise.all([
        fetchDrafts(true),
        fetchCounterparties({ silent: true, limit: 80 }),
      ]);

      const failed = entries.length - imported;
      pushLog(`Import massivo completato: ${imported}/${entries.length} fatture importate`);

      return {
        total: entries.length,
        imported,
        failed,
        failures,
      };
    });
  } catch (error) {
    const reason = toErrorMessage(error);
    pushLog(`Errore import massivo XML: ${reason}`);
    return {
      total: entries.length,
      imported: 0,
      failed: entries.length,
      failures: entries.map((entry) => ({
        fileName: entry.fileName,
        reason,
      })),
    };
  }
};

export const deleteDraftAction = async (id: string): Promise<boolean> => {
  try {
    await runTracked(async () => {
      await authClient.deleteInvoiceDraft(id);
      await fetchDrafts(true);
    });
    pushLog(`Bozza eliminata: ${id}`);
    return true;
  } catch (error) {
    pushLog(`Errore eliminazione bozza ${id}: ${toErrorMessage(error)}`);
    return false;
  }
};

export const markDraftReadyToSendAction = async (id: string): Promise<boolean> => {
  try {
    await runTracked(async () => {
      await authClient.updateInvoiceDraft({
        id,
        status: "ready-to-send",
      });
      await fetchDrafts(true);
    });
    pushLog(`Bozza ${id} impostata su ready-to-send`);
    return true;
  } catch (error) {
    pushLog(`Errore update bozza ${id}: ${toErrorMessage(error)}`);
    return false;
  }
};

export const createSamplePayload = (): Record<string, unknown> => ({
  transmissionData: {
    transmissionCountryCode: "IT",
    transmissionVatCode: "01234567890",
    progressiveSend: "000000001",
    transmissionFormat: "FPR12",
    recipientCode: "0000000",
  },
  supplier: {
    vatCountryCode: "IT",
    vatCode: "01234567890",
    taxCode: "01234567890",
    companyName: "ACME SRL",
    fiscalRegime: "RF01",
    address: {
      street: "Via Roma",
      civicNumber: "10",
      zipCode: "20100",
      city: "Milano",
      province: "MI",
      countryCode: "IT",
    },
  },
  customer: {
    vatCountryCode: "IT",
    vatCode: "09876543210",
    taxCode: "09876543210",
    companyName: "Cliente SPA",
    address: {
      street: "Via Verdi",
      civicNumber: "5",
      zipCode: "00100",
      city: "Roma",
      province: "RM",
      countryCode: "IT",
    },
  },
  generalData: {
    documentType: "TD01",
    currency: "EUR",
    date: new Date().toISOString().slice(0, 10),
    number: `AUTO/${new Date().getUTCFullYear()}`,
    subject: "Consulenza contabile mensile",
    totalAmount: 122,
  },
  lineItems: [
    {
      lineNumber: 1,
      description: "Consulenza contabile mensile",
      quantity: 1,
      unitPrice: 100,
      totalPrice: 100,
      vatRate: 22,
    },
  ],
});
