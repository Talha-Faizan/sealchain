const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SoulboundCertificate (ERC-721 + ERC-5192)", function () {
  let soulbound, issuerRegistry;
  let admin, issuer1, student1, stranger;

  beforeEach(async function () {
    [admin, issuer1, student1, stranger] = await ethers.getSigners();

    const IssuerRegistry = await ethers.getContractFactory("IssuerRegistry");
    issuerRegistry = await IssuerRegistry.deploy(admin.address);
    await issuerRegistry.waitForDeployment();

    const SoulboundCertificate = await ethers.getContractFactory("SoulboundCertificate");
    soulbound = await SoulboundCertificate.deploy(
      admin.address,
      await issuerRegistry.getAddress()
    );
    await soulbound.waitForDeployment();

    await issuerRegistry.connect(admin).addIssuer(issuer1.address, "ipfs://QmIssuer1");
  });

  it("should revert if initialized with zero-address issuer registry", async function () {
    const SoulboundCertificate = await ethers.getContractFactory("SoulboundCertificate");
    await expect(
      SoulboundCertificate.deploy(admin.address, ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(soulbound, "ZeroAddress");
  });

  it("should allow active issuer to mint soulbound credential", async function () {
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-student-1"));
    const uri = "ipfs://QmMetadataVC1";

    await expect(soulbound.connect(issuer1).mint(student1.address, certHash, uri))
      .to.emit(soulbound, "Locked")
      .withArgs(1);

    expect(await soulbound.ownerOf(1)).to.equal(student1.address);
    expect(await soulbound.locked(1)).to.be.true;
    expect(await soulbound.tokenURI(1)).to.equal(uri);
    expect(await soulbound.totalSupply()).to.equal(1);
  });

  it("should revert if unauthorized non-issuer tries to mint", async function () {
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-unauth-mint"));
    await expect(
      soulbound.connect(stranger).mint(student1.address, certHash, "ipfs://Qm")
    ).to.be.revertedWithCustomError(soulbound, "NotActiveIssuer");
  });

  it("should revert on duplicate certHash mint", async function () {
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-duplicate-mint"));
    await soulbound.connect(issuer1).mint(student1.address, certHash, "ipfs://Qm1");

    await expect(
      soulbound.connect(issuer1).mint(stranger.address, certHash, "ipfs://Qm2")
    ).to.be.revertedWithCustomError(soulbound, "AlreadyMinted");
  });

  it("should revert locked query on non-existent token", async function () {
    await expect(soulbound.locked(9999)).to.be.revertedWithCustomError(
      soulbound,
      "NonExistentToken"
    );
  });

  it("should revert on transfer attempts (ERC-5192 soulbound enforcement)", async function () {
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-student-2"));
    await soulbound.connect(issuer1).mint(student1.address, certHash, "ipfs://QmVC2");

    // Attempt standard transferFrom
    await expect(
      soulbound.connect(student1).transferFrom(student1.address, stranger.address, 1)
    ).to.be.revertedWithCustomError(soulbound, "SoulboundCannotBeTransferred");

    // Attempt safeTransferFrom
    await expect(
      soulbound
        .connect(student1)["safeTransferFrom(address,address,uint256)"](
          student1.address,
          stranger.address,
          1
        )
    ).to.be.revertedWithCustomError(soulbound, "SoulboundCannotBeTransferred");
  });

  it("should allow token burn by student or issuer, revert burn by stranger", async function () {
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("cert-burn-test"));
    await soulbound.connect(issuer1).mint(student1.address, certHash, "ipfs://QmBurn");

    // Stranger burn attempt
    await expect(
      soulbound.connect(stranger).burn(1)
    ).to.be.revertedWithCustomError(soulbound, "NotTokenOwnerOrIssuer");

    // Legitimate burn by owner
    await expect(soulbound.connect(student1).burn(1))
      .to.emit(soulbound, "Unlocked")
      .withArgs(1);

    await expect(soulbound.ownerOf(1)).to.be.reverted;
  });
});
