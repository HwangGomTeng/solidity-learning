import { expect } from "chai";
import { ethers } from "hardhat";
import { MultiManagedTest } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("MultiManagedAccess", function () {
  let c: MultiManagedTest;
  let owner: HardhatEthersSigner;
  let managers: HardhatEthersSigner[];
  let outsider: HardhatEthersSigner;

  beforeEach(async () => {
    const signers = await ethers.getSigners();
    owner = signers[0];
    managers = signers.slice(1, 6);
    outsider = signers[6];

    const F = await ethers.getContractFactory("MultiManagedTest");
    c = await F.deploy(
      owner.address,
      managers.map((m) => m.address) as [
        string,
        string,
        string,
        string,
        string,
      ],
    );
  });

  it("Only Owner can call OnlyOwner fuction", async () => {
    expect(await c.connect(owner).ownerOnly()).to.equal(true);
    await expect(c.connect(outsider).ownerOnly()).to.be.revertedWith(
      "You are not authorized",
    );
  });

  it("Only Managers can confirm", async () => {
    await expect(c.connect(outsider).confirm()).to.be.revertedWith(
      "You are not one of managers",
    );
  });

  it("Before everyone confirms, can not execute", async () => {
    for (let i = 0; i < 4; i++) {
      await c.connect(managers[i]).confirm();
    }
    await expect(c.setValue(42)).to.be.revertedWith(
      "Not all managers confirmed yet",
    );
  });

  it("If everyone confirms, it executes and the confirmed status resets", async () => {
    for (const m of managers) {
      await c.connect(m).confirm();
    }
    await c.setValue(42);
    expect(await c.value()).to.equal(42n);

    // reset 확인: 다시 호출하면 실패해야 함
    await expect(c.setValue(1)).to.be.revertedWith(
      "Not all managers confirmed yet",
    );
  });
});
