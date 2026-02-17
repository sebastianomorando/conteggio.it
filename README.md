# conteggio.it

Scaffold per applicazione di contabilita con fatturazione elettronica italiana (FatturaPA) e predisposizione integrazione OpenAPI SDI.

## Avvio rapido

```bash
bun install
bun run migrate
bun run start
```

L'avvio usa un bootstrap stile `bun-mail-sender`:
- carica route server da `server/index.ts`
- bundle frontend SPA da `client/index.html` (Preact + `@preact/signals` + `preact-iso`)
- espone web app e API con `app.listen()`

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
- `/fatture/editor` editor fattura WYSIWYG
- `/fatture/bozze` archivio bozze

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
