# Roadmap

## Stato avanzamento (snapshot)

- ✅ **Fase 1 - Foundation**: completata (scaffold Bun/PostgreSQL, auth area privata, lista fatture con import XML singolo e massivo, dominio FatturaPA e integrazione OpenAPI SDI).
- 🔄 **Fase 2 - MVP operativo**: in corso.
  - ✅ profili applicativi disponibili (`admin`, `user`)
  - ✅ endpoint token API riservati al ruolo `admin`
  - 🔄 setup on-prem guidato per tecnico installatore (`admin`) (prima versione: pannello token API in area Profilo)
  - ⏳ UX semplificata end-user (ottimizzazioni ulteriori)
  - ⏳ migrazione assistita XML multipli con mapping/validazioni avanzate
- ⏳ **Fase 3 - Contabilita avanzata**: non avviata.
- ⏳ **Fase 4 - Hardening**: non avviata.
- ⏳ **Fase 5 - Controllo gestione**: non avviata.

## Fase 1 - Foundation (completata)

- Scaffold modulare con Bun e PostgreSQL
- Dominio FatturaPA con builder XML base
- Layer integrazione OpenAPI SDI
- Test unitari iniziali
- Autenticazione con area privata
- Lista fatture con import XML singolo e massivo

## Fase 2 - MVP operativo (attuale)

- Profili operativi distinti (`admin`, `user`)
- Setup on-prem guidato per tecnico installatore (`admin`)
- UX semplificata per utenti non tecnici (segreteria/imprenditore)
- Editor fattura centrato su velocita di compilazione
- Migrazione assistita da XML multipli con mapping/validazioni

## Fase 3 - Contabilita avanzata

- Piano dei conti completo
- Prima nota automatica da fatture
- Liquidazione IVA periodica
- Export per commercialista
- Preview tasse da pagare con simulazioni

## Fase 4 - Hardening

- Validazione XSD ufficiale in pipeline
- Audit log e firma eventi
- Multi-tenant e gestione permessi
- Secondo provider API per failover
- Funzioni guest in sandbox locale (consultazione/edit XML senza auth)

## Fase 5 - Controllo gestione

- Report analitici su costi e ricavi
- Budget tracking e forecast
- KPI dashboard
- Export dati per controllo di gestione
