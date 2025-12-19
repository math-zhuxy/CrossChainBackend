// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract SourceChainContract {
    mapping(address => uint256) public nonces;

    uint256 fee_ratio_thousands;

    // Event emitted when tokens are locked
    event Lock(
        address indexed sender,
        uint256 amount,
        address destChainAddress,
        uint256 nonce
    );

    constructor() {
        fee_ratio_thousands = 3;
    }

    function lock(address destChainAddress) public payable {
        require(msg.value > 0, "Amount must be greater than 0");

        // Increment nonce for the user
        nonces[msg.sender] += 1;
        uint256 currentNonce = nonces[msg.sender];

        uint256 newAmount = msg.value * (1000 - fee_ratio_thousands) / 1000;

        // Emit the Lock event for the relay node to pick up
        emit Lock(msg.sender, newAmount, destChainAddress, currentNonce);
    }
}
