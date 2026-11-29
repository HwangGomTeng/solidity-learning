// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./MultiManagedAccess.sol";

contract MultiManagedTest is MultiManagedAccess {
    uint public value;

    constructor(
        address _owner,
        address[5] memory _managers
    ) MultiManagedAccess(_owner, _managers) {}

    function setValue(uint _v) external onlyAllConfirmed {
        value = _v;
    }

    function ownerOnly() external view onlyOwner returns (bool) {
        return true;
    }
}
