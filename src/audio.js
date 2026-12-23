export const MUTE_STORAGE_KEY = 'wrestlingArenaMuted';

export const SOUND_ASSETS = Object.freeze({
  'punch-1': './audio/punch-1.ogg',
  'punch-2': './audio/punch-2.ogg',
  'kick-heavy': './audio/kick-heavy.ogg',
  'throw-heavy': './audio/throw-heavy.ogg',
  'hit-impact': './audio/throw-heavy.ogg',
  'ui-click': './audio/ui-click.ogg',
  'ui-select': './audio/ui-select.ogg',
  'ui-confirm': './audio/ui-confirm.ogg',
  'match-win': './audio/match-win.ogg',
  'match-loss': './audio/match-loss.ogg'
});

const SOUND_VOLUMES = Object.freeze({
  'punch-1': 0.36,
  'punch-2': 0.36,
  'kick-heavy': 0.42,
  'throw-heavy': 0.4,
  'hit-impact': 0.34,
  'ui-click': 0.24,
  'ui-select': 0.28,
  'ui-confirm': 0.36,
  'match-win': 0.48,
  'match-loss': 0.44
});

const PLAYBACK_POOL_SIZE = 3;

function getLocalStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function createBrowserAudio(source) {
  if (typeof globalThis.Audio !== 'function') {
    throw new Error('HTML audio playback is unavailable in this environment.');
  }
  return new globalThis.Audio(source);
}

function readMutePreference(storage) {
  if (!storage) return false;
  try {
    return storage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch (error) {
    console.warn('Saved sound preference could not be read:', error);
    return false;
  }
}

export function createAudioManager({
  audioFactory = createBrowserAudio,
  storage = getLocalStorage(),
  assets = SOUND_ASSETS,
  poolSize = PLAYBACK_POOL_SIZE
} = {}) {
  let muted = readMutePreference(storage);
  let platformAudioEnabled = true;
  let gameAudioEnabled = true;
  let storageWarningShown = false;
  const playbackPools = new Map();
  const playbackWarnings = new Set();
  const voiceCount = Number.isInteger(poolSize) && poolSize > 0 ? poolSize : PLAYBACK_POOL_SIZE;

  function stopPlayback() {
    for (const pool of playbackPools.values()) {
      for (const audio of pool.voices) {
        try {
          if (typeof audio.pause === 'function') audio.pause();
          audio.currentTime = 0;
        } catch (error) {
          warnPlaybackOnce('playback-stop', error);
        }
      }
    }
  }

  function warnPlaybackOnce(key, error) {
    if (playbackWarnings.has(key)) return;
    playbackWarnings.add(key);
    console.warn(`Sound "${key}" could not be played:`, error);
  }

  function getPlaybackPool(key) {
    let pool = playbackPools.get(key);
    if (pool) return pool;

    const source = assets[key];
    if (!source) throw new Error(`Unknown sound key "${key}".`);

    const voices = Array.from({ length: voiceCount }, () => {
      const audio = audioFactory(source);
      audio.preload = 'none';
      audio.volume = SOUND_VOLUMES[key] ?? 0.35;
      if (typeof audio.addEventListener === 'function') {
        audio.addEventListener('error', () => {
          warnPlaybackOnce(key, audio.error || new Error('Audio asset failed to load.'));
        }, { once: true });
      }
      return audio;
    });

    pool = { voices, nextVoice: 0 };
    playbackPools.set(key, pool);
    return pool;
  }

  function playSound(key) {
    if (muted || !platformAudioEnabled || !gameAudioEnabled) return false;

    try {
      const pool = getPlaybackPool(key);
      const audio = pool.voices[pool.nextVoice];
      pool.nextVoice = (pool.nextVoice + 1) % pool.voices.length;
      try {
        audio.currentTime = 0;
      } catch (error) {
        warnPlaybackOnce(key, error);
      }
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch((error) => {
          if (error?.name !== 'AbortError') warnPlaybackOnce(key, error);
        });
      }
      return true;
    } catch (error) {
      warnPlaybackOnce(key, error);
      return false;
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (muted) stopPlayback();
    if (storage) {
      try {
        storage.setItem(MUTE_STORAGE_KEY, String(muted));
      } catch (error) {
        if (!storageWarningShown) {
          storageWarningShown = true;
          console.warn('Sound preference could not be saved:', error);
        }
      }
    }
  }

  function setPlatformAudioEnabled(value) {
    platformAudioEnabled = Boolean(value);
    if (!platformAudioEnabled) stopPlayback();
  }

  function setGameAudioEnabled(value) {
    gameAudioEnabled = Boolean(value);
    if (!gameAudioEnabled) stopPlayback();
  }

  return {
    playSound,
    setMuted,
    isMuted: () => muted,
    setPlatformAudioEnabled,
    setGameAudioEnabled
  };
}

const audioManager = createAudioManager();

export const playSound = (key) => audioManager.playSound(key);
export const setMuted = (value) => audioManager.setMuted(value);
export const isMuted = () => audioManager.isMuted();
export const setPlatformAudioEnabled = (value) => audioManager.setPlatformAudioEnabled(value);
export const setGameAudioEnabled = (value) => audioManager.setGameAudioEnabled(value);
