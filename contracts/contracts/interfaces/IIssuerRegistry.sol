// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title IIssuerRegistry Interface
/// @notice Manages authorized issuing institutions and their lifecycle states
interface IIssuerRegistry {
    enum IssuerStatus {
        Inactive,
        Active,
        Suspended
    }

    struct Issuer {
        string metadataURI;
        IssuerStatus status;
        uint256 registeredAt;
        uint256 updatedAt;
    }

    event IssuerAdded(address indexed issuer, string metadataURI);
    event IssuerSuspended(address indexed issuer, string reason);
    event IssuerReinstated(address indexed issuer);

    function addIssuer(address issuer, string calldata metadataURI) external;
    function suspendIssuer(address issuer, string calldata reason) external;
    function reinstateIssuer(address issuer) external;
    function isActiveIssuer(address issuer) external view returns (bool);
    function getIssuer(address issuer) external view returns (Issuer memory);
}
