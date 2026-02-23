# Roadmap

## Fase 1 - Foundation (attuale)

- Scaffold modulare con Bun e PostgreSQL
- Dominio FatturaPA con builder XML base
- Layer integrazione OpenAPI SDI
- Test unitari iniziali

## Fase 2 - MVP operativo

- UI per compilazione anagrafiche e righe fattura
- Salvataggio bozza su database
- Invio a SDI tramite OpenAPI
- Dashboard stati SDI (accettata/scartata/consegnata)

## Fase 3 - Contabilita avanzata

- Piano dei conti completo
- Prima nota automatica da fatture
- Liquidazione IVA periodica
- Export per commercialista

## Fase 4 - Hardening

- Validazione XSD ufficiale in pipeline
- Audit log e firma eventi
- Multi-tenant e gestione permessi
- Secondo provider API per failover

## Fase 5 - Controllo gestione

- Report analitici su costi e ricavi
- Budget tracking e forecast
- KPI dashboard
- Export dati per controlleria