const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("==================================================");
  console.log("SealChain Deployment");
  console.log("Deployer:", deployer.address);
  console.log("Network:", hre.network.name);
  console.log("==================================================");

  // 1. Deploy Trusted Forwarder (ERC-2771)
  console.log("1. Deploying SealChainForwarder...");
  const Forwarder = await hre.ethers.getContractFactory("SealChainForwarder");
  const forwarder = await Forwarder.deploy();
  await forwarder.waitForDeployment();
  const forwarderAddress = await forwarder.getAddress();
  console.log("   SealChainForwarder deployed at:", forwarderAddress);

  // 2. Deploy IssuerRegistry
  console.log("2. Deploying IssuerRegistry...");
  const IssuerRegistry = await hre.ethers.getContractFactory("IssuerRegistry");
  const issuerRegistry = await IssuerRegistry.deploy(deployer.address);
  await issuerRegistry.waitForDeployment();
  const issuerRegistryAddress = await issuerRegistry.getAddress();
  console.log("   IssuerRegistry deployed at:", issuerRegistryAddress);

  // 3. Deploy CertificateRegistry
  console.log("3. Deploying CertificateRegistry...");
  const CertificateRegistry = await hre.ethers.getContractFactory("CertificateRegistry");
  const certRegistry = await CertificateRegistry.deploy(
    deployer.address,
    issuerRegistryAddress,
    forwarderAddress
  );
  await certRegistry.waitForDeployment();
  const certRegistryAddress = await certRegistry.getAddress();
  console.log("   CertificateRegistry deployed at:", certRegistryAddress);

  // 4. Deploy SoulboundCertificate (ERC-721 + ERC-5192)
  console.log("4. Deploying SoulboundCertificate...");
  const SoulboundCertificate = await hre.ethers.getContractFactory("SoulboundCertificate");
  const soulbound = await SoulboundCertificate.deploy(
    deployer.address,
    issuerRegistryAddress
  );
  await soulbound.waitForDeployment();
  const soulboundAddress = await soulbound.getAddress();
  console.log("   SoulboundCertificate deployed at:", soulboundAddress);

  // Export contract deployment info for client and server
  const deploymentData = {
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      SealChainForwarder: forwarderAddress,
      IssuerRegistry: issuerRegistryAddress,
      CertificateRegistry: certRegistryAddress,
      SoulboundCertificate: soulboundAddress,
    },
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const exportPath = path.join(deploymentsDir, `${hre.network.name}.json`);
  fs.writeFileSync(exportPath, JSON.stringify(deploymentData, null, 2));
  console.log("\nSaved deployment artifact to:", exportPath);

  // Auto-copy to client and server web3 directories if they exist
  const clientExportDir = path.join(__dirname, "..", "..", "client", "lib", "web3");
  if (fs.existsSync(clientExportDir)) {
    fs.writeFileSync(
      path.join(clientExportDir, "deployments.json"),
      JSON.stringify(deploymentData, null, 2)
    );
    console.log("Synced deployments with client lib/web3");
  }

  const serverExportDir = path.join(__dirname, "..", "..", "server", "src", "config");
  if (fs.existsSync(serverExportDir)) {
    fs.writeFileSync(
      path.join(serverExportDir, "deployments.json"),
      JSON.stringify(deploymentData, null, 2)
    );
    console.log("Synced deployments with server config");
  }

  console.log("==================================================");
  console.log("Deployment completed successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
