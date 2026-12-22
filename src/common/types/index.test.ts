import { createGameType, newPlayer, player, playerUpdate } from ".";

test("a player cannot play against themselves", () => {
  expect(createGameType.safeParse({ winnerId: 1, loserId: 1 }).success).toBe(
    false,
  );
  expect(createGameType.safeParse({ winnerId: 1, loserId: 2 }).success).toBe(
    true,
  );
});

test("Fargos cannot be set when creating or editing a player", () => {
  const ratings = { elo: 999, seasonElo: 999, latestSeasonId: 1 };
  const details = {
    firstName: "Aino",
    lastName: "Virtanen",
    nickname: "",
    emoji: "🔥",
    motto: "",
  };
  expect(newPlayer.parse({ ...details, ...ratings })).toEqual(details);
  expect(playerUpdate.parse({ ...details, ...ratings })).toEqual(details);
});

test("a name needs more than spaces and is saved without extra ones", () => {
  expect(playerUpdate.safeParse({ firstName: "  " }).success).toBe(false);
  expect(playerUpdate.parse({ lastName: " Virtanen " })).toEqual({
    lastName: "Virtanen",
  });
});

test("only stored players may be missing a last name", () => {
  const details = {
    firstName: "Matti",
    lastName: "",
    nickname: "",
    emoji: "🔥",
    motto: "",
  };
  expect(player.safeParse({ ...details, id: 1, elo: 400 }).success).toBe(true);
  expect(newPlayer.safeParse(details).success).toBe(false);
  expect(playerUpdate.safeParse(details).success).toBe(false);
});
