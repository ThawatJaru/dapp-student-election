// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Test, Vm} from "forge-std/Test.sol";
import {StudentElection} from "../contracts/student_election.sol";

contract StudentElectionTest is Test {
    StudentElection election;

    address admin;
    address student1;
    address student2;
    address student3;
    address student4;
    address student5;
    address student6;
    address student7;
    address student8;
    address student9;
    address student10;
    address candidate1;
    address candidate2;
    address candidate3;
    address candidate4;
    address candidate5;

    uint256 constant APPLICATION_FEE = 0.01 ether;

    //set up
    function setUp() public {
        admin = makeAddr("admin");
        student1 = makeAddr("student1");
        student2 = makeAddr("student2");
        student3 = makeAddr("student3");
        student4 = makeAddr("student4");
        student5 = makeAddr("student5");
        student6 = makeAddr("student6");
        student6 = makeAddr("student7");
        student6 = makeAddr("student8");
        student6 = makeAddr("student9");
        student6 = makeAddr("student10");
        candidate1 = makeAddr("candidate1");
        candidate2 = makeAddr("candidate2");
        candidate3 = makeAddr("candidate3");
        candidate4 = makeAddr("candidate4");
        candidate5 = makeAddr("candidate5");

        vm.prank(admin);
        election = new StudentElection();
    }
    
    //as admin: set function to student
    function _registerEligibleStudent(address student) internal {
        vm.startPrank(admin);
        election.registerStudent(student);
        election.setWhitelistStatus(student, true);
        election.setEligibilityScore(student, 80);
        vm.stopPrank();
        vm.deal(student, 1 ether);
    }

    //as applicant: applying as candidate
    function _applyAsCandidate(address applicant, string memory name) internal {
        vm.prank(applicant);
        election.applyAsCandidate{value: APPLICATION_FEE}(name, "My manifesto");
    }

    //registering candidates
    function _registerFiveCandidates() internal {
        _registerEligibleStudent(candidate1);
        _registerEligibleStudent(candidate2);
        _registerEligibleStudent(candidate3);
        _registerEligibleStudent(candidate4);
        _registerEligibleStudent(candidate5);

        _applyAsCandidate(candidate1, "Best");
        _applyAsCandidate(candidate2, "Toto");
        _applyAsCandidate(candidate3, "Fu");
        _applyAsCandidate(candidate4, "Chai");
        _applyAsCandidate(candidate5, "Henry");
    }

    //voting start
    function _startVoting() internal {
        vm.prank(admin);
        election.startVoting();
    }

    //warping to end period
    function _warpPastVotingPeriod() internal {
        vm.warp(election.votingEndTime() + 1);
    }

    //deployed admin
    function test_AdminIsDeployer() public view {
        assertEq(election.admin(), admin);
    }

    //admin registering this address as student
    function test_RegisterStudent() public {
        vm.prank(admin);
        election.registerStudent(student1);

        assertTrue(election.isStudent(student1));
    }

    //student can't register other address as student
    function test_NonAdminCannotRegisterStudent() public {
        vm.prank(student1);
        vm.expectRevert("Only admin can call this function");
        election.registerStudent(student2);
    }

    //scenario: apply as candidate success
    function test_ApplyAsCandidate_Success() public {
        _registerEligibleStudent(candidate1);

        _applyAsCandidate(candidate1, "Alice");

        assertEq(election.getCandidateCount(), 1);
        assertTrue(election.hasApplied(candidate1));

        (
            uint256 id,
            address wallet,
            string memory name,
            ,
            uint256 voteCount,
        ) = election.candidates(0);

        assertEq(id, 1);
        assertEq(wallet, candidate1);
        assertEq(name, "Alice");
        assertEq(voteCount, 0);
    }

    //scenario: apply as candidate when not whitelisted by admin
    function test_ApplyAsCandidate_RevertsWhenNotWhitelisted() public {
        vm.prank(admin);
        election.registerStudent(candidate1);
        vm.deal(candidate1, 1 ether);

        vm.prank(candidate1);
        vm.expectRevert("Student not whitelisted");
        election.applyAsCandidate{value: APPLICATION_FEE}("Alice", "Manifesto");
    }

    //scenario: apply as candidate when the score is too low
    function test_ApplyAsCandidate_RevertsWhenScoreTooLow() public {
        vm.startPrank(admin);
        election.registerStudent(candidate1);
        election.setWhitelistStatus(candidate1, true);
        election.setEligibilityScore(candidate1, 50);
        vm.stopPrank();
        vm.deal(candidate1, 1 ether);

        vm.prank(candidate1);
        vm.expectRevert("Eligibility score must be greater than 50");
        election.applyAsCandidate{value: APPLICATION_FEE}("Alice", "Manifesto");
    }

    //scenario: apply as candidate when put wrong fee
    function test_ApplyAsCandidate_RevertsWhenWrongFee() public {
        _registerEligibleStudent(candidate1);

        vm.prank(candidate1);
        vm.expectRevert("Application fee must be 0.01 ETH");
        election.applyAsCandidate{value: 0.005 ether}("Alice", "Manifesto");
    }

    // applicant close after candidate reach 5 people
    function test_ApplicationsCloseAfterMaxCandidates() public {
        _registerFiveCandidates();

        assertTrue(election.applicationsClosed());
        assertEq(election.getCandidateCount(), 5);
    }

    //admin starts voting before 5 candidates applied: applications close
    function test_StartVoting_WithFewerCandidatesClosesApplications() public {
        _registerEligibleStudent(candidate1);
        _registerEligibleStudent(candidate2);
        _applyAsCandidate(candidate1, "Alice");

        vm.prank(admin);
        election.startVoting();
        assertTrue(election.applicationsClosed());
        assertTrue(election.isVotingActive());

        vm.prank(candidate2);
        vm.expectRevert("Applications are closed");
        election.applyAsCandidate{value: APPLICATION_FEE}("Late", "Too late");
    }

    function test_StartVoting_RevertsWithNoCandidates() public {
        vm.prank(admin);
        vm.expectRevert("No eligible candidates");
        election.startVoting();
    }

    //voting scenario
    function test_StartVoting_Success() public {
        _registerFiveCandidates();
        _startVoting();

        assertEq(election.votingStartTime(), block.timestamp);
        assertEq(election.votingEndTime(), block.timestamp + election.VOTING_DURATION());
        assertTrue(election.isVotingActive());
    }

    //vote success
    function test_Vote_Success() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();

        vm.prank(student1);
        election.vote(1);

        assertTrue(election.hasVoted(student1));
        (, , , , uint256 voteCount, ) = election.candidates(0);
        assertEq(voteCount, 1);
    }

    //scenario: student attempted to vote again
    function test_Vote_RevertsDoubleVote() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();

        vm.startPrank(student1);
        election.vote(1);
        vm.expectRevert("Already voted");
        election.vote(2);
        vm.stopPrank();
    }

    //scenario: after voting ended, student attempt to vote
    function test_Vote_RevertsAfterVotingEnds() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();
        _warpPastVotingPeriod();

        vm.prank(student1);
        vm.expectRevert("Voting has ended");
        election.vote(1);
    }

    //scenario: election finish, winner cleared
    function test_FinalizeElection_ClearWinner() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _registerEligibleStudent(student2);
        _startVoting();

        vm.prank(student1);
        election.vote(1);
        vm.prank(student2);
        election.vote(1);

        _warpPastVotingPeriod();
        election.finalizeElection();

        assertTrue(election.electionFinalized());
        assertFalse(election.tiePendingResolution());

        (
            uint256 winnerId,
            address winnerWallet,
            string memory winnerName,
            uint256 winnerVotes
        ) = election.getWinner();

        assertEq(winnerId, 1);
        assertEq(winnerWallet, candidate1);
        assertEq(winnerName, "Best");
        assertEq(winnerVotes, 2);
    }

    //require admin to break the tie
    function test_FinalizeElection_TieRequiresAdminResolution() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _registerEligibleStudent(student2);
        _registerEligibleStudent(student3);
        _registerEligibleStudent(student4);
        _startVoting();

        vm.prank(student1);
        election.vote(1);
        vm.prank(student2);
        election.vote(1);
        vm.prank(student3);
        election.vote(2);
        vm.prank(student4);
        election.vote(2);

        _warpPastVotingPeriod();
        election.finalizeElection();

        assertTrue(election.tiePendingResolution());
        assertFalse(election.electionFinalized());
    }

    //scenario: if both applicants are tie, admin will select the winner
    function test_SelectWinner_BreaksTie() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _registerEligibleStudent(student2);
        _registerEligibleStudent(student3);
        _registerEligibleStudent(student4);
        _startVoting();

        vm.prank(student1);
        election.vote(1);
        vm.prank(student2);
        election.vote(1);
        vm.prank(student3);
        election.vote(2);
        vm.prank(student4);
        election.vote(2);

        _warpPastVotingPeriod();
        election.finalizeElection();

        vm.prank(admin);
        election.selectWinner(2);

        assertTrue(election.electionFinalized());
        assertFalse(election.tiePendingResolution());

        (uint256 winnerId, address winnerWallet, , uint256 winnerVotes) =
            election.getWinner();

        assertEq(winnerId, 2);
        assertEq(winnerWallet, candidate2);
        assertEq(winnerVotes, 2);
    }

    //scenario: student blacklisted voted
    function test_BlacklistedStudentCannotVote() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();

        vm.prank(admin);
        election.setBlacklist(student1, true);

        vm.prank(student1);
        vm.expectRevert("Student is blacklisted");
        election.vote(1);
    }

    function test_Withdraw_SendsFeesToAdmin() public {
        _registerFiveCandidates();
        assertEq(address(election).balance, 5 * APPLICATION_FEE);

        uint256 before = admin.balance;
        vm.prank(admin);
        election.withdraw();

        assertEq(address(election).balance, 0);
        assertEq(admin.balance, before + 5 * APPLICATION_FEE);
    }

    function test_Withdraw_OnlyAdmin() public {
        _registerFiveCandidates();
        vm.prank(candidate1);
        vm.expectRevert("Only admin can call this function");
        election.withdraw();
    }

    function test_GetAllStudentsAndCandidates() public {
        _registerEligibleStudent(candidate1);
        _registerEligibleStudent(student1);
        _applyAsCandidate(candidate1, "Best");

        address[] memory list = election.getAllStudents();
        assertEq(list.length, 2);
        assertEq(list[0], candidate1);
        assertEq(list[1], student1);

        StudentElection.Candidate[] memory cs = election.getAllCandidates();
        assertEq(cs.length, 1);
        assertEq(cs[0].wallet, candidate1);
        assertEq(cs[0].name, "Best");
    }

    //scenario: blacklisting a candidate disqualifies them
    function test_BlacklistCandidate_Disqualifies() public {
        _registerFiveCandidates();
        vm.prank(admin);
        election.setBlacklist(candidate2, true);

        StudentElection.Candidate[] memory cs = election.getAllCandidates();
        assertTrue(cs[1].disqualified);
        assertFalse(cs[0].disqualified);
    }

    function test_Vote_RevertsForDisqualifiedCandidate() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();

        vm.prank(admin);
        election.setBlacklist(candidate2, true);

        vm.prank(student1);
        vm.expectRevert("Candidate is disqualified");
        election.vote(2);

        // the voter can still vote for someone else
        vm.prank(student1);
        election.vote(1);
        assertTrue(election.hasVoted(student1));
    }

    function test_DisqualifiedCandidateCannotWin() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _registerEligibleStudent(student2);
        _registerEligibleStudent(student3);
        _startVoting();

        // candidate2 gets 2 votes, candidate1 gets 1
        vm.prank(student1); election.vote(2);
        vm.prank(student2); election.vote(2);
        vm.prank(student3); election.vote(1);

        vm.prank(admin);
        election.setBlacklist(candidate2, true);

        _warpPastVotingPeriod();
        election.finalizeElection();

        (uint256 winnerId, , , ) = election.getWinner();
        assertEq(winnerId, 1);
    }

    function test_SelectWinner_RevertsForDisqualifiedCandidate() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _registerEligibleStudent(student2);
        _startVoting();

        vm.prank(student1); election.vote(1);
        vm.prank(student2); election.vote(2);
        _warpPastVotingPeriod();
        election.finalizeElection();
        assertTrue(election.tiePendingResolution());

        vm.prank(admin);
        election.setBlacklist(candidate2, true);

        vm.prank(admin);
        vm.expectRevert("Candidate is disqualified");
        election.selectWinner(2);

        vm.prank(admin);
        election.selectWinner(1);
        (uint256 winnerId, , , ) = election.getWinner();
        assertEq(winnerId, 1);
    }

    function test_StartVoting_RevertsWhenAllCandidatesDisqualified() public {
        _registerEligibleStudent(candidate1);
        _applyAsCandidate(candidate1, "Alice");
        vm.prank(admin);
        election.setBlacklist(candidate1, true);

        vm.prank(admin);
        vm.expectRevert("No eligible candidates");
        election.startVoting();
    }

    function test_Unblacklist_Reinstates() public {
        _registerFiveCandidates();
        vm.startPrank(admin);
        election.setBlacklist(candidate3, true);
        election.setBlacklist(candidate3, false);
        vm.stopPrank();
        assertFalse(election.getAllCandidates()[2].disqualified);
    }

    //privacy: the vote event names the voter but not the candidate
    function test_VoteEvent_DoesNotRevealChoice() public {
        _registerFiveCandidates();
        _registerEligibleStudent(student1);
        _startVoting();

        vm.recordLogs();
        vm.prank(student1);
        election.vote(3);

        Vm.Log[] memory logs = vm.getRecordedLogs();
        assertEq(logs.length, 1);
        assertEq(logs[0].topics.length, 2); // event signature + voter only
        assertEq(logs[0].topics[0], keccak256("VoteCast(address)"));
        assertEq(logs[0].data.length, 0);   // no candidate id in the data
    }
}
