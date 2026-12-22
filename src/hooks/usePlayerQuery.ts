import { useEffect, useState } from "react";

import { type Player, player as playerParser } from "@common/types";

const DEBOUNCE_MS = 200;

/** Searches players while typing. `isCurrent` is false until results match the text. */
const usePlayerQuery = (text: string) => {
  const [results, setResults] = useState<{ query: string; players: Player[] }>({
    query: "",
    players: [],
  });
  const query = text.trim();

  useEffect(() => {
    if (query === "") {
      setResults({ query, players: [] });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/player?${new URLSearchParams({ query })}`,
          { signal: controller.signal },
        );
        const players = playerParser.array().parse(await res.json());
        setResults({ query, players });
      } catch (error) {
        if (!controller.signal.aborted)
          console.error("Searching players failed", error);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return {
    query,
    players: results.players,
    isCurrent: results.query === query,
  };
};

export default usePlayerQuery;
