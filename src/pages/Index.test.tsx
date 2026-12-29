// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import Index from "./Index";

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
});
