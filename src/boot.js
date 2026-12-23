import bridge from '@playgama/bridge';
import { initializeSaveStore } from './save-store.js';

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
    bridge.platform.setLoadingProgress(20);

    // Read every player-progress key together before importing the game engine.
    const savedValues = await bridge.storage.get(SAVE_KEYS);
    initializeSaveStore(bridge, SAVE_KEYS, savedValues);
    bridge.platform.setLoadingProgress(65);

    const language = bridge.platform.language;
    document.documentElement.lang = language || 'en';

    // The game module creates the scene and renders its first frame during import.
    await import('./main.js');
    bridge.platform.setLoadingProgress(100);

    await bridge.platform.sendMessage('game_ready');
  } catch (error) {
    console.error('Wrestling Arena startup failed:', error);
    if (loading) {
      loading.classList.remove('hidden');
      loading.textContent = 'Unable to load Wrestling Arena. Please refresh the page.';
    }
  }
}

bootGame();
