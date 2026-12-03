import { describe, test, expect } from "bun:test";
import { generateOrderCode } from "../../src/lib/order-code";

describe("generateOrderCode", () => {
  test("menghasilkan format dan alphabet yang benar", () => {
    const regex = /^ORD-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

    for (let i = 0; i < 100; i++) {
      expect(generateOrderCode()).toMatch(regex);
    }
  });
});