const { MerkleTree } = require("merkletreejs");
const keccak256 = require("keccak256");

/**
 * Merkle Tree Service using OpenZeppelin-compatible sortPairs
 */
class MerkleService {
  /**
   * Constructs a MerkleTree instance from an array of leaf hashes (hex strings)
   */
  static buildTree(leaves) {
    // Buffers for leaves
    const leafBuffers = leaves.map((leaf) => Buffer.from(leaf.replace(/^0x/, ""), "hex"));
    
    // sortPairs: true is required for compatibility with OpenZeppelin MerkleProof.sol
    const tree = new MerkleTree(leafBuffers, keccak256, { sortPairs: true });
    return tree;
  }

  /**
   * Generates Merkle Root in 0x... hex format
   */
  static getRoot(tree) {
    return "0x" + tree.getRoot().toString("hex");
  }

  /**
   * Generates cryptographic proof for a specific leaf
   */
  static getProof(tree, leafHex) {
    const leafBuffer = Buffer.from(leafHex.replace(/^0x/, ""), "hex");
    const proof = tree.getHexProof(leafBuffer);
    return proof;
  }

  /**
   * Verifies proof locally against root
   */
  static verifyProof(proof, leafHex, rootHex) {
    const leafBuffer = Buffer.from(leafHex.replace(/^0x/, ""), "hex");
    const rootBuffer = Buffer.from(rootHex.replace(/^0x/, ""), "hex");
    const tree = new MerkleTree([], keccak256, { sortPairs: true });
    return tree.verify(proof, leafBuffer, rootBuffer);
  }
}

module.exports = MerkleService;
