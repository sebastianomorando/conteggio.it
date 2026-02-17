# Riferimento XML FatturaPA (base)

Documento di lavoro aggiornato al **17 febbraio 2026**.

## Vincoli chiave confermati

- Root XML: `FatturaElettronica` con attributo `versione` valorizzato con `FPR12` o `FPA12`.
- Ordinamento nodi root: prima `FatturaElettronicaHeader`, poi `FatturaElettronicaBody`.
- `ProgressivoInvio`: campo alfanumerico con lunghezza massima 10 caratteri.
- `CodiceDestinatario`: 7 caratteri.
- Data documento: formato `YYYY-MM-DD`.

## Elementi minimi usati nello scaffold

- `DatiTrasmissione`
- `CedentePrestatore`
- `CessionarioCommittente`
- `DatiGeneraliDocumento`
- `DatiBeniServizi/DettaglioLinee`
- `DatiBeniServizi/DatiRiepilogo`

## Fonti ufficiali consultate

- Specifiche tecniche FatturaPA V1.3.1:
  `https://www.fatturapa.gov.it/export/documenti/fatturapa/v1.2.2/Specifiche_tecniche_del_formato_FatturaPA_V1.3.1.pdf`
- Tabella di controllo valori XML 1.2.3:
  `https://www.fatturapa.gov.it/export/documenti/fatturapa/v1.2.2/Tabella_Controllo_Valori_1.2.3.pdf`

## Nota pratica

Le codifiche (es. `TipoDocumento`, natura IVA, causali) possono evolvere. Prima della messa in produzione conviene introdurre un job di sync periodico delle tabelle ufficiali e validazione XSD automatica nel CI.
