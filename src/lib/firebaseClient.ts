import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  Firestore,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { PlayerSaveData } from '../game/types/gameWorld';
import type { GalaxyMessageStar } from '../types/galaxy';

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

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_GUEST_ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let connectionTested = false;
let gameSaveSyncTimer: number | null = null;
let lastGameSaveSignature = '';

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    firebaseConfig?.apiKey &&
      firebaseConfig?.projectId &&
      firebaseConfig?.firestoreDatabaseId
  );
}

function ensureFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseClientConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuthClient(): Auth | null {
  const app = ensureFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
    cachedAuth.useDeviceLanguage();
  }
  return cachedAuth;
}

export function getFirestoreClient(): Firestore | null {
  const app = ensureFirebaseApp();
  if (!app || !firebaseConfig?.firestoreDatabaseId) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  return cachedDb;
}

export const auth = typeof window !== 'undefined' ? getFirebaseAuthClient() : null;
export const db = typeof window !== 'undefined' ? getFirestoreClient() : null;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = getFirebaseAuthClient()?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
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

export async function testConnection(): Promise<void> {
  const firestore = getFirestoreClient();
  if (!firestore || connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(firestore, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export function subscribeFirebaseAuthState(
  callback: (user: User | null) => void
): () => void {
  const firebaseAuth = getFirebaseAuthClient();
  if (!firebaseAuth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(firebaseAuth, callback);
}

export async function signInWithFirebaseGooglePopup(): Promise<{
  uid: string;
  idToken: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  photoURL: string | null;
}> {
  const firebaseAuth = getFirebaseAuthClient();
  if (!firebaseAuth) {
    throw new Error('ระบบ Google Login ยังไม่พร้อมใช้งาน');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(firebaseAuth, provider);
  const idToken = await cred.user.getIdToken(true);
  return {
    uid: cred.user.uid,
    idToken,
    displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'PRIZE',
    email: cred.user.email || '',
    emailVerified: cred.user.emailVerified,
    photoURL: cred.user.photoURL,
  };
}

export async function signOutFirebaseClient(): Promise<void> {
  const firebaseAuth = getFirebaseAuthClient();
  if (!firebaseAuth) return;
  try {
    await signOut(firebaseAuth);
  } catch {
    // Ignore Firebase client signout errors
  }
}

function clampString(val: unknown, maxLen: number, fallback: string): string {
  const str = typeof val === 'string' ? val.trim() : '';
  if (!str) return fallback;
  return str.slice(0, maxLen);
}

function sanitizeSafeId(val: unknown, fallback: string, regex = VALID_ID_REGEX): string {
  const raw = typeof val === 'string' ? val.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  const sliced = raw.slice(0, regex === VALID_GUEST_ID_REGEX ? 80 : 128);
  return sliced && regex.test(sliced) ? sliced : fallback;
}

export async function syncUserProfileToFirestore(params: {
  displayName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  provider?: 'google' | 'email' | 'x';
}): Promise<void> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser || !currentUser.emailVerified) return;
  const uid = sanitizeSafeId(currentUser.uid, '');
  if (!uid) return;

  const displayName = clampString(
    params.displayName ?? currentUser.displayName ?? currentUser.email?.split('@')[0],
    60,
    'PRIZE'
  );
  const rawAvatar = clampString(params.avatarUrl ?? currentUser.photoURL ?? '', 500, '');
  const avatarUrl = /^https?:\/\//i.test(rawAvatar) ? rawAvatar : '';
  const email = clampString(params.email ?? currentUser.email ?? '', 160, '');
  const provider: 'google' | 'email' | 'x' = params.provider ?? 'google';

  const userPath = `users/${uid}`;
  const userRef = doc(firestore, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const profilePayload: Record<string, unknown> = {
        uid,
        displayName,
        role: 'Member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (avatarUrl) {
        profilePayload.avatarUrl = avatarUrl;
      }
      await setDoc(userRef, profilePayload);
    } else {
      const existing = snap.data() as Record<string, unknown>;
      const nextAvatar = avatarUrl || (typeof existing.avatarUrl === 'string' ? existing.avatarUrl : '');
      const changed =
        existing.displayName !== displayName ||
        (nextAvatar && existing.avatarUrl !== nextAvatar);
      if (changed) {
        const updatePayload: Record<string, unknown> = {
          displayName,
          updatedAt: serverTimestamp(),
        };
        if (nextAvatar) {
          updatePayload.avatarUrl = nextAvatar;
        }
        await updateDoc(userRef, updatePayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  if (email.length >= 3) {
    const privatePath = `users/${uid}/private/account`;
    const privateRef = doc(firestore, 'users', uid, 'private', 'account');
    try {
      const privSnap = await getDoc(privateRef);
      if (!privSnap.exists()) {
        await setDoc(privateRef, {
          uid,
          email,
          provider,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingPriv = privSnap.data() as Record<string, unknown>;
        if (existingPriv.email !== email || existingPriv.provider !== provider) {
          await updateDoc(privateRef, {
            email,
            provider,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

export async function syncGameSaveToFirestore(save: PlayerSaveData): Promise<void> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser || !currentUser.emailVerified) return;

  const uid = sanitizeSafeId(currentUser.uid, '');
  if (!uid) return;

  const guestId = sanitizeSafeId(save.guestId, 'guest_default', VALID_GUEST_ID_REGEX);
  const nickname = clampString(save.nickname, 40, 'PRIZE Explorer');
  const level = Math.max(1, Math.min(999, Math.floor(Number(save.level) || 1)));
  const xp = Math.max(0, Math.floor(Number(save.xp) || 0));
  const dicePoints = Math.max(0, Math.floor(Number(save.dicePoints) || 0));
  const cardsOwnedCount = Object.values(save.ownedCards || {}).reduce(
    (sum, v) => sum + Math.max(0, Math.floor(Number(v) || 0)),
    0
  );
  const achievementsUnlocked = Object.values(save.achievementStates || {}).filter(
    (s) => Boolean(s?.unlocked)
  ).length;
  const treasuresFound = Math.max(0, Math.floor(Number(save.stats?.treasuresFound) || 0));
  const cafeOrdersServed = Math.max(0, Math.floor(Number(save.stats?.cafeOrdersServed) || 0));

  const sig = `${uid}|${guestId}|${nickname}|${level}|${xp}|${dicePoints}|${cardsOwnedCount}|${achievementsUnlocked}|${treasuresFound}|${cafeOrdersServed}`;
  if (sig === lastGameSaveSignature) return;

  const savePath = `game_saves/${uid}`;
  const saveRef = doc(firestore, 'game_saves', uid);

  try {
    const existingSnap = await getDoc(saveRef);
    if (!existingSnap.exists()) {
      await setDoc(saveRef, {
        ownerId: uid,
        guestId,
        nickname,
        level,
        xp,
        dicePoints,
        cardsOwnedCount,
        achievementsUnlocked,
        treasuresFound,
        cafeOrdersServed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(saveRef, {
        guestId,
        nickname,
        level,
        xp,
        dicePoints,
        cardsOwnedCount,
        achievementsUnlocked,
        treasuresFound,
        cafeOrdersServed,
        updatedAt: serverTimestamp(),
      });
    }
    lastGameSaveSignature = sig;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }
}

export function scheduleGameSaveFirestoreSync(save: PlayerSaveData): void {
  if (typeof window === 'undefined') return;
  const currentUser = getFirebaseAuthClient()?.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  if (gameSaveSyncTimer !== null) {
    window.clearTimeout(gameSaveSyncTimer);
  }
  gameSaveSyncTimer = window.setTimeout(() => {
    gameSaveSyncTimer = null;
    void syncGameSaveToFirestore(save).catch(() => {
      // Structured error logged in handleFirestoreError; local save stays intact
    });
  }, 1500);
}

export async function loadGameSaveSummaryFromFirestore(): Promise<Record<string, unknown> | null> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser) return null;
  const uid = sanitizeSafeId(currentUser.uid, '');
  if (!uid) return null;

  const savePath = `game_saves/${uid}`;
  try {
    const snap = await getDoc(doc(firestore, 'game_saves', uid));
    return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export async function syncGalaxyStarToFirestore(star: GalaxyMessageStar): Promise<void> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser || !currentUser.emailVerified) return;

  const uid = sanitizeSafeId(currentUser.uid, '');
  const starId = sanitizeSafeId(star.id, '');
  if (!uid || !starId) return;

  const senderName = clampString(star.senderName, 48, 'PRIZE');
  const message = clampString(star.message, 320, '');
  if (message.length < 3) return;
  const diceFace = Math.max(1, Math.min(6, Math.floor(Number(star.diceFace) || 1)));
  const colorTone =
    star.colorTone === 'lavender' ||
    star.colorTone === 'violet' ||
    star.colorTone === 'starlight' ||
    star.colorTone === 'amethyst'
      ? star.colorTone
      : 'lavender';

  const starPath = `galaxy_stars/${starId}`;
  const starRef = doc(firestore, 'galaxy_stars', starId);
  try {
    const snap = await getDoc(starRef);
    if (!snap.exists()) {
      await setDoc(starRef, {
        ownerId: uid,
        starId,
        senderName,
        message,
        diceFace,
        colorTone,
        status: 'visible',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, starPath);
  }
}

export async function listMyFirestoreGalaxyStars(): Promise<Array<Record<string, unknown>>> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser) return [];
  const uid = sanitizeSafeId(currentUser.uid, '');
  if (!uid) return [];

  const path = 'galaxy_stars';
  try {
    const q = query(
      collection(firestore, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAdminCmsBackupSnapshotToFirestore(params: {
  kind: 'cms' | 'galaxy' | 'dice-chart' | 'mv-counter';
  title: string;
  summary: string;
  itemCount: number;
  updatedBy?: string;
}): Promise<string | null> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser || !currentUser.emailVerified) return null;

  const uid = sanitizeSafeId(currentUser.uid, '');
  if (!uid) return null;

  const backupId = sanitizeSafeId(
    `${params.kind}_${Date.now().toString(36)}_${uid.slice(0, 8)}`,
    ''
  );
  if (!backupId) return null;

  const path = `cms_backups/${backupId}`;
  try {
    await setDoc(doc(firestore, 'cms_backups', backupId), {
      ownerId: uid,
      kind: params.kind,
      title: clampString(params.title, 120, 'CMS Backup'),
      summary: clampString(params.summary, 500, ''),
      itemCount: Math.max(0, Math.floor(Number(params.itemCount) || 0)),
      updatedBy: clampString(
        params.updatedBy || currentUser.email || uid,
        160,
        'admin'
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return backupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAdminCmsBackupSnapshots(): Promise<Array<Record<string, unknown>>> {
  const firebaseAuth = getFirebaseAuthClient();
  const firestore = getFirestoreClient();
  const currentUser = firebaseAuth?.currentUser;
  if (!firestore || !currentUser || !currentUser.emailVerified) return [];

  const path = 'cms_backups';
  try {
    const q = query(
      collection(firestore, path),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
