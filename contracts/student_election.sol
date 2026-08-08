// SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;

contract StudentElection {
    
    // address that deploys the contract is the election admin
    address public immutable admin; //once deployed, the admin cannot be changed
    
    // Election rules
    uint256 public constant MAX_CANDIDATES = 5;
    uint256 public constant ELIGIBILITY_SCORE = 50;
    uint256 public constant APPLICATION_FEE = 0.01 ether;
    uint256 public constant VOTING_DURATION = 15 minutes;

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }
}