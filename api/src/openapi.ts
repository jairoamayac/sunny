/** OpenAPI 3.1 description of the Sunny sandbox API (served at /openapi.json). */
const err = { $ref: "#/components/responses/Error" };
const body = (props: Record<string, unknown>, required: string[]) => ({
  required: true, content: { "application/json": { schema: { type: "object", required, properties: props } } },
});
export const OPENAPI = {
  openapi: "3.1.0",
  info: { title: "Sunny API", version: "1.0.0-sandbox", description: "Pay any local QR (PIX, VietQR, QR Ph…) with USDC on Stellar. Non-custodial: Sunny returns unsigned transactions; your user signs." },
  servers: [{ url: "https://sunny-api.jairoamayac.workers.dev", description: "Sandbox · Stellar testnet · Gaian sandbox" }],
  security: [{ bearer: [] }],
  components: {
    securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "sk_test_…" } },
    responses: { Error: { description: "Error", content: { "application/json": { schema: { type: "object", properties: { error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } } } } } } } } },
    schemas: {
      Quote: { type: "object", properties: { quoteId: { type: "string" }, expiresAt: { type: "string", format: "date-time" }, pay: { type: "object", properties: { amount: { type: "number" }, currency: { type: "string" }, to: { type: ["string", "null"] }, country: { type: "string" }, provider: { type: "string" } } }, cost: { type: "object", properties: { usdc: { type: "string" }, rate: { type: "string" }, feeUsd: { type: "number" } } } } },
      Payment: { type: "object", properties: { paymentId: { type: "string" }, status: { $ref: "#/components/schemas/Status" }, expiresAt: { type: "string" }, transaction: { type: "string", description: "Unsigned Stellar transaction, base64 XDR" }, memo: { type: "string" }, depositAddress: { type: "string" }, usdc: { type: "string" } } },
      Status: { type: "string", enum: ["pending", "awaiting_payment", "payment_received", "queued", "processing", "completed", "failed", "cancelled", "expired"] },
    },
  },
  paths: {
    "/v1/health": { get: { summary: "Health", security: [], responses: { 200: { description: "OK" } } } },
    "/v1/sandbox/keys": { post: { summary: "Create a sandbox key", security: [], requestBody: body({ name: { type: "string", maxLength: 60 } }, ["name"]), responses: { 201: { description: "Key (shown once)" }, 400: err } } },
    "/v1/rates": { get: { summary: "Live corridor rates", security: [], responses: { 200: { description: "Local currency per 1 USDC" } } } },
    "/v1/payers": { post: { summary: "Register a payer (idempotent)", requestBody: body({ address: { type: "string", pattern: "^G[A-Z2-7]{55}$" }, country: { type: "string" } }, ["address"]), responses: { 200: { description: "Payer and approved markets" }, 400: err, 401: err } } },
    "/v1/quotes": { post: { summary: "Quote a QR", requestBody: body({ address: { type: "string" }, qr: { type: "string" }, amount: { type: "number" }, country: { type: "string" } }, ["address", "qr"]), responses: { 200: { description: "Quote, valid 120 s", content: { "application/json": { schema: { $ref: "#/components/schemas/Quote" } } } }, 400: err, 401: err } } },
    "/v1/payments": { post: { summary: "Create a payment from a quote", requestBody: body({ quoteId: { type: "string" } }, ["quoteId"]), responses: { 201: { description: "Unsigned transaction to sign and submit", content: { "application/json": { schema: { $ref: "#/components/schemas/Payment" } } } }, 400: err, 401: err } } },
    "/v1/payments/{id}/confirm": { post: { summary: "Confirm with the Stellar tx hash", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], requestBody: body({ txHash: { type: "string" } }, ["txHash"]), responses: { 200: { description: "Verification: pending | verified | failed" }, 400: err, 401: err } } },
    "/v1/payments/{id}": { get: { summary: "Payment status", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "Status and whether it is final" }, 401: err } } },
  },
};
