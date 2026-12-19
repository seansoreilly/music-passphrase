import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { generatePassphrases } from '../../src/api/generate.ts';

const body = { keywords: 'Metallica', addNumber: true, addSpecialChar: true, includeSpaces: true, length: 20 };
const realFetch = globalThis.fetch;
const realError = console.error;

afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

function stubFetch(impl: () => Promise<Response>): void {
  globalThis.fetch = impl as typeof fetch;
  console.error = () => {};
}

test('returns the API passphrases on success', async () => {
  stubFetch(async () => Response.json({ success: true, passphrases: ['a b c'] }));
  assert.deepEqual(await generatePassphrases(body), ['a b c']);
});

test('network failure rejects and yields no passphrases', async () => {
  stubFetch(async () => { throw new TypeError('fetch failed'); });
  await assert.rejects(generatePassphrases(body), TypeError);
});

test('HTTP error rejects and yields no passphrases', async () => {
  stubFetch(async () => Response.json({ error: 'boom' }, { status: 500 }));
  await assert.rejects(generatePassphrases(body), /boom/);
});

test('success:false or empty list rejects', async () => {
  stubFetch(async () => Response.json({ success: false, error: 'nope' }));
  await assert.rejects(generatePassphrases(body), /nope/);
  stubFetch(async () => Response.json({ success: true, passphrases: [] }));
  await assert.rejects(generatePassphrases(body));
});

test('failure never echoes the keyword into a fallback passphrase', async () => {
  stubFetch(async () => { throw new Error('down'); });
  const result = await generatePassphrases(body).then(() => 'resolved', () => 'rejected');
  assert.equal(result, 'rejected');
});
