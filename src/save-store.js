let bridgeInstance = null;
const savedValues = new Map();
const pendingValues = new Map();
let writeQueue = Promise.resolve();
let flushScheduled = false;

function parseLegacyValue(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export async function loadSaveValues(bridge, keys) {
  if (!bridge?.storage || !Array.isArray(keys)) {
    throw new Error('Playgama save storage could not be loaded.');
  }

  const values = await bridge.storage.get(keys);
  if (!Array.isArray(values) || values.length !== keys.length) {
    throw new Error('Playgama save storage returned an invalid result.');
  }

  let legacyStorage;
  try {
    legacyStorage = globalThis.localStorage;
  } catch (error) {
    console.warn('Legacy local saves are unavailable:', error);
    return values;
  }
  if (!legacyStorage) return values;

  const migratedValues = values.slice();
  const legacyKeys = [];
  const legacyValues = [];

  keys.forEach((key, index) => {
    if (values[index] !== null && values[index] !== undefined) return;

    try {
      const legacyValue = legacyStorage.getItem(key);
      if (legacyValue === null) return;
      migratedValues[index] = parseLegacyValue(legacyValue);
      legacyKeys.push(key);
      legacyValues.push(migratedValues[index]);
    } catch (error) {
      console.warn(`Legacy save "${key}" could not be read:`, error);
    }
  });

  if (legacyKeys.length === 0) return migratedValues;

  try {
    await bridge.storage.set(legacyKeys, legacyValues);
    await bridge.storage.flush();
  } catch (error) {
    console.error('Legacy local saves could not be migrated to Playgama storage:', error);
    return migratedValues;
  }

  legacyKeys.forEach((key) => {
    try {
      legacyStorage.removeItem(key);
    } catch (error) {
      console.warn(`Migrated legacy save "${key}" could not be removed:`, error);
    }
  });

  return migratedValues;
}

export function initializeSaveStore(bridge, keys, values) {
  if (!bridge?.storage || !Array.isArray(keys) || !Array.isArray(values) || keys.length !== values.length) {
    throw new Error('Playgama save storage could not be initialized.');
  }

  bridgeInstance = bridge;
  savedValues.clear();
  pendingValues.clear();
  writeQueue = Promise.resolve();
  keys.forEach((key, index) => savedValues.set(key, values[index] ?? null));
}

export function getPlaygamaBridge() {
  return bridgeInstance;
}

export function getSaveItem(key) {
  const value = savedValues.has(key) ? savedValues.get(key) : null;
  if (value === null || value === undefined) return null;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function scheduleSaveFlush() {
  if (flushScheduled) return;
  flushScheduled = true;
  Promise.resolve().then(() => {
    flushScheduled = false;
    return flushSaveStore();
  }).catch((error) => {
    console.error('Playgama save failed:', error);
  });
}

export function setSaveItem(key, rawValue) {
  if (!bridgeInstance) throw new Error('Playgama Bridge storage is not ready.');

  const serialized = String(rawValue);
  const value = parseLegacyValue(serialized);
  savedValues.set(key, value);
  pendingValues.set(key, value);
  scheduleSaveFlush();
}

export function flushSaveStore() {
  if (!bridgeInstance) return Promise.reject(new Error('Playgama Bridge storage is not ready.'));

  const batch = Array.from(pendingValues.entries());
  if (batch.length === 0) return writeQueue;
  pendingValues.clear();

  const keys = batch.map(([key]) => key);
  const values = batch.map(([, value]) => value);
  const operation = writeQueue.catch(() => undefined).then(async () => {
    await bridgeInstance.storage.set(keys, values);
    await bridgeInstance.storage.flush();
  });
  writeQueue = operation;

  return operation.catch((error) => {
    batch.forEach(([key, value]) => {
      if (!pendingValues.has(key)) pendingValues.set(key, value);
    });
    throw error;
  });
}
