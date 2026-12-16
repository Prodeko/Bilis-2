"use client";

import EmojiPicker from "emoji-picker-react";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { HiUserAdd } from "react-icons/hi";

import { BadgeBall } from "@ui/BadgeBall";
import { TextButton } from "@ui/Buttons/TextButton";

import {
  type NewPlayer,
  type Player,
  player as playerParser,
} from "@common/types";
import type { PlayerBadge } from "@common/utils/achievements";
import { Field } from "@components/Player/PlayerForm/Field";

type Props = {
  player?: Player;
  availableBadges?: PlayerBadge[];
};

export const PlayerForm = ({ player, availableBadges = [] }: Props) => {
  const isUpdate = player !== undefined;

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
    player?.featuredBadgeId ?? null,
  );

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
      body: JSON.stringify({ ...oldPlayer, featuredBadgeId }),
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
              {playerData.emoji === "" ? "?" : playerData.emoji}
            </div>
          )}
        </div>
        {isUpdate && (
          <fieldset className="w-full">
            <legend className="text-lg font-medium">Featured badge</legend>
            {availableBadges.length === 0 && (
              <p className="text-neutral-300">
                Play games to unlock badges you can show on your profile.
              </p>
            )}
            {availableBadges.length > 0 && (
              <div className="mt-3 flex max-h-56 flex-wrap gap-3 overflow-y-auto p-1">
                {[null, ...availableBadges].map((badge) => (
                  <label
                    className="flex cursor-pointer items-center gap-3 rounded-full bg-neutral-800 py-1 pl-1 pr-5 font-medium text-neutral-100 ring-1 ring-neutral-600 hover:bg-neutral-700 has-[:checked]:bg-primary-600 has-[:checked]:ring-2 has-[:checked]:ring-sky-400 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-400"
                    key={badge?.id ?? "none"}
                  >
                    <input
                      checked={featuredBadgeId === (badge?.id ?? null)}
                      className="sr-only"
                      name="featured-badge"
                      onChange={() => setFeaturedBadgeId(badge?.id ?? null)}
                      type="radio"
                    />
                    {badge ? (
                      <BadgeBall
                        icon={badge.icon}
                        rarity={badge.rarity}
                        size="sm"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-9 w-9 rounded-full border-2 border-dashed border-neutral-500"
                      />
                    )}
                    {badge?.name ?? "No badge"}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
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
