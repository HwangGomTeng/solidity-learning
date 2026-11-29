import hre from "hardhat";
import { expect } from "chai";
import { MyToken } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { DECIMALS, MINTING_AMOUNT } from "./constant";

describe("My Token", () => {
  let myTokenC: MyToken;
  let signers: HardhatEthersSigner[];

  beforeEach("should deploy", async () => {
    signers = await hre.ethers.getSigners();
    myTokenC = await hre.ethers.deployContract("MyToken", [
      "MyToken",
      "MT",
      DECIMALS,
      MINTING_AMOUNT,
    ]);
  });

  describe("Basic state value check", () => {
    it("should return name", async () => {
      expect(await myTokenC.name()).equal("MyToken");
    });
    it("should return symbol", async () => {
      expect(await myTokenC.symbol()).equal("MT");
    });
    it("should return decimals", async () => {
      expect(await myTokenC.decimals()).equal(DECIMALS);
    });
    it("should return 100 totalSupply", async () => {
      expect(await myTokenC.totalSupply()).equal(
        MINTING_AMOUNT * 10n ** BigInt(DECIMALS),
      );
    });
  });

  describe("Mint", () => {
    it("should return 1MT balance for signer 0", async () => {
      const signer0 = signers[0];
      expect(await myTokenC.balanceOf(signer0.address)).equal(
        MINTING_AMOUNT * 10n ** BigInt(DECIMALS),
      );
    });

    it("should revert when a non-manager mints", async () => {
      const hacker = signers[2];
      const mintingAmount = hre.ethers.parseUnits("10000", DECIMALS);
      await expect(
        myTokenC.connect(hacker).mint(mintingAmount, hacker.address),
      ).to.be.revertedWith("You are not authorized to manage this contract");
    });

    it("should mint tokens via faucet", async () => {
      const signer1 = signers[1];
      const faucetAmount = hre.ethers.parseUnits("50", DECIMALS);
      await myTokenC.connect(signer1).faucet(faucetAmount);
      expect(await myTokenC.balanceOf(signer1.address)).equal(faucetAmount);
    });
  });

  describe("Transfer", () => {
    it("should have 0.5MT", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];
      await expect(
        myTokenC.transfer(
          hre.ethers.parseUnits("0.5", DECIMALS),
          signer1.address,
        ),
      )
        .to.emit(myTokenC, "Transfer")
        .withArgs(
          signer0.address,
          signer1.address,
          hre.ethers.parseUnits("0.5", DECIMALS),
        );
      expect(await myTokenC.balanceOf(signer1.address)).equal(
        hre.ethers.parseUnits("0.5", DECIMALS),
      );
    });

    it("should be reverted with insufficient balance error", async () => {
      const signer1 = signers[1];
      await expect(
        myTokenC.transfer(
          hre.ethers.parseUnits((MINTING_AMOUNT + 1n).toString(), DECIMALS),
          signer1.address,
        ),
      ).to.be.revertedWith("insufficient balance");
    });
  });

  describe("TransferFrom", () => {
    it("should emit Approval event", async () => {
      const signer1 = signers[1];
      await expect(
        myTokenC.approve(
          signer1.address,
          hre.ethers.parseUnits("10", DECIMALS),
        ),
      )
        .to.emit(myTokenC, "Approval")
        .withArgs(signer1.address, hre.ethers.parseUnits("10", DECIMALS));
    });

    it("should be reverted with insufficient allowance error", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];
      const amount = hre.ethers.parseUnits("7", DECIMALS);

      await expect(
        myTokenC
          .connect(signer1)
          .transferFrom(signer0.address, signer1.address, amount),
      ).to.be.revertedWith("insufficient allowance");
    });

    it("should transfer 5MT to signer1 after approve", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];
      const amount = hre.ethers.parseUnits("5", DECIMALS);

      const signer0Before = await myTokenC.balanceOf(signer0.address);
      expect(signer0Before).equal(hre.ethers.parseUnits("100", DECIMALS));
      expect(await myTokenC.balanceOf(signer1.address)).equal(0n);

      await myTokenC.approve(signer1.address, amount);
      expect(await myTokenC.allowance(signer0.address, signer1.address)).equal(
        amount,
      );

      await myTokenC
        .connect(signer1)
        .transferFrom(signer0.address, signer1.address, amount);

      expect(await myTokenC.balanceOf(signer0.address)).equal(
        signer0Before - amount,
      );
      expect(await myTokenC.balanceOf(signer1.address)).equal(amount);
      expect(await myTokenC.allowance(signer0.address, signer1.address)).equal(
        0n,
      );
    });

    it("should be reverted when sending more than minted amount", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];
      const tooMuch = hre.ethers.parseUnits(
        (MINTING_AMOUNT + 1n).toString(),
        DECIMALS,
      );
      const signer0Before = await myTokenC.balanceOf(signer0.address);

      await myTokenC.approve(signer1.address, tooMuch);

      await expect(
        myTokenC
          .connect(signer1)
          .transferFrom(signer0.address, signer1.address, tooMuch),
      ).to.be.revertedWith("insufficient balance");

      expect(await myTokenC.balanceOf(signer0.address)).equal(signer0Before);
      expect(await myTokenC.balanceOf(signer1.address)).equal(0n);
      expect(await myTokenC.allowance(signer0.address, signer1.address)).equal(
        tooMuch,
      );
    });
  });
});
