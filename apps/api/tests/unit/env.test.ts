import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { envFromProcess } from "../../src/env";

const keys = [
  "ADMIN_PASSWORD",
  "ADMIN_SESSION_SECRET",
  "SHIPPING_FLAT_FEE",
  "BANK_NAME",
  "BANK_ACCOUNT_NUMBER",
  "BANK_ACCOUNT_HOLDER",
  "S3_BUCKET",
  "S3_REGION",
  "S3_ENDPOINT",
  "S3_PUBLIC_BASE_URL",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;

let originalEnv: Partial<Record<(typeof keys)[number], string>>;

beforeEach(() => {
  originalEnv = {};
  for (const key of keys) {
    originalEnv[key] = process.env[key];
  }

  process.env.ADMIN_PASSWORD = "admin";
  process.env.ADMIN_SESSION_SECRET = "secret";
  delete process.env.SHIPPING_FLAT_FEE;
  process.env.BANK_NAME = "BCA";
  process.env.BANK_ACCOUNT_NUMBER = "123";
  process.env.BANK_ACCOUNT_HOLDER = "Toko";
  process.env.S3_BUCKET = "maranatha";
  delete process.env.S3_REGION;
  delete process.env.S3_ENDPOINT;
  process.env.S3_PUBLIC_BASE_URL = "http://localhost:9000";
  process.env.S3_ACCESS_KEY_ID = "key";
  process.env.S3_SECRET_ACCESS_KEY = "secret";
});

afterEach(() => {
  for (const key of keys) {
    const value = originalEnv[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("envFromProcess", () => {
  test("environment lengkap menghasilkan Env dengan nilai default", () => {
    const env = envFromProcess();

    expect(env.adminPassword).toBe("admin");
    expect(env.shippingFlatFee).toBe(0);
    expect(env.s3Region).toBe("us-east-1");
  });

  test("variabel wajib yang hilang menghasilkan error", () => {
    delete process.env.BANK_NAME;

    expect(() => envFromProcess()).toThrow("env BANK_NAME is required");
  });
});
