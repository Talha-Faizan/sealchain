const { query } = require("../config/database");
const { z } = require("zod");

const telemetrySchema = z.object({
  certHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid 32-byte certHash hex"),
  resultStatus: z.string().min(1).max(50),
  verificationType: z.string().max(50).optional(),
}).strict();

const registerProofsSchema = z.object({
  merkleRoot: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid 32-byte merkleRoot hex"),
  proofs: z.record(
    z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid leaf hash hex"),
    z.array(z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid proof element hex"))
  ),
}).strict();

// In-memory proof registry: leafHash.toLowerCase() -> { leaf, root, proof }
// Enables seamless batch proof lookup without storing any student PII or PDF files
const proofRegistry = new Map();

class VerificationController {
  /**
   * Log anonymous verification telemetry (no personal data stored)
   */
  static async logVerificationEvent(req, res) {
    try {
      const parsed = telemetrySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid telemetry payload", details: parsed.error.issues });
      }

      const { certHash, resultStatus, verificationType } = parsed.data;

      try {
        await query(
          `INSERT INTO verification_events (cert_hash, result_status, verification_type)
           VALUES ($1, $2, $3)`,
          [certHash, resultStatus, verificationType || "FILE_DROP"]
        );
      } catch (dbErr) {
        // Graceful telemetry handling if PostgreSQL is offline
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Telemetry error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Register batch cryptographic proofs (hash -> proof mapping)
   * NEVER accepts or stores any PDF files. Only 32-byte hashes and proofs.
   */
  static async registerBatchProofs(req, res) {
    try {
      const parsed = registerProofsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid proofs payload", details: parsed.error.issues });
      }

      const { merkleRoot, proofs } = parsed.data;
      let count = 0;

      for (const [leafHash, proof] of Object.entries(proofs)) {
        proofRegistry.set(leafHash.toLowerCase(), {
          leaf: leafHash,
          root: merkleRoot,
          proof,
          registeredAt: new Date().toISOString(),
        });
        count++;
      }

      console.log(`[Verification API] Registered ${count} batch proofs for Merkle root ${merkleRoot.slice(0, 10)}...`);
      return res.json({ success: true, count, merkleRoot });
    } catch (error) {
      console.error("Register proofs error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Lookup batch inclusion proof for a leaf hash
   */
  static async getBatchProof(req, res) {
    const { leafHash } = req.params;

    if (!leafHash || !/^0x[a-fA-F0-9]{64}$/.test(leafHash)) {
      return res.status(400).json({ error: "Invalid 32-byte hex leafHash format" });
    }

    const cached = proofRegistry.get(leafHash.toLowerCase());
    if (cached) {
      return res.json({
        success: true,
        leaf: cached.leaf,
        root: cached.root,
        proof: cached.proof,
      });
    }

    return res.status(404).json({ error: "No batch proof registered for this leaf hash" });
  }

  /**
   * Off-chain metadata look up if stored in PostgreSQL
   */
  static async lookupCertificate(req, res) {
    const { leafHash } = req.params;

    if (!leafHash || !/^0x[a-fA-F0-9]{64}$/.test(leafHash)) {
      return res.status(400).json({ error: "Invalid 32-byte hex leafHash format" });
    }

    try {
      const result = await query(
        `SELECT c.id, c.student_ref, c.status, c.issue_date, c.expiry_date, c.revocation_reason,
                b.merkle_root, b.tx_hash, i.name as issuer_name, i.wallet as issuer_wallet
         FROM certificates c
         LEFT JOIN batches b ON c.batch_id = b.id
         LEFT JOIN institutions i ON c.institution_id = i.id
         WHERE c.leaf_hash = $1`,
        [leafHash]
      );

      if (result && result.rows && result.rows.length > 0) {
        return res.json({ success: true, certificate: result.rows[0] });
      }
    } catch (error) {
      return res.status(503).json({ error: "Database offline; off-chain certificate index unavailable" });
    }

    return res.status(404).json({ error: "Certificate record not found off-chain" });
  }
}

module.exports = VerificationController;
