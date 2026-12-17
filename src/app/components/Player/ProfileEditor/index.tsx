"use client";

import EmojiPicker, { Theme } from "emoji-picker-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { BsArrowLeft } from "react-icons/bs";

import { PlayerEmoji } from "@ui/PlayerEmoji";
import { PlayerName } from "@ui/PlayerName";
import { PoolBall } from "@ui/PoolBall";

import type { Player } from "@common/types";
import {
  type PlayerBadgeTrack,
  findTrackByBadge,
} from "@common/utils/achievements";
import {
  REWARDS,
  type Reward,
  type RewardChoices,
  type RewardKind,
  getReward,
  isRewardUnlocked,
} from "@common/utils/rewards";
import { Field } from "@components/Player/PlayerForm/Field";
import { ProfileBackground } from "@components/Profile/ProfileBackground";

import { OptionTile } from "./OptionTile";
import { Section } from "./Section";

interface Props {
  player: Player;
  badgeTracks: PlayerBadgeTrack[];
}

const tileGrid =
  "grid grid-cols-[repeat(auto-fill,minmax(min(7rem,100%),1fr))] gap-3";

export const ProfileEditor = ({ player, badgeTracks }: Props) => {
  const router = useRouter();
  const [details, setDetails] = useState({
    firstName: player.firstName,
    lastName: player.lastName,
    nickname: player.nickname,
    motto: player.motto,
    emoji: player.emoji,
  });
  const saved: RewardChoices = {
    nicknameStyleId: player.nicknameStyleId ?? null,
    animatedEmojiId: player.animatedEmojiId ?? null,
    backgroundId: player.backgroundId ?? null,
    emojiFrameId: player.emojiFrameId ?? null,
  };
  const [rewards, setRewards] = useState(saved);
  const [featuredBadgeId, setFeaturedBadgeId] = useState<string | null>(
    () =>
      findTrackByBadge(badgeTracks, player.featuredBadgeId ?? "")?.current
        ?.id ?? null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);

  // Profiilin kynät linkittävät suoraan osioon, esim. /edit#background
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const section = id ? document.getElementById(id) : null;
    if (!section) return;
    section.scrollIntoView({ block: "start" });
    setHighlighted(id);
    const timer = setTimeout(() => setHighlighted(null), 1800);
    return () => clearTimeout(timer);
  }, []);

  const badges = badgeTracks.flatMap(({ tiers }) => tiers);
  const unlockedBadgeIds = badges
    .filter(({ unlocked }) => unlocked)
    .map(({ id }) => id);
  const featuredTrack = findTrackByBadge(badgeTracks, featuredBadgeId ?? "");
  const isValid = Object.values(details).every((value) => value.trim() !== "");
  const preview = { ...details, ...rewards };

  const setDetail = (key: keyof typeof details) => (value: unknown) =>
    setDetails((current) => ({ ...current, [key]: value }));
  const setReward = (kind: RewardKind, id: string | null) =>
    setRewards((current) => ({ ...current, [kind]: id }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/player/${player.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, featuredBadgeId, ...rewards }),
      });
      if (!res.ok) throw new Error(`Saving failed: ${res.status}`);
      router.push(`/player/${player.id}`);
      router.refresh();
    } catch (cause) {
      console.error(cause);
      setError("Couldn't save your profile. Try again.");
      setSaving(false);
    }
  };

  const getLockedHint = (reward: Reward) => {
    if (
      isRewardUnlocked(reward, unlockedBadgeIds) ||
      saved[reward.kind] === reward.id
    )
      return undefined;
    return badges
      .filter(({ id }) => reward.badgeIds.includes(id))
      .map(({ name, remaining }) => `${name}: ${remaining}`)
      .join(" tai ");
  };

  // Avatut ensin, jotta valittavissa olevat näkyvät heti
  const renderRewards = (
    kind: RewardKind,
    render: (reward: Reward) => {
      preview?: ReactNode;
      labelClassName?: string;
    },
  ) =>
    REWARDS.filter((reward) => reward.kind === kind)
      .map((reward) => ({ reward, lockedHint: getLockedHint(reward) }))
      .sort((a, b) => Number(!!a.lockedHint) - Number(!!b.lockedHint))
      .map(({ reward, lockedHint }) => (
        <OptionTile
          checked={rewards[kind] === reward.id}
          group={kind}
          id={reward.id}
          key={reward.id}
          label={reward.name}
          lockedHint={lockedHint}
          onSelect={() => setReward(kind, reward.id)}
          {...render(reward)}
        />
      ));

  const emojiPreview = (emoji: string, animatedEmojiId: string | null) => (
    <span className="block pt-3 text-4xl">
      <PlayerEmoji animate="hover" player={{ emoji, animatedEmojiId }} />
    </span>
  );

  const frameClass = (frameId: string | null) =>
    getReward("emojiFrameId", frameId)?.className ?? "";

  const framePreview = (frameId: string | null) => (
    <span
      className={`mx-auto mt-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl [--frame-width:0.25rem] ${frameClass(frameId)}`}
    >
      <PlayerEmoji player={preview} />
    </span>
  );

  return (
    <form className="pb-12" onSubmit={save}>
      <div className="sticky top-0 z-30 flex items-center gap-3 bg-neutral-900 px-3 py-4 md:gap-6 md:px-8">
        <Link
          aria-label="Back to profile"
          className="rounded-md p-2 hover:bg-neutral-700"
          href={`/player/${player.id}`}
        >
          <BsArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="hidden min-w-0 grow truncate text-2xl font-bold md:block">
          Customize profile
        </h1>
        <p
          className="min-w-0 grow text-sm text-neutral-200 md:grow-0 md:text-base"
          role="status"
        >
          {error ?? (isValid ? "" : "Fill in every name field to save.")}
        </p>
        <button
          className="shrink-0 rounded-md bg-sky-400 px-5 py-3 font-semibold text-neutral-950 hover:bg-sky-300 disabled:cursor-not-allowed disabled:bg-neutral-600 disabled:text-neutral-200"
          disabled={!isValid || saving}
          type="submit"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 px-3 pt-6 md:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-6">
          <div
            aria-label="Preview"
            className="sticky top-24 z-20 flex h-40 items-center gap-4 overflow-hidden rounded-2xl p-4 shadow-xl ring-1 ring-neutral-600 md:gap-5 md:p-6"
            role="group"
          >
            <ProfileBackground
              backgroundId={rewards.backgroundId}
              sizes="40rem"
            />
            <span
              className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-3xl [--frame-width:0.3rem] md:h-24 md:w-24 md:text-5xl ${frameClass(rewards.emojiFrameId)}`}
              data-animate="always"
            >
              <PlayerEmoji player={preview} />
            </span>
            <span className="relative flex min-w-0 flex-col items-start gap-3">
              <span className="line-clamp-2 break-words text-lg font-semibold text-white drop-shadow-[0_1px_3px_rgb(0_0_0/0.9)] md:text-2xl">
                <PlayerName
                  animate="always"
                  player={preview}
                  showEmoji={false}
                />
              </span>
              {featuredTrack?.current && (
                <span className="inline-flex max-w-full items-center gap-3 rounded-full bg-neutral-950 py-1 pl-1 pr-4 font-bold">
                  <PoolBall number={featuredTrack.ball} size="sm" />
                  <span className="truncate">{featuredTrack.current.name}</span>
                </span>
              )}
            </span>
          </div>

          <Section highlighted={highlighted === "name"} id="name" title="Name">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="First Name"
                placeholder="Teemu"
                setValue={setDetail("firstName")}
                value={details.firstName}
              />
              <Field
                label="Last Name"
                placeholder="Teekkari"
                setValue={setDetail("lastName")}
                value={details.lastName}
              />
              <Field
                label="Nickname"
                placeholder="Teksa"
                setValue={setDetail("nickname")}
                value={details.nickname}
              />
              <Field
                label="Motto"
                placeholder="Ei tänään, eikä huomenna."
                setValue={setDetail("motto")}
                value={details.motto}
              />
            </div>
            <fieldset className="mt-6">
              <legend className="mb-3 text-base font-medium">
                Nickname color
              </legend>
              <div className={tileGrid}>
                <OptionTile
                  checked={rewards.nicknameStyleId === null}
                  group="nicknameStyleId"
                  id="default"
                  label="White"
                  labelClassName="text-base font-bold"
                  onSelect={() => setReward("nicknameStyleId", null)}
                />
                {renderRewards("nicknameStyleId", (reward) => ({
                  labelClassName: `text-base font-bold ${
                    reward.kind === "nicknameStyleId" ? reward.className : ""
                  }`,
                }))}
              </div>
            </fieldset>
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section
            action={
              <button
                aria-expanded={pickerOpen}
                className="rounded-md bg-neutral-700 px-4 py-2 font-semibold hover:bg-neutral-600"
                onClick={() => setPickerOpen((open) => !open)}
                type="button"
              >
                {pickerOpen ? "Close" : "All emojis"}
              </button>
            }
            highlighted={highlighted === "emoji"}
            id="emoji"
            title="Emoji"
          >
            {pickerOpen && (
              <div className="mb-4">
                <EmojiPicker
                  height={340}
                  onEmojiClick={({ emoji }) => {
                    setDetail("emoji")(emoji);
                    setReward("animatedEmojiId", null);
                    setPickerOpen(false);
                  }}
                  previewConfig={{ showPreview: false }}
                  theme={Theme.DARK}
                  width="100%"
                />
              </div>
            )}
            <div className={tileGrid}>
              <OptionTile
                checked={rewards.animatedEmojiId === null}
                group="animatedEmojiId"
                id="own"
                label="My emoji"
                onSelect={() => setReward("animatedEmojiId", null)}
                preview={emojiPreview(details.emoji, null)}
              />
              {renderRewards("animatedEmojiId", (reward) => ({
                preview: emojiPreview("", reward.id),
              }))}
            </div>
          </Section>

          <Section
            highlighted={highlighted === "background"}
            id="background"
            title="Background"
          >
            <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
              {[
                <OptionTile
                  checked={rewards.backgroundId === null}
                  group="backgroundId"
                  id="default"
                  key="default"
                  label="Photo"
                  onSelect={() => setReward("backgroundId", null)}
                  preview={
                    <span className="relative block h-20 overflow-hidden rounded-t-xl">
                      <ProfileBackground backgroundId={null} sizes="20rem" />
                    </span>
                  }
                />,
                ...renderRewards("backgroundId", (reward) => ({
                  preview: (
                    <span className="relative block h-20 overflow-hidden rounded-t-xl">
                      <ProfileBackground backgroundId={reward.id} />
                    </span>
                  ),
                })),
              ]}
            </div>
          </Section>

          <Section
            highlighted={highlighted === "frame"}
            id="frame"
            title="Emoji frame"
          >
            <div className={tileGrid}>
              <OptionTile
                checked={rewards.emojiFrameId === null}
                group="emojiFrameId"
                id="none"
                label="No frame"
                onSelect={() => setReward("emojiFrameId", null)}
                preview={framePreview(null)}
              />
              {renderRewards("emojiFrameId", (reward) => ({
                preview: framePreview(reward.id),
              }))}
            </div>
          </Section>

          <Section
            highlighted={highlighted === "badge"}
            id="badge"
            title="Featured badge"
          >
            <div className={tileGrid}>
              <OptionTile
                checked={featuredBadgeId === null}
                group="featured-badge"
                id="none"
                label="No badge"
                onSelect={() => setFeaturedBadgeId(null)}
                preview={
                  <span className="mx-auto mt-3 block h-9 w-9 rounded-full border-2 border-dashed border-neutral-500" />
                }
              />
              {badgeTracks.map(({ id, name, ball, current, nextText }) => (
                <OptionTile
                  checked={current !== null && featuredBadgeId === current.id}
                  group="featured-badge"
                  id={id}
                  key={id}
                  label={current?.name ?? name}
                  lockedHint={current ? undefined : nextText ?? name}
                  onSelect={() => current && setFeaturedBadgeId(current.id)}
                  preview={
                    <span className="flex justify-center pt-3">
                      <PoolBall number={ball} size="sm" />
                    </span>
                  }
                />
              ))}
            </div>
          </Section>
        </div>
      </div>
    </form>
  );
};
