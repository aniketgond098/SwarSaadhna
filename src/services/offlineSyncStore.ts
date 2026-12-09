export interface PendingChallengeDelta {
  unsyncedAttempts: number;
}

export interface PendingSwarDelta {
  count: number;
  sumAccuracy: number;
  sumStability: number;
  maxAccuracy: number;
}

export interface SyncMetadata {
  localUpdatedAtMs: number;
  baseCloudUpdatedAtMs: number;
  lastSyncedAtMs: number;
  pendingProfileSync: boolean;
  unsyncedPracticeSeconds: number;
  pendingChallengeDeltas: Record<string, PendingChallengeDelta>;
  pendingSwarDeltas: Record<string, PendingSwarDelta>;
  pendingSessionIds: string[];
  syncedSessionIds: string[];
}

export const DEFAULT_SYNC_META: SyncMetadata = {
  localUpdatedAtMs: 0,
  baseCloudUpdatedAtMs: 0,
  lastSyncedAtMs: 0,
  pendingProfileSync: false,
  unsyncedPracticeSeconds: 0,
  pendingChallengeDeltas: {},
  pendingSwarDeltas: {},
  pendingSessionIds: [],
  syncedSessionIds: [],
};

const SYNC_META_STORAGE_KEY = 'svarasadhana_sync_meta_v2';
const IDB_NAME = 'svarasadhana_offline_db';
const IDB_VERSION = 2;
const IDB_META_STORE = 'sync_meta';
const IDB_DATA_STORE = 'practitioner_store';
const IDB_KEY = 'current';
const BROADCAST_CHANNEL_NAME = 'svarasadhana_sync_v1';

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_META_STORE)) {
          db.createObjectStore(IDB_META_STORE);
        }
        if (!db.objectStoreNames.contains(IDB_DATA_STORE)) {
          db.createObjectStore(IDB_DATA_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function normalizeSyncMeta(raw: Partial<SyncMetadata> | undefined): SyncMetadata {
  if (!raw) return { ...DEFAULT_SYNC_META };
  return {
    localUpdatedAtMs: Number(raw.localUpdatedAtMs) || 0,
    baseCloudUpdatedAtMs: Number(raw.baseCloudUpdatedAtMs) || 0,
    lastSyncedAtMs: Number(raw.lastSyncedAtMs) || 0,
    pendingProfileSync: Boolean(raw.pendingProfileSync),
    unsyncedPracticeSeconds: Math.max(0, Number(raw.unsyncedPracticeSeconds) || 0),
    pendingChallengeDeltas:
      raw.pendingChallengeDeltas && typeof raw.pendingChallengeDeltas === 'object'
        ? raw.pendingChallengeDeltas
        : {},
    pendingSwarDeltas:
      raw.pendingSwarDeltas && typeof raw.pendingSwarDeltas === 'object'
        ? raw.pendingSwarDeltas
        : {},
    pendingSessionIds: Array.isArray(raw.pendingSessionIds) ? raw.pendingSessionIds : [],
    syncedSessionIds: Array.isArray(raw.syncedSessionIds)
      ? raw.syncedSessionIds.slice(-150)
      : [],
  };
}

export function loadSyncMetaSync(): SyncMetadata {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SYNC_META };
    const raw = localStorage.getItem(SYNC_META_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SYNC_META };
    return normalizeSyncMeta(JSON.parse(raw) as Partial<SyncMetadata>);
  } catch {
    return { ...DEFAULT_SYNC_META };
  }
}

export async function loadSyncMeta(): Promise<SyncMetadata> {
  const localFallback = loadSyncMetaSync();
  const idb = await openOfflineDb();
  if (!idb) return localFallback;

  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_META_STORE, 'readonly');
      const store = tx.objectStore(IDB_META_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result as Partial<SyncMetadata> | undefined;
        idb.close();
        if (!val) {
          resolve(localFallback);
          return;
        }
        const normalized = normalizeSyncMeta(val);
        if (normalized.localUpdatedAtMs >= localFallback.localUpdatedAtMs) {
          resolve(normalized);
        } else {
          resolve(localFallback);
        }
      };
      getReq.onerror = () => {
        idb.close();
        resolve(localFallback);
      };
    } catch {
      idb.close();
      resolve(localFallback);
    }
  });
}

export async function saveSyncMeta(meta: SyncMetadata): Promise<void> {
  const bounded = normalizeSyncMeta(meta);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SYNC_META_STORAGE_KEY, JSON.stringify(bounded));
    }
  } catch {
    // Ignore localStorage quota issues
  }

  const idb = await openOfflineDb();
  if (!idb) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(IDB_META_STORE, 'readwrite');
      tx.objectStore(IDB_META_STORE).put(bounded, IDB_KEY);
      tx.oncomplete = () => {
        idb.close();
        resolve();
      };
      tx.onerror = () => {
        idb.close();
        resolve();
      };
    } catch {
      idb.close();
      resolve();
    }
  });
}

export async function saveStoreToIndexedDb<T>(storeData: T): Promise<void> {
  const idb = await openOfflineDb();
  if (!idb) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(IDB_DATA_STORE, 'readwrite');
      tx.objectStore(IDB_DATA_STORE).put(storeData, IDB_KEY);
      tx.oncomplete = () => {
        idb.close();
        resolve();
      };
      tx.onerror = () => {
        idb.close();
        resolve();
      };
    } catch {
      idb.close();
      resolve();
    }
  });
}

export async function loadStoreFromIndexedDb<T>(): Promise<T | null> {
  const idb = await openOfflineDb();
  if (!idb) return null;

  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_DATA_STORE, 'readonly');
      const req = tx.objectStore(IDB_DATA_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result as T | undefined;
        idb.close();
        resolve(res ?? null);
      };
      req.onerror = () => {
        idb.close();
        resolve(null);
      };
    } catch {
      idb.close();
      resolve(null);
    }
  });
}

export function broadcastStoreUpdated(sourceTabId: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({ type: 'store_updated', sourceTabId, ts: Date.now() });
      channel.close();
    }
  } catch {
    // BroadcastChannel optional
  }
}

export function subscribeToCrossTabUpdates(
  currentTabId: string,
  onUpdate: () => void
): () => void {
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (evt: MessageEvent<{ type?: string; sourceTabId?: string }>) => {
        if (evt.data?.type === 'store_updated' && evt.data?.sourceTabId !== currentTabId) {
          onUpdate();
        }
      };
    }
  } catch {
    channel = null;
  }

  const handleStorage = (evt: StorageEvent) => {
    if (evt.key === 'svarasadhana_practitioner_v1' || evt.key === SYNC_META_STORAGE_KEY) {
      onUpdate();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }

  return () => {
    if (channel) channel.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

export function hasPendingSync(meta: SyncMetadata): boolean {
  return (
    meta.pendingProfileSync ||
    meta.unsyncedPracticeSeconds > 0 ||
    Object.keys(meta.pendingChallengeDeltas).length > 0 ||
    Object.keys(meta.pendingSwarDeltas).length > 0 ||
    meta.pendingSessionIds.length > 0
  );
}
