const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("==================================================");
  console.log("SealChain: Seeding Local Blockchain State");
  console.log("==================================================");

  const [admin, issuer, student] = await hre.ethers.getSigners();
  console.log("Admin Account:   ", admin.address);
  console.log("Issuer Account:  ", issuer.address);
  console.log("Student Account: ", student.address);

  // Load deployment addresses
  const deploymentFile = path.join(__dirname, "..", "deployments", `${hre.network.name}.json`);
  let deployments;

  if (fs.existsSync(deploymentFile)) {
    deployments = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
    console.log(`Loaded deployments from ${deploymentFile}`);
  } else {
    console.log("No deployments file found for network:", hre.network.name);
    console.log("Deploying fresh contract suite for seeding...");
    
    // Deploy forwarder
    const Forwarder = await hre.ethers.getContractFactory("SealChainForwarder");
    const forwarder = await Forwarder.deploy();
    await forwarder.waitForDeployment();

    // Deploy IssuerRegistry
    const IssuerRegistry = await hre.ethers.getContractFactory("IssuerRegistry");
    const issuerRegistry = await IssuerRegistry.deploy(admin.address);
    await issuerRegistry.waitForDeployment();

    // Deploy CertificateRegistry
    const CertificateRegistry = await hre.ethers.getContractFactory("CertificateRegistry");
    const certRegistry = await CertificateRegistry.deploy(
      admin.address,
      await issuerRegistry.getAddress(),
      await forwarder.getAddress()
    );
    await certRegistry.waitForDeployment();

    // Deploy SoulboundCertificate
    const SoulboundCertificate = await hre.ethers.getContractFactory("SoulboundCertificate");
    const soulbound = await SoulboundCertificate.deploy(
      admin.address,
      await issuerRegistry.getAddress()
    );
    await soulbound.waitForDeployment();

    deployments = {
      network: hre.network.name,
      contracts: {
        SealChainForwarder: await forwarder.getAddress(),
        IssuerRegistry: await issuerRegistry.getAddress(),
        CertificateRegistry: await certRegistry.getAddress(),
        SoulboundCertificate: await soulbound.getAddress(),
      }
    };
  }

  const issuerRegistry = await hre.ethers.getContractAt(
    "IssuerRegistry",
    deployments.contracts.IssuerRegistry,
    admin
  );

  const certRegistry = await hre.ethers.getContractAt(
    "CertificateRegistry",
    deployments.contracts.CertificateRegistry,
    issuer
  );

  const soulbound = await hre.ethers.getContractAt(
    "SoulboundCertificate",
    deployments.contracts.SoulboundCertificate,
    issuer
  );

  // 1. Authorize Issuers
  for (const acct of [admin, issuer]) {
    const isAlreadyIssuer = await issuerRegistry.isActiveIssuer(acct.address);
    if (!isAlreadyIssuer) {
      console.log(`\n1. Registering ${acct.address} as authorized issuer...`);
      const tx = await issuerRegistry.addIssuer(
        acct.address,
        "ipfs://QmSealChainUniversityLegalRegistryRecord2026"
      );
      await tx.wait();
      console.log("   Issuer registered successfully:", acct.address);
    } else {
      console.log(`\n1. Issuer already active: ${acct.address}`);
    }
  }

  // 2. Issue a Single Certificate
  const sampleCertId = "CERT-2026-CS-0042";
  const sampleCertHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes(sampleCertId));
  console.log("\n2. Anchoring single certificate...");
  console.log("   Cert Hash:", sampleCertHash);

  try {
    const txCert = await certRegistry.issue(sampleCertHash, 0); // 0 = never expires
    await txCert.wait();
    console.log("   Single certificate anchored on-chain successfully!");
  } catch (err) {
    if (err.message && err.message.includes("AlreadyIssued")) {
      console.log("   Certificate already anchored previously.");
    } else {
      console.warn("   Notice:", err.message);
    }
  }

  // 3. Issue a Merkle Batch
  const sampleMerkleRoot = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("SEALCHAIN-BATCH-SPRING-2026"));
  console.log("\n3. Anchoring batch with Merkle root...");
  console.log("   Merkle Root:", sampleMerkleRoot);

  try {
    const txBatch = await certRegistry.issueBatch(
      sampleMerkleRoot,
      250, // 250 certificates in this batch
      "ipfs://QmBatchManifestSpring2026GraduateCohort"
    );
    await txBatch.wait();
    console.log("   Batch (250 credentials) anchored on-chain with O(1) gas!");
  } catch (err) {
    if (err.message && err.message.includes("BatchAlreadyExists")) {
      console.log("   Batch root already anchored previously.");
    } else {
      console.warn("   Notice:", err.message);
    }
  }

  // 4. Mint Soulbound NFT to Student
  console.log("\n4. Minting ERC-5192 Soulbound Credential NFT to student...");
  try {
    const mintTx = await soulbound.mint(
      student.address,
      sampleCertHash,
      "ipfs://QmVerifiableCredentialDegreeCertificate2026"
    );
    await mintTx.wait();
    console.log("   Soulbound credential minted to:", student.address);
  } catch (err) {
    if (err.message && err.message.includes("AlreadyMinted")) {
      console.log("   Soulbound credential already minted for this cert hash.");
    } else {
      console.warn("   Notice:", err.message);
    }
  }

  console.log("\n==================================================");
  console.log("Seeding complete! State is ready for verification testing.");
  console.log("==================================================");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

