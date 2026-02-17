# Documentazione conteggio.it

## Indice

- `ARCHITETTURA.md`: struttura tecnica del progetto.
- `AUTH_AND_MIGRATIONS.md`: schema utenti/sessioni, runner migration e auth client.
- `FATTURAPA_XML_REFERENCE.md`: vincoli base per XML FatturaPA.
- `OPENAPI_SDI_INTEGRATION.md`: guida all'integrazione API SDI OpenAPI.
- `ROADMAP.md`: evoluzione prevista per MVP e release successive.

## Obiettivo

Progettare una piattaforma di contabilita con fatturazione elettronica italiana, mantenendo una struttura modulare simile a `email-builder`:

- registry centralizzato feature
- dominio separato per regole FatturaPA
- store dedicati a draft/config
- integration layer isolato per provider esterni (OpenAPI SDI)
