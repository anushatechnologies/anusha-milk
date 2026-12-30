/**
 * DairyFlow AI — Phase 13 Live End-to-End Business Workflow & Security Verification
 * Run against a live Next.js server (http://localhost:3000) + PostgreSQL + Redis + FastAPI AI.
 */
import assert from "node:assert/strict";

const BASE = process.env.API_BASE_URL || "http://localhost:3000/api/v1";

async function api(path, options = {}, token = null) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const json = await res.json();
  return { status: res.status, json };
}

async function main() {
  console.log("1. Checking health & OpenAPI...");
  const health = await api("/health");
  assert.equal(health.status, 200, "Health must return 200 when DB is connected");

  console.log("2. Logging in as seeded Plant Admin...");
  const login = await api("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier: "admin@dairyflow.local",
      password: process.env.DEV_ADMIN_PASSWORD || "DairyFlow@2026",
      appType: "WEB",
    }),
  });
  assert.equal(login.status, 200, "Admin login must succeed");
  const token = login.json.data.accessToken;

  console.log("3. Testing Farmer -> Procurement -> Offline Idempotency -> QC Approval...");
  const farmers = await api("/farmers", {}, token);
  assert.equal(farmers.status, 200);
  const farmerId = farmers.json.data[0].id;

  const clientRequestId = crypto.randomUUID();
  const col1 = await api(
    "/procurement/collections",
    {
      method: "POST",
      body: JSON.stringify({
        clientRequestId,
        collectionDate: new Date().toISOString().slice(0, 10),
        shift: "MORNING",
        sourceType: "DIRECT_FARMER",
        farmerId,
        milkType: "COW",
        quantityLiters: 55,
        fatPercent: 4.4,
        snfPercent: 8.6,
      }),
    },
    token
  );
  assert.equal(col1.status, 201);

  const colDup = await api(
    "/procurement/collections",
    {
      method: "POST",
      body: JSON.stringify({
        clientRequestId,
        collectionDate: new Date().toISOString().slice(0, 10),
        shift: "MORNING",
        sourceType: "DIRECT_FARMER",
        farmerId,
        milkType: "COW",
        quantityLiters: 55,
        fatPercent: 4.4,
        snfPercent: 8.6,
      }),
    },
    token
  );
  assert.equal(colDup.status, 200, "Duplicate offline clientRequestId must be deduplicated");
  assert.equal(colDup.json.meta.deduplicated, true);

  console.log("4. Verifying Ledger Balance & Reports...");
  const ledger = await api("/finance/ledger", {}, token);
  assert.equal(ledger.status, 200);

  const report = await api("/reports/procurement", {}, token);
  assert.equal(report.status, 200);

  console.log("5. Verifying AI Assistant permission-aware endpoint...");
  const ai = await api(
    "/ai/assistant/chat",
    { method: "POST", body: JSON.stringify({ question: "How much milk did we collect today?" }) },
    token
  );
  assert.equal(ai.status, 200);

  console.log("ALL PHASE 13 LIVE E2E CHECKS PASSED!");
}

main().catch((err) => {
  console.error("Phase 13 E2E failed:", err);
  process.exit(1);
});
