// utils/s3.js
"use strict";

/**
 * Optional S3 helper (AWS SDK v3).
 * - Safe when S3 is not configured (isS3Enabled() === false).
 * - Validates user key ownership by prefix.
 * - Creates presigned POSTs for direct browser uploads (when enabled).
 */

const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { createPresignedPost } = require("@aws-sdk/s3-presigned-post");

const S3_REGION = process.env.S3_REGION || "";
const S3_BUCKET = process.env.S3_BUCKET || "";
const S3_PUBLIC_URL_BASE = process.env.S3_PUBLIC_URL_BASE || ""; // optional CDN/base url
const S3_ALLOWED_CT = (
  process.env.S3_ALLOWED_CT || "image/jpeg,image/png,image/webp"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function isS3Enabled() {
  return Boolean(S3_REGION && S3_BUCKET);
}

function s3Client() {
  if (!isS3Enabled()) {
    const err = new Error("S3 is not configured");
    err.statusCode = 500;
    throw err;
  }
  return new S3Client({ region: S3_REGION });
}

function userKeyPrefix(userId) {
  return `users/${userId}/`;
}

/**
 * Light-weight, AWS-agnostic check that a key belongs to a user.
 * This does not require S3 to be configured.
 */
function validateKeyOwnership(key, userId) {
  const prefix = userKeyPrefix(userId);
  if (!String(key).startsWith(prefix)) {
    const err = new Error(`Key must be within prefix: ${prefix}`);
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Allowlist content types for uploads.
 */
function assertContentType(contentType) {
  if (!S3_ALLOWED_CT.includes(contentType)) {
    const err = new Error(`Unsupported content type: ${contentType}`);
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Create a presigned POST for browser to upload directly to S3.
 * Returns: { url, fields, key, contentType, expiresIn }
 */
async function createImagePresignedPost({
  userId,
  contentType,
  keySuffix = "",
}) {
  if (!isS3Enabled()) {
    const err = new Error("S3 is not configured");
    err.statusCode = 503;
    throw err;
  }

  assertContentType(contentType);

  const key = `${userKeyPrefix(userId)}img_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}${keySuffix || ""}`;

  const client = s3Client();
  const expiresIn = Number(process.env.S3_PRESIGN_EXPIRES || 60); // seconds

  const { url, fields } = await createPresignedPost(client, {
    Bucket: S3_BUCKET,
    Key: key,
    Conditions: [
      [
        "content-length-range",
        1,
        Number(process.env.S3_MAX_BYTES || 10 * 1024 * 1024),
      ], // up to 10MB by default
      ["eq", "$Content-Type", contentType],
      ["starts-with", "$key", userKeyPrefix(userId)],
    ],
    Fields: {
      "Content-Type": contentType,
    },
    Expires: expiresIn,
  });

  return { url, fields, key, contentType, expiresIn };
}

/**
 * Build a public URL for a key.
 * If S3_PUBLIC_URL_BASE provided, use it. Otherwise fall back to standard S3 path.
 */
function publicUrlForKey(key) {
  if (!key) return "";
  if (S3_PUBLIC_URL_BASE) {
    return `${S3_PUBLIC_URL_BASE.replace(/\/+$/, "")}/${key}`;
  }
  if (!isS3Enabled()) return ""; // cannot reliably build without region/bucket
  return `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;
}

/**
 * (Optional) Server-side upload helper (rarely used if you do presigned POSTs).
 */
async function serverUploadBuffer({ key, buffer, contentType }) {
  if (!isS3Enabled()) {
    const err = new Error("S3 is not configured");
    err.statusCode = 503;
    throw err;
  }
  assertContentType(contentType);

  const client = s3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: "public-read", // or use bucket policy/CDN; adjust to your needs
    })
  );

  return { key, url: publicUrlForKey(key), contentType };
}

module.exports = {
  isS3Enabled,
  validateKeyOwnership,
  createImagePresignedPost,
  publicUrlForKey,
  serverUploadBuffer,
  userKeyPrefix,
};
