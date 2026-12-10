const {
  canonicalizeJson,
  generateSalt,
  encryptSalt,
  decryptSalt,
  computeLeafHash,
} = require("../src/services/canonical-hash.service");

describe("Canonical Hashing & Salt Management", () => {
  it("should normalize object key ordering for identical hashes", () => {
    const objA = { b: "hello", a: 123, c: { z: true, y: false } };
    const objB = { a: 123, c: { y: false, z: true }, b: "hello" };

    expect(canonicalizeJson(objA)).toEqual(canonicalizeJson(objB));
  });

  it("should encrypt and decrypt random salt correctly", () => {
    const salt = generateSalt();
    const encrypted = encryptSalt(salt);
    const decrypted = decryptSalt(encrypted);

    expect(decrypted).toEqual(salt);
  });

  it("should generate deterministic leaf hash with same payload and salt", () => {
    const payload = { student: "Alice", grade: "A+" };
    const salt = "0x1111111111111111111111111111111111111111111111111111111111111111";

    const hash1 = computeLeafHash(payload, salt);
    const hash2 = computeLeafHash(payload, salt);

    expect(hash1).toEqual(hash2);
    expect(hash1.startsWith("0x")).toBe(true);
  });
});
