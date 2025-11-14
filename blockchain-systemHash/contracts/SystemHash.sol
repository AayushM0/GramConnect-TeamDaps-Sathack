// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SystemHash {
    string public systemHash;
    
    // Event to log when hash is updated
    event HashUpdated(string newHash);
    
    /**
     * @dev Sets the system hash
     * @param newHash The new hash to store
     */
    function setHash(string memory newHash) public {
        systemHash = newHash;
        emit HashUpdated(newHash);
    }
    
    /**
     * @dev Gets the current system hash
     * @return The current system hash
     */
    function getHash() public view returns (string memory) {
        return systemHash;
    }
}