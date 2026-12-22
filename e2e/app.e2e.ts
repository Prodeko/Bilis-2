import assert from "node:assert/strict";
import { before, test } from "node:test";

// Started by e2e/run.sh. The tests share one database and run in order.
// Ei oletusosoitetta, jotta testit eivät vahingossa kirjoita oikeaan kantaan.
const { E2E_BASE_URL, ADMIN_PASSWORD = "" } = process.env;
if (!E2E_BASE_URL) throw new Error("Run these tests with yarn test:e2e");

// biome-ignore lint/suspicious/noExplicitAny: vastausten muoto vaihtelee
type Json = any;

const request = async (
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; body: Json }> => {
  const response = await fetch(`${E2E_BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  try {
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: response.status, body: text };
  }
};

const ok = async (method: string, path: string, body?: unknown) => {
  const response = await request(method, path, body);
  assert.equal(
    response.status,
    200,
    `${method} ${path}: ${JSON.stringify(response.body)?.slice(0, 300)}`,
  );
  return response.body;
};

/** Loads a page and checks that no part of it failed. */
const page = async (path: string, text = ""): Promise<string> => {
  const html = await ok("GET", path);
  // Next aloittaa vastauksen ennen kuin sivu on valmis, joten myös kaatunut
  // sivu vastaa 200. Virheestä jää HTML:ään data-dgst. Sama merkintä tulee
  // osista, jotka piirretään tarkoituksella vasta selaimessa (ssr: false).
  const errors = [...html.matchAll(/data-dgst="([^"]*)"/g)]
    .map(([, digest]) => digest)
    .filter((digest) => digest !== "BAILOUT_TO_CLIENT_SIDE_RENDERING");
  assert.deepEqual(errors, [], `${path} failed to render`);
  assert.ok(html.includes(text), `${path} doesn't show "${text}"`);
  return html;
};

const playerData = (firstName: string) => ({
  firstName,
  lastName: "Testaaja",
  nickname: "",
  emoji: "🎱",
  motto: "Testi",
});

const admin = { "x-admin-password": ADMIN_PASSWORD };
const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

let alice: Json;
let bob: Json;

before(async () => {
  for (let attempt = 1; ; attempt++) {
    const response = await request("GET", "/api/infoscreen").catch(() => null);
    if (response?.status === 200) {
      // Vain run.sh:n lisäämä pelaaja, muuten kanta ei ole testikanta
      assert.deepEqual(
        response.body.overall.map(({ name }: Json) => name),
        ["Matti "],
        "This is not the test database",
      );
      return;
    }
    if (attempt === 30)
      throw new Error(`The app did not start: ${JSON.stringify(response)}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
});

test("the main pages work before any games", async () => {
  for (const path of ["/", "/9-ball", "/stats", "/tournaments"])
    await page(path);
});

test("players can be created, found and edited", async () => {
  alice = await ok("POST", "/api/player", playerData("Alice"));
  bob = await ok("POST", "/api/player", playerData("Bob"));
  assert.equal(alice.elo, 400);

  const found = await ok("GET", "/api/player?query=alice");
  assert.deepEqual(
    found.map(({ id }: Json) => id),
    [alice.id],
  );

  const edited = await ok("PUT", `/api/player/${alice.id}`, { motto: "Uusi" });
  assert.equal(edited.motto, "Uusi");
  assert.equal(edited.firstName, "Alice");
});

test("an old player without a last name can be found and opened", async () => {
  const [matti] = await ok("GET", "/api/player?query=matti");
  assert.equal(matti.lastName, "");
  await ok("GET", `/api/player/${matti.id}`);
  await page(`/player/${matti.id}`, "Matti");
});

test("invalid and duplicate players are rejected", async () => {
  const blank = await request("POST", "/api/player", playerData("  "));
  assert.equal(blank.status, 400);

  // Yhtä aikaa lähetetyistä samoista pelaajista vain yksi tallentuu
  const responses = await Promise.all(
    [1, 2].map(() => request("POST", "/api/player", playerData("Carol"))),
  );
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 409]);
});

test("a game changes the Fargos and removing it restores them", async () => {
  const added = await ok("POST", "/api/game", {
    winnerId: alice.id,
    loserId: bob.id,
  });
  assert.ok(added.winner.elo > 400);
  assert.ok(added.loser.elo < 400);

  const wrongId = added.recentGame.id + 1;
  const wrong = await request("DELETE", `/api/game?id=${wrongId}`);
  assert.equal(wrong.status, 409);

  await ok("DELETE", `/api/game?id=${added.recentGame.id}`);
  for (const { id } of [alice, bob])
    assert.equal((await ok("GET", `/api/player/${id}`)).elo, 400);
});

test("a player can't play against themselves", async () => {
  const game = { winnerId: alice.id, loserId: alice.id };
  assert.equal((await request("POST", "/api/game", game)).status, 400);
});

test("a 9-ball game doesn't change the 8-ball Fargo", async () => {
  const { winner } = await ok("POST", "/api/game", {
    winnerId: alice.id,
    loserId: bob.id,
    gameType: "9ball",
  });
  assert.equal(winner.elo, 400);
  assert.ok(winner.nineBallElo > 400);
});

test("only unlocked rewards can be chosen", async () => {
  const path = `/api/player/${bob.id}`;
  const free = await ok("PUT", path, { emojiFrameId: "rainbow" });
  assert.equal(free.emojiFrameId, "rainbow");

  const locked = await request("PUT", path, { emojiFrameId: "gold" });
  assert.equal(locked.status, 400);
});

test("seasons need the password and can't overlap", async () => {
  const season = { name: "E2E", start: daysFromNow(-2), end: daysFromNow(2) };
  assert.equal((await request("POST", "/api/season", season)).status, 401);
  const closed = await ok("GET", "/season");
  assert.ok(closed.includes('data-dgst="NEXT_NOT_FOUND"'));
  assert.ok(!closed.includes("Seasons List"));

  const created = await request("POST", "/api/season", season, admin);
  assert.equal(created.status, 200);
  const overlapping = await request("POST", "/api/season", season, admin);
  assert.equal(overlapping.status, 409);

  const password = encodeURIComponent(ADMIN_PASSWORD);
  await page(`/season?password=${password}`, "Seasons List");

  const { winner } = await ok("POST", "/api/game", {
    winnerId: alice.id,
    loserId: bob.id,
    underTable: true,
  });
  assert.ok(winner.seasonElo > 0);
  assert.equal(winner.latestSeasonId, created.body.id);
});

test("a tournament can be played, undone and deleted", async () => {
  const [created] = await ok("POST", "/api/tournament", {
    name: "E2E Cup",
    size: 4,
  });
  const path = `/api/tournament/${created.id}`;
  const firstMatch = created.matches.find(
    ({ round, matchNumber }: Json) =>
      round === 1 &&
      matchNumber ===
        Math.min(...created.matches.map((match: Json) => match.matchNumber)),
  );
  const matchPath = `${path}/match/${firstMatch.id}`;
  const getMatch = ([tournament]: Json) =>
    tournament.matches.find(({ id }: Json) => id === firstMatch.id);

  await ok("PUT", matchPath, { slot: "playerOneId", playerId: alice.id });
  const twice = await request("PUT", matchPath, {
    slot: "playerTwoId",
    playerId: alice.id,
  });
  assert.equal(twice.status, 400);
  await ok("PUT", matchPath, { slot: "playerTwoId", playerId: bob.id });
  await ok("POST", `${path}/start`);

  const won = await ok("POST", matchPath, { winnerId: bob.id });
  assert.equal(getMatch(won).winnerId, bob.id);
  assert.equal((await request("DELETE", path)).status, 400);

  const undone = await ok("DELETE", matchPath);
  assert.equal(getMatch(undone).winnerId, null);
  assert.deepEqual(await ok("DELETE", path), []);
});

test("the game table can be filtered and sorted", async () => {
  const all = await ok("GET", "/api/stats/games?sortBy=winner");
  assert.equal(all.totalCount, 1);
  const none = await ok("GET", "/api/stats/games?filterUnderTable=false");
  assert.equal(none.totalCount, 0);
  const byName = await ok("GET", "/api/stats/games?filterWinnerName=alice");
  assert.equal(byName.totalCount, 1);
  const invalid = await request("GET", "/api/stats/games?limit=9999");
  assert.equal(invalid.status, 400);
});

test("the summaries include the played game", async () => {
  const infoscreen = await ok("GET", "/api/infoscreen");
  assert.equal(infoscreen.season.name, "E2E");
  assert.equal(infoscreen.recentGames.length, 1);

  assert.equal((await ok("GET", "/api/hof")).length, 6);

  const mutual = await ok(
    "GET",
    `/api/player/mutual-stats?currentPlayerId=${alice.id}&opposingPlayerId=${bob.id}`,
  );
  assert.equal(mutual.mutualGames.totalGames, 1);
});

test("the pages show the saved data", async () => {
  const pages = [
    "/",
    "/?seasonal=true",
    "/9-ball",
    `/player/${alice.id}`,
    `/player/${alice.id}/edit`,
  ];
  for (const path of pages) await page(path, "Alice");
  for (const path of [
    "/player/new",
    "/stats",
    "/stats/games",
    "/stats/players",
    "/tournaments",
  ])
    await page(path);
});
