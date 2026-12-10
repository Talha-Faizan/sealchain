const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const { z } = require("zod");
const { ethers } = require("ethers");
const { query } = require("../config/database");
const { generateSalt, encryptSalt, computeLeafHash } = require("../services/canonical-hash.service");
const MerkleService = require("../services/merkle.service");
const ipfsService = require("../services/ipfs.service");

const anchorSchema = z.object({
  merkleRoot: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Must be a 32-byte hex Merkle root"),
  count: z.number().int().positive().max(50000),
  ipfsCid: z.string().min(1).max(200),
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Must be a 32-byte hex txHash").optional(),
  submitOnChain: z.boolean().optional(),
}).strict();

class BatchController {
  /**
   * Process CSV file of students, compute canonical salted hashes, build Merkle tree
   */
  static async uploadAndProcessBatch(req, res) {
    if (!req.file) {
      return res.status(400).json({ error: "No CSV file provided." });
    }

    const { institutionName, courseName } = req.body;
    const sanitizedInstitution = (institutionName || "SealChain Accredited Institution").trim().slice(0, 150);
    const sanitizedCourse = (courseName || "Academic Certification").trim().slice(0, 150);

    const records = [];
    const MAX_ROWS = 10000;

    const stream = fs.createReadStream(req.file.path).pipe(csv());

    stream.on("data", (row) => {
      if (records.length < MAX_ROWS) {
        records.push(row);
      }
    });

    stream.on("error", (streamErr) => {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(400).json({ error: "Failed to parse CSV file: " + streamErr.message });
    });

    stream.on("end", async () => {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}

      if (records.length === 0) {
        return res.status(400).json({ error: "CSV file is empty or formatted incorrectly." });
      }

      try {
        const processedCerts = [];
        const leaves = [];

        for (const row of records) {
          const studentRef = String(row.rollNumber || row.studentId || row.id || `STU-${Date.now()}`).trim().slice(0, 64);
          const studentName = String(row.name || row.studentName || "Candidate").trim().slice(0, 100);
          const studentEmail = String(row.email || "").trim().slice(0, 120);
          const grade = String(row.grade || "Distinction").trim().slice(0, 50);
          const issueDate = String(row.date || new Date().toISOString().split("T")[0]).trim().slice(0, 20);

          const certPayload = {
            courseName: String(row.course || sanitizedCourse).trim().slice(0, 150),
            grade,
            issueDate,
            issuer: sanitizedInstitution,
            studentName,
            studentRef,
          };

          const salt = generateSalt();
          const leafHash = computeLeafHash(certPayload, salt);
          const saltEncrypted = encryptSalt(salt);

          leaves.push(leafHash);
          processedCerts.push({
            studentRef,
            studentName,
            studentEmail,
            grade,
            issueDate,
            courseName: certPayload.courseName,
            certPayload,
            salt,
            saltEncrypted,
            leafHash,
          });
        }

        // Build Merkle Tree with OpenZeppelin sorted pairs
        const tree = MerkleService.buildTree(leaves);
        const root = MerkleService.getRoot(tree);

        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
        for (const cert of processedCerts) {
          cert.proof = MerkleService.getProof(tree, cert.leafHash);
          cert.verificationUrl = `${frontendUrl}/verify?leaf=${cert.leafHash}&root=${root}&proof=${encodeURIComponent(
            JSON.stringify(cert.proof)
          )}`;
        }

        const bundleMetadata = {
          merkleRoot: root,
          count: processedCerts.length,
          issuer: sanitizedInstitution,
          timestamp: new Date().toISOString(),
          leaves,
        };
        const ipfsResult = await ipfsService.pinJson(bundleMetadata, `batch-${root.slice(0, 8)}.json`);

        res.json({
          success: true,
          merkleRoot: root,
          count: processedCerts.length,
          ipfsCid: ipfsResult.cid,
          certificates: processedCerts.map((c) => ({
            studentRef: c.studentRef,
            studentName: c.studentName,
            studentEmail: c.studentEmail,
            leafHash: c.leafHash,
            proof: c.proof,
            verificationUrl: c.verificationUrl,
          })),
        });
      } catch (procErr) {
        console.error("Batch processing error:", procErr);
        res.status(500).json({ error: "Batch processing failed: " + procErr.message });
      }
    });
  }

  /**
   * Save anchored batch record in Postgres and optionally submit on-chain
   */
  static async anchorBatch(req, res) {
    try {
      const parsed = anchorSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation error", details: parsed.error.issues });
      }

      const { merkleRoot, count, ipfsCid, submitOnChain } = parsed.data;
      let txHash = parsed.data.txHash;

      // Submit on-chain if requested or if no txHash provided
      if (submitOnChain || !txHash) {
        const rpcUrl = process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545";
        const provider = new ethers.JsonRpcProvider(rpcUrl);

        const deploymentsPath = path.join(__dirname, "..", "config", "deployments.json");
        if (fs.existsSync(deploymentsPath)) {
          const deployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
          const certAddress = deployments.contracts.CertificateRegistry;

          const privateKey =
            process.env.ISSUER_PRIVATE_KEY ||
            process.env.RELAYER_PRIVATE_KEY;

          if (!privateKey) {
            throw new Error("Missing ISSUER_PRIVATE_KEY or RELAYER_PRIVATE_KEY in environment variables");
          }

          const wallet = new ethers.Wallet(privateKey, provider);
          const abi = ["function issueBatch(bytes32 merkleRoot, uint256 count, string metadataURI) external"];
          const contract = new ethers.Contract(certAddress, abi, wallet);

          console.log(`[Batch API] Submitting batch root ${merkleRoot} on-chain via ${wallet.address}...`);
          const tx = await contract.issueBatch(merkleRoot, count, `ipfs://${ipfsCid}`);
          const receipt = await tx.wait();
          txHash = receipt.hash;
        }
      }

      let batchRecord = {
        id: `BATCH-${Date.now()}`,
        merkle_root: merkleRoot,
        tx_hash: txHash || "0x0000000000000000000000000000000000000000000000000000000000000000",
        count,
        ipfs_cid: ipfsCid,
        status: "ANCHORED",
        created_at: new Date().toISOString(),
      };

      try {
        const result = await query(
          `INSERT INTO batches (merkle_root, tx_hash, count, ipfs_cid, status)
           VALUES ($1, $2, $3, $4, 'ANCHORED')
           RETURNING *`,
          [merkleRoot, txHash, count, ipfsCid]
        );
        if (result.rows && result.rows.length > 0) {
          batchRecord = result.rows[0];
        }
      } catch (dbErr) {
        // Database offline
      }

      res.json({ success: true, batch: batchRecord, txHash });
    } catch (err) {
      console.error("[Anchor Error]", err);
      res.status(500).json({ error: err.reason || err.message || "Failed to anchor batch" });
    }
  }
}

module.exports = BatchController;
