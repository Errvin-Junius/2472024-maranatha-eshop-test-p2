export interface Env {
  adminPassword: string;
  adminSessionSecret: string;
  shippingFlatFee: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  s3Bucket: string;
  s3Region: string;
  s3Endpoint?: string;
  s3PublicBaseUrl: string;
  awsAccessKeyId: string;
  awsSecretAccessKey: string;
}

export function envFromProcess(): Env {
  const required = (key: string): string => {
    const v = process.env[key];
    if (!v) throw new Error(`env ${key} is required`);
    return v;
  };
  return {
    adminPassword: required("ADMIN_PASSWORD"),
    adminSessionSecret: required("ADMIN_SESSION_SECRET"),
    shippingFlatFee: Number(process.env.SHIPPING_FLAT_FEE ?? "0"),
    bankName: required("BANK_NAME"),
    bankAccountNumber: required("BANK_ACCOUNT_NUMBER"),
    bankAccountHolder: required("BANK_ACCOUNT_HOLDER"),
    s3Bucket: required("S3_BUCKET"),
    s3Region: process.env.S3_REGION ?? "us-east-1",
    s3Endpoint: process.env.S3_ENDPOINT,
    s3PublicBaseUrl: required("S3_PUBLIC_BASE_URL"),
    awsAccessKeyId: required("S3_ACCESS_KEY_ID"),
    awsSecretAccessKey: required("S3_SECRET_ACCESS_KEY"),
  };
}
