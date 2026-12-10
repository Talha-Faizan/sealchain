const { ethers } = require("ethers");
const path = require("path");
const fs = require("fs");
const { z } = require("zod");

const issueSchema = z.object({
  certHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Must be a 32-byte hex hash"),
  expiresAt: z.number().int().nonnegative().optional().default(0),
}).strict();

const revokeSchema = z.object({
  certHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Must be a 32-byte hex hash"),
  reason: z.string().min(1).max(250).optional().default("Revoked by issuing authority"),
}).strict();

class IssuerController {
  static getContractAndSigner() {
    const rpcUrl = process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    // Read deployment
    const deploymentsPath = path.join(__dirname, "..", "config", "deployments.json");
    if (!fs.existsSync(deploymentsPath)) {
      throw new Error("Deployments config not found. Run npm run deploy:local in contracts/ first.");
    }
    const deployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
    const certAddress = deployments.contracts.CertificateRegistry;

    const privateKey =
      process.env.ISSUER_PRIVATE_KEY ||
      process.env.RELAYER_PRIVATE_KEY;

    if (!privateKey) {
      throw new Error("Missing ISSUER_PRIVATE_KEY or RELAYER_PRIVATE_KEY in environment variables");
    }

    const wallet = new ethers.Wallet(privateKey, provider);

    const abi = [
      "function issue(bytes32 certHash, uint256 expiresAt) external",
      "function revoke(bytes32 certHash, bytes32 reasonHash) external",
      "function issueBatch(bytes32 merkleRoot, uint256 count, string metadataURI) external",
      "function verify(bytes32 certHash) external view returns (uint8 status, tuple(bytes32 certHash, address issuer, uint256 issuedAt, uint256 expiresAt, bool revoked, bytes32 revocationReasonHash) cert)",
    ];

    const contract = new ethers.Contract(certAddress, abi, wallet);
    return { contract, wallet, certAddress };
  }

  /**
   * Real on-chain issuance of a single certificate hash
   */
  static async issueSingleCertificate(req, res) {
    try {
      const parsed = issueSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      }

      const { certHash, expiresAt } = parsed.data;
      const { contract, wallet, certAddress } = IssuerController.getContractAndSigner();

      // Check if already issued
      const [existingStatus] = await contract.verify(certHash);
      if (existingStatus === 1) {
        return res.status(409).json({ error: "Certificate hash has already been issued on-chain" });
      }

      console.log(`[Issuer API] Issuing certHash ${certHash} on-chain via ${wallet.address}...`);
      const tx = await contract.issue(certHash, expiresAt);
      const receipt = await tx.wait();

      res.json({
        success: true,
        certHash,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        contractAddress: certAddress,
        issuerAddress: wallet.address,
      });
    } catch (err) {
      console.error("[Issuer API Error]", err);
      res.status(500).json({ error: err.reason || err.message || "Failed to anchor certificate on-chain" });
    }
  }

  /**
   * Real on-chain revocation of a certificate
   */
  static async revokeCertificate(req, res) {
    try {
      const parsed = revokeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      }

      const { certHash, reason } = parsed.data;
      const { contract, wallet } = IssuerController.getContractAndSigner();

      const reasonHash = ethers.keccak256(ethers.toUtf8Bytes(reason));
      console.log(`[Issuer API] Revoking certHash ${certHash} on-chain...`);
      const tx = await contract.revoke(certHash, reasonHash);
      const receipt = await tx.wait();

      res.json({
        success: true,
        certHash,
        reasonHash,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      });
    } catch (err) {
      console.error("[Issuer API Revoke Error]", err);
      res.status(500).json({ error: err.reason || err.message || "Failed to revoke certificate on-chain" });
    }
  }
}

module.exports = IssuerController;
