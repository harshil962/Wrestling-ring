import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createCrazyGamesAdapter } from '../src/crazygames.js';

const originalWindow = globalThis.window;
afterEach(() => {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
});

function createSdk() {
  const values = new Map();
  const calls = { starts: 0, stops: 0, loadingStarts: 0, loadingStops: 0 };
  let settingsListener;
  const sdk = {
    data: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key)
    },
    game: {
      settings: { muteAudio: false },
      addSettingsChangeListener: (listener) => { settingsListener = listener; },
      gameplayStart: () => { calls.starts += 1; },
      gameplayStop: () => { calls.stops += 1; },
      loadingStart: () => { calls.loadingStarts += 1; },
      loadingStop: () => { calls.loadingStops += 1; }
    }
  };
  return { sdk, values, calls, getSettingsListener: () => settingsListener };
}

test('CrazyGames adapter stores strings and JSON values through the Data Module', async () => {
  globalThis.window = { dispatchEvent() {} };
  const { sdk, values } = createSdk();
  const adapter = createCrazyGamesAdapter(sdk);

  await adapter.storage.set(['career', 'opponent'], [{ wins: 3 }, 'red-titan']);
  assert.equal(values.get('career'), '{"wins":3}');
  assert.equal(values.get('opponent'), 'red-titan');
  assert.deepEqual(await adapter.storage.get(['career', 'opponent']), ['{"wins":3}', 'red-titan']);

  await adapter.storage.set(['career'], [null]);
  assert.equal(values.has('career'), false);
});

test('CrazyGames adapter rate-limits sustained gameplay lifecycle transitions', async () => {
  globalThis.window = { dispatchEvent() {} };
  const { sdk, calls } = createSdk();
  const adapter = createCrazyGamesAdapter(sdk);

  adapter.loadingStart();
  adapter.gameplayStart();
  adapter.gameplayStop();
  adapter.loadingStop();

  assert.deepEqual(calls, { starts: 1, stops: 0, loadingStarts: 1, loadingStops: 1 });
  await new Promise((resolve) => setTimeout(resolve, 1010));
  assert.deepEqual(calls, { starts: 1, stops: 1, loadingStarts: 1, loadingStops: 1 });
});

test('CrazyGames adapter coalesces a rapid pause and resume without duplicate SDK events', () => {
  globalThis.window = { dispatchEvent() {} };
  const { sdk, calls } = createSdk();
  const adapter = createCrazyGamesAdapter(sdk);

  adapter.gameplayStart();
  adapter.gameplayStop();
  adapter.gameplayStart();

  assert.deepEqual(calls, { starts: 1, stops: 0, loadingStarts: 0, loadingStops: 0 });
});

test('CrazyGames mute settings take priority and notify the audio system', () => {
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push(event) };
  const { sdk, getSettingsListener } = createSdk();
  const adapter = createCrazyGamesAdapter(sdk);

  assert.equal(adapter.platform.isAudioEnabled, true);
  sdk.game.settings = { muteAudio: true };
  getSettingsListener()(sdk.game.settings);

  assert.equal(adapter.platform.isAudioEnabled, false);
  assert.equal(events.at(-1).type, 'crazygames:settings');
  assert.equal(events.at(-1).detail.muteAudio, true);
});
