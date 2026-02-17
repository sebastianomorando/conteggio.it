import { describe, expect, it } from "bun:test";
import { AuthClient } from "../client/authClient";

describe("AuthClient", () => {
  it("sends login payload and parses response", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/login");
      expect(init?.method).toBe("POST");
      expect(init?.credentials).toBe("include");

      const body = JSON.parse(String(init?.body));
      expect(body.username).toBe("admin");
      expect(body.password).toBe("secret");

      return new Response(JSON.stringify({ message: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.login("admin", "secret");

    expect(response.message).toBe("ok");
  });

  it("throws on unauthorized", async () => {
    const fetchMock = (async () =>
      new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        statusText: "Unauthorized",
        headers: { "Content-Type": "application/json" },
      })) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);

    expect(client.getProfile()).rejects.toThrow("Auth request failed");
  });

  it("creates company through api route", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/api/companies");
      expect(init?.method).toBe("POST");

      const body = JSON.parse(String(init?.body));
      expect(body.name).toBe("ACME SRL");
      expect(body.vat_code).toBe("01234567890");

      return new Response(JSON.stringify({ id: "company-1", name: "ACME SRL" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.createCompany({
      name: "ACME SRL",
      vat_code: "01234567890",
    });

    expect(response.id).toBe("company-1");
    expect(response.name).toBe("ACME SRL");
  });

  it("registers a new user", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/register");
      expect(init?.method).toBe("POST");

      const body = JSON.parse(String(init?.body));
      expect(body.username).toBe("mario");
      expect(body.email).toBe("mario@example.com");
      expect(body.password).toBe("secret123");

      return new Response(
        JSON.stringify({
          id: "user-1",
          username: "mario",
          email: "mario@example.com",
          message: "Utente registrato",
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }
      );
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.register({
      username: "mario",
      email: "mario@example.com",
      password: "secret123",
    });

    expect(response.id).toBe("user-1");
    expect(response.message).toBe("Utente registrato");
  });

  it("lists invoice drafts with bounded limit", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/api/invoices/drafts?limit=100");
      expect(init?.method).toBe("GET");

      return new Response(JSON.stringify([{ id: "draft-1", status: "draft" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.listInvoiceDrafts(500);

    expect(response[0]?.id).toBe("draft-1");
  });

  it("creates invoice draft through api route", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/api/invoices/drafts");
      expect(init?.method).toBe("POST");

      const body = JSON.parse(String(init?.body));
      expect(body.status).toBe("draft");
      expect(body.payload.generalData.number).toBe("24/2026");

      return new Response(
        JSON.stringify({
          id: "draft-2",
          status: "draft",
          payload: body.payload,
          validation_errors: [],
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }
      );
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.createInvoiceDraft({
      status: "draft",
      payload: {
        generalData: {
          number: "24/2026",
        },
      },
    });

    expect(response.id).toBe("draft-2");
    expect(response.status).toBe("draft");
  });

  it("lists counterparties using query params", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe(
        "https://example.local/api/counterparties?q=acme&role=supplier&limit=25"
      );
      expect(init?.method).toBe("GET");

      return new Response(JSON.stringify([{ id: "cp-1", name: "ACME SRL" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.listCounterparties({
      q: "acme",
      role: "supplier",
      limit: 25,
    });

    expect(response[0]?.id).toBe("cp-1");
  });

  it("updates invoice draft through api route", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/api/invoices/drafts");
      expect(init?.method).toBe("PUT");

      const body = JSON.parse(String(init?.body));
      expect(body.id).toBe("draft-2");
      expect(body.status).toBe("validated");

      return new Response(JSON.stringify({ id: "draft-2", status: "validated" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.updateInvoiceDraft({
      id: "draft-2",
      status: "validated",
    });

    expect(response.id).toBe("draft-2");
    expect(response.status).toBe("validated");
  });

  it("deletes invoice draft through api route", async () => {
    const fetchMock = (async (input: unknown, init?: RequestInit) => {
      expect(input).toBe("https://example.local/api/invoices/drafts?id=draft-2");
      expect(init?.method).toBe("DELETE");

      return new Response(JSON.stringify({ message: "Bozza eliminata", id: "draft-2" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = new AuthClient("https://example.local", fetchMock);
    const response = await client.deleteInvoiceDraft("draft-2");

    expect(response.id).toBe("draft-2");
    expect(response.message).toContain("eliminata");
  });
});
