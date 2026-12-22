import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  AuthProviderType,
  PantryStockItem,
  PersistedAppState,
  PriceCompareMode,
} from '../domain/types';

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const PHONE_SYNTHETIC_DOMAIN = 'phone.baskit.app';

/** Normalizes country code + phone digits to E.164-like string e.g. +919876543210. */
export function normalizePhoneNumber(countryCode: string, phone: string): string {
  const cc = countryCode.replace(/\D/g, '') || '91';
  const num = phone.replace(/\D/g, '');
  return `+${cc}${num}`;
}

/**
 * Deterministic synthetic email adapter so Firebase Email/Password Auth securely
 * handles password hashing and verification. Real passwords are NEVER stored in Firestore.
 */
export function phoneToSyntheticEmail(countryCode: string, phone: string): string {
  const normalizedDigits = normalizePhoneNumber(countryCode, phone).replace(/\D/g, '');
  return `${normalizedDigits}@${PHONE_SYNTHETIC_DOMAIN}`;
}

export function isSyntheticPhoneEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().endsWith(`@${PHONE_SYNTHETIC_DOMAIN}`));
}

export function formatPhoneFromSyntheticEmail(email: string | null | undefined): string | null {
  if (!email || !isSyntheticPhoneEmail(email)) return null;
  const digits = email.split('@')[0]?.replace(/\D/g, '') ?? '';
  if (!digits) return null;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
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
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export { onAuthStateChanged };
export type { User };

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInWithPhonePassword(
  countryCode: string,
  phone: string,
  password: string,
): Promise<User> {
  const syntheticEmail = phoneToSyntheticEmail(countryCode, phone);
  const cred = await signInWithEmailAndPassword(auth, syntheticEmail, password);
  return cred.user;
}

export async function signUpWithPhonePassword(
  countryCode: string,
  phone: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const syntheticEmail = phoneToSyntheticEmail(countryCode, phone);
  const normalizedPhone = normalizePhoneNumber(countryCode, phone);
  const cred = await createUserWithEmailAndPassword(auth, syntheticEmail, password);
  const safeName = (displayName?.trim() || `User ${normalizedPhone.slice(-4)}`).slice(0, 120);
  await updateProfile(cred.user, { displayName: safeName });
  await upsertUserProfile(cred.user, {
    displayNameOverride: safeName,
    phoneNumberOverride: normalizedPhone,
    authProviderOverride: 'phone_password',
  });
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface UpsertProfileResult {
  isNewProfile: boolean;
  welcomeEmailSent: boolean;
  authProvider: AuthProviderType;
}

export async function upsertUserProfile(
  user: User,
  overrides?: {
    displayNameOverride?: string;
    phoneNumberOverride?: string;
    authProviderOverride?: AuthProviderType;
  },
): Promise<UpsertProfileResult> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const isPhoneUser =
    overrides?.authProviderOverride === 'phone_password' || isSyntheticPhoneEmail(user.email);
  const authProvider: AuthProviderType = isPhoneUser ? 'phone_password' : 'google';
  const rawTokenEmail = (user.email ?? '').slice(0, 200);
  const displayName = (
    overrides?.displayNameOverride ??
    user.displayName ??
    (isPhoneUser ? formatPhoneFromSyntheticEmail(user.email) : user.email?.split('@')[0]) ??
    'Baskit Member'
  ).slice(0, 120);
  const phoneNumber = isPhoneUser
    ? (overrides?.phoneNumberOverride ??
      formatPhoneFromSyntheticEmail(user.email)?.replace(/\s+/g, '') ??
      null)
    : null;
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : null;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email: rawTokenEmail,
        phoneNumber,
        authProvider,
        welcomeEmailSent: false,
        plans: [],
        pantryItems: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
      return { isNewProfile: true, welcomeEmailSent: false, authProvider };
    }

    const existingData = snap.data();
    const welcomeEmailSent = Boolean(existingData.welcomeEmailSent);
    const payload: Record<string, unknown> = {
      displayName,
      email: rawTokenEmail,
      phoneNumber,
      authProvider,
      updatedAt: serverTimestamp(),
    };
    if (photoURL) payload.photoURL = photoURL;
    await setDoc(ref, payload, { merge: true });
    return { isNewProfile: false, welcomeEmailSent, authProvider };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const VALID_COMPARE_MODES = new Set<string>([
  PriceCompareMode.CheapestSplit,
  PriceCompareMode.SingleStore,
  PriceCompareMode.PreferredOnly,
]);

function sanitizeReminderStates(input: Record<string, boolean>): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  const entries = Object.entries(input).slice(0, 300);
  for (const [k, v] of entries) {
    result[k] = Boolean(v);
  }
  return result;
}

function clampCalorieGoal(goal: number): number {
  if (!Number.isFinite(goal)) return 1950;
  return Math.min(5000, Math.max(1000, Math.round(goal)));
}

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function sanitizePantryOverrides(
  input: Record<string, 'buy_fresh' | 'use_home'> | undefined,
): Record<string, 'buy_fresh' | 'use_home'> {
  const result: Record<string, 'buy_fresh' | 'use_home'> = {};
  if (!input || typeof input !== 'object') return result;
  for (const [k, v] of Object.entries(input).slice(0, 200)) {
    if (v === 'buy_fresh' || v === 'use_home') {
      result[k] = v;
    }
  }
  return result;
}

export async function loadPantryStock(uid: string): Promise<PantryStockItem[]> {
  const path = `users/${uid}/pantryStock`;
  try {
    const q = query(collection(db, 'users', uid, 'pantryStock'), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          ingredientId: String(data.ingredientId ?? ''),
          ingredientName: String(data.ingredientName ?? ''),
          category: (data.category ?? 'Produce') as PantryStockItem['category'],
          quantityRemaining: Number(data.quantityRemaining ?? 0),
          unit: (data.unit ?? 'g') as PantryStockItem['unit'],
          sourcePlanId: String(data.sourcePlanId ?? 'manual'),
          sourcePlanName:
            typeof data.sourcePlanName === 'string' ? data.sourcePlanName : undefined,
          purchasedDate: String(data.purchasedDate ?? ''),
          estimatedShelfLifeDays: Number(data.estimatedShelfLifeDays ?? 7),
          storageType: (data.storageType ?? 'Fridge') as PantryStockItem['storageType'],
          expiryDate: String(data.expiryDate ?? ''),
        };
      })
      .filter((item) => item.ingredientId.length > 0 && item.quantityRemaining > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertPantryStockItem(uid: string, item: PantryStockItem): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${uid}/pantryStock/${safeId}`;
  const ref = doc(db, 'users', uid, 'pantryStock', safeId);
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: safeId,
    ingredientId: item.ingredientId.slice(0, 120),
    ingredientName: item.ingredientName.slice(0, 120),
    category: item.category,
    quantityRemaining: Math.max(0, Number(item.quantityRemaining) || 0),
    unit: item.unit,
    sourcePlanId: (item.sourcePlanId || 'manual').slice(0, 128),
    purchasedDate: item.purchasedDate.slice(0, 20),
    estimatedShelfLifeDays: Math.max(1, Math.min(3650, Math.round(item.estimatedShelfLifeDays || 7))),
    storageType: item.storageType,
    expiryDate: item.expiryDate.slice(0, 20),
    updatedAt: serverTimestamp(),
  };
  if (item.sourcePlanName) {
    payload.sourcePlanName = item.sourcePlanName.slice(0, 120);
  }
  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePantryStockItem(uid: string, stockId: string): Promise<void> {
  const safeId = stockId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${uid}/pantryStock/${safeId}`;
  const ref = doc(db, 'users', uid, 'pantryStock', safeId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPantryStockDiff(
  uid: string,
  prevStock: PantryStockItem[],
  nextStock: PantryStockItem[],
): Promise<void> {
  const prevMap = new Map(prevStock.map((s) => [s.id, JSON.stringify(s)]));
  const nextIds = new Set(nextStock.map((s) => s.id));
  const ops: Array<Promise<void>> = [];

  for (const item of nextStock) {
    if (prevMap.get(item.id) !== JSON.stringify(item)) {
      ops.push(upsertPantryStockItem(uid, item));
    }
  }
  for (const old of prevStock) {
    if (!nextIds.has(old.id)) {
      ops.push(deletePantryStockItem(uid, old.id));
    }
  }
  if (ops.length > 0) {
    await Promise.all(ops);
  }
}

export async function loadUserWorkspace(uid: string): Promise<PersistedAppState | null> {
  const path = `users/${uid}/workspaces/main`;
  const ref = doc(db, 'users', uid, 'workspaces', 'main');
  try {
    const [snap, remotePantry] = await Promise.all([getDoc(ref), loadPantryStock(uid)]);
    if (!snap.exists()) return null;
    const data = snap.data();
    const compareMode =
      typeof data.compareMode === 'string' && VALID_COMPARE_MODES.has(data.compareMode)
        ? (data.compareMode as PriceCompareMode)
        : PriceCompareMode.CheapestSplit;

    return {
      plans: Array.isArray(data.plans) ? data.plans : [],
      boughtIngredientIds: Array.isArray(data.boughtIngredientIds)
        ? data.boughtIngredientIds.filter((x): x is string => typeof x === 'string')
        : [],
      alreadyHaveIds: Array.isArray(data.alreadyHaveIds)
        ? data.alreadyHaveIds.filter((x): x is string => typeof x === 'string')
        : [],
      pantryStock: remotePantry,
      pantryOverrides: sanitizePantryOverrides(
        data.pantryOverrides as Record<string, 'buy_fresh' | 'use_home'> | undefined,
      ),
      reminderStates:
        data.reminderStates && typeof data.reminderStates === 'object'
          ? (data.reminderStates as Record<string, boolean>)
          : {},
      compareMode,
      dailyCalorieGoal: clampCalorieGoal(Number(data.dailyCalorieGoal)),
      darkMode: Boolean(data.darkMode),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWorkspace(uid: string, state: PersistedAppState): Promise<void> {
  const path = `users/${uid}/workspaces/main`;
  const ref = doc(db, 'users', uid, 'workspaces', 'main');
  const compareMode = VALID_COMPARE_MODES.has(state.compareMode)
    ? state.compareMode
    : PriceCompareMode.CheapestSplit;

  const payload = {
    ownerId: uid,
    plans: stripUndefined(state.plans.slice(0, 25)),
    boughtIngredientIds: state.boughtIngredientIds.filter((x) => typeof x === 'string').slice(0, 200),
    alreadyHaveIds: state.alreadyHaveIds.filter((x) => typeof x === 'string').slice(0, 200),
    pantryOverrides: sanitizePantryOverrides(state.pantryOverrides),
    reminderStates: sanitizeReminderStates(state.reminderStates),
    compareMode,
    dailyCalorieGoal: clampCalorieGoal(state.dailyCalorieGoal),
    darkMode: Boolean(state.darkMode),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
