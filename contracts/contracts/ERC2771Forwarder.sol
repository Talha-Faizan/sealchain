// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/metatx/ERC2771Forwarder.sol";

/// @title SealChainForwarder
/// @notice Trusted forwarder powering gasless meta-transactions for SealChain
contract SealChainForwarder is ERC2771Forwarder {
    constructor() ERC2771Forwarder("SealChainForwarder") {}
}
