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
    mapping(address => bool) public hasApplied;

    //candidate
    struct Candidate {
        uint256 id;
        address wallet;
        string name;
        string manifesto;
        uint256 voteCount;
    }

    Candidate[] public candidates;
    uint256 public votingStartTime;
    uint256 public votingEndTime;
    bool public applicationsClosed;

    //event
    event WhitelistUpdated(address indexed student, bool status);
    event EligibilityScoreUpdated(address indexed student, uint256 score);
    event BlacklistUpdated(address indexed student, bool status);
    event StudentStatusUpdated(address indexed student, bool status);

    event CandidateApplied(uint256 indexed candidateId, address indexed candidate, string name);
    event VotingStarted(uint256 startTime, uint256 endTime);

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

    //appylying as candidate
    function applyAsCandidate(string calldata name, string calldata manifesto) external payable {
        require(isStudent[msg.sender],"Student not registered");
        require(isWhitelisted[msg.sender],"Student not whitelisted");
        require(eligibilityScore[msg.sender] > ELIGIBILITY_SCORE,"Eligibility score must be greater than 50");
        require(!hasApplied[msg.sender],"Student already applied");
        require(!applicationsClosed,"Applications are closed");
        require(candidates.length < MAX_CANDIDATES,"Maximum candidates reached");
        require(msg.value == APPLICATION_FEE,"Application fee must be 0.01 ETH");
        require(bytes(name).length > 0,"Candidate name required");
        require(bytes(manifesto).length > 0,"Manifesto required");
        uint256 candidateId = candidates.length + 1;

        candidates.push(
            Candidate({
                id: candidateId,
                wallet: msg.sender,
                name: name,
                manifesto: manifesto,
                voteCount: 0
            })
        );

        hasApplied[msg.sender] = true;

        emit CandidateApplied(candidateId,msg.sender,name);
        // Candidate #5 automatically closes applications
        // and starts the voting period.
        if (candidates.length == MAX_CANDIDATES) {

            applicationsClosed = true;

            votingStartTime = block.timestamp;

            votingEndTime =
                block.timestamp + VOTING_DURATION;

            emit VotingStarted(
                votingStartTime,
                votingEndTime
            );
        }
    }
}