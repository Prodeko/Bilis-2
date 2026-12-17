"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";

import type { Tournament } from "@common/utils/bracket";
import { useAutoRefresh } from "@hooks/useAutoRefresh";

import { BracketView } from "./localComponents/BracketView";
import { CreateBracket } from "./localComponents/CreateBracket";

const STATUS_TEXT: Record<Tournament["status"], string> = {
  setup: "Täytetään",
  active: "Käynnissä",
  complete: "Päättynyt",
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("fi-FI", { timeZone: "Europe/Helsinki" });

export type SendChange = (
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown,
) => Promise<boolean>;

interface Props {
  initialTournaments: Tournament[];
}

export const TournamentsClient = ({ initialTournaments }: Props) => {
  const router = useRouter();
  const [tournaments, setTournaments] = useState(initialTournaments);
  useAutoRefresh();
  // Muilla laitteilla tehdyt muutokset tulevat sivun päivityksen mukana
  useEffect(() => setTournaments(initialTournaments), [initialTournaments]);
  // null = uuden bräketin luonti
  const [selectedId, setSelectedId] = useState<number | null>(
    initialTournaments[0]?.id ?? null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = tournaments.find(({ id }) => id === selectedId);

  const request = async (...[path, method, body]: Parameters<SendChange>) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/tournament${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return null;
      }
      setTournaments(data);
      // Varmistaa, ettei samaan aikaan haettu vanha tieto jää näkyviin
      router.refresh();
      return data as Tournament[];
    } catch {
      setError("Yhteys palvelimeen katkesi. Yritä uudelleen.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sendChange: SendChange = async (...change) =>
    (await request(...change)) !== null;

  const create = async (name: string, size: number) => {
    const updated = await request("", "POST", { name, size });
    if (updated) setSelectedId(updated[0]?.id ?? null);
  };

  const remove = async (id: number) => {
    const updated = await request(`/${id}`, "DELETE");
    if (updated) setSelectedId(updated[0]?.id ?? null);
  };

  const tabStyles = (active: boolean) =>
    `flex shrink-0 items-center gap-2 rounded-full px-5 py-2 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 ${
      active
        ? "bg-neutral-100 text-neutral-900"
        : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
    }`;

  return (
    <div className="grid h-screen grid-rows-[auto_minmax(0,1fr)] text-neutral-100">
      <header className="flex items-center gap-10 bg-neutral-900 px-12 py-6">
        <h1 className="shrink-0 text-4xl font-bold">Vesiviikko</h1>
        {tournaments.length > 0 && (
          <nav
            aria-label="Turnaukset"
            className="flex min-w-0 gap-3 overflow-x-auto p-1"
          >
            <button
              aria-pressed={!selected}
              className={tabStyles(!selected)}
              onClick={() => setSelectedId(null)}
              type="button"
            >
              <FiPlus aria-hidden="true" /> Uusi
            </button>
            {tournaments.map((tournament) => (
              <button
                aria-pressed={tournament.id === selectedId}
                className={tabStyles(tournament.id === selectedId)}
                key={tournament.id}
                onClick={() => setSelectedId(tournament.id)}
                title={`${STATUS_TEXT[tournament.status]}, luotu ${formatDate(tournament.createdAt)}`}
                type="button"
              >
                {tournament.status !== "complete" && (
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      tournament.status === "active"
                        ? "bg-emerald-500"
                        : "bg-amber-400"
                    }`}
                  />
                )}
                {tournament.name}
                {/* Samannimiset turnaukset erottaa päivämäärästä */}
                {tournaments.filter(({ name }) => name === tournament.name)
                  .length > 1 && (
                  <span className="font-normal opacity-70">
                    {formatDate(tournament.createdAt)}
                  </span>
                )}
              </button>
            ))}
          </nav>
        )}
      </header>
      <main className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
        <div aria-live="polite">
          {error && (
            <p className="bg-red-950 px-12 py-3 font-medium text-red-200">
              {error}
            </p>
          )}
        </div>
        {selected ? (
          <BracketView
            busy={busy}
            key={selected.id}
            onDelete={() => remove(selected.id)}
            sendChange={sendChange}
            tournament={selected}
          />
        ) : (
          <CreateBracket busy={busy} onCreate={create} />
        )}
      </main>
    </div>
  );
};
