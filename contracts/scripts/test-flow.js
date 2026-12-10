const { ethers } = require("hardhat");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts, rgb } = require("../../server/node_modules/pdf-lib");
const { MerkleTree } = require("../../server/node_modules/merkletreejs");
const keccak256 = require("../../server/node_modules/keccak256");

async function generateTestPdf(studentName, degree, institution) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([600, 400]);

  page.drawText("CERTIFICATE OF COMPLETION", {
    x: 150,
    y: 320,
    size: 20,
    font: boldFont,
    color: rgb(0.1, 0.1, 0.2),
  });

  page.drawText(`This certifies that ${studentName}`, {
    x: 100,
    y: 250,
    size: 14,
    font: font,
    color: rgb(0.2, 0.2, 0.3),
  });

  page.drawText(`has successfully fulfilled requirements for ${degree}`, {
    x: 100,
    y: 220,
    size: 12,
    font: font,
    color: rgb(0.2, 0.2, 0.3),
  });

  page.drawText(`Conferred by ${institution}`, {
    x: 100,
    y: 180,
    size: 12,
    font: boldFont,
    color: rgb(0.4, 0.2, 0.8),
  });

  const pdfBytes = await doc.save();
  return Buffer.from(pdfBytes);
}

function sha256Hex(buffer) {
  return "0x" + crypto.createHash("sha256").update(buffer).digest("hex");
}

async function main() {
  console.log("==================================================");
  console.log("SealChain Phase 5: Live Cryptographic & On-Chain Flow Test");
  console.log("==================================================");

  const [admin, issuer] = await ethers.getSigners();
  console.log("Connected Issuer Address:", issuer.address);

  // Load deployed addresses
  const deployPath = path.join(__dirname, "..", "deployments", "localhost.json");
  const deployments = JSON.parse(fs.readFileSync(deployPath, "utf8"));
  const certRegistryAddress = deployments.contracts.CertificateRegistry;
  console.log("CertificateRegistry Address:", certRegistryAddress);

  const certRegistry = await ethers.getContractAt(
    "CertificateRegistry",
    certRegistryAddress,
    issuer
  );

  // Step 1: Generate a real PDF document
  console.log("\n[Step 1] Generating real certificate PDF...");
  const pdfBytes = await generateTestPdf(
    "Maya Lin",
    "Master of Science in Cybersecurity",
    "SealChain Academic Consortium"
  );
  console.log(`  PDF byte length: ${pdfBytes.length} bytes`);

  // Step 2: Compute real SHA-256 of the PDF bytes
  const certHash = sha256Hex(pdfBytes);
  console.log("  Computed SHA-256 Digest:", certHash);

  // Step 3: Verify BEFORE issuance (Expect status: 0 - NotFound)
  console.log("\n[Step 2] Querying on-chain before issuance...");
  let resBefore = await certRegistry.verify(certHash);
  console.log(`  Initial status on-chain: ${resBefore[0]} (Expected 0 = NotFound)`);
  if (resBefore[0] !== 0n) {
    throw new Error(`Expected 0, got ${resBefore[0]}`);
  }

  // Step 4: Issue single certificate on-chain
  console.log("\n[Step 3] Issuing single certificate on-chain...");
  const txIssue = await certRegistry.issue(certHash, 0); // 0 = never expires
  await txIssue.wait();
  console.log("  Transaction confirmed:", txIssue.hash);

  // Step 5: Verify AFTER issuance (Expect status: 1 - Valid)
  console.log("\n[Step 4] Querying on-chain after issuance...");
  let resAfter = await certRegistry.verify(certHash);
  console.log(`  On-chain status: ${resAfter[0]} (Expected 1 = Valid)`);
  console.log(`  Issuer recorded: ${resAfter[1].issuer}`);
  console.log(`  Revoked: ${resAfter[1].revoked}`);
  if (resAfter[0] !== 1n || resAfter[1].revoked !== false) {
    throw new Error(`Expected valid status 1, got ${resAfter[0]}`);
  }

  // Step 6: Tamper with 1 byte of the PDF
  console.log("\n[Step 5] Simulating tampering: modifying 1 byte in the PDF buffer...");
  const tamperedBytes = Buffer.from(pdfBytes);
  tamperedBytes[150] ^= 0xff; // flip bits in byte 150
  const tamperedHash = sha256Hex(tamperedBytes);
  console.log("  Original Hash: ", certHash);
  console.log("  Tampered Hash: ", tamperedHash);

  let resTampered = await certRegistry.verify(tamperedHash);
  console.log(`  Tampered PDF on-chain status: ${resTampered[0]} (Expected 0 = NotFound / Tampered)`);
  if (resTampered[0] !== 0n) {
    throw new Error(`Tampered hash must return 0, got ${resTampered[0]}`);
  }

  // Step 7: Drop unrelated PDF (e.g. resume / dummy file)
  console.log("\n[Step 6] Testing unrelated document (e.g. resume.pdf)...");
  const unrelatedBytes = Buffer.from("DUMMY_RESUME_CONTENT_JOHN_DOE_2026");
  const unrelatedHash = sha256Hex(unrelatedBytes);
  let resUnrelated = await certRegistry.verify(unrelatedHash);
  console.log(`  Unrelated document status: ${resUnrelated[0]} (Expected 0 = NotFound / Unverified)`);
  if (resUnrelated[0] !== 0n) {
    throw new Error(`Unrelated document must return 0, got ${resUnrelated[0]}`);
  }

  // Step 8: Revoke certificate
  console.log("\n[Step 7] Revoking the certificate on-chain...");
  const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("Credential recalled for correction"));
  const txRevoke = await certRegistry.revoke(certHash, reasonHash);
  await txRevoke.wait();
  console.log("  Revocation transaction confirmed:", txRevoke.hash);

  // Step 9: Verify after revocation (Expect status: 2 - Revoked)
  console.log("\n[Step 8] Querying on-chain after revocation...");
  let resRevoked = await certRegistry.verify(certHash);
  console.log(`  Revoked certificate status: ${resRevoked[0]} (Expected 2 = Revoked)`);
  console.log(`  Revoked boolean: ${resRevoked[1].revoked}`);
  if (resRevoked[0] !== 2n || resRevoked[1].revoked !== true) {
    throw new Error(`Expected revoked status 2, got ${resRevoked[0]}`);
  }

  // Step 10: Merkle batch test with OpenZeppelin sorted-pair hashing
  console.log("\n[Step 9] Testing Merkle batch issuance & proof verification...");

  const leaves = [
    keccak256("STUDENT-001-DEGREE-RECORD"),
    keccak256("STUDENT-002-DEGREE-RECORD"),
    keccak256("STUDENT-003-DEGREE-RECORD"),
    keccak256("STUDENT-004-DEGREE-RECORD"),
  ];

  const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
  const root = "0x" + tree.getRoot().toString("hex");
  console.log("  Generated Merkle Root:", root);

  const txBatch = await certRegistry.issueBatch(root, leaves.length, "ipfs://QmBatchManifestTest");
  await txBatch.wait();
  console.log("  Batch anchored on-chain!");

  // Verify leaf #1 with valid proof
  const leaf1Hex = "0x" + leaves[1].toString("hex");
  const proof1 = tree.getProof(leaves[1]).map(p => "0x" + p.data.toString("hex"));

  const batchVerifyValid = await certRegistry.verifyInBatch(leaf1Hex, proof1, root);
  console.log(`  Leaf #1 verification status: ${batchVerifyValid[0]} (Expected 1 = Valid)`);
  if (batchVerifyValid[0] !== 1n) {
    throw new Error(`Batch leaf verification failed`);
  }

  // Verify leaf #1 with invalid proof (tampered proof)
  const invalidProof = [...proof1];
  invalidProof[0] = ethers.ZeroHash;
  const batchVerifyInvalid = await certRegistry.verifyInBatch(leaf1Hex, invalidProof, root);
  console.log(`  Leaf with invalid proof status: ${batchVerifyInvalid[0]} (Expected 0 = NotFound / Invalid)`);
  if (batchVerifyInvalid[0] !== 0n) {
    throw new Error(`Invalid proof must return 0`);
  }

  console.log("\n==================================================");
  console.log("ALL REAL FLOW TESTS PASSED SUCCESSFULLY!");
  console.log("1. Issued PDF -> VALID (status 1)");
  console.log("2. Tampered PDF -> TAMPERED (status 0)");
  console.log("3. Unrelated PDF -> UNVERIFIED (status 0)");
  console.log("4. Revoked PDF -> REVOKED (status 2)");
  console.log("5. Merkle Batch Leaf -> VALID (status 1)");
  console.log("6. Invalid Merkle Proof -> REJECTED (status 0)");
  console.log("==================================================");
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exitCode = 1;
});
