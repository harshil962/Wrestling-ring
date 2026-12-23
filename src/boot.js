import bridge from '@playgama/bridge';
import { flushSaveStore, initializeSaveStore, loadSaveValues } from './save-store.js';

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
    await bridge.initialize();
    if (!bridge.isInitialized) {
      throw new Error('Playgama Bridge initialization did not complete.');
    }
    bridge.setGameLoadingProgress(20);
    await bridge.platform.sendMessage('in_game_loading_started');

    const deviceType = bridge.device.type;
    document.documentElement.dataset.deviceType = deviceType || 'unknown';
    const hasDeviceType = ['mobile', 'tablet', 'desktop', 'tv'].includes(deviceType);
    const isTouchDevice = deviceType === 'mobile' || deviceType === 'tablet'
      || (!hasDeviceType
        && (window.matchMedia?.('(pointer: coarse)').matches ?? window.innerWidth <= 768));
    document.documentElement.dataset.inputMode = isTouchDevice ? 'touch' : 'keyboard';

    const savedValues = await loadSaveValues(bridge, SAVE_KEYS);
    initializeSaveStore(bridge, SAVE_KEYS, savedValues);
    bridge.setGameLoadingProgress(65);
    document.documentElement.dataset.platformAudioEnabled = String(bridge.platform.isAudioEnabled);

    const language = bridge.platform.language;
    document.documentElement.lang = language || 'en';

    await import('./main.js');
    await bridge.platform.sendMessage('in_game_loading_stopped');
    bridge.setGameLoadingProgress(100);

    await bridge.platform.sendMessage('game_ready');
    const flushBeforeLeaving = () => {
      flushSaveStore().catch((error) => {
        console.error('Playgama saves could not be flushed before leaving:', error);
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
