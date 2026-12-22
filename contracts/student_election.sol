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
    address[] private studentList; // every address ever registered, for the admin UI
    uint256 public votingStartTime;
    uint256 public votingEndTime;
    bool public applicationsClosed;
    bool public electionFinalized;
    bool public tiePendingResolution;
    uint256 public winnerCandidateId;

    //event
    event WhitelistUpdated(address indexed student, bool status);
    event EligibilityScoreUpdated(address indexed student, uint256 score);
    event BlacklistUpdated(address indexed student, bool status);
    event StudentStatusUpdated(address indexed student, bool status);

    event CandidateApplied(uint256 indexed candidateId, address indexed candidate, string name);
    event VotingStarted(uint256 startTime, uint256 endTime);
    event VoteCast(address indexed voter, uint256 indexed candidateId);
    event TieDetected(uint256 maxVotes);
    event ElectionFinalized(uint256 indexed winnerId, address indexed winner, uint256 voteCount);
    event WinnerSelected(uint256 indexed winnerId, address indexed winner, uint256 voteCount);
    event ApplicationsClosed(uint256 candidateCount);
    event FeesWithdrawn(address indexed to, uint256 amount);

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }
    
    // register a new student
    function registerStudent(address student) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(!isStudent[student], "Student already registered");
        isStudent[student] = true;
        studentList.push(student);
        emit StudentStatusUpdated(student, true);
    }

    // activate or deactivate an existing student
    function setStudentStatus(address student, bool status) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        isStudent[student] = status;
        emit StudentStatusUpdated(student, status);
    }

    //allow or prevent student from applying as candidate
    function setWhitelistStatus(address student, bool status) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        isWhitelisted[student] = status;
        emit WhitelistUpdated(student, status);
    }

    //set eligibility score for student
    function setEligibilityScore(address student, uint256 score) external onlyAdmin {
        require(student != address(0), "Invalid student address");
        require(isStudent[student], "Student not registered");
        require (score <= 100, "Score cannot exceed 100");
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

    // applying as candidate
    function applyAsCandidate(string calldata name, string calldata manifesto) external payable {
        require(msg.sender != admin, "Admin can't be candidate");
        require(isStudent[msg.sender], "Student not registered");
        require(!isBlacklisted[msg.sender], "Student is blacklisted");
        require(isWhitelisted[msg.sender], "Student not whitelisted");
        require(eligibilityScore[msg.sender] > ELIGIBILITY_SCORE, "Eligibility score must be greater than 50");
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

        if (candidates.length == MAX_CANDIDATES) {
            applicationsClosed = true;
        }
    }

    // admin closes applications early (fewer than MAX_CANDIDATES applied)
    function closeApplications() external onlyAdmin {
        require(!applicationsClosed, "Applications already closed");
        require(candidates.length > 0, "No candidates registered");
        applicationsClosed = true;
        emit ApplicationsClosed(candidates.length);
    }

    // admin withdraws the application fees collected by the contract
    function withdraw() external onlyAdmin {
        uint256 amount = address(this).balance;
        require(amount > 0, "Nothing to withdraw");
        (bool ok, ) = payable(admin).call{value: amount}("");
        require(ok, "Withdraw failed");
        emit FeesWithdrawn(admin, amount);
    }

    // admin starts voting after applications are closed
    function startVoting() external onlyAdmin {
        require(applicationsClosed, "Applications are still open");
        require(candidates.length > 0, "No candidates registered");
        require(votingStartTime == 0, "Voting already started");

        applicationsClosed = true;

        votingStartTime = block.timestamp;
        votingEndTime = block.timestamp + VOTING_DURATION;

        emit VotingStarted(votingStartTime, votingEndTime);
    }

    function vote(uint256 candidateId) external {
        require(votingStartTime != 0, "Voting has not started");
        require(block.timestamp >= votingStartTime, "Voting has not started");
        require(block.timestamp <= votingEndTime, "Voting has ended");
        require(isStudent[msg.sender], "Not a registered student");
        require(!isBlacklisted[msg.sender], "Student is blacklisted");
        require(!hasVoted[msg.sender], "Already voted");

        uint256 index = candidateId - 1;
        require(index < candidates.length, "Invalid candidate");
        require(candidates[index].id == candidateId, "Invalid candidate");

        candidates[index].voteCount++;
        hasVoted[msg.sender] = true;

        emit VoteCast(msg.sender, candidateId);
    }

    function getAllCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    function getAllStudents() external view returns (address[] memory) {
        return studentList;
    }

    function getCandidateCount() external view returns (uint256) {
        return candidates.length;
    }

    function isVotingActive() external view returns (bool) {
        return votingStartTime != 0
            && block.timestamp >= votingStartTime
            && block.timestamp <= votingEndTime;
    }

    // finalize the election after voting ends; if there is a tie, admin must call selectWinner
    function finalizeElection() external {
        require(votingStartTime != 0, "Voting has not started");
        require(block.timestamp > votingEndTime, "Voting is still active");
        require(!electionFinalized, "Election already finalized");
        require(!tiePendingResolution, "Tie pending admin resolution");
        require(candidates.length > 0, "No candidates");

        (uint256 maxVotes, uint256 tiedCount) = _getTopVoteStats();

        if (tiedCount > 1) {
            tiePendingResolution = true;
            emit TieDetected(maxVotes);
            return;
        }

        uint256 winnerIndex = _getFirstCandidateIndexWithVotes(maxVotes);
        _setWinner(winnerIndex);
    }

    // admin breaks a tie by choosing one of the tied candidates
    function selectWinner(uint256 candidateId) external onlyAdmin {
        require(tiePendingResolution, "No tie to resolve");
        require(!electionFinalized, "Election already finalized");

        uint256 index = candidateId - 1;
        require(index < candidates.length, "Invalid candidate");
        require(candidates[index].id == candidateId, "Invalid candidate");

        (uint256 maxVotes, ) = _getTopVoteStats();
        require(candidates[index].voteCount == maxVotes, "Candidate not tied for first place");

        tiePendingResolution = false;
        _setWinner(index);

        Candidate memory winner = candidates[index];
        emit WinnerSelected(winner.id, winner.wallet, winner.voteCount);
    }

    function getWinner()
        external
        view
        returns (
            uint256 winnerId,
            address winnerWallet,
            string memory winnerName,
            uint256 winnerVotes
        )
    {
        require(electionFinalized, "Election not finalized");

        uint256 index = winnerCandidateId - 1;
        Candidate memory winner = candidates[index];
        return (winner.id, winner.wallet, winner.name, winner.voteCount);
    }

    function _getTopVoteStats()
        internal
        view
        returns (uint256 maxVotes, uint256 tiedCount)
    {
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount > maxVotes) {
                maxVotes = candidates[i].voteCount;
                tiedCount = 1;
            } else if (candidates[i].voteCount == maxVotes) {
                tiedCount++;
            }
        }
    }

    function _getFirstCandidateIndexWithVotes(uint256 votes)
        internal
        view
        returns (uint256)
    {
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount == votes) {
                return i;
            }
        }
        revert("No candidate found");
    }

    function _setWinner(uint256 index) internal {
        Candidate memory winner = candidates[index];
        electionFinalized = true;
        winnerCandidateId = winner.id;
        emit ElectionFinalized(winner.id, winner.wallet, winner.voteCount);
    }
}