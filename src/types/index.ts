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
