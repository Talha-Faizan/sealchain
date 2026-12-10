import { keccak256, concat } from "viem";

/**
 * OpenZeppelin-compatible Merkle Tree builder using viem.
 * Enforces sorted-pair hashing:
 *   a <= b ? keccak256(concat([a, b])) : keccak256(concat([b, a]))
 */
function compareHex(a, b) {
  // Compare 32-byte hex strings lexicographically (byte-by-byte unsigned comparison)
  const cleanA = a.toLowerCase().replace(/^0x/, "");
  const cleanB = b.toLowerCase().replace(/^0x/, "");
  if (cleanA < cleanB) return -1;
  if (cleanA > cleanB) return 1;
  return 0;
}

export function hashPair(a, b) {
  return compareHex(a, b) <= 0
    ? keccak256(concat([a, b]))
    : keccak256(concat([b, a]));
}

export class SimpleMerkleTree {
  constructor(leaves) {
    if (!leaves || leaves.length === 0) {
      throw new Error("Leaves cannot be empty");
    }

    // Standardize 0x hex format
    this.leaves = leaves.map((l) => (l.startsWith("0x") ? l : `0x${l}`));
    this.layers = [this.leaves];

    // Build layers up to root
    while (this.layers[this.layers.length - 1].length > 1) {
      const currentLayer = this.layers[this.layers.length - 1];
      const nextLayer = [];

      for (let i = 0; i < currentLayer.length; i += 2) {
        if (i + 1 < currentLayer.length) {
          nextLayer.push(hashPair(currentLayer[i], currentLayer[i + 1]));
        } else {
          // Odd leaf at end of layer carries up
          nextLayer.push(currentLayer[i]);
        }
      }

      this.layers.push(nextLayer);
    }
  }

  getRoot() {
    return this.layers[this.layers.length - 1][0];
  }

  getProof(leaf) {
    const target = leaf.toLowerCase();
    let index = this.leaves.findIndex((l) => l.toLowerCase() === target);
    if (index === -1) {
      throw new Error(`Leaf not found in tree: ${leaf}`);
    }

    const proof = [];
    for (let i = 0; i < this.layers.length - 1; i++) {
      const layer = this.layers[i];
      const isRightNode = index % 2 === 1;
      const siblingIndex = isRightNode ? index - 1 : index + 1;

      if (siblingIndex < layer.length) {
        proof.push(layer[siblingIndex]);
      }

      index = Math.floor(index / 2);
    }

    return proof;
  }

  static verifyProof(leaf, proof, root) {
    let computed = leaf;
    for (const sibling of proof) {
      computed = hashPair(computed, sibling);
    }
    return computed.toLowerCase() === root.toLowerCase();
  }
}
