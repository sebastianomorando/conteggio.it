# Integrazione OpenAPI SDI

Documento di lavoro aggiornato al **17 febbraio 2026**.

## Endpoints SDI mappati nello scaffold

- `POST /sdi/invoices/files`
- `POST /sdi/invoices/create-and-send`
- `GET /sdi/invoices/files/{id}`
- `POST /sdi/invoices/files/{id}/send`
- `GET /webhooks`

## Contratti implementati

- `OpenApiSdiCreateInvoiceInput`: request compatibile con campi anagrafici, documento e righe.
- `OpenApiSdiClient`: wrapper fetch con gestione errori HTTP.
- `mapFatturaPayloadToOpenApiSdi`: adapter dominio interno -> payload provider.
- `verifyWebhookSignature`: funzione per controllo firma HMAC lato callback.

## Fonti ufficiali consultate

- Console/documentazione SDI OpenAPI:
  `https://console.openapi.com/it/apis/sdi/documentation`
- Specifica OpenAPI (JSON):
  `https://console.openapi.com/specification/sdi.openapi.json`

## Scelte architetturali

- Nessun accoppiamento tra `domain/fatturapa` e HTTP client: il mapper isola i layer.
- Endpoint e payload sono centralizzati in `integrations/openapi-sdi` per sostituire provider senza toccare logica business.
- Gestione webhook separata dal client per facilitare deploy su runtime serverless/edge.
