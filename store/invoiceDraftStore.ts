import type { InvoiceDraft } from "./types";

export class InvoiceDraftStore {
  private readonly drafts = new Map<string, InvoiceDraft>();

  upsert(draft: InvoiceDraft): void {
    this.drafts.set(draft.id, draft);
  }

  getById(id: string): InvoiceDraft | null {
    return this.drafts.get(id) || null;
  }

  list(): InvoiceDraft[] {
    return Array.from(this.drafts.values()).sort((left, right) =>
      left.updatedAt.localeCompare(right.updatedAt)
    );
  }

  remove(id: string): boolean {
    return this.drafts.delete(id);
  }
}
