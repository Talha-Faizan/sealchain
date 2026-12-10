// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/metatx/ERC2771Context.sol";
import "./interfaces/ICertificateRegistry.sol";
import "./interfaces/IIssuerRegistry.sol";

/// @title CertificateRegistry
/// @notice Core registry for issuing, anchoring (Merkle batch & single), revoking, and verifying credentials
contract CertificateRegistry is ICertificateRegistry, ERC2771Context, Pausable, Ownable {
    IIssuerRegistry public immutable issuerRegistry;

    // Storage mappings
    mapping(bytes32 => Certificate) private _certificates;
    mapping(bytes32 => Batch) private _batches;
    mapping(bytes32 => Revocation) private _leafRevocations;

    // Custom Errors
    error ZeroHash();
    error NotActiveIssuer(address caller);
    error AlreadyIssued(bytes32 certHash);
    error BatchAlreadyExists(bytes32 merkleRoot);
    error BatchNotFound(bytes32 merkleRoot);
    error NotAuthorized(address caller);
    error AlreadyRevoked(bytes32 identifier);
    error CertificateNotFound(bytes32 certHash);
    error InvalidProof();
    error InvalidCount();

    modifier onlyActiveIssuer() {
        if (!issuerRegistry.isActiveIssuer(_msgSender())) {
            revert NotActiveIssuer(_msgSender());
        }
        _;
    }

    constructor(
        address initialOwner,
        address _issuerRegistry,
        address trustedForwarder
    ) ERC2771Context(trustedForwarder) Ownable(initialOwner) {
        if (_issuerRegistry == address(0)) revert NotAuthorized(address(0));
        issuerRegistry = IIssuerRegistry(_issuerRegistry);
    }

    /// @notice Anchor a single credential
    /// @param certHash Deterministic keccak256 hash of certificate payload
    /// @param expiresAt Unix timestamp when certificate expires (0 for non-expiring)
    function issue(bytes32 certHash, uint256 expiresAt) external override onlyActiveIssuer whenNotPaused {
        if (certHash == bytes32(0)) revert ZeroHash();
        if (_certificates[certHash].issuedAt > 0) revert AlreadyIssued(certHash);

        _certificates[certHash] = Certificate({
            certHash: certHash,
            issuer: _msgSender(),
            issuedAt: block.timestamp,
            expiresAt: expiresAt,
            revoked: false,
            revocationReasonHash: bytes32(0)
        });

        emit CertificateIssued(certHash, _msgSender(), expiresAt);
    }

    /// @notice Anchor a batch of thousands of credentials in a single on-chain transaction
    /// @param merkleRoot Cryptographic root of the Merkle tree of certificate leaves
    /// @param count Total number of certificates in the batch
    /// @param metadataURI IPFS CID referencing encrypted/hashed bundle metadata
    function issueBatch(
        bytes32 merkleRoot,
        uint256 count,
        string calldata metadataURI
    ) external override onlyActiveIssuer whenNotPaused {
        if (merkleRoot == bytes32(0)) revert ZeroHash();
        if (count == 0) revert InvalidCount();
        if (_batches[merkleRoot].issuedAt > 0) revert BatchAlreadyExists(merkleRoot);

        _batches[merkleRoot] = Batch({
            merkleRoot: merkleRoot,
            issuer: _msgSender(),
            count: count,
            metadataURI: metadataURI,
            issuedAt: block.timestamp
        });

        emit BatchIssued(merkleRoot, _msgSender(), count, metadataURI);
    }

    /// @notice Revoke an individually issued certificate
    function revoke(bytes32 certHash, bytes32 reasonHash) external override whenNotPaused {
        Certificate storage cert = _certificates[certHash];
        if (cert.issuedAt == 0) revert CertificateNotFound(certHash);
        if (cert.issuer != _msgSender() && owner() != _msgSender()) revert NotAuthorized(_msgSender());
        if (cert.revoked) revert AlreadyRevoked(certHash);

        cert.revoked = true;
        cert.revocationReasonHash = reasonHash;

        emit CertificateRevoked(certHash, cert.issuer, reasonHash);
    }

    /// @notice Revoke a specific certificate leaf that belongs to an anchored batch
    function revokeBatchLeaf(
        bytes32 leaf,
        bytes32 root,
        bytes32 reasonHash
    ) external override whenNotPaused {
        Batch storage batch = _batches[root];
        if (batch.issuedAt == 0) revert BatchNotFound(root);
        if (batch.issuer != _msgSender() && owner() != _msgSender()) revert NotAuthorized(_msgSender());
        if (_leafRevocations[leaf].revoked) revert AlreadyRevoked(leaf);

        _leafRevocations[leaf] = Revocation({
            revoked: true,
            reasonHash: reasonHash,
            revokedAt: block.timestamp,
            revokedBy: _msgSender()
        });

        emit BatchLeafRevoked(leaf, root, batch.issuer, reasonHash);
    }

    /// @notice Verify a single certificate on-chain
    function verify(bytes32 certHash) external view override returns (VerificationStatus status, Certificate memory cert) {
        cert = _certificates[certHash];
        if (cert.issuedAt == 0) {
            return (VerificationStatus.NotFound, cert);
        }

        if (cert.revoked) {
            return (VerificationStatus.Revoked, cert);
        }

        if (cert.expiresAt > 0 && block.timestamp > cert.expiresAt) {
            return (VerificationStatus.Expired, cert);
        }

        if (!issuerRegistry.isActiveIssuer(cert.issuer)) {
            return (VerificationStatus.IssuerSuspended, cert);
        }

        return (VerificationStatus.Valid, cert);
    }

    /// @notice Trustless client verification of a leaf inside an anchored batch
    /// @dev Computes Merkle proof against anchored root and checks revocation / issuer status
    function verifyInBatch(
        bytes32 leaf,
        bytes32[] calldata proof,
        bytes32 root
    ) external view override returns (VerificationStatus status, address issuer, uint256 issuedAt) {
        Batch memory batch = _batches[root];
        if (batch.issuedAt == 0) {
            return (VerificationStatus.NotFound, address(0), 0);
        }

        bool isValidProof = MerkleProof.verify(proof, root, leaf);
        if (!isValidProof) {
            return (VerificationStatus.NotFound, address(0), 0);
        }

        if (_leafRevocations[leaf].revoked) {
            return (VerificationStatus.Revoked, batch.issuer, batch.issuedAt);
        }

        if (!issuerRegistry.isActiveIssuer(batch.issuer)) {
            return (VerificationStatus.IssuerSuspended, batch.issuer, batch.issuedAt);
        }

        return (VerificationStatus.Valid, batch.issuer, batch.issuedAt);
    }

    /// @notice Retrieve metadata of an anchored batch
    function getBatch(bytes32 root) external view override returns (Batch memory) {
        return _batches[root];
    }

    /// @notice Check revocation record of a batch leaf
    function getLeafRevocation(bytes32 leaf) external view returns (Revocation memory) {
        return _leafRevocations[leaf];
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    // ERC2771 overrides
    function _msgSender() internal view override(Context, ERC2771Context) returns (address) {
        return ERC2771Context._msgSender();
    }

    function _msgData() internal view override(Context, ERC2771Context) returns (bytes calldata) {
        return ERC2771Context._msgData();
    }

    function _contextSuffixLength() internal view override(Context, ERC2771Context) returns (uint256) {
        return ERC2771Context._contextSuffixLength();
    }
}
