/** About content: gives search engines and first-time visitors real text to read. */
export function AboutSections(): JSX.Element {
  return (
    <>
      <section aria-labelledby="how-it-works" className="mt-12 space-y-4 text-purple-900/70">
        <h2 id="how-it-works" className="font-display text-2xl font-semibold text-purple-900/80">
          How the music passphrase generator works
        </h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Type an artist or band you love, such as Taylor Swift or The Beatles.</li>
          <li>Choose whether to add numbers, symbols, spaces and random words, and set a target length.</li>
          <li>Generate a set of passphrases built from that artist's song titles, then edit or copy the one you like.</li>
        </ol>
      </section>

      <section aria-labelledby="why-passphrases" className="mt-10 space-y-3 text-purple-900/70">
        <h2 id="why-passphrases" className="font-display text-2xl font-semibold text-purple-900/80">
          Why song-title passphrases are easy to remember
        </h2>
        <p>
          A phrase you already know is far easier to recall than a string of random characters. That
          familiarity is also a weakness: song titles are public, so someone who knows or guesses your
          artist can try them. Length alone does not make a song-title phrase hard to guess.
        </p>
        <p>
          Strength comes from the parts chosen at random. Each random word adds about 12.9 bits, the
          two-digit number about 6.5 and the symbol 3. Add random words, use a different passphrase for
          every site and keep them in a password manager. For the password manager itself, use at least
          6 random words from a dedicated generator.
        </p>
      </section>

      <section aria-labelledby="faq" className="mt-10 space-y-4 text-purple-900/70">
        <h2 id="faq" className="font-display text-2xl font-semibold text-purple-900/80">
          Frequently asked questions
        </h2>
        <div>
          <h3 className="font-medium text-purple-900/80">Is Music Passphrase free?</h3>
          <p>Yes. It's free to use and there's no sign-up.</p>
        </div>
        <div>
          <h3 className="font-medium text-purple-900/80">Do you store my passphrases?</h3>
          <p>
            No. Generated passphrases are shown in your browser and are not saved on our servers. Your
            chosen artist and options are remembered in your browser's local storage so they're there next time.
          </p>
        </div>
        <div>
          <h3 className="font-medium text-purple-900/80">What gets sent to the server?</h3>
          <p>
            The artist name and your options. The artist name goes to an AI model to find song titles,
            which are then formatted into passphrases. Random words are added afterwards in your
            browser and are never sent anywhere.
          </p>
        </div>
        <div>
          <h3 className="font-medium text-purple-900/80">Where do the random words come from?</h3>
          <p>
            Your browser's secure random number generator picks them from the{" "}
            <a className="underline" href="https://www.eff.org/dice">
              EFF large wordlist
            </a>{" "}
            of 7,776 words, by the Electronic Frontier Foundation, used under{" "}
            <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">
              CC BY 4.0
            </a>{" "}
            (dice numbers removed).
          </p>
        </div>
      </section>
    </>
  );
}
