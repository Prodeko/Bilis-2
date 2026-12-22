import { useEffect } from "react";

import { GameCreation } from "@components/Homepage/AddGame/AddGameModal/Content/GameCreation";
import { PlayerSelection } from "@components/Homepage/AddGame/AddGameModal/Content/PlayerSelection";
import { setFocus, setSelectedIdx, useModalState } from "@state/Modal";

type Props = {
  onClose: () => void;
  gameType: "8ball" | "9ball";
};

export const Content = ({ onClose, gameType }: Props) => {
  const [{ game, refs }, dispatch] = useModalState();

  // Avattaessa kirjoitus alkaa suoraan ensimmäisen puuttuvan pelaajan hausta
  useEffect(() => {
    const side = game.winnerId ? "loser" : "winner";
    dispatch(setFocus(side));
    dispatch(setSelectedIdx(0));
    refs?.[side]?.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0_,1fr)]">
      <h2 className="bg-primary-800 p-16 text-center text-5xl font-bold capitalize text-neutral-200">
        New Game
      </h2>
      <div className="grid h-full min-h-0 grid-cols-3 gap-x-8 p-8">
        <PlayerSelection
          playerId={game.winnerId}
          otherPlayerId={game.loserId}
          side={"winner"}
          gameType={gameType}
        />
        <GameCreation onClose={onClose} gameType={gameType} />
        <PlayerSelection
          playerId={game.loserId}
          otherPlayerId={game.winnerId}
          side={"loser"}
          gameType={gameType}
        />
      </div>
    </div>
  );
};
