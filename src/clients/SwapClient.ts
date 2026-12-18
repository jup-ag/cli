import type { Base64EncodedBytes } from "@solana/kit";
import ky from "ky";

import { ClientConfig } from "./ClientConfig.ts";

type GetOrderRequest = {
  inputMint: string;
  outputMint: string;
  amount: string;
  taker?: string | undefined;
  slippageBps?: string | undefined;
};

export type GetOrderResponse = {
  error?: string | undefined;
  errorCode?: number | undefined;
  errorMessage?: string | undefined;
  requestId: string;
  inAmount: string;
  inUsdValue: number;
  outAmount: string;
  outUsdValue: number;
  otherAmountThreshold: string;
  priceImpact: number;
  taker: string | null;
  // null when no taker is provided, empty string when the transaction could not be built
  transaction: null | "" | Base64EncodedBytes;
  router: string;
  platformFee?: {
    feeBps?: number | undefined;
  };
  gasless?: boolean | undefined;
  prioritizationFeePayer?: string | null | undefined;
  prioritizationFeeLamports?: number | undefined;
  rentFeePayer?: string | null | undefined;
  rentFeeLamports?: number | undefined;
  signatureFeePayer?: string | null | undefined;
  signatureFeeLamports?: number | undefined;
};

export type PostExecuteRequest = {
  requestId: string;
  signedTransaction: string;
};

export type PostExecuteResponse = {
  status: "Success" | "Failed";
  code: number;
  error?: string | undefined;
  signature: string;
  // left out when swap-api cannot read the landed transaction
  inputAmountResult?: string | undefined;
  outputAmountResult?: string | undefined;
};

/**
 * Jupiter Swap API V2 (`/swap/v2/order` + `/swap/v2/execute`).
 */
export class SwapClient {
  static readonly #ky = ky.create({
    prefixUrl: `${ClientConfig.host}/swap/v2`,
    headers: ClientConfig.headers,
  });

  public static async getOrder(
    req: GetOrderRequest
  ): Promise<GetOrderResponse> {
    return this.#ky
      .get("order", { searchParams: req, throwHttpErrors: false })
      .json();
  }

  public static async postExecute(
    req: PostExecuteRequest
  ): Promise<PostExecuteResponse> {
    return this.#ky.post("execute", { json: req }).json();
  }
}
