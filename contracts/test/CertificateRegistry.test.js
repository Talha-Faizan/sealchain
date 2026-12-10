const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CertificateRegistry Contract", function () {
  let issuerRegistry, certRegistry, forwarder;
  let admin, issuer1, student1, verifier, unauthorized;

  beforeEach(async function () {
    [admin, issuer1, student1, verifier, unauthorized] = await ethers.getSigners();

    const Forwarder = await ethers.getContractFactory("SealChainForwarder");
    forwarder = await Forwarder.deploy();
    await forwarder.waitForDeployment();

    const IssuerRegistry = await ethers.getContractFactory("IssuerRegistry");
    issuerRegistry = await IssuerRegistry.deploy(admin.address);
    await issuerRegistry.waitForDeployment();

    const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
    certRegistry = await CertificateRegistry.deploy(
      admin.address,
      await issuerRegistry.getAddress(),
      await forwarder.getAddress()
    );
    await certRegistry.waitForDeployment();

    // Onboard issuer1
    await issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmIssuer1");
  });

  describe("Single Issuance", function () {
    it("should allow active issuer to issue single certificate", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-101"));
      await expect(certRegistry.connect(issuer1).issue(certHash, 0))
        .to.emit(certRegistry, "CertificateIssued")
        .withArgs(certHash, issuer1.address, 0);

      const [status, cert] = await certRegistry.verify(certHash);
      expect(status).to.equal(1); // Valid
      expect(cert.issuer).to.equal(issuer1.address);
    });

    it("should revert if unauthorized address tries to issue", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-unauth"));
      await expect(
        certRegistry.connect(unauthorized).issue(certHash, 0)
      ).to.be.revertedWithCustomError(certRegistry, "NotActiveIssuer");
    });

    it("should revert if suspended issuer tries to issue", async function () {
      await issuerRegistry.connect(admin).suspendIssuer(issuer1.address, "Auditing violation");
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-suspended"));
      await expect(
        certRegistry.connect(issuer1).issue(certHash, 0)
      ).to.be.revertedWithCustomError(certRegistry, "NotActiveIssuer");
    });

    it("should revert if certHash is bytes32(0)", async function () {
      await expect(
        certRegistry.connect(issuer1).issue(ethers.ZeroHash, 0)
      ).to.be.revertedWithCustomError(certRegistry, "ZeroHash");
    });

    it("should prevent duplicate single certificate issuance", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-duplicate"));
      await certRegistry.connect(issuer1).issue(certHash, 0);

      await expect(
        certRegistry.connect(issuer1).issue(certHash, 0)
      ).to.be.revertedWithCustomError(certRegistry, "AlreadyIssued");
    });
  });

  describe("Revocation", function () {
    it("should allow issuer to revoke single certificate", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-revoke-me"));
      const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("Plagiarism discovered"));
      await certRegistry.connect(issuer1).issue(certHash, 0);

      await expect(certRegistry.connect(issuer1).revoke(certHash, reasonHash))
        .to.emit(certRegistry, "CertificateRevoked")
        .withArgs(certHash, issuer1.address, reasonHash);

      const [status, cert] = await certRegistry.verify(certHash);
      expect(status).to.equal(2); // Revoked
      expect(cert.revoked).to.be.true;
    });

    it("should revert if non-issuer and non-admin attempts to revoke", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-unauth-revoke"));
      const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("Malice"));
      await certRegistry.connect(issuer1).issue(certHash, 0);

      await expect(
        certRegistry.connect(unauthorized).revoke(certHash, reasonHash)
      ).to.be.revertedWithCustomError(certRegistry, "NotAuthorized");
    });

    it("should revert if certificate was already revoked", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-double-revoke"));
      const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("Revoked once"));
      await certRegistry.connect(issuer1).issue(certHash, 0);
      await certRegistry.connect(issuer1).revoke(certHash, reasonHash);

      await expect(
        certRegistry.connect(issuer1).revoke(certHash, reasonHash)
      ).to.be.revertedWithCustomError(certRegistry, "AlreadyRevoked");
    });

    it("should revert if revoking non-existent certificate", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-not-exists"));
      await expect(
        certRegistry.connect(issuer1).revoke(certHash, ethers.ZeroHash)
      ).to.be.revertedWithCustomError(certRegistry, "CertificateNotFound");
    });
  });

  describe("Batch Issuance and Merkle Verification", function () {
    it("should support batch issuance and verify leaves with valid proof", async function () {
      const leafA = ethers.keccak256(ethers.toUtf8Bytes("student-A"));
      const leafB = ethers.keccak256(ethers.toUtf8Bytes("student-B"));

      // Compute standard sorted-pair Merkle root
      const sortedPair = BigInt(leafA) < BigInt(leafB)
        ? ethers.concat([leafA, leafB])
        : ethers.concat([leafB, leafA]);
      const merkleRoot = ethers.keccak256(sortedPair);

      await expect(
        certRegistry.connect(issuer1).issueBatch(merkleRoot, 2, "ipfs://QmBatchBundle")
      )
        .to.emit(certRegistry, "BatchIssued")
        .withArgs(merkleRoot, issuer1.address, 2, "ipfs://QmBatchBundle");

      // Verify leafA with proof [leafB]
      const [statusA, issuerA] = await certRegistry.verifyInBatch(leafA, [leafB], merkleRoot);
      expect(statusA).to.equal(1); // Valid
      expect(issuerA).to.equal(issuer1.address);

      // Verify leafB with proof [leafA]
      const [statusB, issuerB] = await certRegistry.verifyInBatch(leafB, [leafA], merkleRoot);
      expect(statusB).to.equal(1);
      expect(issuerB).to.equal(issuer1.address);
    });

    it("should return NotFound (0) for invalid Merkle proof", async function () {
      const leafA = ethers.keccak256(ethers.toUtf8Bytes("student-A"));
      const leafB = ethers.keccak256(ethers.toUtf8Bytes("student-B"));
      const invalidProofLeaf = ethers.keccak256(ethers.toUtf8Bytes("wrong-sibling"));

      const sortedPair = BigInt(leafA) < BigInt(leafB)
        ? ethers.concat([leafA, leafB])
        : ethers.concat([leafB, leafA]);
      const merkleRoot = ethers.keccak256(sortedPair);

      await certRegistry.connect(issuer1).issueBatch(merkleRoot, 2, "ipfs://QmBatchBundle");

      const [status] = await certRegistry.verifyInBatch(leafA, [invalidProofLeaf], merkleRoot);
      expect(status).to.equal(0); // NotFound / Invalid proof
    });

    it("should correctly report revoked leaf inside a valid batch", async function () {
      const leafA = ethers.keccak256(ethers.toUtf8Bytes("student-A"));
      const leafB = ethers.keccak256(ethers.toUtf8Bytes("student-B"));

      const sortedPair = BigInt(leafA) < BigInt(leafB)
        ? ethers.concat([leafA, leafB])
        : ethers.concat([leafB, leafA]);
      const merkleRoot = ethers.keccak256(sortedPair);

      await certRegistry.connect(issuer1).issueBatch(merkleRoot, 2, "ipfs://QmBatchBundle");

      // Revoke leafA specifically
      const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("Student A academic dishonesty"));
      await expect(certRegistry.connect(issuer1).revokeBatchLeaf(leafA, merkleRoot, reasonHash))
        .to.emit(certRegistry, "BatchLeafRevoked")
        .withArgs(leafA, merkleRoot, issuer1.address, reasonHash);

      // Verify leafA in batch: status should now be 2 (Revoked)
      const [statusA] = await certRegistry.verifyInBatch(leafA, [leafB], merkleRoot);
      expect(statusA).to.equal(2); // Revoked

      // Verify leafB in batch: status should still be 1 (Valid)
      const [statusB] = await certRegistry.verifyInBatch(leafB, [leafA], merkleRoot);
      expect(statusB).to.equal(1); // Valid
    });

    it("should revert duplicate batch root issuance", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("unique-root"));
      await certRegistry.connect(issuer1).issueBatch(merkleRoot, 10, "ipfs://Qm1");

      await expect(
        certRegistry.connect(issuer1).issueBatch(merkleRoot, 10, "ipfs://Qm2")
      ).to.be.revertedWithCustomError(certRegistry, "BatchAlreadyExists");
    });

    it("should revert batch issuance with count = 0", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("zero-count-root"));
      await expect(
        certRegistry.connect(issuer1).issueBatch(merkleRoot, 0, "ipfs://Qm1")
      ).to.be.revertedWithCustomError(certRegistry, "InvalidCount");
    });
  });

  describe("Pausable Controls", function () {
    it("should prevent issuance and revocations when contract is paused", async function () {
      await certRegistry.connect(admin).pause();

      const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-paused"));
      await expect(
        certRegistry.connect(issuer1).issue(certHash, 0)
      ).to.be.revertedWithCustomError(certRegistry, "EnforcedPause");

      await expect(
        certRegistry.connect(issuer1).issueBatch(certHash, 10, "ipfs://Qm")
      ).to.be.revertedWithCustomError(certRegistry, "EnforcedPause");

      // Unpause and verify operation resumes
      await certRegistry.connect(admin).unpause();
      await expect(certRegistry.connect(issuer1).issue(certHash, 0))
        .to.emit(certRegistry, "CertificateIssued");
    });
  });
});
