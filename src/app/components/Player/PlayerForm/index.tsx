"use client";

import EmojiPicker from "emoji-picker-react";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { HiUserAdd } from "react-icons/hi";

import { TextButton } from "@ui/Buttons/TextButton";

import { type NewPlayer, player as playerParser } from "@common/types";
import { Field } from "@components/Player/PlayerForm/Field";

export const PlayerForm = () => {
  const [playerData, setPlayerData] = useState<NewPlayer>({
    firstName: "",
    lastName: "",
    nickname: "",
    motto: "",
    emoji: "",
  });

  const [emojiSelectorOpen, setEmojiSelectorOpen] = useState<boolean>(false);
  const [isButtonPressed, setButtonPressed] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const setPlayerKey = (key: keyof NewPlayer) => (val: unknown) => {
    setPlayerData((p) => ({ ...p, [key]: val }));
  };

  const submitNewPlayer = async (newPlayer: NewPlayer) => {
    // Disabled while the request runs so a double click can't create the
    // player twice; enabled again if it fails, so the form can be retried
    setButtonPressed(true);
    setError("");
    try {
      const res = await fetch("/api/player/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newPlayer),
      });
      if (res.status === 409) {
        setError("A player with this name and nickname already exists.");
        setButtonPressed(false);
        return;
      }
      const data = await res.json();
      const parsedPlayer = playerParser.parse(data);
      router.push(`/player/${parsedPlayer.id}`);
    } catch (error) {
      console.error("Creating the player failed", error);
      setError("Creating the player failed. Try again.");
      setButtonPressed(false);
    }
  };

  const submit = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    submitNewPlayer(playerData);
  };

  const allFieldsValid = Object.values(playerData).every(
    (v) => v.trim() !== "",
  );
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
        <TextButton
          buttonType="button"
          disabled={!isValid || isButtonPressed}
          onClick={submit}
          RightIcon={HiUserAdd}
          text="Create player"
          intent="primary"
        />
        {error && (
          <p className="text-lg text-red-200" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
};
