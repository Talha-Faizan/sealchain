const MerkleService = require("../src/services/merkle.service");
const { ethers } = require("ethers");

describe("Merkle Tree Service", () => {
  it("should build tree, return root, and verify proofs", () => {
    const leaves = [
      ethers.keccak256(ethers.toUtf8Bytes("leaf-1")),
      ethers.keccak256(ethers.toUtf8Bytes("leaf-2")),
      ethers.keccak256(ethers.toUtf8Bytes("leaf-3")),
      ethers.keccak256(ethers.toUtf8Bytes("leaf-4")),
    ];

    const tree = MerkleService.buildTree(leaves);
    const root = MerkleService.getRoot(tree);

    expect(root).toBeDefined();
    expect(root.startsWith("0x")).toBe(true);

    const targetLeaf = leaves[1];
    const proof = MerkleService.getProof(tree, targetLeaf);
    expect(Array.isArray(proof)).toBe(true);

    const isValid = MerkleService.verifyProof(proof, targetLeaf, root);
    expect(isValid).toBe(true);

    // Tampered leaf should fail verification
    const fakeLeaf = ethers.keccak256(ethers.toUtf8Bytes("fake-tampered-leaf"));
    const isFakeValid = MerkleService.verifyProof(proof, fakeLeaf, root);
    expect(isFakeValid).toBe(false);
  });
});
