import { describe, expect, test } from "bun:test";
import { generateOrderCode } from "../../src/lib/order-code";

describe("generateOrderCode", () => {
  test("menghasilkan kode dengan format dan alphabet yang benar", () => {
    const regex = /^ORD-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

    for (let i = 0; i < 1000; i++) {
      expect(generateOrderCode()).toMatch(regex);
    }
  });
});