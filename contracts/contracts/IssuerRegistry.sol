// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./interfaces/IIssuerRegistry.sol";

/// @title IssuerRegistry
/// @notice Manages authorized issuing institutions with role-based access control
contract IssuerRegistry is IIssuerRegistry, AccessControl, Pausable {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    mapping(address => Issuer) private _issuers;

    error ZeroAddress();
    error IssuerAlreadyExists(address issuer);
    error IssuerNotFound(address issuer);
    error InvalidIssuerStatus(address issuer, IssuerStatus currentStatus);

    constructor(address admin) {
        if (admin == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Registers an institution as an authorized issuer
    /// @param issuer Wallet address of the institution
    /// @param metadataURI Off-chain metadata URI (e.g. IPFS CID with institution legal info)
    function addIssuer(address issuer, string calldata metadataURI) external onlyRole(DEFAULT_ADMIN_ROLE) whenNotPaused {
        if (issuer == address(0)) revert ZeroAddress();
        if (_issuers[issuer].status != IssuerStatus.Inactive && _issuers[issuer].registeredAt > 0) {
            revert IssuerAlreadyExists(issuer);
        }

        _issuers[issuer] = Issuer({
            metadataURI: metadataURI,
            status: IssuerStatus.Active,
            registeredAt: block.timestamp,
            updatedAt: block.timestamp
        });

        _grantRole(ISSUER_ROLE, issuer);
        emit IssuerAdded(issuer, metadataURI);
    }

    /// @notice Suspends an issuer in case of compromised key or regulatory freeze
    /// @param issuer Wallet address to suspend
    /// @param reason Explanation for suspension
    function suspendIssuer(address issuer, string calldata reason) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (_issuers[issuer].registeredAt == 0) revert IssuerNotFound(issuer);
        if (_issuers[issuer].status != IssuerStatus.Active) {
            revert InvalidIssuerStatus(issuer, _issuers[issuer].status);
        }

        _issuers[issuer].status = IssuerStatus.Suspended;
        _issuers[issuer].updatedAt = block.timestamp;
        _revokeRole(ISSUER_ROLE, issuer);

        emit IssuerSuspended(issuer, reason);
    }

    /// @notice Reinstates a previously suspended issuer
    /// @param issuer Wallet address to reinstate
    function reinstateIssuer(address issuer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (_issuers[issuer].registeredAt == 0) revert IssuerNotFound(issuer);
        if (_issuers[issuer].status != IssuerStatus.Suspended) {
            revert InvalidIssuerStatus(issuer, _issuers[issuer].status);
        }

        _issuers[issuer].status = IssuerStatus.Active;
        _issuers[issuer].updatedAt = block.timestamp;
        _grantRole(ISSUER_ROLE, issuer);

        emit IssuerReinstated(issuer);
    }

    /// @notice Checks if an address is currently an active issuer
    function isActiveIssuer(address issuer) external view override returns (bool) {
        return _issuers[issuer].status == IssuerStatus.Active;
    }

    /// @notice Retrieves full issuer record
    function getIssuer(address issuer) external view override returns (Issuer memory) {
        return _issuers[issuer];
    }

    /// @notice Emergency pause
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    /// @notice Emergency unpause
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
