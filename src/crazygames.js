const SAVE_KEYS = [
  'wrestlingArenaCareer',
  'wrestlingArenaTournament',
  'wrestlingArenaTournamentHistory',
  'wrestlingArenaStage',
  'wrestlingArenaOpponent'
];

function loadSdkScript() {
  if (window.CrazyGames?.SDK) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('CrazyGames SDK script failed to load.'));
    document.head.appendChild(script);
  });
}

export function createCrazyGamesAdapter(sdk) {
  const data = sdk.data;
  const game = sdk.game;
  const platform = {
    get isAudioEnabled() {
      return !Boolean(game.settings?.muteAudio);
    },
    language: 'en',
    sendMessage: async () => undefined,
    on: () => undefined
  };
  const storage = {
    async get(keys) {
      return keys.map((key) => data.getItem(key));
    },
    async set(keys, values) {
      keys.forEach((key, index) => {
        if (values[index] == null) data.removeItem(key);
        else data.setItem(key, typeof values[index] === 'string' ? values[index] : JSON.stringify(values[index]));
      });
    },
    async flush() {}
  };
  // The SDK rate-limits gameplay lifecycle events. Coalesce rapid pause/resume
  // changes and keep at least one second between reported state transitions.
  let gameplayActive = false;
  let desiredGameplayActive = false;
  let gameplayEventTimer = null;
  let lastGameplayEventAt = 0;
  const applyGameplayState = () => {
    gameplayEventTimer = null;
    if (desiredGameplayActive === gameplayActive) return;
    const nextState = desiredGameplayActive;
    try {
      if (nextState) game.gameplayStart();
      else game.gameplayStop();
      gameplayActive = nextState;
      lastGameplayEventAt = Date.now();
    } catch (error) {
      console.warn(`CrazyGames gameplay${nextState ? 'Start' : 'Stop'} failed:`, error);
    }
  };
  const setGameplayActive = (active) => {
    desiredGameplayActive = Boolean(active);
    if (gameplayEventTimer !== null) {
      clearTimeout(gameplayEventTimer);
      gameplayEventTimer = null;
    }
    if (desiredGameplayActive === gameplayActive) return;
    const delay = Math.max(0, lastGameplayEventAt + 1000 - Date.now());
    if (delay === 0) applyGameplayState();
    else gameplayEventTimer = setTimeout(applyGameplayState, delay);
  };
  const notifyAudio = (settings) => {
    window.dispatchEvent(new CustomEvent('crazygames:settings', {
      detail: { muteAudio: Boolean(settings?.muteAudio) }
    }));
  };
  try {
    game.addSettingsChangeListener(notifyAudio);
  } catch (error) {
    console.warn('CrazyGames audio settings listener could not be registered:', error);
  }
  notifyAudio(game.settings);
  return {
    platform,
    storage,
    sdk,
    EVENT_NAME: {
      PAUSE_STATE_CHANGED: 'pause-state-changed',
      AUDIO_STATE_CHANGED: 'audio-state-changed',
      ORIENTATION_STATE_CHANGED: 'orientation-state-changed',
      SCREEN_SIZE_CHANGED: 'screen-size-changed'
    },
    device: { on: () => undefined },
    isCrazyGames: true,
    gameplayStart() {
      setGameplayActive(true);
    },
    gameplayStop() {
      setGameplayActive(false);
    },
    loadingStart() {
      try { game.loadingStart(); } catch (error) { console.warn('CrazyGames loadingStart failed:', error); }
    },
    loadingStop() {
      try { game.loadingStop(); } catch (error) { console.warn('CrazyGames loadingStop failed:', error); }
    }
  };
}

function shouldAttemptCrazyGames() {
  const requestedPlatform = new URLSearchParams(window.location.search).get('platform');
  if (requestedPlatform === 'playgama') return false;
  if (requestedPlatform === 'crazygames') return true;
  const hostname = window.location.hostname.toLowerCase();
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(hostname);
  const isCrazyGamesHost = hostname === 'crazygames.com' || hostname.endsWith('.crazygames.com');
  return isLocal || isCrazyGamesHost;
}

export async function initializeCrazyGames() {
  if (!shouldAttemptCrazyGames()) return null;
  try {
    await loadSdkScript();
    const sdk = window.CrazyGames?.SDK;
    if (!sdk?.init) return null;
    await sdk.init();
    const environment = sdk.environment;
    // The SDK deliberately disables itself on non-CrazyGames hosts. In that case,
    // fall back to Playgama instead of calling disabled SDK methods.
    if (!['crazygames', 'local'].includes(environment)) return null;
    if (!sdk.data || !sdk.game) throw new Error('CrazyGames SDK data/game modules are unavailable.');
    return createCrazyGamesAdapter(sdk);
  } catch (error) {
    console.warn('CrazyGames SDK is unavailable; checking Playgama Bridge:', error);
    return null;
  }
}

export function getCrazyGamesSaveKeys() {
  return SAVE_KEYS.slice();
}
