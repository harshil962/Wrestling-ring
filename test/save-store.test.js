import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  flushSaveStore,
  getSaveItem,
  initializeSaveStore,
  loadSaveValues,
  setSaveItem
} from '../src/save-store.js';

const originalLocalStorage = globalThis.localStorage;

afterEach(() => {
  if (originalLocalStorage === undefined) {
    delete globalThis.localStorage;
  } else {
    globalThis.localStorage = originalLocalStorage;
  }
});

test('migrates only missing Bridge values from legacy localStorage', async () => {
  const legacy = new Map([
    ['wrestlingArenaCareer', '{"wins":4,"level":2}'],
    ['wrestlingArenaOpponent', 'red-titan']
  ]);
  const writes = [];
  globalThis.localStorage = {
    getItem: (key) => legacy.has(key) ? legacy.get(key) : null,
    removeItem: (key) => legacy.delete(key)
  };
  const bridge = {
    storage: {
      get: async () => [null, 'iron-beast'],
      set: async (keys, values) => writes.push({ keys, values }),
      flush: async () => {}
    }
  };

  const values = await loadSaveValues(
    bridge,
    ['wrestlingArenaCareer', 'wrestlingArenaOpponent']
  );

  assert.deepEqual(values, [{ wins: 4, level: 2 }, 'iron-beast']);
  assert.deepEqual(writes, [{
    keys: ['wrestlingArenaCareer'],
    values: [{ wins: 4, level: 2 }]
  }]);
  assert.equal(legacy.has('wrestlingArenaCareer'), false);
  assert.equal(legacy.has('wrestlingArenaOpponent'), true);
});

test('batches save writes and exposes the latest cached value', async () => {
  const writes = [];
  const bridge = {
    storage: {
      set: async (keys, values) => writes.push({ keys, values }),
      flush: async () => {}
    }
  };
  initializeSaveStore(bridge, ['wrestlingArenaCareer'], [null]);

  setSaveItem('wrestlingArenaCareer', '{"wins":1}');
  setSaveItem('wrestlingArenaCareer', '{"wins":2}');
  await flushSaveStore();

  assert.deepEqual(writes, [{
    keys: ['wrestlingArenaCareer'],
    values: [{ wins: 2 }]
  }]);
  assert.equal(getSaveItem('wrestlingArenaCareer'), '{"wins":2}');
});

test('keeps legacy data if Bridge migration fails', async () => {
  const legacy = new Map([['wrestlingArenaStage', 'training-hall']]);
  const originalError = console.error;
  console.error = () => {};
  globalThis.localStorage = {
    getItem: (key) => legacy.get(key) ?? null,
    removeItem: (key) => legacy.delete(key)
  };
  const bridge = {
    storage: {
      get: async () => [null],
      set: async () => { throw new Error('storage unavailable'); },
      flush: async () => {}
    }
  };

  try {
    const values = await loadSaveValues(bridge, ['wrestlingArenaStage']);
    assert.deepEqual(values, ['training-hall']);
    assert.equal(legacy.get('wrestlingArenaStage'), 'training-hall');
  } finally {
    console.error = originalError;
  }
});
