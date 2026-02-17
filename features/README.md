# Features

Questa cartella replica il pattern registry-based di `email-builder`:

- `modules/*/definition.ts`: ogni modulo funzionale espone una definizione tipizzata.
- `registry/modules.ts`: aggregazione centralizzata, sorting e lookup.
- `registry/types.ts`: contratto comune per le feature applicative.

Il registry viene usato dall'app per comporre menu, routing e gestione dipendenze tra moduli.
