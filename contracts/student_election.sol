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

    // student status
    mapping(address => bool) public isWhitelisted; 
    mapping(address => uint256) public eligibilityScore;
    mapping(address => bool) public isBlacklisted;
    mapping(address => bool) public isStudent;
    mapping(address => bool) public hasVoted;

    //event
    event WhitelistUpdated(address indexed student, bool status);
    event EligibilityScoreUpdated(address indexed student, uint256 score);
    event BlacklistUpdated(address indexed student, bool status);
    event StudentStatusUpdated(address indexed student, bool status);

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }
    
    //register or remove student
    function setStudentStatus(address student, bool status) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        isStudent[student] = status;
        emit StudentStatusUpdated(student, status);
    }

    //allow or prevent student from applying as candidate
    function setWhitelistStatus(address student, bool status) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        isWhitelisted[student] = status;
        emit WhitelistUpdated(student, status);
    }

    //set eligibility score for student
    function setEligibilityScore(address student, uint256 score) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        require (score <= 100, "Score cannot exceed 100");
        require (score >= 0, "Invalid score");
        eligibilityScore[student] = score;
        emit EligibilityScoreUpdated(student, score);
    }

    //Blacklist or remove student from blacklist
    function setBlacklist(address student, bool status) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        isBlacklisted[student] = status;
        emit BlacklistUpdated(student, status);
    }
}