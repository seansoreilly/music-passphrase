import { LOW_BITS } from "@/lib/strength";

/** What the random part of the generated passphrases is, and is not, worth. */
export function StrengthNote({ bits }: { bits: number }): JSX.Element {
  const low = bits < LOW_BITS;
  return (
    <div
      className={`rounded-xl border p-4 text-sm space-y-1 ${
        low ? "bg-orange-50 border-orange-100 text-orange-900" : "bg-purple-50 border-purple-100 text-purple-900"
      }`}
    >
      {bits === 0 ? (
        <p className="font-medium">
          No random part. Treat these passphrases as guessable: add random words and generate again.
        </p>
      ) : low ? (
        <p className="font-medium">
          Random part: about {bits} bits, which is low. Add random words and generate again.
        </p>
      ) : (
        <p className="font-medium">
          Random part: about {bits} bits. Use one only where sign-in attempts are limited, and never reuse it.
          For a password manager or anything that could be attacked offline, use at least 6 random words
          from your password manager's generator.
        </p>
      )}
      <p>
        The song-title words can be guessed by someone who knows your artist, so they count as nothing.
        Picking a favourite or editing lowers the figure.
      </p>
    </div>
  );
}
