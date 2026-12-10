const { ethers } = require("ethers");
const { query } = require("../config/database");

/**
 * Event Listener & Indexer for SealChain Smart Contracts
 * Uses stateless queryFilter polling to prevent ethers v6 FilterIdEventSubscriber
 * "results is not iterable" crashes on HTTP JSON-RPC nodes.
 */
class ContractIndexer {
  constructor(providerUrl, certRegistryAddress, issuerRegistryAddress) {
    this.provider = new ethers.JsonRpcProvider(providerUrl || "http://127.0.0.1:8545");
    this.certRegistryAddress = certRegistryAddress;
    this.issuerRegistryAddress = issuerRegistryAddress;
    this.lastIndexedBlock = null;
    this.isPolling = false;
    this.pollInterval = null;
  }

  async startIndexing() {
    if (!this.certRegistryAddress || !this.issuerRegistryAddress) {
      console.log("[Indexer] Skipping indexer start: Contract addresses not configured yet.");
      return;
    }

    console.log("[Indexer] Initializing on-chain event indexer...");

    const certRegistryAbi = [
      "event CertificateIssued(bytes32 indexed certHash, address indexed issuer, uint256 expiresAt)",
      "event BatchIssued(bytes32 indexed merkleRoot, address indexed issuer, uint256 count, string metadataURI)",
      "event CertificateRevoked(bytes32 indexed certHash, address indexed issuer, bytes32 reasonHash)",
      "event BatchLeafRevoked(bytes32 indexed leaf, bytes32 indexed merkleRoot, address indexed issuer, bytes32 reasonHash)",
    ];

    const issuerRegistryAbi = [
      "event IssuerAdded(address indexed issuer, string metadataURI)",
      "event IssuerSuspended(address indexed issuer, string reason)",
      "event IssuerReinstated(address indexed issuer)",
    ];

    this.certContract = new ethers.Contract(this.certRegistryAddress, certRegistryAbi, this.provider);
    this.issuerContract = new ethers.Contract(this.issuerRegistryAddress, issuerRegistryAbi, this.provider);

    try {
      this.lastIndexedBlock = await this.provider.getBlockNumber();
      console.log(`[Indexer] Synced to latest block #${this.lastIndexedBlock}. Polling for events...`);
    } catch (err) {
      this.lastIndexedBlock = 0;
      console.warn(`[Indexer] Could not fetch current block, starting from block 0.`);
    }

    // Poll every 3 seconds using stateless eth_getLogs / queryFilter
    this.pollInterval = setInterval(() => this.pollEvents(), 3000);
    console.log("[Indexer] Event indexer active and listening via stateless log queries.");
  }

  stopIndexing() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    console.log("[Indexer] Event indexer stopped.");
  }

  async pollEvents() {
    if (this.isPolling) return;
    this.isPolling = true;

    try {
      const currentBlock = await this.provider.getBlockNumber();
      if (currentBlock > this.lastIndexedBlock) {
        const fromBlock = this.lastIndexedBlock + 1;
        const toBlock = currentBlock;

        // Query certificate registry events
        try {
          const certLogs = await this.certContract.queryFilter("*", fromBlock, toBlock);
          for (const log of certLogs) {
            await this.handleCertEvent(log);
          }
        } catch (err) {
          // Ignore transient query errors
        }

        // Query issuer registry events
        try {
          const issuerLogs = await this.issuerContract.queryFilter("*", fromBlock, toBlock);
          for (const log of issuerLogs) {
            await this.handleIssuerEvent(log);
          }
        } catch (err) {
          // Ignore transient query errors
        }

        this.lastIndexedBlock = toBlock;
      }
    } catch (err) {
      // RPC node may be restarting or temporarily offline; keep lastIndexedBlock intact
    } finally {
      this.isPolling = false;
    }
  }

  async handleCertEvent(log) {
    const { eventName, args } = log;
    if (eventName === "BatchIssued" && args) {
      const [merkleRoot, issuer, count, metadataURI] = args;
      console.log(`[Indexer] BatchIssued detected: root=${merkleRoot}, issuer=${issuer}, count=${count}`);
      try {
        await query(
          `UPDATE batches SET tx_hash = $1, status = 'ANCHORED' WHERE merkle_root = $2`,
          [log.transactionHash, merkleRoot]
        );
      } catch (err) {
        // Silently skip if DB offline or row not found
      }
    } else if (eventName === "CertificateRevoked" && args) {
      const [certHash] = args;
      console.log(`[Indexer] CertificateRevoked detected: certHash=${certHash}`);
      try {
        await query(
          `UPDATE certificates SET status = 'REVOKED', revocation_tx = $1 WHERE leaf_hash = $2`,
          [log.transactionHash, certHash]
        );
      } catch (err) {}
    } else if (eventName === "BatchLeafRevoked" && args) {
      const [leaf] = args;
      console.log(`[Indexer] BatchLeafRevoked detected: leaf=${leaf}`);
      try {
        await query(
          `UPDATE certificates SET status = 'REVOKED', revocation_tx = $1 WHERE leaf_hash = $2`,
          [log.transactionHash, leaf]
        );
      } catch (err) {}
    }
  }

  async handleIssuerEvent(log) {
    const { eventName, args } = log;
    if (eventName === "IssuerAdded" && args) {
      const [issuer, metadataURI] = args;
      console.log(`[Indexer] IssuerAdded detected: issuer=${issuer}`);
      try {
        await query(
          `INSERT INTO institutions (wallet, name, metadata_cid, status)
           VALUES ($1, 'Institution ' || substr($1, 1, 6), $2, 'ACTIVE')
           ON CONFLICT (wallet) DO UPDATE SET status = 'ACTIVE', metadata_cid = $2`,
          [issuer, metadataURI]
        );
      } catch (err) {}
    } else if (eventName === "IssuerSuspended" && args) {
      const [issuer] = args;
      console.log(`[Indexer] IssuerSuspended detected: issuer=${issuer}`);
      try {
        await query(
          `UPDATE institutions SET status = 'SUSPENDED' WHERE wallet = $1`,
          [issuer]
        );
      } catch (err) {}
    }
  }
}

module.exports = ContractIndexer;
