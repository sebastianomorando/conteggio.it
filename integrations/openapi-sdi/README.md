# OpenAPI SDI Integration Layer

Questa cartella contiene l'astrazione per la futura integrazione con le API SDI di OpenAPI.

## Componenti

- `client.ts`: wrapper HTTP tipizzato per gli endpoint SDI.
- `mapper.ts`: mapping dal modello interno FatturaPA ai payload API OpenAPI.
- `webhooks.ts`: verifica firma e parsing eventi webhook.
- `types.ts`: contratti TypeScript per input/output.

## Endpoint predisposti

- `POST /sdi/invoices/files`
- `POST /sdi/invoices/create-and-send`
- `GET /sdi/invoices/files/{id}`
- `POST /sdi/invoices/files/{id}/send`
- `GET /webhooks`

## Variabili ambiente consigliate

- `OPENAPI_SDI_BASE_URL` (default `https://api.openapi.com`)
- `OPENAPI_SDI_API_KEY`
- `OPENAPI_SDI_WEBHOOK_SECRET`
