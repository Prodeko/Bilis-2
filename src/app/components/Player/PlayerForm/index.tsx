"use client";

import EmojiPicker from "emoji-picker-react";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { HiUserAdd } from "react-icons/hi";

import { TextButton } from "@ui/Buttons/TextButton";
import { ChoiceChip, EmptyPreview } from "@ui/ChoiceChip";
import { PlayerEmoji } from "@ui/PlayerEmoji";
import { PoolBall } from "@ui/PoolBall";

import {
  type NewPlayer,
  type Player,
  player as playerParser,
} from "@common/types";
import {
  type PlayerBadgeTrack,
  findTrackByBadge,
} from "@common/utils/achievements";
import type { RewardChoices } from "@common/utils/rewards";
import { Field } from "@components/Player/PlayerForm/Field";
import { RewardPicker } from "@components/Player/PlayerForm/RewardPicker";

type Props = {
  player?: Player;
  badgeTracks?: PlayerBadgeTrack[];
};

export const PlayerForm = ({ player, badgeTracks = [] }: Props) => {
  const isUpdate = player !== undefined;
  // Esille voi valita sarjoja, joista on jo jokin taso
  const featurable = badgeTracks.flatMap((track) =>
    track.current ? [{ ...track, current: track.current }] : [],
  );
  const unlockedBadgeIds = badgeTracks
    .flatMap(({ tiers }) => tiers)
    .filter((badge) => badge.unlocked)
    .map((badge) => badge.id);

  const [playerData, setPlayerData] = useState<NewPlayer>({
    firstName: player ? player.firstName : "",
    lastName: player ? player.lastName : "",
    nickname: player ? player.nickname : "",
    motto: player ? player.motto : "",
    emoji: player ? player.emoji : "",
  });

  const [emojiSelectorOpen, setEmojiSelectorOpen] = useState<boolean>(false);
  const [isButtonPressed, setButtonPressed] = useState(false);
  const [featuredBadgeId, setFeaturedBadgeId] = useState<string | null>(
    () =>
      findTrackByBadge(badgeTracks, player?.featuredBadgeId ?? "")?.current
        ?.id ?? null,
  );

  const savedRewards: RewardChoices = {
    nicknameStyleId: player?.nicknameStyleId ?? null,
    animatedEmojiId: player?.animatedEmojiId ?? null,
    backgroundId: player?.backgroundId ?? null,
  };
  const [rewards, setRewards] = useState(savedRewards);

  const router = useRouter();

  const setPlayerKey = (key: keyof NewPlayer) => (val: unknown) => {
    setPlayerData((p) => ({ ...p, [key]: val }));
  };

  const updatePlayer = (id: number) => async (oldPlayer: NewPlayer) => {
    const res = await fetch(`/api/player/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...oldPlayer, featuredBadgeId, ...rewards }),
    });
    const data = await res.json();
    const updatedPlayer = playerParser.parse(data);
    router.push(`/player/${updatedPlayer.id}`);
    router.refresh();
  };

  const submitNewPlayer = async (newPlayer: NewPlayer) => {
    // Disabled while the request runs so a double click can't create the
    // player twice; enabled again if it fails, so the form can be retried
    setButtonPressed(true);
    try {
      const res = await fetch("/api/player/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newPlayer),
      });
      const data = await res.json();
      const parsedPlayer = playerParser.parse(data);
      router.push(`/player/${parsedPlayer.id}`);
    } catch (error) {
      console.error("Creating the player failed", error);
      setButtonPressed(false);
    }
  };

  const submit = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const updateFunc = isUpdate ? updatePlayer(player.id) : submitNewPlayer;
    updateFunc(playerData);
  };

  const allFieldsValid = Object.values(playerData).every((v) => v !== "");
  const isValid = allFieldsValid && emojiSelectorOpen === false;

  return (
    <div className="flex w-[80%] flex-col gap-8 px-8">
      <form className="flex flex-col items-start gap-8">
        <div className="flex w-full items-center gap-8">
          <div className="flex grow flex-col gap-4">
            <Field
              placeholder="Teemu"
              value={playerData.firstName}
              setValue={setPlayerKey("firstName")}
              label="First Name"
            />
            <Field
              placeholder="Teekkari"
              value={playerData.lastName}
              setValue={setPlayerKey("lastName")}
              label="Last Name"
            />
            <Field
              placeholder="Teksa"
              value={playerData.nickname}
              setValue={setPlayerKey("nickname")}
              label="Nickname"
            />
            <Field
              placeholder="Ei tänään, eikä huomenna."
              value={playerData.motto}
              setValue={setPlayerKey("motto")}
              label="Motto"
            />
          </div>
          {emojiSelectorOpen ? (
            <EmojiPicker
              onEmojiClick={(e) => {
                setPlayerKey("emoji")(e.emoji);
                setRewards((r) => ({ ...r, animatedEmojiId: null }));
                setEmojiSelectorOpen(false);
              }}
              height={280}
              width={280}
              previewConfig={{ showPreview: false }}
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              onKeyDown={() => setEmojiSelectorOpen(true)}
              onClick={() => setEmojiSelectorOpen(true)}
              className="flex h-64 w-64 cursor-pointer items-center justify-center rounded-[50%] bg-white text-7xl text-neutral-600 transition-all duration-200 hover:scale-105 hover:shadow-xl hover:ease-out"
            >
              {playerData.emoji === "" ? (
                "?"
              ) : (
                <PlayerEmoji
                  player={{
                    emoji: playerData.emoji,
                    animatedEmojiId: rewards.animatedEmojiId,
                  }}
                />
              )}
            </div>
          )}
        </div>
        {isUpdate && (
          <fieldset className="w-full">
            <legend className="text-lg font-medium">Featured badge</legend>
            {featurable.length === 0 && (
              <p className="text-neutral-300">
                Play games to unlock badges you can show on your profile.
              </p>
            )}
            {featurable.length > 0 && (
              <div className="mt-3 flex max-h-56 flex-wrap gap-3 overflow-y-auto p-1">
                <ChoiceChip
                  checked={featuredBadgeId === null}
                  group="featured-badge"
                  id="none"
                  label="No badge"
                  onSelect={() => setFeaturedBadgeId(null)}
                  preview={<EmptyPreview />}
                />
                {featurable.map(({ id, ball, current }) => (
                  <ChoiceChip
                    checked={featuredBadgeId === current.id}
                    group="featured-badge"
                    id={id}
                    key={id}
                    label={current.name}
                    onSelect={() => setFeaturedBadgeId(current.id)}
                    preview={<PoolBall number={ball} size="sm" />}
                  />
                ))}
              </div>
            )}
          </fieldset>
        )}
        {isUpdate && (
          <RewardPicker
            choices={rewards}
            onChange={(kind, id) =>
              setRewards((current) => ({ ...current, [kind]: id }))
            }
            saved={savedRewards}
            unlockedBadgeIds={unlockedBadgeIds}
          />
        )}
        <TextButton
          buttonType="button"
          disabled={!isValid || isButtonPressed}
          onClick={submit}
          RightIcon={HiUserAdd}
          text={isUpdate ? "Save changes" : "Create player"}
          intent="primary"
        />
      </form>
    </div>
  );
};
