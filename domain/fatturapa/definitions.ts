import type { NaturaOperazione, RegimeFiscale } from "./types";

interface CodeOption<T extends string> {
  code: T;
  label: string;
}

export const REGIME_FISCALE_OPTIONS: readonly CodeOption<RegimeFiscale>[] = [
  { code: "RF01", label: "Ordinario" },
  { code: "RF02", label: "Contribuenti minimi (art. 1 c.96-117 L. 244/2007)" },
  { code: "RF04", label: "Agricoltura e attivita connesse / pesca" },
  { code: "RF05", label: "Vendita sali e tabacchi" },
  { code: "RF06", label: "Commercio fiammiferi" },
  { code: "RF07", label: "Editoria" },
  { code: "RF08", label: "Gestione servizi telefonia pubblica" },
  { code: "RF09", label: "Rivendita documenti trasporto pubblico e sosta" },
  { code: "RF10", label: "Intrattenimenti, giochi e altre attivita tariffa DPR 640/72" },
  { code: "RF11", label: "Agenzie viaggi e turismo" },
  { code: "RF12", label: "Agriturismo" },
  { code: "RF13", label: "Vendite a domicilio" },
  { code: "RF14", label: "Rivendita beni usati / arte / antiquariato / collezione" },
  { code: "RF15", label: "Agenzie vendite all'asta oggetti d'arte e simili" },
  { code: "RF16", label: "IVA per cassa P.A." },
  { code: "RF17", label: "IVA per cassa (art. 32-bis D.L. 83/2012)" },
  { code: "RF18", label: "Altro" },
  { code: "RF19", label: "Regime forfettario (art. 1 c.54-89 L. 190/2014)" },
] as const;

export const NATURA_OPTIONS: readonly CodeOption<NaturaOperazione>[] = [
  { code: "N1", label: "Escluse ex art. 15" },
  { code: "N2.1", label: "Non soggette ad IVA ex artt. da 7 a 7-septies" },
  { code: "N2.2", label: "Non soggette - altri casi" },
  { code: "N3.1", label: "Non imponibili - esportazioni" },
  { code: "N3.2", label: "Non imponibili - cessioni intra UE" },
  { code: "N3.3", label: "Non imponibili - cessioni verso San Marino" },
  { code: "N3.4", label: "Non imponibili - operazioni assimilate cessioni all'esportazione" },
  { code: "N3.5", label: "Non imponibili - a seguito dichiarazioni d'intento" },
  { code: "N3.6", label: "Non imponibili - altre operazioni senza imposta" },
  { code: "N4", label: "Esenti" },
  { code: "N5", label: "Regime del margine / IVA non esposta in fattura" },
  { code: "N6.1", label: "Inversione contabile - cessione rottami e materiali di recupero" },
  { code: "N6.2", label: "Inversione contabile - cessione oro e argento puro" },
  { code: "N6.3", label: "Inversione contabile - subappalto settore edile" },
  { code: "N6.4", label: "Inversione contabile - cessione fabbricati" },
  { code: "N6.5", label: "Inversione contabile - cessione telefoni cellulari" },
  { code: "N6.6", label: "Inversione contabile - cessione prodotti elettronici" },
  { code: "N6.7", label: "Inversione contabile - prestazioni comparto edile e settori connessi" },
  { code: "N6.8", label: "Inversione contabile - operazioni settore energetico" },
  { code: "N6.9", label: "Inversione contabile - altri casi" },
  { code: "N7", label: "IVA assolta in altro Stato UE (OSS/IOSS)" },
] as const;

export const IVA_RATE_OPTIONS: readonly number[] = [0, 4, 5, 10, 22] as const;
