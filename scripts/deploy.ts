import { network } from "hardhat";
const { viem } = await network.connect("sepolia");
const election = await viem.deployContract("StudentElection");
console.log("StudentElection deployed to:", election.address);