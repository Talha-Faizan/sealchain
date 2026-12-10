const { ethers } = require("ethers");

/**
 * Relayer Service for gasless meta-transactions (ERC-2771)
 */
class RelayerService {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(
      process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545"
    );

    const privateKey = process.env.RELAYER_PRIVATE_KEY;
    if (privateKey && privateKey !== "your_relayer_private_key_here") {
      try {
        this.relayerWallet = new ethers.Wallet(privateKey, this.provider);
      } catch (err) {
        console.warn("[RelayerService] Invalid RELAYER_PRIVATE_KEY format.");
        this.relayerWallet = null;
      }
    } else {
      this.relayerWallet = null;
    }

    this.rateLimitMap = new Map();
  }

  /**
   * Quota and rate limiting check per issuer address
   */
  checkRateLimit(issuerAddress) {
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute window
    const maxRequests = 10;

    const record = this.rateLimitMap.get(issuerAddress) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 1;
      record.resetAt = now + windowMs;
    } else {
      record.count += 1;
    }
    this.rateLimitMap.set(issuerAddress, record);

    if (record.count > maxRequests) {
      throw new Error(`Rate limit exceeded for issuer ${issuerAddress}. Max 10 requests per minute.`);
    }
  }

  /**
   * Relays a signed ForwardRequest to the Forwarder contract
   */
  async relayForwardRequest(forwarderAddress, forwardRequestData) {
    if (!this.relayerWallet) {
      throw new Error("Relayer wallet is not configured. Set RELAYER_PRIVATE_KEY in .env");
    }

    const forwarderAbi = [
      "function execute(tuple(address from, address to, uint256 value, uint256 gas, uint256 nonce, uint256 deadline, bytes data, bytes signature) req) external payable returns (bool, bytes)",
      "function verify(tuple(address from, address to, uint256 value, uint256 gas, uint256 nonce, uint256 deadline, bytes data, bytes signature) req) external view returns (bool)"
    ];

    const forwarderContract = new ethers.Contract(forwarderAddress, forwarderAbi, this.relayerWallet);

    this.checkRateLimit(forwardRequestData.from);

    const tx = await forwarderContract.execute(forwardRequestData);
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
    };
  }
}

module.exports = new RelayerService();
