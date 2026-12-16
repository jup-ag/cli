import type { Address } from "@solana/kit";
import ky from "ky";

import { ClientConfig } from "./ClientConfig.ts";

export type HoldingsTokenAccount = {
  account: string;
  amount: string;
  uiAmount: number;
  uiAmountString: string;
  isFrozen: boolean;
  isAssociatedTokenAccount: boolean;
  decimals: number;
  programId: string;
  lamports: string;
  reclaimableLamports?: string;
  excludeFromNetWorth?: boolean;
};

export type GetHoldingsResponse = {
  amount: string;
  uiAmount: number;
  uiAmountString: string;
  tokens: Record<string, HoldingsTokenAccount[]>;
};

type GetTransferTokenTxRequest = {
  senderAddress: Address;
  senderTokenAccountAddress: Address;
  receiverAddress: Address;
  receiverTokenAccountAddress?: Address; // If present, `receiverAddress` will be ignored and sending to non-initialised ATAs won't work
  amount: string;
  mint: string;
  tokenDecimals: string;
  tokenProgramId: string;
};

type GetTransferSolTxRequest = {
  senderAddress: Address;
  receiverAddress: Address;
  amount: string;
};

type GetTransferTxResponse =
  | {
      requestId: string;
      transaction: string; // base64 encoded wire tx
      expireAt: string;
      feeAmount?: number | undefined;
      feeUsdAmount?: number | undefined;
    }
  | {
      error: string;
    };

type PostExecuteTransferRequest = {
  requestId: string;
  signedTransaction: string;
};

type PostExecuteTransferResponse = {
  code: number;
  signature: string;
};

export type PostReclaimCraftRequest = {
  owner: string;
  mints: string[];
};

export type PostReclaimCraftResponse = {
  transactions: ReclaimTransaction[];
  code: number;
  error?: string;
  totalLamportsReclaimed: string;
  netLamportsReclaimed: string;
  netReclaimedUsdAmount?: number;
  serviceFeeLamports: string;
  serviceFeeUsdAmount?: number;
  gasCostLamports: string;
  gasCostUsdAmount?: number;
  skippedMints?: SkippedMint[];
  totalTime: number;
  expireAt: string;
};

type ReclaimTransaction = {
  requestId: string;
  transaction: string;
};

type SkippedMint = {
  mint: string;
  reason: "verified" | "frozen";
};

export type PostReclaimExecuteRequest = {
  requestId: string;
  signedTransaction: string;
};

export type PostReclaimExecuteResponse = {
  status: "Success" | "Failed";
  signature: string;
  code: number;
  error?: string;
  totalTime: number;
};

export class UltraClient {
  static readonly #ky = ky.create({
    prefixUrl: `${ClientConfig.host}/ultra/v1`,
    headers: ClientConfig.headers,
  });

  public static async getHoldings(
    address: string
  ): Promise<GetHoldingsResponse> {
    return this.#ky.get(`holdings/${address}`).json();
  }

  public static async getTransferTokenTx(
    req: GetTransferTokenTxRequest
  ): Promise<GetTransferTxResponse> {
    return this.#ky
      .get("transfer/craft-token", {
        searchParams: req,
        throwHttpErrors: false,
      })
      .json();
  }

  public static async getTransferSolTx(
    req: GetTransferSolTxRequest
  ): Promise<GetTransferTxResponse> {
    return this.#ky
      .get("transfer/craft-native", {
        searchParams: req,
        throwHttpErrors: false,
      })
      .json();
  }

  public static async postExecuteTransfer(
    req: PostExecuteTransferRequest
  ): Promise<PostExecuteTransferResponse> {
    return this.#ky.post("transfer/execute", { json: req }).json();
  }

  public static async postReclaimCraft(req: PostReclaimCraftRequest) {
    return this.#ky
      .post<PostReclaimCraftResponse>("reclaim/craft", {
        json: req,
      })
      .json();
  }

  public static async postReclaimExecute(req: PostReclaimExecuteRequest) {
    return this.#ky
      .post<PostReclaimExecuteResponse>("reclaim/execute", {
        json: req,
      })
      .json();
  }
}
