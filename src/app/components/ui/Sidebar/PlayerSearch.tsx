"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FiSearch } from "react-icons/fi";

import { PlayerName } from "@ui/PlayerName";
import { sidebarItemStyles } from "@ui/Sidebar/SidebarLink";

import { Popover } from "@headlessui/react";
import useKeyPress from "@hooks/useKeyPress";
import usePlayerQuery from "@hooks/usePlayerQuery";

const MAX_RESULTS = 8;

const SearchField = ({ close }: { close: () => void }) => {
  const router = useRouter();
  const [text, setText] = useState("");
  const { query, players, isCurrent } = usePlayerQuery(text);
  const results = players.slice(0, MAX_RESULTS);

  const { handleKeyPress, selectedIdx, setSelectedIdx } = useKeyPress(
    // Enter ei saa avata edellisen haun tulosta
    isCurrent ? results : [],
    ({ id }) => {
      router.push(`/player/${id}`);
      close();
    },
  );

  return (
    <>
      <div className="flex items-center gap-3 px-5">
        <FiSearch aria-hidden="true" className="h-5 w-5 text-neutral-400" />
        <input
          aria-label="Hae pelaajaa"
          autoComplete="off"
          className="w-full bg-transparent py-4 text-lg text-neutral-50 outline-none placeholder:text-neutral-400"
          onChange={(event) => {
            setText(event.target.value);
            setSelectedIdx(0);
          }}
          onKeyDown={(event) => {
            // Muuten sama Enter painaisi myös suurennuslasia, johon fokus palaa
            if (event.key === "Enter") event.preventDefault();
            handleKeyPress(event);
          }}
          placeholder="Hae pelaajaa"
          value={text}
        />
      </div>
      {query !== "" && results.length > 0 && (
        <ul className="border-t border-neutral-700 p-2">
          {results.map((player, index) => (
            <li key={player.id}>
              <Link
                data-animate="hover"
                className={`group/name flex items-center justify-between gap-4 rounded-xl px-3 py-2 text-lg outline-none hover:bg-neutral-700 focus-visible:bg-neutral-700 ${
                  isCurrent && index === selectedIdx ? "bg-neutral-700" : ""
                }`}
                href={`/player/${player.id}`}
                onClick={close}
              >
                <span className="truncate">
                  <PlayerName player={player} />
                </span>
                <span className="tabular-nums text-neutral-400">
                  {Math.floor(player.elo)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {query !== "" && isCurrent && results.length === 0 && (
        <p className="border-t border-neutral-700 px-5 py-4 text-neutral-300">
          Pelaajaa ei löytynyt
        </p>
      )}
    </>
  );
};

export const PlayerSearch = () => {
  const isPlayerPage = /^\/player\/\d+/.test(usePathname() ?? "");
  return (
    <Popover className="relative">
      {({ open, close }) => (
        <>
          <Popover.Button
            aria-label="Hae pelaajaa"
            className={sidebarItemStyles({ active: open || isPlayerPage })}
            title="Hae pelaajaa"
          >
            <FiSearch className="h-10 w-10" />
          </Popover.Button>
          <Popover.Panel
            className="absolute left-full top-2 z-50 ml-12 w-96 overflow-hidden rounded-2xl border border-neutral-600 bg-neutral-800 text-neutral-100 shadow-2xl"
            focus
          >
            <SearchField close={close} />
          </Popover.Panel>
        </>
      )}
    </Popover>
  );
};
