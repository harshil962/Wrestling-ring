import playgamaBridge from '@playgama/bridge';
import { flushSaveStore, initializeSaveStore, loadSaveValues } from './save-store.js';
import { initializeCrazyGames } from './crazygames.js';

const loading = document.querySelector('#loading');
const SAVE_KEYS = [
  'wrestlingArenaCareer',
  'wrestlingArenaTournament',
  'wrestlingArenaTournamentHistory',
  'wrestlingArenaStage',
  'wrestlingArenaOpponent'
];

async function bootGame() {
  try {
    let platformBridge = await initializeCrazyGames();
    if (platformBridge) {
      document.documentElement.dataset.platform = 'crazygames';
      platformBridge.loadingStart();
    } else {
      await playgamaBridge.initialize();
      if (!playgamaBridge.isInitialized) {
        throw new Error('Neither CrazyGames SDK nor Playgama Bridge could initialize.');
      }
      platformBridge = playgamaBridge;
      document.documentElement.dataset.platform = 'playgama';
      playgamaBridge.setGameLoadingProgress(20);
      await playgamaBridge.platform.sendMessage('in_game_loading_started');
    }

    const deviceType = platformBridge.device?.type
      || (platformBridge.isCrazyGames ? undefined : playgamaBridge.device?.type);
    document.documentElement.dataset.deviceType = deviceType || 'unknown';
    const hasDeviceType = ['mobile', 'tablet', 'desktop', 'tv'].includes(deviceType);
    const isTouchDevice = deviceType === 'mobile' || deviceType === 'tablet'
      || (!hasDeviceType
        && (window.matchMedia?.('(pointer: coarse)').matches ?? window.innerWidth <= 768));
    document.documentElement.dataset.inputMode = isTouchDevice ? 'touch' : 'keyboard';

    const savedValues = await loadSaveValues(platformBridge, SAVE_KEYS);
    initializeSaveStore(platformBridge, SAVE_KEYS, savedValues);
    if (!platformBridge.isCrazyGames) {
      playgamaBridge.setGameLoadingProgress(65);
      document.documentElement.dataset.platformAudioEnabled = String(playgamaBridge.platform.isAudioEnabled);
    }

    const language = platformBridge.platform?.language
      || (platformBridge.isCrazyGames ? undefined : playgamaBridge.platform.language);
    document.documentElement.lang = language || 'en';

    await import('./main.js');
    if (platformBridge.isCrazyGames) platformBridge.loadingStop();
    if (!platformBridge.isCrazyGames) {
      await playgamaBridge.platform.sendMessage('in_game_loading_stopped');
      playgamaBridge.setGameLoadingProgress(100);
      await playgamaBridge.platform.sendMessage('game_ready');
    }

    const flushBeforeLeaving = () => {
      flushSaveStore().catch((error) => {
        console.error('Game saves could not be flushed before leaving:', error);
      });
    };
    window.addEventListener('pagehide', flushBeforeLeaving);
  } catch (error) {
    console.error('Wrestling Arena startup failed:', error);
    if (loading) {
      loading.classList.remove('hidden');
      loading.textContent = 'Unable to load Wrestling Arena. Please refresh the page.';
    }
  }
}

bootGame();
