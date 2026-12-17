"use client";

import {
  type ComponentProps,
  type KeyboardEventHandler,
  useState,
} from "react";

import type { Player, RecentGame } from "@common/types";
import { AddGameButton } from "@components/Homepage/AddGame";
import { Games } from "@components/Homepage/Games";
import { Leaderboard } from "@components/Homepage/Leaderboard";
import { Queue } from "@components/Homepage/Queue";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { useAutoRefresh } from "@hooks/useAutoRefresh";
import { ModalProvider, reducer as modalReducer } from "@state/Modal";
import { QueueProvider, reducer } from "@state/Queue";

type DivProps = ComponentProps<"div">;

interface Props extends DivProps {
  leaderboard: Player[];
  recentPlayers: Player[];
  recentGames: RecentGame[];
  gameType?: "8ball" | "9ball";
}

const HomeLayout = ({
  leaderboard,
  recentPlayers,
  recentGames,
  gameType = "8ball",
  ...props
}: Props) => {
  const [parent] = useAutoAnimate<HTMLDivElement>({ duration: 250 });
  useAutoRefresh();
  const [gameModalOpen, setGameModalOpen] = useState(false);
  const closeModal = () => setGameModalOpen(false);
  const openModal = () => setGameModalOpen(true);

  const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.code === "Space" && e.ctrlKey) openModal();
    if (e.code === "Escape") {
      closeModal();
      document?.getElementById("home-layout")?.focus(); // focus on the root element so pressing ctrl + space adds a new game
    }
    if (e.code === "KeyQ")
      setTimeout(() => document?.getElementById("queue")?.focus(), 1);
  };

  // Pelilista saa enemmän tilaa kuin jono, ja matalalla näytöllä reunat ovat
  // kapeammat, jotta pelejä mahtuu useampi
  return (
    <div
      id="home-layout"
      ref={parent}
      {...props}
      className="grid max-h-full grid-cols-3 grid-rows-[2fr_3fr] gap-6 p-6 [@media(min-height:900px)]:p-12"
      onKeyDown={handleKeyDown}
    >
      <ModalProvider recentPlayers={recentPlayers} reducer={modalReducer}>
        <QueueProvider reducer={reducer}>
          <>
            <Leaderboard
              leaderboard={leaderboard}
              cardProps={{
                style: {
                  gridColumn: "1 / 2",
                  gridRow: "1 / -1",
                },
              }}
            />
            <Queue
              cardProps={{
                style: {
                  gridColumn: "2 / 3",
                  gridRow: "1 / 2",
                },
              }}
            />
            <AddGameButton
              onClose={closeModal}
              onOpen={openModal}
              open={gameModalOpen}
              recentPlayers={recentPlayers}
              gameType={gameType}
            />
            <Games
              games={recentGames}
              cardProps={{
                style: {
                  gridColumn: "2 / -1",
                  gridRow: "2 / -1",
                },
              }}
            />
          </>
        </QueueProvider>
      </ModalProvider>
    </div>
  );
};

export const dynamic = "force-dynamic";

export default HomeLayout;
