import { existsSync, readFileSync } from "node:fs";

import { getBadgeDefinition } from "./achievements";
import { REWARDS, REWARD_KINDS, findRewardError } from "./rewards";

describe("rewards", () => {
  test("every reward points to an existing badge", () => {
    for (const badgeId of REWARDS.flatMap((reward) => reward.badgeIds))
      expect(getBadgeDefinition(badgeId)).toBeDefined();
  });

  test("ids are unique within a kind", () => {
    const keys = REWARDS.map(({ kind, id }) => `${kind}:${id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("accepts an unlocked reward and clearing a choice", () => {
    expect(
      findRewardError({ nicknameStyleId: "bronze" }, {}, ["first-win"]),
    ).toBeNull();
    expect(findRewardError({ nicknameStyleId: null }, {}, [])).toBeNull();
  });

  test("rewards without badges are free for everyone", () => {
    for (const kind of REWARD_KINDS)
      expect(findRewardError({ [kind]: "rainbow" }, {}, [])).toBeNull();
  });

  test("the file of every emoji and background exists", () => {
    for (const reward of REWARDS) {
      if (reward.kind === "animatedEmojiId")
        expect(existsSync(`public${reward.src}`)).toBe(true);
      if (reward.kind === "backgroundId")
        expect(
          existsSync(
            `public/backgrounds/${reward.className.replace("bg-", "")}.webp`,
          ),
        ).toBe(true);
    }
  });

  test("rejects a locked reward", () => {
    expect(
      findRewardError({ animatedEmojiId: "fire" }, {}, ["first-win"]),
    ).not.toBeNull();
  });

  test("rejects an unknown reward and one of the wrong kind", () => {
    const badges = REWARDS.flatMap((reward) => reward.badgeIds);
    expect(
      findRewardError({ backgroundId: "nope" }, {}, badges),
    ).not.toBeNull();
    expect(
      findRewardError({ backgroundId: "fire" }, {}, badges),
    ).not.toBeNull();
  });

  test("any of the badges unlocks a shared reward", () => {
    for (const badge of ["thousand-games", "vesiviikko-first"])
      expect(
        findRewardError({ nicknameStyleId: "gold" }, {}, [badge]),
      ).toBeNull();
  });

  test("lets a player keep the current choice", () => {
    expect(
      findRewardError(
        { animatedEmojiId: "fire" },
        { animatedEmojiId: "fire" },
        [],
      ),
    ).toBeNull();
  });

  test("every frame has its own style", () => {
    for (const reward of REWARDS)
      if (reward.kind === "emojiFrameId")
        expect(
          readFileSync("src/styles/globals.css", "utf8").includes(
            `.${reward.className.split(" ")[1]} {`,
          ),
        ).toBe(true);
  });
});
