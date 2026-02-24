# Documentazione conteggio.it

## Indice

- `ARCHITETTURA.md`: struttura tecnica del progetto.
- `AUTH_AND_MIGRATIONS.md`: schema utenti/sessioni, runner migration e auth client.
- `FATTURAPA_XML_REFERENCE.md`: vincoli base per XML FatturaPA.
- `OPENAPI_SDI_INTEGRATION.md`: guida all'integrazione API SDI OpenAPI.
- `ROADMAP.md`: evoluzione prevista per MVP e release successive.

## Obiettivo

Progettare una piattaforma di contabilita con fatturazione elettronica italiana, on-premise e con UX semplice orientata a task operativi:

- setup tecnico gestito da utente `admin`
- utilizzo quotidiano da parte di utenti non tecnici
- login rapido e area privata
- elenco fatture con filtri, ricerca, import XML e import massivo
- apertura/modifica fattura direttamente nell'editor
- gestione anagrafiche clienti/fornitori
- evoluzione `guest mode` per consultazione/edit XML e preview fiscale

Mantenendo una struttura modulare:

- registry centralizzato feature
- dominio separato per regole FatturaPA
- store dedicati a draft/config
- integration layer isolato per provider esterni (OpenAPI SDI)
