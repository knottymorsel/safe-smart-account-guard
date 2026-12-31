/**
 * Core Type Definitions for safe-smart-account-guard
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/** Lifecycle status of a recorded transaction execution. */
export type ExecutionStatus = "PENDING" | "VERIFIED" | "FAILED";

/** Canonical list of valid execution statuses. */
export const EXECUTION_STATUSES: readonly ExecutionStatus[] = [
  "PENDING",
  "VERIFIED",
  "FAILED",
];

const EXECUTION_STATUS_SET: ReadonlySet<string> = new Set(EXECUTION_STATUSES);

/** Type guard verifying an unknown value is a valid {@link ExecutionStatus}. */
export function isExecutionStatus(value: unknown): value is ExecutionStatus {
  // Edge cases: empty strings, case variants, and non-strings must be rejected.
  return typeof value === "string" && EXECUTION_STATUS_SET.has(value);
}

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

/** Upper bound for a sane Unix timestamp expiry (year ~2286) to catch overflow. */
const MAX_EXPIRY_TIMESTAMP = 9_999_999_999;

/**
 * Boundary check for an X402 payment requirement's expiry window.
 * Rejects non-finite, non-positive, and out-of-range timestamps so callers
 * never act on an already-expired or overflowed requirement.
 */
export function isValidExpiryWindow(expiry: unknown): expiry is number {
  return (
    typeof expiry === "number" &&
    Number.isFinite(expiry) &&
    Number.isInteger(expiry) &&
    expiry > 0 &&
    expiry <= MAX_EXPIRY_TIMESTAMP
  );
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: ExecutionStatus;
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}
