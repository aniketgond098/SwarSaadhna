import { initializeApp } from 'firebase/app';
import {
  User,
  browserLocalPersistence,
  getAuth,
  setPersistence,
  signInAnonymously,
} from 'firebase/auth';
import {
  Firestore,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
      return initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        },
        firebaseConfig.firestoreDatabaseId
      );
    }
  } catch (err) {
    console.warn('Persistent IndexedDB cache unavailable, falling back to memory cache:', err);
  }
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db: Firestore = createFirestoreInstance();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isOfflineOrNetworkError(error: unknown): boolean {
  const code = ((error as { code?: string })?.code || '').toLowerCase();
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'auth/network-request-failed' ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to get document') ||
    msg.includes('deadline-exceeded')
  );
}

export function isAuthConfigDisabledError(codeOrMessage: string | null): boolean {
  if (!codeOrMessage) return false;
  const lower = codeOrMessage.toLowerCase();
  return (
    lower.includes('admin-restricted-operation') ||
    lower.includes('operation-not-allowed')
  );
}

let initAuthPromise: Promise<User | null> | null = null;
let lastAuthError: string | null = null;

export function getLastAuthError(): string | null {
  return lastAuthError;
}

/**
 * Silently initializes Firebase Anonymous Authentication.
 * Awaits persistence + authStateReady() before deciding whether to call signInAnonymously(),
 * ensuring existing anonymous sessions are reused across refreshes and concurrent calls share one flight.
 */
export async function ensureAnonymousAuth(forceRetry = false): Promise<User | null> {
  if (forceRetry) {
    initAuthPromise = null;
  }
  if (initAuthPromise) return initAuthPromise;

  initAuthPromise = (async () => {
    try {
      if (typeof window !== 'undefined') {
        await setPersistence(auth, browserLocalPersistence);
      }
      await auth.authStateReady();
      if (auth.currentUser) {
        lastAuthError = null;
        return auth.currentUser;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        lastAuthError = 'offline';
        initAuthPromise = null;
        return null;
      }
      const credential = await signInAnonymously(auth);
      lastAuthError = null;
      return credential.user;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      lastAuthError = code || (error instanceof Error ? error.message : 'auth_unavailable');
      console.warn('Silent anonymous auth unavailable, continuing in local mode:', lastAuthError);
      initAuthPromise = null;
      return null;
    }
  })();

  return initAuthPromise;
}

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      return false;
    }
    return true;
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}
