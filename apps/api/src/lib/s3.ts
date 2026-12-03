import { S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import type { Env } from "../env";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export interface PresignedUpload {
  uploadUrl: string;
  fields: Record<string, string>;
  publicUrl: string;
}

export interface UploadPresigner {
  createPresignedUpload(input: { filename: string; contentType: string }): Promise<PresignedUpload>;
}

export function createS3Presigner(env: Env): UploadPresigner {
  const client = new S3Client({
    region: env.s3Region,
    forcePathStyle: env.s3Endpoint !== undefined, // MinIO
    ...(env.s3Endpoint ? { endpoint: env.s3Endpoint } : {}),
    credentials: {
      accessKeyId: env.awsAccessKeyId,
      secretAccessKey: env.awsSecretAccessKey,
    },
  });

  return {
    async createPresignedUpload({ filename, contentType }) {
      if (!(ALLOWED_TYPES as readonly string[]).includes(contentType)) {
        throw new Error("INVALID_CONTENT_TYPE");
      }
      const key = `products/${crypto.randomUUID()}-${filename}`;
      const { url, fields } = await createPresignedPost(client, {
        Bucket: env.s3Bucket,
        Key: key,
        Conditions: [
          ["content-length-range", 1, MAX_SIZE],
          { "Content-Type": contentType },
        ],
        Fields: { "Content-Type": contentType },
        Expires: 600,
      });
      return {
        uploadUrl: url,
        fields,
        publicUrl: `${env.s3PublicBaseUrl}/${key}`,
      };
    },
  };
}
