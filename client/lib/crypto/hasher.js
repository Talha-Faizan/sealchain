/**
 * Browser-safe cryptographic hashing (Web Crypto API)
 * PRD Section 6.4 FR-VR-02:
 * "Verify by dropping a PDF: hash is computed client-side (Web Crypto API) and checked on-chain."
 */

export async function hashBufferSha256(arrayBuffer) {
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return "0x" + hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function canonicalizeJson(obj) {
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
