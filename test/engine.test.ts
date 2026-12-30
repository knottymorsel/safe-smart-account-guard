import assert from "assert";
import { SafeSmartAccountGuard } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * End-to-end smoke test suite for safe-smart-account-guard.
 *
 * Exercises the core guard engine and the x402 payment handler to verify:
 * 1. Unverified operations are recorded as PENDING with generated IDs.
 * 2. x402 receipts are generated for a payer and verified against a requirement.
 * 3. Requirements whose expiry has passed are rejected at verification time.
 * 4. Operations submitted with a valid receipt are recorded as VERIFIED and
 *    reflected accurately in engine statistics.
 */

// Offset used to build an already-expired requirement for boundary testing.
const PAST_EXPIRY_OFFSET_MS = 1000;

/**
 * Builds an x402 payment requirement fixture with a configurable expiry.
 *
 * Centralizes the shared requirement fields so individual test cases only
 * need to override the nonce and expiry boundary under test.
 */
function buildRequirement(
  base: X402PaymentRequirement,
  overrides: Pick<X402PaymentRequirement, "nonce" | "expiry">,
): X402PaymentRequirement {
  return { ...base, ...overrides };
}

function runTests() {
  console.log("Running test suite for safe-smart-account-guard...");

  // Shared configuration used to construct the guard engine and payment handler.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  // Initialize the guard engine with a mock private key for local testing.
  const engine = new SafeSmartAccountGuard(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // An operation submitted without a receipt should be queued as PENDING and
  // assigned a generated identifier prefixed with "op_".
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // Build a valid requirement, then generate a receipt and confirm the payer
  // matches the configured account and verification succeeds.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Test 2b: Expired requirement must be rejected at the expiry boundary
  // A requirement whose expiry is already in the past should generate a
  // receipt that fails verification.
  const expiredRequirement = buildRequirement(requirement, {
    nonce: "nonce-expired-0001",
    expiry: Date.now() - PAST_EXPIRY_OFFSET_MS,
  });
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assert.strictEqual(handler.verifyReceipt(expiredReceipt, expiredRequirement), false);

  // Test 3: Verified operation processing
  // Submitting an operation with a valid receipt should mark it VERIFIED and
  // update aggregate statistics accordingly (2 total records, 1 verified).
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All safe-smart-account-guard test assertions passed successfully!");
}

runTests();
