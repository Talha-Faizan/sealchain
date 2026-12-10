import { createPublicClient, http, parseAbi } from "viem";
import deploymentsData from "./deployments.json";

export const NETWORKS = {
  localhost: {
    chainId: 31337,
    name: "Hardhat Localhost",
    rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545",
    explorerUrl: "http://localhost:8545",
  },
  amoy: {
    chainId: 80002,
    name: "Polygon Amoy Testnet",
    rpcUrl: "https://rpc-amoy.polygon.technology",
    explorerUrl: "https://amoy.polygonscan.com",
  },
  sepolia: {
    chainId: 11155111,
    name: "Ethereum Sepolia",
    rpcUrl: "https://rpc.sepolia.org",
    explorerUrl: "https://sepolia.etherscan.com",
  },
};

export function getContractAddresses() {
  const deployed = deploymentsData?.contracts || {};
  return {
    CertificateRegistry:
      process.env.NEXT_PUBLIC_CERTIFICATE_REGISTRY_ADDRESS ||
      deployed.CertificateRegistry ||
      "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    IssuerRegistry:
      process.env.NEXT_PUBLIC_ISSUER_REGISTRY_ADDRESS ||
      deployed.IssuerRegistry ||
      "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    SoulboundCertificate:
      process.env.NEXT_PUBLIC_SOULBOUND_ADDRESS ||
      deployed.SoulboundCertificate ||
      "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
    SealChainForwarder:
      process.env.NEXT_PUBLIC_FORWARDER_ADDRESS ||
      deployed.SealChainForwarder ||
      "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  };
}

export const CERTIFICATE_REGISTRY_ABI = parseAbi([
  "function issue(bytes32 certHash, uint256 expiresAt) external",
  "function issueBatch(bytes32 merkleRoot, uint256 count, string metadataURI) external",
  "function revoke(bytes32 certHash, bytes32 reasonHash) external",
  "function revokeBatchLeaf(bytes32 leaf, bytes32 root, bytes32 reasonHash) external",
  "function verify(bytes32 certHash) external view returns (uint8 status, (bytes32 certHash, address issuer, uint256 issuedAt, uint256 expiresAt, bool revoked, bytes32 revocationReasonHash) cert)",
  "function verifyInBatch(bytes32 leaf, bytes32[] calldata proof, bytes32 root) external view returns (uint8 status, address issuer, uint256 issuedAt)",
  "function getBatch(bytes32 root) external view returns ((bytes32 merkleRoot, address issuer, uint256 count, string metadataURI, uint256 issuedAt))",
  "function paused() external view returns (bool)",
  "function pause() external",
  "function unpause() external",
]);

export const ISSUER_REGISTRY_ABI = parseAbi([
  "function addIssuer(address issuer, string metadataURI) external",
  "function suspendIssuer(address issuer, string reason) external",
  "function reinstateIssuer(address issuer) external",
  "function isActiveIssuer(address issuer) external view returns (bool)",
  "function getIssuer(address issuer) external view returns ((string metadataURI, uint8 status, uint256 registeredAt, uint256 updatedAt))",
]);

export const SOULBOUND_ABI = parseAbi([
  "function mint(address to, bytes32 certHash, string uri) external returns (uint256)",
  "function burn(uint256 tokenId) external",
  "function locked(uint256 tokenId) external view returns (bool)",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function certHashToTokenId(bytes32 certHash) external view returns (uint256)",
  "function totalSupply() external view returns (uint256)",
]);

export function getPublicClient() {
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";
  return createPublicClient({
    transport: http(rpcUrl, { retryCount: 1, timeout: 5000 }),
  });
}

/**
 * Real on-chain verification of a certificate hash
 */
export async function verifyCertificateOnChain(certHash) {
  const client = getPublicClient();
  const addresses = getContractAddresses();

  const [status, cert] = await client.readContract({
    address: addresses.CertificateRegistry,
    abi: CERTIFICATE_REGISTRY_ABI,
    functionName: "verify",
    args: [certHash],
  });

  let soulbound = null;
  if (status === 1) {
    try {
      const tokenId = await client.readContract({
        address: addresses.SoulboundCertificate,
        abi: SOULBOUND_ABI,
        functionName: "certHashToTokenId",
        args: [certHash],
      });

      if (tokenId && tokenId > 0n) {
        const isLocked = await client.readContract({
          address: addresses.SoulboundCertificate,
          abi: SOULBOUND_ABI,
          functionName: "locked",
          args: [tokenId],
        });
        const owner = await client.readContract({
          address: addresses.SoulboundCertificate,
          abi: SOULBOUND_ABI,
          functionName: "ownerOf",
          args: [tokenId],
        });
        soulbound = {
          tokenId: tokenId.toString(),
          isLocked,
          owner,
        };
      }
    } catch (e) {
      // Token not minted
    }
  }

  return {
    status: Number(status),
    cert: {
      certHash: cert.certHash,
      issuer: cert.issuer,
      issuedAt: Number(cert.issuedAt),
      expiresAt: Number(cert.expiresAt),
      revoked: cert.revoked,
      revocationReasonHash: cert.revocationReasonHash,
    },
    soulbound,
  };
}

/**
 * Real on-chain verification of a Merkle batch leaf
 */
export async function verifyBatchLeafOnChain(leaf, proof, root) {
  const client = getPublicClient();
  const addresses = getContractAddresses();

  const [status, issuer, issuedAt] = await client.readContract({
    address: addresses.CertificateRegistry,
    abi: CERTIFICATE_REGISTRY_ABI,
    functionName: "verifyInBatch",
    args: [leaf, proof, root],
  });

  return {
    status: Number(status),
    issuer,
    issuedAt: Number(issuedAt),
  };
}

export const STATUS_CODES = {
  0: { label: "Not Found / Unverified", color: "gray", badge: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
  1: { label: "Valid & Authentic", color: "emerald", badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  2: { label: "Revoked", color: "rose", badge: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
  3: { label: "Expired", color: "amber", badge: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  4: { label: "Issuer Suspended", color: "orange", badge: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
  5: { label: "Tampered", color: "red", badge: "bg-red-500/10 text-red-400 border-red-500/20" },
};

/**
 * Fetch live registry status and chain info
 */
export async function getRegistryStatus() {
  const client = getPublicClient();
  const addresses = getContractAddresses();
  try {
    const chainId = await client.getChainId();
    let isPaused = false;
    try {
      isPaused = await client.readContract({
        address: addresses.CertificateRegistry,
        abi: CERTIFICATE_REGISTRY_ABI,
        functionName: "paused",
      });
    } catch (e) {
      // pause not supported or reverted
    }
    return {
      connected: true,
      chainId,
      isPaused,
      addresses,
    };
  } catch (err) {
    return {
      connected: false,
      error: err.message,
      addresses,
    };
  }
}

/**
 * Fetch soulbound token details on-chain
 */
export async function getSoulboundToken(tokenId) {
  const client = getPublicClient();
  const addresses = getContractAddresses();
  const idBigInt = BigInt(tokenId);

  const [owner, isLocked] = await Promise.all([
    client.readContract({
      address: addresses.SoulboundCertificate,
      abi: SOULBOUND_ABI,
      functionName: "ownerOf",
      args: [idBigInt],
    }),
    client.readContract({
      address: addresses.SoulboundCertificate,
      abi: SOULBOUND_ABI,
      functionName: "locked",
      args: [idBigInt],
    }),
  ]);

  let tokenUri = "";
  try {
    tokenUri = await client.readContract({
      address: addresses.SoulboundCertificate,
      abi: SOULBOUND_ABI,
      functionName: "tokenURI",
      args: [idBigInt],
    });
  } catch (e) {
    // optional tokenURI
  }

  return {
    tokenId: tokenId.toString(),
    owner,
    isLocked,
    tokenUri,
    contractAddress: addresses.SoulboundCertificate,
  };
}

/**
 * Fetch issuer details from IssuerRegistry
 */
export async function getIssuerRecord(issuerAddress) {
  const client = getPublicClient();
  const addresses = getContractAddresses();

  const [metadataURI, status, registeredAt, updatedAt] = await client.readContract({
    address: addresses.IssuerRegistry,
    abi: ISSUER_REGISTRY_ABI,
    functionName: "getIssuer",
    args: [issuerAddress],
  });

  return {
    address: issuerAddress,
    metadataURI,
    status: Number(status), // 0: Inactive, 1: Active, 2: Suspended
    statusLabel: Number(status) === 1 ? "Active" : Number(status) === 2 ? "Suspended" : "Inactive",
    registeredAt: Number(registeredAt) > 0 ? new Date(Number(registeredAt) * 1000).toISOString().split("T")[0] : null,
    updatedAt: Number(updatedAt) > 0 ? new Date(Number(updatedAt) * 1000).toISOString().split("T")[0] : null,
  };
}

