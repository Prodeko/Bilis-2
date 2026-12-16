import { type FormEvent, useState } from "react";

import { TextButton } from "@ui/Buttons/TextButton";

import { BRACKET_SIZES } from "@common/utils/bracket";

interface Props {
  busy: boolean;
  onCreate: (name: string, size: number) => void;
}

export const CreateBracket = ({ busy, onCreate }: Props) => {
  const [name, setName] = useState("Vesiviikon bilisturnaus");
  const [size, setSize] = useState<number>(8);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate(name, size);
  };

  return (
    <div className="overflow-y-auto p-12">
      <form
        className="mx-auto flex max-w-xl flex-col gap-8 rounded-2xl bg-neutral-800 p-10"
        onSubmit={submit}
      >
        <h2 className="text-3xl font-semibold">Uusi bräketti</h2>
        <label className="flex flex-col gap-2 text-lg font-medium">
          Nimi
          <input
            className="rounded-lg bg-neutral-700 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            value={name}
          />
        </label>
        <fieldset>
          <legend className="mb-2 text-lg font-medium">Paikkoja</legend>
          <div className="grid grid-cols-4 gap-3">
            {BRACKET_SIZES.map((option) => (
              <label
                className="cursor-pointer rounded-lg bg-neutral-700 py-4 text-center text-2xl font-semibold tabular-nums ring-sky-400 hover:bg-neutral-600 has-[:checked]:bg-primary-600 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-sky-400 has-[:checked]:ring-2"
                key={option}
              >
                <input
                  checked={size === option}
                  className="sr-only"
                  name="size"
                  onChange={() => setSize(option)}
                  type="radio"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <TextButton
          buttonType="button"
          disabled={busy || name.trim() === ""}
          intent="primary"
          text="Luo bräketti"
          type="submit"
        />
      </form>
    </div>
  );
};
