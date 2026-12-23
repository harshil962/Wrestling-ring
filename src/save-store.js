let bridgeInstance = null;
const savedValues = new Map();

export function initializeSaveStore(bridge, keys, values) {
  if (!bridge?.storage || !Array.isArray(keys) || !Array.isArray(values) || keys.length !== values.length) {
    throw new Error('Playgama save storage could not be initialized.');
  }

  bridgeInstance = bridge;
  savedValues.clear();
  keys.forEach((key, index) => savedValues.set(key, values[index] ?? null));
}

export function getPlaygamaBridge() {
  return bridgeInstance;
}

// Preserve the existing game's synchronous localStorage-style interface.
// The SDK owns persistence and handles cloud/local fallback and legacy migration.
export function getSaveItem(key) {
  const value = savedValues.has(key) ? savedValues.get(key) : null;
  if (value === null || value === undefined) return null;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

export function setSaveItem(key, rawValue) {
  if (!bridgeInstance) throw new Error('Playgama Bridge storage is not ready.');

  const serialized = String(rawValue);
  let value = serialized;
  try {
    value = JSON.parse(serialized);
  } catch {
    // Plain-text settings such as the selected arena remain strings.
  }

  savedValues.set(key, value);
  bridgeInstance.storage.set(key, value).catch((error) => {
    console.warn(`Save failed for "${key}":`, error);
  });
}
