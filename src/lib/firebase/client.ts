import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const firebaseConfigInfo = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'minhld@hue.edu.vn';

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

export function getFirebaseUserEmail(user: typeof auth.currentUser = auth.currentUser): string {
  if (!user) return '';
  if (user.email) return user.email.trim().toLowerCase();
  const providerEmail = user.providerData?.find((p) => p?.email)?.email;
  return providerEmail ? providerEmail.trim().toLowerCase() : '';
}

export function isFirebaseReady(): boolean {
  return Boolean(firebaseConfig.projectId && firebaseConfig.firestoreDatabaseId);
}

export function isFirebaseAuthenticated(): boolean {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) return false;
  const isGoogle = user.providerData?.some((p) => p?.providerId === 'google.com');
  return Boolean(user.emailVerified || isGoogle || getFirebaseUserEmail(user));
}

export function sanitizeFirestoreId(rawId?: string | null): string {
  if (!rawId) {
    return crypto.randomUUID();
  }
  const cleaned = String(rawId)
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : crypto.randomUUID();
}

export function truncateStr(val: string | null | undefined, maxLen: number): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  if (!s) return null;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

export function truncateRequiredStr(val: string | null | undefined, maxLen: number, fallback: string): string {
  const s = String(val ?? '').trim();
  const effective = s.length > 0 ? s : fallback;
  return effective.length > maxLen ? effective.slice(0, maxLen) : effective;
}

export async function testConnection(): Promise<{ ok: boolean; message: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      ok: true,
      message: `Kết nối Firebase Firestore thành công (${firebaseConfig.projectId}).`,
    };
  } catch (error: any) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return {
        ok: false,
        message: 'Không thể kết nối Firebase Firestore (client is offline). Vui lòng kiểm tra cấu hình.',
      };
    }
    // Permission denied on /test/connection before sign-in still confirms live server reachability
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return {
        ok: true,
        message: `Firebase Firestore đang hoạt động (${firebaseConfig.projectId}). Đăng nhập Google để đọc/ghi dữ liệu.`,
      };
    }
    return { ok: false, message: msg };
  }
}

// Startup connectivity verification
void testConnection();
