import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import {
  createAudioManager,
  MUTE_STORAGE_KEY,
  SOUND_ASSETS
} from '../src/audio.js';

function createHarness({ muted = false, play = () => Promise.resolve() } = {}) {
  const values = new Map([[MUTE_STORAGE_KEY, String(muted)]]);
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  const voices = [];
  const manager = createAudioManager({
    storage,
    audioFactory: (source) => {
      const voice = {
        source,
        currentTime: 0,
        volume: 1,
        preload: 'auto',
        addEventListener() {},
        paused: true,
        pause() {
          this.paused = true;
        },
        play() {
          this.paused = false;
          voices.push(this);
          return play();
        }
      };
      return voice;
    }
  });
  return { manager, storage, values, voices };
}

const originalWarn = console.warn;
afterEach(() => {
  console.warn = originalWarn;
});

test('user mute suppresses playback and persists separately', () => {
  const { manager, values, voices } = createHarness();
  manager.setMuted(true);

  assert.equal(manager.isMuted(), true);
  assert.equal(values.get(MUTE_STORAGE_KEY), 'true');
  assert.equal(manager.playSound('punch-1'), false);
  assert.equal(voices.length, 0);
});

test('platform audio disabled suppresses playback', () => {
  const { manager, voices } = createHarness();
  manager.setPlatformAudioEnabled(false);

  assert.equal(manager.playSound('kick-heavy'), false);
  assert.equal(voices.length, 0);
});

test('disabling platform audio stops sounds already playing', () => {
  const { manager, voices } = createHarness();
  manager.playSound('ui-click');
  manager.setPlatformAudioEnabled(false);

  assert.equal(voices[0].paused, true);
});

test('re-enabling platform audio does not override the user mute', () => {
  const { manager, voices } = createHarness({ muted: true });
  manager.setPlatformAudioEnabled(false);
  manager.setPlatformAudioEnabled(true);

  assert.equal(manager.isMuted(), true);
  assert.equal(manager.playSound('ui-click'), false);
  assert.equal(voices.length, 0);
});

test('unmuting with platform audio enabled allows playback', () => {
  const { manager, values, voices } = createHarness({ muted: true });
  manager.setPlatformAudioEnabled(true);
  manager.setMuted(false);

  assert.equal(manager.isMuted(), false);
  assert.equal(values.get(MUTE_STORAGE_KEY), 'false');
  assert.equal(manager.playSound('ui-confirm'), true);
  assert.equal(voices.length, 1);
  assert.equal(voices[0].source, SOUND_ASSETS['ui-confirm']);
  assert.equal(voices[0].volume, 0.36);
});

test('rapid playback uses separate voices from the sound pool', () => {
  const { manager, voices } = createHarness();
  manager.playSound('punch-1');
  manager.playSound('punch-1');
  manager.playSound('punch-1');

  assert.equal(new Set(voices).size, 3);
});

test('every sound key points to an existing public asset', () => {
  for (const asset of Object.values(SOUND_ASSETS)) {
    const relativePath = asset.replace(/^\.\//, '');
    assert.equal(existsSync(new URL(relativePath, new URL('../public/', import.meta.url))), true, asset);
  }
});

test('autoplay rejection is reported without escaping the playback call', async () => {
  const warnings = [];
  console.warn = (...args) => warnings.push(args);
  const { manager } = createHarness({
    play: () => Promise.reject(new Error('autoplay blocked'))
  });

  assert.equal(manager.playSound('ui-click'), true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(warnings.length, 1);
});

test('intentional playback interruption does not report an audio failure', async () => {
  const warnings = [];
  console.warn = (...args) => warnings.push(args);
  const { manager } = createHarness({
    play: () => Promise.reject(Object.assign(new Error('interrupted'), { name: 'AbortError' }))
  });

  assert.equal(manager.playSound('ui-click'), true);
  manager.setMuted(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(warnings.length, 0);
});
