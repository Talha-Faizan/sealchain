// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title ICertificateRegistry Interface
/// @notice Handles anchoring, verification, and revocation of single and batched credentials
interface ICertificateRegistry {
    enum VerificationStatus {
        NotFound,
        Valid,
        Revoked,
        Expired,
        IssuerSuspended
    }

    struct Certificate {
        bytes32 certHash;
        address issuer;
        uint256 issuedAt;
        uint256 expiresAt;
        bool revoked;
        bytes32 revocationReasonHash;
    }

    struct Batch {
        bytes32 merkleRoot;
        address issuer;
        uint256 count;
        string metadataURI;
        uint256 issuedAt;
    }

    struct Revocation {
        bool revoked;
        bytes32 reasonHash;
        uint256 revokedAt;
        address revokedBy;
    }

    event CertificateIssued(bytes32 indexed certHash, address indexed issuer, uint256 expiresAt);
    event BatchIssued(bytes32 indexed merkleRoot, address indexed issuer, uint256 count, string metadataURI);
    event CertificateRevoked(bytes32 indexed certHash, address indexed issuer, bytes32 reasonHash);
    event BatchLeafRevoked(bytes32 indexed leaf, bytes32 indexed merkleRoot, address indexed issuer, bytes32 reasonHash);

    function issue(bytes32 certHash, uint256 expiresAt) external;
    function issueBatch(bytes32 merkleRoot, uint256 count, string calldata metadataURI) external;
    function revoke(bytes32 certHash, bytes32 reasonHash) external;
    function revokeBatchLeaf(bytes32 leaf, bytes32 root, bytes32 reasonHash) external;
    function verify(bytes32 certHash) external view returns (VerificationStatus status, Certificate memory cert);
    function verifyInBatch(bytes32 leaf, bytes32[] calldata proof, bytes32 root) external view returns (VerificationStatus status, address issuer, uint256 issuedAt);
    function getBatch(bytes32 root) external view returns (Batch memory);
}
