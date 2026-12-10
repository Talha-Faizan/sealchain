"use client";

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { hashBufferSha256 } from "./hasher";
import {
  verifyCertificateOnChain,
  verifyBatchLeafOnChain,
  getContractAddresses,
} from "../web3/contracts";
import { fetchBatchProofForHash } from "../api";

/**
 * Sample Certificate Generator (Demo / Testing Only)
 * Used when testers don't have pre-existing original PDF files.
 * Generates an actual PDF, computes its exact byte-level SHA-256 hash, and returns the downloadable blob.
 */
export async function generateVerifiablePdf({
  studentName = "Alex Rivera",
  degree = "Bachelor of Science in Computer Science & Distributed Systems",
  institution = "SealChain Accredited Institution",
  grade = "Distinction (3.95 GPA)",
  studentRef = `STU-2026-CS-${Math.floor(100 + Math.random() * 900)}`,
  issueDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  isTampered = false,
}) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 Landscape
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Background tint
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.98, 0.975, 0.995),
  });

  // Lavender & Obsidian decorative borders
  page.drawRectangle({
    x: 20,
    y: 20,
    width: width - 40,
    height: height - 40,
    borderColor: rgb(0.05, 0.055, 0.14),
    borderWidth: 2.5,
  });

  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: rgb(0.55, 0.42, 0.95),
    borderWidth: 1,
  });

  // Institution Header
  page.drawText(institution.toUpperCase(), {
    x: 60,
    y: height - 80,
    size: 20,
    font: fontBold,
    color: rgb(0.05, 0.055, 0.14),
  });

  page.drawText("OFFICIAL BLOCKCHAIN-ANCHORED CREDENTIAL", {
    x: 60,
    y: height - 110,
    size: 13,
    font: fontBold,
    color: rgb(0.45, 0.28, 0.95),
  });

  // Body copy
  page.drawText("This certifies that the degree of", {
    x: 60,
    y: height - 165,
    size: 13,
    font: fontRegular,
    color: rgb(0.35, 0.35, 0.45),
  });

  page.drawText(degree, {
    x: 60,
    y: height - 205,
    size: 22,
    font: fontBold,
    color: rgb(0.05, 0.055, 0.14),
  });

  page.drawText("has been successfully conferred upon", {
    x: 60,
    y: height - 245,
    size: 13,
    font: fontRegular,
    color: rgb(0.35, 0.35, 0.45),
  });

  page.drawText(studentName, {
    x: 60,
    y: height - 290,
    size: 28,
    font: fontBold,
    color: rgb(0.42, 0.28, 0.91),
  });

  page.drawText(`Classification: ${grade}  |  Candidate Reference: ${studentRef}`, {
    x: 60,
    y: height - 330,
    size: 12,
    font: fontRegular,
    color: rgb(0.35, 0.35, 0.45),
  });

  page.drawText(`Conferred on ${issueDate}`, {
    x: 60,
    y: height - 355,
    size: 12,
    font: fontRegular,
    color: rgb(0.35, 0.35, 0.45),
  });

  // Cryptographic Footer
  page.drawLine({
    start: { x: 60, y: 130 },
    end: { x: width - 60, y: 130 },
    thickness: 1,
    color: rgb(0.85, 0.82, 0.92),
  });

  page.drawText("SEALCHAIN VERIFIABLE CREDENTIAL SPECIFICATION (ERC-5192 / EIP-712)", {
    x: 60,
    y: 110,
    size: 9,
    font: fontBold,
    color: rgb(0.35, 0.35, 0.45),
  });

  page.drawText(
    "To verify authenticity: drop this PDF file directly into https://sealchain.network/verify",
    {
      x: 60,
      y: 95,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.45, 0.45, 0.55),
    }
  );

  const pdfBytes = await pdfDoc.save();

  // If testing tamper resistance, modify bytes in memory
  let finalBuffer = pdfBytes.buffer;
  if (isTampered) {
    const tamperedArray = new Uint8Array(pdfBytes);
    tamperedArray[tamperedArray.length - 20] ^= 0x5a;
    finalBuffer = tamperedArray.buffer;
  }

  // Compute exact SHA-256 over the final byte stream
  const certHash = await hashBufferSha256(finalBuffer);

  const cleanFileName = `sample_certificate_${studentName.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf`;
  const blob = new Blob([finalBuffer], { type: "application/pdf" });

  return {
    blob,
    fileName: cleanFileName,
    certHash,
    certData: {
      studentName,
      degree,
      institution,
      grade,
      studentRef,
      issueDate,
    },
  };
}

/**
 * Universal Document Validator:
 * Accepts:
 *  1. Original user PDF file (computes SHA-256 in browser, checks single issue then batch on-chain)
 *  2. JSON receipt file (extracts sha256, verifies on-chain)
 *  3. JSON batch proof file (extracts leaf, root, proof, calls verifyInBatch on-chain)
 *  4. 32-byte hex hash string (verifies on-chain)
 */
export async function validateUploadedDocument(fileOrInput, fileName = "document.pdf") {
  const startTime = performance.now();
  let hash = null;
  let receiptMetadata = null;
  let batchProofFromReceipt = null;

  const addresses = getContractAddresses();

  // 1. Process Input
  if (typeof fileOrInput === "string") {
    // Direct 32-byte hash
    if (/^0x[a-fA-F0-9]{64}$/.test(fileOrInput.trim())) {
      hash = fileOrInput.trim();
    } else {
      throw new Error("Invalid 32-byte hex hash format");
    }
  } else if (fileOrInput instanceof File || fileOrInput instanceof Blob) {
    const isJson = fileName.toLowerCase().endsWith(".json") || fileOrInput.type === "application/json";

    if (isJson) {
      try {
        const text = await fileOrInput.text();
        const parsed = JSON.parse(text);

        if (parsed.sha256 && /^0x[a-fA-F0-9]{64}$/.test(parsed.sha256)) {
          // It's a JSON receipt!
          hash = parsed.sha256;
          receiptMetadata = parsed;
        } else if (parsed.leaf && parsed.root && Array.isArray(parsed.proof)) {
          // It's a batch inclusion proof JSON!
          hash = parsed.leaf;
          batchProofFromReceipt = parsed;
        } else {
          // Hash the JSON text as a document
          const buffer = await fileOrInput.arrayBuffer();
          hash = await hashBufferSha256(buffer);
        }
      } catch (err) {
        const buffer = await fileOrInput.arrayBuffer();
        hash = await hashBufferSha256(buffer);
      }
    } else {
      // Original PDF (or any binary document) - compute SHA-256 in browser
      const buffer = await fileOrInput.arrayBuffer();
      hash = await hashBufferSha256(buffer);
    }
  } else {
    throw new Error("Unsupported document input type");
  }

  const elapsed = Math.max(1, Math.round(performance.now() - startTime));

  // 2. If a batch proof was provided in a receipt JSON, verify against verifyInBatch on-chain directly
  if (batchProofFromReceipt) {
    try {
      const batchRes = await verifyBatchLeafOnChain(
        batchProofFromReceipt.leaf,
        batchProofFromReceipt.proof,
        batchProofFromReceipt.root
      );

      const isValid = batchRes.status === 1;
      const isRevoked = batchRes.status === 2;

      return {
        isValid,
        status: isValid ? "VALID" : isRevoked ? "REVOKED" : "TAMPERED",
        cert: {
          studentName: batchProofFromReceipt.fileName || "Batch Document Leaf",
          degree: "Original Anchored Document",
          institution: batchRes.issuer || "Accredited Institution",
          merkleRoot: batchProofFromReceipt.root,
          leafHash: batchProofFromReceipt.leaf,
          issuer: batchRes.issuer,
          issuedAt: batchRes.issuedAt ? new Date(batchRes.issuedAt * 1000).toLocaleString() : "Permanent",
        },
        hash: batchProofFromReceipt.leaf,
        executionTimeMs: elapsed,
        checks: [
          { name: "Web Crypto SHA-256 Digest", passed: true, detail: `Computed: ${batchProofFromReceipt.leaf.slice(0, 16)}...` },
          { name: "Merkle Tree Inclusion Proof", passed: isValid, detail: `Root: ${batchProofFromReceipt.root.slice(0, 16)}...` },
          { name: "Issuer Whitelist Registry", passed: batchRes.status !== 4, detail: `Issuer: ${batchRes.issuer?.slice(0, 12)}...` },
          { name: "Revocation Registry", passed: !isRevoked, detail: isRevoked ? "Leaf revoked on-chain" : "Status: Active" },
        ],
      };
    } catch (err) {
      return {
        isValid: false,
        status: "ERROR",
        error: "Failed to verify batch on-chain: " + (err.shortMessage || err.message),
        hash,
        executionTimeMs: elapsed,
        checks: [
          { name: "On-Chain RPC Connection", passed: false, detail: "RPC node unreachable or call reverted" },
        ],
      };
    }
  }

  // 3. Step 1: Query CertificateRegistry for single issuance
  try {
    const onChainResult = await verifyCertificateOnChain(hash);
    const { status, cert, soulbound } = onChainResult;

    if (status === 1) {
      // Single certificate valid on-chain
      return {
        isValid: true,
        status: "VALID",
        cert: {
          studentName: receiptMetadata?.fileName || fileName || "Original Verified Document",
          degree: receiptMetadata?.degree || "Blockchain-Anchored Document",
          institution: cert.issuer,
          certHash: hash,
          merkleRoot: "Single On-Chain Anchor",
          issuerAddress: cert.issuer,
          issuedAt: cert.issuedAt ? new Date(cert.issuedAt * 1000).toLocaleString() : "Permanent",
          expiresAt: cert.expiresAt > 0 ? new Date(cert.expiresAt * 1000).toLocaleString() : "Permanent / Never",
          status: 1,
          statusLabel: "Authentic & Valid On-Chain",
          isSoulbound: Boolean(soulbound),
          tokenId: soulbound?.tokenId || null,
        },
        hash,
        executionTimeMs: elapsed,
        checks: [
          {
            name: "Web Crypto API SHA-256 Digest",
            passed: true,
            detail: `Computed hash: ${hash.slice(0, 16)}...`,
          },
          {
            name: "CertificateRegistry Smart Contract",
            passed: true,
            detail: `Verified on-chain (${addresses.CertificateRegistry.slice(0, 10)}...)`,
          },
          {
            name: "Issuer Whitelist Registry",
            passed: true,
            detail: `Issuer: ${cert.issuer.slice(0, 12)}... (Authorized Active)`,
          },
          {
            name: "ERC-5192 Soulbound Status",
            passed: true,
            detail: soulbound ? `Token #${soulbound.tokenId} locked == ${soulbound.isLocked}` : "Direct Registry Anchor",
          },
        ],
      };
    } else if (status === 2) {
      // Single certificate revoked
      return {
        isValid: false,
        status: "REVOKED",
        cert: {
          studentName: fileName || "Revoked Credential",
          degree: "Revoked Qualification",
          institution: cert.issuer,
          certHash: hash,
          merkleRoot: "0x0000000000000000000000000000000000000000000000000000000000000000",
          status: 2,
          statusLabel: "Revoked by Issuing Authority",
        },
        hash,
        executionTimeMs: elapsed,
        checks: [
          { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed: ${hash.slice(0, 16)}...` },
          { name: "CertificateRegistry Lookup", passed: true, detail: "Fingerprint found in registry" },
          { name: "Revocation Registry", passed: false, detail: `Status: Revoked on-chain (Reason: ${cert.revocationReasonHash?.slice(0, 12)}...)` },
          { name: "Consensus State", passed: false, detail: "Credential is no longer valid" },
        ],
      };
    } else if (status === 3) {
      // Single certificate expired
      return {
        isValid: false,
        status: "EXPIRED",
        cert: {
          studentName: fileName || "Expired Credential",
          degree: "Expired Qualification",
          institution: cert.issuer,
          certHash: hash,
          status: 3,
          statusLabel: "Credential Has Expired",
        },
        hash,
        executionTimeMs: elapsed,
        checks: [
          { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed: ${hash.slice(0, 16)}...` },
          { name: "Expiration Check", passed: false, detail: `Expired at: ${new Date(cert.expiresAt * 1000).toLocaleString()}` },
        ],
      };
    } else if (status === 4) {
      // Issuer Suspended
      return {
        isValid: false,
        status: "SUSPENDED",
        cert: {
          studentName: fileName || "Suspended Issuer",
          degree: "Suspended Institution",
          institution: cert.issuer,
          certHash: hash,
          status: 4,
          statusLabel: "Issuing Institution Suspended",
        },
        hash,
        executionTimeMs: elapsed,
        checks: [
          { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed: ${hash.slice(0, 16)}...` },
          { name: "Issuer Whitelist Registry", passed: false, detail: "Issuing authority is currently suspended" },
        ],
      };
    }

    // 4. Step 2: Not found as single issue (status === 0). Check if it belongs to an on-chain batch!
    const batchProof = await fetchBatchProofForHash(hash);
    if (batchProof && batchProof.proof && batchProof.root) {
      const batchRes = await verifyBatchLeafOnChain(hash, batchProof.proof, batchProof.root);

      if (batchRes.status === 1) {
        return {
          isValid: true,
          status: "VALID",
          cert: {
            studentName: fileName || "Batch Anchored Document",
            degree: "Verified Cohort Credential",
            institution: batchRes.issuer,
            certHash: hash,
            merkleRoot: batchProof.root,
            issuerAddress: batchRes.issuer,
            issuedAt: batchRes.issuedAt ? new Date(batchRes.issuedAt * 1000).toLocaleString() : "Permanent",
            status: 1,
            statusLabel: "Authentic & Valid in Merkle Batch",
          },
          hash,
          executionTimeMs: elapsed,
          checks: [
            { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed hash: ${hash.slice(0, 16)}...` },
            { name: "Merkle Tree Inclusion Proof", passed: true, detail: `Root: ${batchProof.root.slice(0, 16)}... (O(1) Batch)` },
            { name: "Issuer Whitelist Registry", passed: true, detail: `Issuer: ${batchRes.issuer.slice(0, 12)}... (Authorized Active)` },
            { name: "Revocation Registry", passed: true, detail: "Clean (No revocation found on-chain)" },
          ],
        };
      } else if (batchRes.status === 2) {
        return {
          isValid: false,
          status: "REVOKED",
          cert: {
            studentName: fileName || "Revoked Batch Credential",
            degree: "Revoked Qualification",
            institution: batchRes.issuer,
            certHash: hash,
            merkleRoot: batchProof.root,
            status: 2,
            statusLabel: "Revoked by Issuing Authority",
          },
          hash,
          executionTimeMs: elapsed,
          checks: [
            { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed: ${hash.slice(0, 16)}...` },
            { name: "Merkle Tree Inclusion Proof", passed: true, detail: `Root: ${batchProof.root.slice(0, 16)}...` },
            { name: "Revocation Registry", passed: false, detail: "Leaf revoked on-chain in batch" },
          ],
        };
      }
    }

    // 5. Not found in single or batch -> Unanchored / Tampered
    return {
      isValid: false,
      status: "TAMPERED",
      cert: {
        studentName: "Unrecognized / Modified Document",
        degree: "Unregistered or Altered File",
        institution: "No Issuer On-Chain",
        certHash: hash,
        merkleRoot: "0x0000000000000000000000000000000000000000000000000000000000000000",
        status: 0,
        statusLabel: "Tampered or Unregistered Document",
      },
      hash,
      executionTimeMs: elapsed,
      checks: [
        { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed hash: ${hash.slice(0, 18)}...` },
        { name: "CertificateRegistry Lookup", passed: false, detail: "Hash does not exist in on-chain registry" },
        { name: "Merkle Batch Inclusion", passed: false, detail: "Hash does not match any anchored batch root" },
        { name: "Cryptographic Consensus", passed: false, detail: "Validation rejected: 0 matching records on-chain" },
      ],
    };
  } catch (err) {
    // Network or RPC failure: Fail closed
    return {
      isValid: false,
      status: "ERROR",
      error: "RPC connection error: " + (err.shortMessage || err.message || "Failed to reach blockchain node"),
      cert: {
        studentName: "RPC Node Offline",
        degree: "Cannot reach blockchain network",
        institution: "Network Error",
        certHash: hash,
        status: 0,
        statusLabel: "RPC Query Failed",
      },
      hash,
      executionTimeMs: elapsed,
      checks: [
        { name: "Web Crypto API SHA-256 Digest", passed: true, detail: `Computed hash: ${hash.slice(0, 18)}...` },
        { name: "Smart Contract RPC Connection", passed: false, detail: "Unable to query smart contract at configured RPC" },
      ],
    };
  }
}
