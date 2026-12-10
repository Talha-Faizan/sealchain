// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @title IERC5192 Minimal Soulbound NFT Interface
/// @notice ERC-5192: Minimal Soulbound NFTs
interface IERC5192 {
    /// @dev Emitted when the lock status of a token changes to locked.
    event Locked(uint256 tokenId);

    /// @dev Emitted when the lock status of a token changes to unlocked.
    event Unlocked(uint256 tokenId);

    /// @notice Returns the locking status of an NFT.
    /// @dev Soulbound tokens will always return true.
    /// @param tokenId The identifier for an NFT.
    /// @return Whether the NFT is locked.
    function locked(uint256 tokenId) external view returns (bool);
}
