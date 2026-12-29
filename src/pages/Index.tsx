import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, AlertCircle, Copy, Check, Edit2, Eye, EyeOff, Music, Sparkles, Hash, AtSign, Space, type LucideIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generatePassphrases } from "@/api/generate";
import { appendWords, clampWordCount, MAX_RANDOM_WORDS, pickWords } from "@/lib/random-words";
import { BuildInfo, DevelopmentBuildInfo } from "@/components/BuildInfo";
import { SiteCredit } from "@/components/SiteCredit";
import { AboutSections } from "@/components/AboutSections";
import { StrengthNote } from "@/components/StrengthNote";
import { estimateRandomBits } from "@/lib/strength";
import { track } from "@/lib/analytics";
import { readStoredString } from "@/lib/storage";
import { usePersistedState } from "@/hooks/use-persisted-state";

interface OptionPillConfig {
  key: "addNumber" | "addSpecialChar" | "includeSpaces";
  label: string;
  icon: LucideIcon;
  activeClass: string;
}

const MAX_PASSPHRASE_LENGTH = Number(import.meta.env.VITE_MAX_PASSPHRASE_LENGTH) || 40;

const OPTION_PILLS: OptionPillConfig[] = [
  {
    key: "addNumber",
    label: "Numbers",
    icon: Hash,
    activeClass: "bg-purple-100 text-purple-700 ring-1 ring-purple-200 shadow-sm",
  },
  {
    key: "addSpecialChar",
    label: "Symbols",
    icon: AtSign,
    activeClass: "bg-pink-100 text-pink-700 ring-1 ring-pink-200 shadow-sm",
  },
  {
    key: "includeSpaces",
    label: "Spaces",
    icon: Space,
    activeClass: "bg-orange-100 text-orange-700 ring-1 ring-orange-200 shadow-sm",
  },
];

type GenerateVariables = Parameters<typeof generatePassphrases>[0] & { randomWords: number };

interface PassphraseRow {
  value: string;
  /** A hand-edited passphrase is no longer covered by the strength estimate. */
  edited: boolean;
}

interface GenerationResult {
  passphrases: string[];
  randomBits: number;
}

/** Random words are added here, in the browser, so the server never sees them. */
const generateWithRandomWords = async ({ randomWords, ...request }: GenerateVariables): Promise<GenerationResult> => {
  const [phrases, wordList] = await Promise.all([
    generatePassphrases(request),
    // Loaded only when wanted. A failed load fails the whole request.
    randomWords > 0 ? import("@/lib/eff-wordlist") : null,
  ]);
  const passphrases = wordList
    ? phrases.map((phrase) =>
        appendWords(phrase, pickWords(wordList.WORDS, randomWords), request.includeSpaces)
      )
    : phrases;
  return { passphrases, randomBits: estimateRandomBits({ ...request, randomWords }) };
};

const Index = () => {
  // Stored as a raw string (not JSON) for compatibility with existing visitors' saved value.
  const [keywords, setKeywords] = useState(() => readStoredString("musicPassphrase_keywords", ""));
  useEffect(() => {
    try {
      localStorage.setItem("musicPassphrase_keywords", keywords);
    } catch {
      // Storage unavailable: keep working in memory.
    }
  }, [keywords]);
  const [addNumber, setAddNumber] = usePersistedState("musicPassphrase_addNumber", true);
  const [addSpecialChar, setAddSpecialChar] = usePersistedState("musicPassphrase_addSpecialChar", true);
  const [includeSpaces, setIncludeSpaces] = usePersistedState("musicPassphrase_includeSpaces", true);
  const [length, setLength] = usePersistedState("musicPassphrase_length", 10);
  const [storedRandomWords, setRandomWords] = usePersistedState("musicPassphrase_randomWords", 0);
  const randomWords = clampWordCount(storedRandomWords);
  const [editedPassphrases, setEditedPassphrases] = useState<PassphraseRow[]>([]);
  // Estimate for the options used to generate what is on screen, not the current ones.
  const [randomBits, setRandomBits] = useState(0);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();
  const [storedHidden, setHidden] = usePersistedState("musicPassphrase_hidden", false);
  const hidden = storedHidden === true;
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>();

  const clearCopied = () => {
    clearTimeout(copiedTimer.current);
    setCopiedIndex(null);
  };
  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const toggleHidden = () => {
    setEditingIndex(null);
    setHidden(!hidden);
  };

  const optionValues = { addNumber, addSpecialChar, includeSpaces };
  const optionSetters = {
    addNumber: setAddNumber,
    addSpecialChar: setAddSpecialChar,
    includeSpaces: setIncludeSpaces,
  };

  const mutation = useMutation({
    mutationFn: generateWithRandomWords,
    onSuccess: ({ passphrases, randomBits }) => {
      setEditedPassphrases(passphrases.map((value) => ({ value, edited: false })));
      setRandomBits(randomBits);
      setEditingIndex(null);
      clearCopied();
      toast({
        title: "Success!",
        description: "Generated passphrases",
      });
      track("generate_passphrase", {
        artist_count: keywords.split(",").length,
        with_numbers: addNumber,
        with_symbols: addSpecialChar,
        source: "api",
      });
    },
    onError: (error: Error) => {
      console.error("Error generating passphrases:", error);
      setEditedPassphrases([]);
      setEditingIndex(null);
      clearCopied();
      track("generate_error", {
        error_type: error instanceof TypeError ? "network" : "server",
      });
    },
  });

  const handleGenerateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mutation.isPending) return;
    if (!keywords.trim()) {
      toast({
        title: "Error",
        description: "Please enter a music artist name",
        variant: "destructive",
      });
      return;
    }
    submitGenerate();
  };

  const submitGenerate = () => {
    track("generate_start", { artist_count: keywords.split(",").length });
    mutation.mutate({
      keywords: keywords.trim(),
      addNumber,
      addSpecialChar,
      includeSpaces,
      length,
      randomWords,
    });
  };

  const copyToClipboard = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      clearCopied();
      setCopiedIndex(index);
      copiedTimer.current = setTimeout(() => setCopiedIndex(null), 4000);
      track("copy_passphrase", { passphrase_index: index });
    } catch (error) {
      console.error("Failed to copy:", error);
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const commitEdit = (value: string, index: number) => {
    const next = [...editedPassphrases];
    const trimmed = value.trim();
    next[index] = { value: trimmed, edited: next[index].edited || trimmed !== next[index].value };
    setEditedPassphrases(next);
    setEditingIndex(null);
  };

  const handleEditSave = (value: string, index: number) => {
    if (value.trim() === "") {
      toast({
        title: "Error",
        description: "Passphrase cannot be empty",
        variant: "destructive",
      });
      return;
    }
    commitEdit(value, index);
    toast({
      title: "Saved!",
      description: "Passphrase has been updated",
    });
  };

  // Blur commits a non-empty edit and otherwise reverts; unlike Enter it must
  // always leave edit mode, so an empty value never strands an open input.
  const handleEditBlur = (value: string, index: number) => {
    if (value.trim() !== "") commitEdit(value, index);
    else setEditingIndex(null);
  };

  const handleEditKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.key === "Enter") {
      handleEditSave(e.currentTarget.value, index);
    } else if (e.key === "Escape") {
      setEditingIndex(null);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Pastel background blobs */}
      <div className="fixed inset-0 bg-blob-1 pointer-events-none" />
      <div className="fixed inset-0 bg-blob-2 pointer-events-none" />
      <div className="fixed inset-0 bg-blob-3 pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-200 to-pink-200 mb-5 shadow-sm">
            <Music className="h-8 w-8 text-purple-500" />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 bg-clip-text text-transparent mb-3">
            Music Passphrase
          </h1>
          <p className="text-muted-foreground text-lg font-light max-w-md mx-auto">
            A free passphrase generator that builds memorable passphrases from your favorite artists
          </p>
        </div>

        {/* Input Card */}
        <Card className="mb-6 shadow-xl shadow-purple-100/50 border border-purple-100/60 bg-white/60 backdrop-blur-xl rounded-2xl">
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleGenerateSubmit} className="space-y-6">
              {/* Artist Input */}
              <div className="space-y-2">
                <Label
                  htmlFor="keywords"
                  className="text-sm font-medium text-purple-900/70"
                >
                  Artist name
                </Label>
                <div className="relative">
                  <Music className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-purple-300" />
                  <Input
                    id="keywords"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    maxLength={100}
                    placeholder="Taylor Swift, The Beatles..."
                    className="h-14 pl-12 rounded-xl border-purple-200/60 bg-white/80 text-[1.15rem] focus:border-purple-300 focus:ring-purple-200 placeholder:text-purple-900/70"
                    disabled={mutation.isPending}
                  />
                </div>
              </div>

              {/* Option Pills */}
              <div className="flex flex-wrap gap-3">
                {OPTION_PILLS.map(({ key, label, icon: Icon, activeClass }) => {
                  const isActive = optionValues[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        const next = !isActive;
                        optionSetters[key](next);
                        track("toggle_option", { option_name: label.toLowerCase(), option_state: next });
                      }}
                      disabled={mutation.isPending}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                        isActive
                          ? activeClass
                          : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Length Control */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="length" className="text-sm font-medium text-purple-900/70">
                    Length
                  </Label>
                  <span className="text-sm font-semibold text-purple-700 tabular-nums">
                    {length} characters
                  </span>
                </div>
                <input
                  id="length"
                  type="range"
                  min={5}
                  max={MAX_PASSPHRASE_LENGTH}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  disabled={mutation.isPending}
                  aria-valuetext={`${length} characters`}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer bg-purple-100 accent-purple-400 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:ring-offset-2"
                />
                <div className="flex justify-between text-xs text-purple-600">
                  <span>5</span>
                  <span>{MAX_PASSPHRASE_LENGTH}</span>
                </div>
              </div>

              {/* Random Words */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="randomWords" className="text-sm font-medium text-purple-900/70">
                    Add random words
                  </Label>
                  <select
                    id="randomWords"
                    value={randomWords}
                    onChange={(e) => setRandomWords(clampWordCount(Number(e.target.value)))}
                    disabled={mutation.isPending}
                    aria-describedby="randomWords-help"
                    className="h-11 min-w-[5rem] rounded-xl border border-purple-200/60 bg-white/80 px-3 text-base text-purple-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 disabled:opacity-50"
                  >
                    {Array.from({ length: MAX_RANDOM_WORDS + 1 }, (_, count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </select>
                </div>
                <p id="randomWords-help" className="text-xs text-purple-900/70">
                  Chosen in your browser, never sent to us, and added on top of the length above.
                </p>
              </div>

              {/* Generate Button */}
              <Button
                type="submit"
                disabled={mutation.isPending}
                aria-busy={mutation.isPending}
                className="w-full h-14 text-base font-semibold rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg shadow-purple-200/40 transition-all duration-300 hover:shadow-xl hover:shadow-purple-300/40 hover:-translate-y-0.5"
              >
                {mutation.isPending ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-5 w-5" />
                )}
                {mutation.isPending ? "Generating..." : "Generate Passphrases"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error State: never show or offer passphrases when generation failed */}
        {mutation.isError && !mutation.isPending && (
          <div
            role="alert"
            className="text-center py-10 px-4 rounded-2xl bg-orange-50 border border-orange-100"
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-orange-100 mb-4">
              <AlertCircle className="h-5 w-5 text-orange-700" />
            </div>
            <p className="text-orange-900 text-base mb-4">
              We couldn't generate passphrases right now. Please try again in a moment.
            </p>
            <Button
              type="button"
              onClick={submitGenerate}
              className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
            >
              Try again
            </Button>
          </div>
        )}

        {/* Results Section */}
        {!mutation.isError && editedPassphrases.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-3 px-1">
              <h2 className="whitespace-nowrap text-sm font-medium text-purple-900/70 uppercase tracking-wider">
                Your passphrases
              </h2>
              <button
                type="button"
                onClick={toggleHidden}
                className="inline-flex items-center gap-2 whitespace-nowrap min-h-[44px] px-3 rounded-lg text-sm font-medium text-purple-700 hover:bg-purple-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                {hidden ? "Show passphrases" : "Hide passphrases"}
              </button>
            </div>
            <StrengthNote bits={randomBits} />
            <ul className="space-y-3">
              {editedPassphrases.map(({ value: passphrase, edited }, index) => (
                <li
                  key={index}
                  className={`passphrase-row flex items-center p-4 bg-white/60 backdrop-blur-sm rounded-xl border shadow-sm ${
                    copiedIndex === index ? "border-emerald-600" : "border-purple-100/40"
                  }`}
                >
                  {editingIndex === index ? (
                    <Input
                      defaultValue={passphrase}
                      onBlur={(e) => handleEditBlur(e.target.value, index)}
                      onKeyDown={(e) => handleEditKeyDown(e, index)}
                      autoFocus
                      aria-label={`Edit passphrase ${index + 1}`}
                      className="flex-grow bg-white/80 rounded-lg border-purple-200"
                    />
                  ) : (
                    <div className="flex-grow min-w-0">
                      <p className="text-purple-900/80 font-mono text-base sm:text-lg [overflow-wrap:anywhere] leading-relaxed">
                        {hidden ? (
                          <>
                            {/* Same length for every row, so the mask gives nothing away. */}
                            <span aria-hidden="true">••••••••••••</span>
                            <span className="sr-only">Passphrase {index + 1} hidden</span>
                          </>
                        ) : (
                          passphrase
                        )}
                      </p>
                      {edited && (
                        <p className="text-xs text-orange-900">Edited by you: no strength estimate.</p>
                      )}
                    </div>
                  )}
                  <div className="flex items-center ml-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingIndex(index)}
                      disabled={hidden}
                      className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-purple-600 hover:text-purple-700 hover:bg-purple-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
                      aria-label={`Edit passphrase ${index + 1}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(passphrase, index)}
                      className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-purple-600 hover:text-purple-700 hover:bg-purple-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
                      aria-label={copiedIndex === index ? `Copied passphrase ${index + 1}` : `Copy passphrase ${index + 1}`}
                    >
                      {copiedIndex === index ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Always mounted so screen readers announce changes to it. */}
        <p role="status" data-testid="copy-status" className="mt-3 min-h-[1.25rem] text-center text-sm font-medium text-purple-900">
          {copiedIndex !== null && `Passphrase ${copiedIndex + 1} copied to clipboard.`}
        </p>

        {/* Loading State */}
        {mutation.isPending && editedPassphrases.length === 0 && (
          <div className="text-center py-16" aria-live="polite">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-50 mb-4">
              <Loader2 className="h-5 w-5 text-purple-400 animate-spin" />
            </div>
            <p className="text-purple-900/70 text-base">
              Generating your passphrases...
            </p>
          </div>
        )}

        {/* Empty State */}
        {editedPassphrases.length === 0 && !mutation.isPending && !mutation.isError && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-50 mb-4">
              <Sparkles className="h-5 w-5 text-purple-300" />
            </div>
            <p className="text-purple-900/70 text-base">
              Enter an artist and generate your first passphrase
            </p>
          </div>
        )}

        <AboutSections />

        {/* Footer */}
        <footer className="mt-12 text-center text-purple-900/70 text-xs">
          <DevelopmentBuildInfo />
          <BuildInfo />
          <SiteCredit className="mt-1" />
        </footer>
      </div>
    </div>
  );
};

export default Index;
