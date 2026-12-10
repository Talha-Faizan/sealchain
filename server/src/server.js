const dotenv = require("dotenv");
dotenv.config();

const path = require("path");
const fs = require("fs");
const app = require("./app");
const ContractIndexer = require("./indexer/event-listener");
const { query } = require("./config/database");

const PORT = process.env.PORT || 5000;

// Resolve contract addresses from env or deployments.json
let certAddress = process.env.CERTIFICATE_REGISTRY_ADDRESS;
let issuerAddress = process.env.ISSUER_REGISTRY_ADDRESS;

if (!certAddress || !issuerAddress) {
  try {
    const deploymentsPath = path.join(__dirname, "config", "deployments.json");
    if (fs.existsSync(deploymentsPath)) {
      const deployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
      certAddress = certAddress || deployments?.contracts?.CertificateRegistry;
      issuerAddress = issuerAddress || deployments?.contracts?.IssuerRegistry;
    }
  } catch (err) {
    console.warn("[Config Notice] Could not read config/deployments.json:", err.message);
  }
}

const server = app.listen(PORT, "0.0.0.0", async () => {
  console.log("==================================================");
  console.log(`🚀 SealChain Backend API running on port ${PORT}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || "development"}`);
  console.log("==================================================");

  // Check Database Connectivity Once
  try {
    await query("SELECT 1");
    console.log("✅ [Database] PostgreSQL connected successfully");
  } catch (dbErr) {
    console.log("ℹ️  [Database] Notice: PostgreSQL offline. Platform running with direct on-chain verification.");
  }

  // Initialize event indexer in background
  if (certAddress && issuerAddress) {
    try {
      const rpcUrl = process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545";
      const indexer = new ContractIndexer(rpcUrl, certAddress, issuerAddress);
      await indexer.startIndexing();
    } catch (err) {
      console.warn("[Indexer Error]", err.message);
    }
  } else {
    console.warn("⚠️  [Indexer Error] Contract addresses missing in .env and deployments.json. Event indexing skipped.");
  }
});

module.exports = server;
