# conteggio.it
Applicazione di contabilita con fatturazione elettronica italiana (FatturaPA), pensata per un flusso rapido anche per utenti non tecnici.

**Stack:** Bun, PostgreSQL

## Visione prodotto

Soluzione on-premise con doppio target:

- setup iniziale e configurazione a cura di un tecnico con ruolo `admin`
- utilizzo quotidiano da parte di utenti non tecnici (segreteria, imprenditori, staff operativo)

Direzione prodotto:

- UX semplice e task-oriented per le operazioni frequenti
- integrazione SDI tramite layer dedicato `integrations/openapi-sdi/` (multi-provider ready)
- modalita `guest` senza auth per consultazione/edit rapida XML e future simulazioni fiscali (roadmap)
- import massivo XML per migrazione veloce da altri gestionali compatibili

## Avvio rapido

Crea il file `.env` nella root del progetto:

```bash
cp .env.example .env
```

Configura le variabili:

```env
DATABASE_URL=postgres://postgres:password@localhost:5432/conteggio
PORT=3030
```


```bash
bun install
bun run migrate
bun run start
```

Struttura:
- route server su `server/index.ts`
- bundle frontend SPA da `client/index.html` (Preact + `@preact/signals` + `preact-iso`)
- espone web app e API con `app.listen()`

## Esperienza utente

- Login da `/auth` e accesso all'area privata.
- Dashboard con scorciatoie operative.
- Lista fatture su `/fatture` con ricerca, filtri stato e import XML FatturaPA.
- Import massivo XML nella lista fatture (selezione multipla file).
- Apertura/modifica fattura direttamente dall'elenco: `/fatture/:id`.
- Creazione nuova fattura da `/fatture/editor`.
- Anagrafiche clienti/fornitori su `/anagrafiche`.

## Ruoli applicativi

- `admin`: configurazione tecnica on-prem, gestione integrazioni/API token, setup iniziale.
- `user`: operativita giornaliera su fatture e anagrafiche.
- `guest` (roadmap): accesso anonimo con funzioni locali/assistite su XML.

## Test

```bash
bun test
```

## Auth e utenti

```bash
# crea utente
bun run user:create <username> [password] [email]

# reset password
bun run user:reset-password <username|email>
```

## API principali

- `POST /register`
- `POST /login`
- `POST /logout`
- `GET /api/profile`
- `PUT /api/profile`
- `GET /api/token`
- `POST /api/token/generate`
- `POST /api/token/revoke`
- `GET /api/companies`
- `POST /api/companies`
- `POST /api/companies/default`
- `GET /api/counterparties`
- `GET /api/invoices/drafts`
- `POST /api/invoices/drafts`
- `PUT /api/invoices/drafts`
- `DELETE /api/invoices/drafts?id=<draftId>`
- `GET /api/health`

## Route frontend SPA

- `/` dashboard gestionale
- `/auth` accesso/registrazione
- `/aziende` anagrafiche aziende
- `/anagrafiche` anagrafiche clienti/fornitori
- `/fatture` lista fatture con import XML
- `/fatture/editor` creazione nuova fattura
- `/fatture/:id` modifica fattura esistente in editor

## Struttura principale

```text
conteggio.it/
├── cli/                       # comandi utente/admin
├── components/                # shell e componenti UI
├── db/                        # client database (Bun SQL)
├── docs/                      # riferimenti tecnici e roadmap
├── domain/fatturapa/          # tipi, validazioni, builder XML
├── entities/                  # modelli User/Session
├── features/                  # moduli applicativi + registry
├── integrations/openapi-sdi/  # client API, mapper, webhook
├── migrations/                # SQL migrations
├── server/                    # middleware auth session/api-token
├── store/                     # stato applicativo
├── templates/                 # template fattura e XML esempio
└── tests/                     # test unitari
```

## Documentazione

- `docs/README.md`
- `docs/FATTURAPA_XML_REFERENCE.md`
- `docs/OPENAPI_SDI_INTEGRATION.md`
- `docs/ROADMAP.md`
