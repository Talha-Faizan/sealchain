const crypto = require("crypto");
const { ethers } = require("ethers");

/**
 * Deterministically sort and serialize an object to JSON
 * Ensures key ordering and normalized whitespace so hashing is 100% reproducible
 */
function canonicalizeJson(obj) {
  if (obj === null || typeof obj !== "object") {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return "[" + obj.map((item) => canonicalizeJson(item)).join(",") + "]";
  }
  const sortedKeys = Object.keys(obj).sort();
  const pairs = sortedKeys.map((key) => {
    return JSON.stringify(key) + ":" + canonicalizeJson(obj[key]);
  });
  return "{" + pairs.join(",") + "}";
}

/**
 * Generates a cryptographically secure random 32-byte salt (hex)
 */
function generateSalt() {
  return "0x" + crypto.randomBytes(32).toString("hex");
}

/**
 * Encrypt salt for secure storage in PostgreSQL (AES-256-GCM)
 */
function encryptSalt(saltHex, secretKeyHex) {
  const key = Buffer.from((secretKeyHex || process.env.ENCRYPTION_SECRET || "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef").slice(0, 64), "hex");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  let encrypted = cipher.update(saltHex, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypt encrypted salt
 */
function decryptSalt(encryptedPayload, secretKeyHex) {
  const [ivHex, authTagHex, encryptedText] = encryptedPayload.split(":");
  const key = Buffer.from((secretKeyHex || process.env.ENCRYPTION_SECRET || "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef").slice(0, 64), "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  let decrypted = decipher.update(encryptedText, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

/**
 * Computes deterministic certificate leaf hash: keccak256(salt + canonical_json)
 * Conforms to PRD Section 6.2 FR-IS-05 and Section 8.2
 */
function computeLeafHash(certificateData, saltHex) {
  const canonicalData = canonicalizeJson(certificateData);
  const combined = ethers.solidityPacked(
    ["bytes32", "string"],
    [saltHex, canonicalData]
  );
  return ethers.keccak256(combined);
}

module.exports = {
  canonicalizeJson,
  generateSalt,
  encryptSalt,
  decryptSalt,
  computeLeafHash,
};
