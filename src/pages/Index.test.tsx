// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import Index from "./Index";
import { WORDS } from "@/lib/eff-wordlist";

const PHRASES = ["Fake phrase one 11!", "Fake phrase two 22?"];

const ok = (): Response => Response.json({ success: true, passphrases: PHRASES });
const fail = (): Response => Response.json({ error: "boom" }, { status: 500 });

function setup(...responses: Array<() => Response>): { user: UserEvent; fetchMock: ReturnType<typeof vi.fn> } {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => (responses.shift() ?? ok)());
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Toaster />
      <Index />
    </QueryClientProvider>
  );
  return { user, fetchMock };
}

async function generateAgain(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole("button", { name: "Generate Passphrases" }));
}

async function generate(user: UserEvent): Promise<void> {
  await user.type(screen.getByLabelText("Artist name"), "Example Band");
  await user.click(screen.getByRole("button", { name: "Generate Passphrases" }));
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(cleanup);

describe("main page", () => {
  it("shows the returned passphrases", async () => {
    const { user } = setup(ok);
    await generate(user);
    for (const phrase of PHRASES) expect(await screen.findByText(phrase)).toBeTruthy();
  });

  it("shows an error and no passphrases when generation fails, then recovers on retry", async () => {
    const { user, fetchMock } = setup(fail, ok);
    await generate(user);
    const alert = await screen.findByRole("alert");
    expect(screen.queryByText("Your passphrases")).toBeNull();

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(PHRASES[0])).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("copies the chosen passphrase and never stores or logs it", async () => {
    const { user } = setup(ok);
    await generate(user);
    await user.click(await screen.findByRole("button", { name: "Copy passphrase 2" }));

    expect(await navigator.clipboard.readText()).toBe(PHRASES[1]);
    expect(screen.getByRole("button", { name: "Copied passphrase 2" })).toBeTruthy();
    const stored = JSON.stringify({ ...localStorage });
    const logged = JSON.stringify([...vi.mocked(console.log).mock.calls, ...vi.mocked(console.error).mock.calls]);
    for (const phrase of PHRASES) {
      expect(stored).not.toContain(phrase);
      expect(logged).not.toContain(phrase);
    }
  });

  it("adds the chosen number of random words in the browser only", async () => {
    const { user, fetchMock } = setup(ok);
    await user.selectOptions(screen.getByLabelText("Add random words"), "2");
    await generate(user);

    const rows = await screen.findAllByText(/^Fake phrase (one 11!|two 22\?) [a-z-]+ [a-z-]+$/);
    expect(rows).toHaveLength(2);
    const added = rows.flatMap((row) => (row.textContent ?? "").split(" ").slice(-2));
    expect(added.every((word) => WORDS.includes(word))).toBe(true);

    const sent = String(fetchMock.mock.calls[0][1]?.body);
    expect(Object.keys(JSON.parse(sent))).toEqual(["keywords", "addNumber", "addSpecialChar", "includeSpaces", "length"]);
    const stored = JSON.stringify({ ...localStorage });
    for (const row of rows) expect(stored).not.toContain(row.textContent);
    expect(localStorage.getItem("musicPassphrase_randomWords")).toBe("2");
  });

  it("adds nothing when random words is 0, and clamps a tampered stored value", async () => {
    localStorage.setItem("musicPassphrase_randomWords", "99");
    const { user } = setup(ok, ok);
    const select = screen.getByLabelText<HTMLSelectElement>("Add random words");
    expect(select.value).toBe("4");

    await user.selectOptions(select, "0");
    await generate(user);
    expect(await screen.findByText(PHRASES[0])).toBeTruthy();
    await generateAgain(user);
    expect(await screen.findByText(PHRASES[1])).toBeTruthy();
  });

  it("estimates only the random parts and suggests words when low", async () => {
    const { user } = setup(ok, ok);
    await generate(user);
    expect(await screen.findByText(/about 9 bits, which is low\. Add random words/)).toBeTruthy();

    await user.selectOptions(screen.getByLabelText("Add random words"), "4");
    // The note describes what is on screen, not the new setting.
    expect(screen.getByText(/about 9 bits/)).toBeTruthy();
    await generateAgain(user);
    expect(await screen.findByText(/about 61 bits\. Use one only where sign-in attempts are limited/)).toBeTruthy();
  });

  it("drops the estimate for a passphrase edited by hand", async () => {
    const { user } = setup(ok);
    await generate(user);
    await user.click(await screen.findByRole("button", { name: "Edit passphrase 1" }));
    await user.keyboard("{Enter}");
    expect(screen.queryByText(/Edited by you/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Edit passphrase 1" }));
    await user.type(screen.getByRole("textbox", { name: "Edit passphrase 1" }), "x{Enter}");
    expect(screen.getByText("Edited by you: no strength estimate.")).toBeTruthy();
  });

  it("announces which passphrase was copied", async () => {
    const { user } = setup(ok);
    await generate(user);
    const status = screen.getByTestId("copy-status");
    expect(status.getAttribute("role")).toBe("status");
    await user.click(await screen.findByRole("button", { name: "Copy passphrase 1" }));
    expect(status.textContent).toBe("Passphrase 1 copied to clipboard.");
    await user.click(screen.getByRole("button", { name: "Copy passphrase 2" }));
    expect(status.textContent).toBe("Passphrase 2 copied to clipboard.");
    await generateAgain(user);
    await screen.findByRole("button", { name: "Copy passphrase 2" });
    expect(status.textContent).toBe("");
  });

  it("hides passphrases from the page, still copies them, and remembers the choice", async () => {
    const { user } = setup(ok);
    await generate(user);
    await user.click(await screen.findByRole("button", { name: "Hide passphrases" }));

    for (const phrase of PHRASES) expect(document.body.innerHTML).not.toContain(phrase);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Edit passphrase 1" }).disabled).toBe(true);
    expect(localStorage.getItem("musicPassphrase_hidden")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Copy passphrase 1" }));
    expect(await navigator.clipboard.readText()).toBe(PHRASES[0]);

    await user.click(screen.getByRole("button", { name: "Show passphrases" }));
    expect(screen.getByText(PHRASES[0])).toBeTruthy();
  });
});
