// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IERC5192.sol";
import "./interfaces/IIssuerRegistry.sol";

/// @title SoulboundCertificate
/// @notice Non-transferable ERC-721 token adhering to the ERC-5192 minimal soulbound specification
contract SoulboundCertificate is ERC721URIStorage, IERC5192, Ownable {
    IIssuerRegistry public immutable issuerRegistry;

    uint256 private _nextTokenId;
    mapping(uint256 => bytes32) public tokenToCertHash;
    mapping(bytes32 => uint256) public certHashToTokenId;

    error SoulboundCannotBeTransferred();
    error NotActiveIssuer(address caller);
    error AlreadyMinted(bytes32 certHash);
    error NotTokenOwnerOrIssuer(address caller);
    error NonExistentToken(uint256 tokenId);
    error ZeroAddress();

    modifier onlyActiveIssuer() {
        if (!issuerRegistry.isActiveIssuer(msg.sender)) {
            revert NotActiveIssuer(msg.sender);
        }
        _;
    }

    constructor(
        address initialOwner,
        address _issuerRegistry
    ) ERC721("SealChain Soulbound Credential", "SEAL") Ownable(initialOwner) {
        if (_issuerRegistry == address(0)) revert ZeroAddress();
        issuerRegistry = IIssuerRegistry(_issuerRegistry);
    }

    /// @notice ERC-5192 locked query - soulbound tokens are permanently locked
    function locked(uint256 tokenId) external view override returns (bool) {
        if (_ownerOf(tokenId) == address(0)) revert NonExistentToken(tokenId);
        return true;
    }

    /// @notice Mints a soulbound credential NFT to a student wallet
    /// @param to Recipient student wallet
    /// @param certHash Unique leaf / certificate cryptographic fingerprint
    /// @param uri IPFS metadata URI containing W3C Verifiable Credential payload
    function mint(
        address to,
        bytes32 certHash,
        string calldata uri
    ) external onlyActiveIssuer returns (uint256) {
        if (certHashToTokenId[certHash] != 0) revert AlreadyMinted(certHash);

        uint256 tokenId = ++_nextTokenId;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        tokenToCertHash[tokenId] = certHash;
        certHashToTokenId[certHash] = tokenId;

        // ERC-5192 locked event
        emit Locked(tokenId);

        return tokenId;
    }

    /// @notice Revocation / burn capability
    function burn(uint256 tokenId) external {
        address tokenOwner = _ownerOf(tokenId);
        if (tokenOwner == address(0)) revert NonExistentToken(tokenId);

        if (msg.sender != tokenOwner && !issuerRegistry.isActiveIssuer(msg.sender) && msg.sender != owner()) {
            revert NotTokenOwnerOrIssuer(msg.sender);
        }

        bytes32 certHash = tokenToCertHash[tokenId];
        delete tokenToCertHash[tokenId];
        delete certHashToTokenId[certHash];

        emit Unlocked(tokenId);
        _burn(tokenId);
    }

    /// @dev Overridden transfer function to enforce soulbound immobility
    function transferFrom(address, address, uint256) public pure override(ERC721, IERC721) {
        revert SoulboundCannotBeTransferred();
    }

    /// @dev Overridden safeTransferFrom to enforce soulbound immobility
    function safeTransferFrom(address, address, uint256, bytes memory) public pure override(ERC721, IERC721) {
        revert SoulboundCannotBeTransferred();
    }

    /// @notice Total certificates minted
    function totalSupply() external view returns (uint256) {
        return _nextTokenId;
    }
}
