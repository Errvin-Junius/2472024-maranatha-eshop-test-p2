import { describe, test, expect } from "bun:test";
import {
  adminToken,
  adminPasswordMatches,
} from "../../src/lib/auth";

describe("auth admin", () => {
  test("token konsisten untuk secret yang sama", () => {
    expect(adminToken("secret")).toBe(adminToken("secret"));
  });

  test("token berbeda untuk secret berbeda", () => {
    expect(adminToken("secret-a")).not.toBe(adminToken("secret-b"));
  });

  test("password yang cocok diterima", () => {
    expect(adminPasswordMatches("admin123", "admin123")).toBe(true);
  });

  test("password salah ditolak", () => {
    expect(adminPasswordMatches("salah", "admin123")).toBe(false);
  });

  test("length mismatch ditolak", () => {
    expect(adminPasswordMatches("abc", "abcd")).toBe(false);
  });
});