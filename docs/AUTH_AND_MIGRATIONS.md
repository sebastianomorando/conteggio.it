# Auth, utenti e migrazioni

Questa parte replica il pattern usato in `bun-mail-sender`.

## Migrazioni

- `migrations/0000_setup.sql` crea:
  - `users`
  - `sessions`
  - `password_resets`
  - `migrations`
- `migrations/0001_companies.sql` aggiunge:
  - `companies`
  - `company_users`
  - `users.default_company_id`
- `migrations/0002_invoice_drafts.sql` aggiunge:
  - `invoice_drafts`
- `migrations/0003_counterparties.sql` aggiunge:
  - `counterparties`
- Runner: `migrate.ts`
- Comando: `bun run migrate`

## Entita auth

- `entities/User.ts`:
  - registrazione (`register`)
  - login (`login`) con creazione sessione
  - reset password (`requestPasswordReset`, `resetPassword`)
  - API token (`generateNewApiToken`, `revokeApiToken`)
- `entities/Session.ts`:
  - apertura sessione (`initNewSession`)
  - lookup da cookie (`getFromRequest`)
  - chiusura (`terminate`)

## Client HTTP

- `client/authClient.ts` offre helper fetch per:
  - `/login`
  - `/logout`
  - `/api/profile`
  - `/api/token`
  - `/api/token/generate`
  - `/api/token/revoke`
  - `/api/invoices/drafts`

## Middleware server

- `server/authMiddleware.ts`: richiede sessione valida.
- `server/apiTokenMiddleware.ts`: richiede header `API-Token` valido.

## Route server registrate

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
