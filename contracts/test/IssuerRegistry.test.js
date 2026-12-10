const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("IssuerRegistry Contract", function () {
  let issuerRegistry;
  let admin, issuer1, unauth;

  beforeEach(async function () {
    [admin, issuer1, unauth] = await ethers.getSigners();
    const IssuerRegistry = await ethers.getContractFactory("IssuerRegistry");
    issuerRegistry = await IssuerRegistry.deploy(admin.address);
    await issuerRegistry.waitForDeployment();
  });

  it("should revert if initialized with zero address admin", async function () {
    const IssuerRegistry = await ethers.getContractFactory("IssuerRegistry");
    await expect(
      IssuerRegistry.deploy(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(issuerRegistry, "ZeroAddress");
  });

  it("should initialize admin with DEFAULT_ADMIN_ROLE", async function () {
    const DEFAULT_ADMIN_ROLE = await issuerRegistry.DEFAULT_ADMIN_ROLE();
    expect(await issuerRegistry.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
  });

  it("should allow admin to onboard a new institution", async function () {
    await expect(issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmMetadata1"))
      .to.emit(issuerRegistry, "IssuerAdded")
      .withArgs(issuer1.address, "ipfs://QmMetadata1");

    expect(await issuerRegistry.isActiveIssuer(issuer1.address)).to.be.true;
  });

  it("should revert if adding zero address as issuer", async function () {
    await expect(
      issuerRegistry.connect(admin).addIssuer(ethers.ZeroAddress, "ipfs://QmMetadataZero")
    ).to.be.revertedWithCustomError(issuerRegistry, "ZeroAddress");
  });

  it("should revert if adding an already active issuer", async function () {
    await issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmMetadata1");
    await expect(
      issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmMetadataDuplicate")
    ).to.be.revertedWithCustomError(issuerRegistry, "IssuerAlreadyExists");
  });

  it("should reject non-admin adding an issuer", async function () {
    await expect(
      issuerRegistry.connect(unauth).addIssuer(issuer1.address, "ipfs://QmFail")
    ).to.be.reverted;
  });

  it("should allow admin to suspend and reinstate an issuer", async function () {
    await issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmMetadata1");
    expect(await issuerRegistry.isActiveIssuer(issuer1.address)).to.be.true;

    // Suspend
    await expect(issuerRegistry.connect(admin).suspendIssuer(issuer1.address, "Compromised key"))
      .to.emit(issuerRegistry, "IssuerSuspended")
      .withArgs(issuer1.address, "Compromised key");
    expect(await issuerRegistry.isActiveIssuer(issuer1.address)).to.be.false;

    // Reinstate
    await expect(issuerRegistry.connect(admin).reinstateIssuer(issuer1.address))
      .to.emit(issuerRegistry, "IssuerReinstated")
      .withArgs(issuer1.address);
    expect(await issuerRegistry.isActiveIssuer(issuer1.address)).to.be.true;
  });

  it("should revert when suspending or reinstating non-existent issuer", async function () {
    await expect(
      issuerRegistry.connect(admin).suspendIssuer(unauth.address, "Not found")
    ).to.be.revertedWithCustomError(issuerRegistry, "IssuerNotFound");

    await expect(
      issuerRegistry.connect(admin).reinstateIssuer(unauth.address)
    ).to.be.revertedWithCustomError(issuerRegistry, "IssuerNotFound");
  });
});
