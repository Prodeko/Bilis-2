import { getBadgeDefinition } from "./achievements";
import { REWARDS, findRewardError } from "./rewards";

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
});
