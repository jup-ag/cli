import { afterEach, describe, expect, spyOn, test } from "bun:test";

import type { Token } from "../clients/DatapiClient.ts";
import {
  SwapClient,
  type GetOrderResponse,
  type PostExecuteResponse,
} from "../clients/SwapClient.ts";
import type { Signer } from "./Signer.ts";
import { Swap } from "./Swap.ts";

const SOL = {
  id: "So11111111111111111111111111111111111111112",
  symbol: "SOL",
  decimals: 9,
} as Token;
const USDC = {
  id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  symbol: "USDC",
  decimals: 6,
} as Token;
const signer = {
  address: "8gs8rXavMQRqoAoMhCfo79r2wndgSn93FLSWErdHp82n",
  signTransaction: async () => "signed-tx",
} as unknown as Signer;

const order = {
  requestId: "req-1",
  inAmount: "10000000",
  outAmount: "569405",
  transaction: "unsigned-tx",
} as GetOrderResponse;

function mockSwapApi(result: PostExecuteResponse) {
  spyOn(SwapClient, "getOrder").mockResolvedValue(order);
  return spyOn(SwapClient, "postExecute").mockResolvedValue(result);
}

describe("Swap.execute", () => {
  afterEach(() => {
    (SwapClient.getOrder as unknown as { mockRestore(): void }).mockRestore();
    (
      SwapClient.postExecute as unknown as { mockRestore(): void }
    ).mockRestore();
  });

  test("returns the executed amounts on success", async () => {
    const execute = mockSwapApi({
      status: "Success",
      code: 0,
      signature: "sig",
      inputAmountResult: "10000000",
      outputAmountResult: "569000",
    });
    const swap = await Swap.execute({
      signer,
      inputToken: SOL,
      outputToken: USDC,
      rawAmount: "10000000",
    });
    expect(execute).toHaveBeenCalledWith({
      requestId: "req-1",
      signedTransaction: "signed-tx",
    });
    expect(swap.result?.signature).toBe("sig");
    expect(swap.inAmount).toBe("0.01");
    expect(swap.outAmount).toBe("0.569");
  });

  test("throws when /execute reports a failed swap", async () => {
    mockSwapApi({
      status: "Failed",
      code: -1005,
      signature: "sig",
      error: "Transaction expired",
    });
    await expect(
      Swap.execute({
        signer,
        inputToken: SOL,
        outputToken: USDC,
        rawAmount: "10000000",
      })
    ).rejects.toThrow(
      "Swap failed (code -1005): Transaction expired [signature: sig]"
    );
  });

  test("leaves the signature out of the error when there is none", async () => {
    mockSwapApi({
      status: "Failed",
      code: -1,
      signature: "",
      error: "Order not found",
    });
    const run = Swap.execute({
      signer,
      inputToken: SOL,
      outputToken: USDC,
      rawAmount: "10000000",
    });
    await expect(run).rejects.toThrow("Swap failed (code -1): Order not found");
    await expect(run).rejects.not.toThrow("signature");
  });

  test("warns when the executed amounts are missing and falls back to the quote", async () => {
    mockSwapApi({ status: "Success", code: 0, signature: "sig" });
    const stderr = spyOn(process.stderr, "write").mockImplementation(
      () => true
    );
    try {
      const swap = await Swap.execute({
        signer,
        inputToken: SOL,
        outputToken: USDC,
        rawAmount: "10000000",
      });
      expect(swap.outAmount).toBe("0.569405");
      expect(stderr).toHaveBeenCalledTimes(1);
      expect(String(stderr.mock.calls[0]?.[0])).toContain("quoted");
    } finally {
      stderr.mockRestore();
    }
  });

  test("does not warn when the executed amounts are present", async () => {
    mockSwapApi({
      status: "Success",
      code: 0,
      signature: "sig",
      inputAmountResult: "10000000",
      outputAmountResult: "569000",
    });
    const stderr = spyOn(process.stderr, "write").mockImplementation(
      () => true
    );
    try {
      await Swap.execute({
        signer,
        inputToken: SOL,
        outputToken: USDC,
        rawAmount: "10000000",
      });
      expect(stderr).not.toHaveBeenCalled();
    } finally {
      stderr.mockRestore();
    }
  });
});
