import type { LedgerEntry } from "./types";

export class LedgerStore {
  private readonly entries = new Map<string, LedgerEntry>();

  add(entry: LedgerEntry): void {
    this.entries.set(entry.id, entry);
  }

  listByDateRange(from: string, to: string): LedgerEntry[] {
    return Array.from(this.entries.values())
      .filter((entry) => entry.date >= from && entry.date <= to)
      .sort((left, right) => left.date.localeCompare(right.date));
  }
}
