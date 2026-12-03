import { describe, expect, test } from "bun:test";
import { createS3Presigner } from "../../src/lib/s3";
import type { Env } from "../../src/env";

const env: Env = {
  adminPassword: "admin",
  adminSessionSecret: "test-secret",
  shippingFlatFee: 0,
  bankName: "BCA",
  bankAccountNumber: "123",
  bankAccountHolder: "Toko",
  s3Bucket: "maranatha",
  s3Region: "us-east-1",
  s3PublicBaseUrl: "http://localhost:9000/maranatha",
  awsAccessKeyId: "test-key",
  awsSecretAccessKey: "test-secret",
};

describe("createS3Presigner", () => {
  test("menolak content-type bukan gambar", async () => {
    const presigner = createS3Presigner(env);

    await expect(
      presigner.createPresignedUpload({
        filename: "foto.txt",
        contentType: "text/plain",
      }),
    ).rejects.toThrow("INVALID_CONTENT_TYPE");
  });

  test("menghasilkan URL dengan key products/<uuid>-<nama>", async () => {
    const presigner = createS3Presigner(env);

    const result = await presigner.createPresignedUpload({
      filename: "sepatu.png",
      contentType: "image/png",
    });

    expect(result.publicUrl).toMatch(
      /^http:\/\/localhost:9000\/maranatha\/products\/[0-9a-f-]{36}-sepatu\.png$/,
    );
  });
});
