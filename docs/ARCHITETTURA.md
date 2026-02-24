# Architettura

## Struttura cartelle

- `domain/fatturapa/`: tipi, validazioni e serializer XML FatturaPA.
- `db/`: client SQL condiviso basato su Bun SQL.
- `entities/`: modelli applicativi persistiti (`User`, `Session`).
- `features/`: moduli funzionali e registry tipizzato.
- `store/`: stato applicativo (configurazione, bozze fatture, prima nota).
- `templates/`: template di fattura e XML di esempio.
- `integrations/openapi-sdi/`: client API SDI, mapper e webhook utilities.
- `migrations/`: migrazioni SQL incrementali.
- `client/`: client HTTP per autenticazione/sessione lato frontend.
- `server/`: middleware auth (`session` e `API-Token`).
- `tests/`: test unitari per blocchi core.
- `docs/`: documentazione funzionale e tecnica.

## Principi adottati

- Separazione netta tra modello interno e modello API provider.
- Validazioni locali prima dell'invio verso SDI.
- Registry-driven feature composition per facilitare l'espansione dei moduli.
- Compatibilità futura con multi-provider (OpenAPI oggi, altri domani).
- Struttura utenti/sessioni con cookie sessione + API token.

## Ruoli e UX

- `admin`: profilo tecnico per installazione on-prem, configurazioni e integrazioni.
- `user`: profilo operativo per compilazione, revisione e gestione fatture/anagrafiche.
- `guest` (roadmap): profilo anonimo per consultazione/edit rapida XML in modalita assistita.

Linee guida UX:

- schermate orientate ai task, non a concetti tecnici
- riduzione dei passaggi necessari per creare/modificare una fattura
- import XML singolo e massivo per onboarding/migrazione da altri sistemi

## Flusso operativo fatture

1. Creazione bozza da template (`templates`).
2. Validazione payload (`domain/fatturapa/validators.ts`).
3. Generazione XML (`domain/fatturapa/xmlBuilder.ts`).
4. Mapping per provider (`integrations/openapi-sdi/mapper.ts`).
5. Invio/monitoraggio (`integrations/openapi-sdi/client.ts`).
6. Gestione notifiche SDI via webhook (`integrations/openapi-sdi/webhooks.ts`).
