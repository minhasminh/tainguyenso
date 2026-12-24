import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
  getCountFromServer,
  Timestamp,
} from 'firebase/firestore';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  isFirebaseAuthenticated,
  getFirebaseUserEmail,
  sanitizeFirestoreId,
  truncateStr,
  truncateRequiredStr,
  BOOTSTRAPPED_ADMIN_EMAIL,
} from './client';
import {
  Resource,
  ResourceFilterParams,
  Profile,
  Department,
  Subject,
  Grade,
  ResourceType,
  AcademicYear,
  ApprovalHistory,
  AppNotification,
  ActivityLog,
  SavedSearch,
  GoogleDriveConfig,
  UserRole,
  UserStatus,
} from '../../types';
import { getSupabaseClient } from '../supabase/client';
import { MockDatabaseStore } from '../supabase/mockStore';
import { MASTER_DEPARTMENTS, MASTER_SUBJECTS } from '../../constants/masterData';
import { getUserDepartmentIds } from '../../utils/formatters';

const EXCLUDED_LEGACY_EMAILS = new Set([
  'sunggv@gmail.com',
  'phonglinh1978@gmail.com',
  'topho.toan@thcs.edu.vn',
  'giaovien.toan@thcs.edu.vn',
  'giaovien.khoa@thcs.edu.vn',
  'totruong.van@thcs.edu.vn',
  'giaovien.van@thcs.edu.vn',
]);

const EXCLUDED_LEGACY_IDS = new Set([
  'a3333333-3333-3333-3333-333333333334',
  'a4444444-4444-4444-4444-444444444444',
  'a6666666-6666-6666-6666-666666666666',
  'a7777777-7777-7777-7777-777777777777',
  'a8888888-8888-8888-8888-888888888888',
]);

let hasPurgedRemovedAccountsFromFirestore = false;
let hasConsolidatedDuplicateProfilesInFirestore = false;

const CANONICAL_DUCMINH_ID = 'a5555555-5555-5555-5555-555555555555';
const CANONICAL_DUCMINH_EMAIL = 'ducminh1973@gmail.com';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidEmailDocId(email?: string | null): string | null {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 254 || !/^[^/\s]+@[^/\s]+$/.test(normalized)) {
    return null;
  }
  return normalized;
}

function isExcludedLegacyAccount(p: { id?: string | null; email?: string | null; status?: string | null; full_name?: string | null }): boolean {
  if (p.id && EXCLUDED_LEGACY_IDS.has(p.id)) return true;
  const email = (p.email || '').trim().toLowerCase();
  if (email && (EXCLUDED_LEGACY_EMAILS.has(email) || email.includes('deleted.local'))) {
    return true;
  }
  if ((p.status as string) === 'deleted') return true;
  if ((p.full_name || '').startsWith('[Đã xóa]')) return true;
  return false;
}

function enrichProfileMeta(profile: Profile): Profile {
  const deptIds = getUserDepartmentIds(profile);
  const primaryDeptId = profile.department_id || deptIds[0] || null;
  const deptObj =
    profile.department ||
    (primaryDeptId ? MASTER_DEPARTMENTS.find((d) => d.id === primaryDeptId) : undefined);
  const subjObj =
    profile.subject ||
    (profile.subject_id ? MASTER_SUBJECTS.find((s) => s.id === profile.subject_id) : undefined);

  return {
    ...profile,
    department_id: primaryDeptId,
    department_ids: deptIds,
    department: deptObj
      ? {
          id: deptObj.id,
          name: deptObj.name,
          description: deptObj.description ?? null,
          leader_id: deptObj.leader_id ?? null,
          created_at: deptObj.created_at || '',
          updated_at: deptObj.updated_at || '',
        }
      : undefined,
    subject: subjObj
      ? {
          id: subjObj.id,
          name: subjObj.name,
          code: subjObj.code ?? null,
          department_id: subjObj.department_id ?? null,
          created_at: subjObj.created_at || '',
        }
      : undefined,
  };
}

async function fetchAllLegacyAccounts(callerProfile: Profile | null): Promise<Profile[]> {
  // 1. Prioritize /api/users (live Supabase profiles + .user_departments.json multi-department mapping)
  try {
    const res = await fetch('/api/users');
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        return (json.data as Profile[])
          .filter((u) => !isExcludedLegacyAccount(u))
          .map((u) => enrichProfileMeta(u));
      }
    }
  } catch (err) {
    console.warn('[Firebase Sync] /api/users fetch fallback:', err);
  }

  // 2. Fallback to direct Supabase query
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.from('profiles').select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        return (data as Profile[])
          .filter((u) => !isExcludedLegacyAccount(u))
          .map((u) => enrichProfileMeta(u));
      }
    } catch (err) {
      console.warn('[Firebase Sync] Supabase profiles fallback:', err);
    }
  }

  // 3. Final fallback to MockDatabaseStore
  return MockDatabaseStore.getInstance()
    .getProfiles(callerProfile)
    .filter((u) => !isExcludedLegacyAccount(u))
    .map((u) => enrichProfileMeta(u));
}

let inFlightProfileSync: Promise<{ total: number; created: number; updated: number; skipped: boolean }> | null = null;

function toIsoString(val: any, fallback?: string): string {
  if (!val) return fallback || new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return fallback || new Date().toISOString();
}

function hydrateResourceDoc(raw: any): Resource {
  const createdAt = toIsoString(raw.created_at || raw.createdAt);
  const updatedAt = toIsoString(raw.updated_at || raw.updatedAt, createdAt);
  return {
    id: raw.id,
    public_token: raw.public_token || null,
    title: raw.title || '',
    description: raw.description ?? null,
    owner_id: raw.owner_id || raw.owner_uid || '',
    teacher_id: raw.teacher_id || raw.owner_id || raw.owner_uid || '',
    department_id: raw.department_id ?? null,
    subject_id: raw.subject_id ?? null,
    grade_id: raw.grade_id ?? null,
    class_name: raw.class_name ?? null,
    school_year: raw.school_year ?? null,
    academic_year_id: raw.academic_year_id ?? null,
    topic: raw.topic ?? null,
    resource_type: raw.resource_type || 'Học liệu số',
    resource_url: raw.resource_url || '',
    file_name: raw.file_name ?? null,
    file_extension: raw.file_extension ?? null,
    file_size: typeof raw.file_size === 'number' ? raw.file_size : null,
    status: raw.status || 'draft',
    created_at: createdAt,
    updated_at: updatedAt,
    submitted_at: raw.submitted_at ?? null,
    subject_leader_reviewed_at: raw.subject_leader_reviewed_at ?? null,
    subject_leader_reviewed_by: raw.subject_leader_reviewed_by ?? null,
    school_reviewed_at: raw.school_reviewed_at ?? null,
    school_reviewed_by: raw.school_reviewed_by ?? null,
    approved_at: raw.approved_at ?? null,
    approved_by: raw.approved_by ?? null,
    rejection_reason: raw.rejection_reason ?? null,
    archived_at: raw.archived_at ?? null,
    archived_by: raw.archived_by ?? null,
    source_type: raw.source_type || 'manual',
    google_form_submission_id: raw.google_form_submission_id ?? null,
    google_drive_file_id: raw.google_drive_file_id ?? null,
    synced_at: raw.synced_at ?? null,
    owner: {
      id: raw.owner_id || raw.owner_uid || '',
      full_name: raw.owner_name || 'Giáo viên',
      email: null,
      role: (raw.owner_role as UserRole) || 'TEACHER',
    },
    department: raw.department_id
      ? {
          id: raw.department_id,
          name: raw.department_name || 'Tổ chuyên môn',
          description: null,
          leader_id: null,
          created_at: createdAt,
          updated_at: updatedAt,
        }
      : null,
    subject: raw.subject_id
      ? {
          id: raw.subject_id,
          name: raw.subject_name || 'Môn học',
          code: raw.subject_code || null,
          created_at: createdAt,
        }
      : null,
    grade: raw.grade_id
      ? {
          id: raw.grade_id,
          name: raw.grade_name || '',
          created_at: createdAt,
        }
      : null,
    approver: raw.approved_by
      ? {
          id: raw.approved_by,
          full_name: raw.approver_name || 'Ban Giám hiệu',
        }
      : null,
  };
}

function buildResourceFirestorePayload(
  id: string,
  res: Partial<Resource>,
  ownerUid: string,
  nowIso: string,
  isCreate: boolean
): Record<string, any> {
  const cleanId = sanitizeFirestoreId(id);
  const validSourceTypes = ['manual', 'google_form', 'google_drive', 'api'];
  const srcType = res.source_type && validSourceTypes.includes(res.source_type) ? res.source_type : 'manual';

  const payload: Record<string, any> = {
    id: cleanId,
    public_token: truncateStr(res.public_token || 'pub_' + cleanId.slice(0, 8), 64),
    title: truncateRequiredStr(res.title, 500, 'Tài nguyên số'),
    description: truncateStr(res.description, 5000),
    owner_id: truncateRequiredStr(res.owner_id || ownerUid, 128, ownerUid),
    owner_uid: truncateRequiredStr(ownerUid, 128, ownerUid),
    owner_name: truncateStr(res.owner?.full_name || (res as any).owner_name, 150),
    owner_role: truncateStr(res.owner?.role || (res as any).owner_role || 'TEACHER', 50),
    teacher_id: truncateStr(res.teacher_id || res.owner_id || ownerUid, 128),
    department_id: truncateStr(res.department_id, 128),
    department_name: truncateStr(res.department?.name || (res as any).department_name, 150),
    subject_id: truncateStr(res.subject_id, 128),
    subject_name: truncateStr(res.subject?.name || (res as any).subject_name, 150),
    subject_code: truncateStr(res.subject?.code || (res as any).subject_code, 50),
    grade_id: truncateStr(res.grade_id, 128),
    grade_name: truncateStr(res.grade?.name || (res as any).grade_name, 100),
    class_name: truncateStr(res.class_name, 100),
    school_year: truncateStr(res.school_year || '2026–2027', 64),
    academic_year_id: truncateStr(res.academic_year_id, 128),
    topic: truncateStr(res.topic, 500),
    resource_type: truncateRequiredStr(res.resource_type, 150, 'Học liệu số'),
    resource_url: truncateRequiredStr(res.resource_url, 2000, 'https://drive.google.com'),
    file_name: truncateStr(res.file_name, 300),
    file_extension: truncateStr(res.file_extension, 32),
    file_size: typeof res.file_size === 'number' && Number.isFinite(res.file_size) ? res.file_size : null,
    status: res.status || 'draft',
    created_at: truncateStr(res.created_at || nowIso, 64),
    updated_at: truncateStr(res.updated_at || nowIso, 64),
    submitted_at: truncateStr(res.submitted_at, 64),
    subject_leader_reviewed_at: truncateStr(res.subject_leader_reviewed_at, 64),
    subject_leader_reviewed_by: truncateStr(res.subject_leader_reviewed_by, 128),
    school_reviewed_at: truncateStr(res.school_reviewed_at, 64),
    school_reviewed_by: truncateStr(res.school_reviewed_by, 128),
    approved_at: truncateStr(res.approved_at, 64),
    approved_by: truncateStr(res.approved_by, 128),
    approver_name: truncateStr(res.approver?.full_name || (res as any).approver_name, 150),
    rejection_reason: truncateStr(res.rejection_reason, 2000),
    archived_at: truncateStr(res.archived_at, 64),
    archived_by: truncateStr(res.archived_by, 128),
    source_type: srcType,
    google_form_submission_id: truncateStr(res.google_form_submission_id, 256),
    google_drive_file_id: truncateStr(res.google_drive_file_id, 256),
    synced_at: truncateStr(res.synced_at, 64),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export interface MigrationProgress {
  stage: string;
  completed: number;
  total: number;
}

export interface MigrationSummary {
  departments: number;
  subjects: number;
  grades: number;
  resourceTypes: number;
  academicYears: number;
  profiles: number;
  resources: number;
  syncedAt: string;
}

export interface FirestoreCollectionCounts {
  resources: number;
  departments: number;
  subjects: number;
  grades: number;
  resourceTypes: number;
  academicYears: number;
  profiles: number;
  approvalHistory: number;
  lastMigratedAt: string | null;
}

export const firestoreService = {
  // =========================================================================
  // AUTH PROFILE BOOTSTRAP & PROFILES (SPLIT PUBLIC / PRIVATE)
  // =========================================================================
  async ensureFirebaseUserProfile(
    fallbackProfile?: Profile | null,
    options?: { verifiedSchoolDbMissing?: boolean }
  ): Promise<Profile | null> {
    const currentUser = auth.currentUser;
    if (!currentUser || !isFirebaseAuthenticated()) return null;

    const uid = sanitizeFirestoreId(currentUser.uid);
    const email = getFirebaseUserEmail(currentUser);
    if (!email || isExcludedLegacyAccount({ email })) {
      return null;
    }

    const isBootstrappedAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL;

    // If the authoritative school database (Supabase) explicitly confirmed this email
    // does NOT exist as an admin-created account, reject immediately (ignore any stale Firestore docs).
    if (options?.verifiedSchoolDbMissing && !isBootstrappedAdmin) {
      return null;
    }

    const validFallback =
      fallbackProfile &&
      !isExcludedLegacyAccount(fallbackProfile) &&
      (!fallbackProfile.email || fallbackProfile.email.trim().toLowerCase() === email)
        ? fallbackProfile
        : null;

    const nowIso = new Date().toISOString();

    try {
      // 1. Check admin-issued role_grants/{email} directly from server to prevent stale offline cache bypasses
      const emailKey = isValidEmailDocId(email);
      let roleGrant: any = null;
      if (emailKey) {
        const grantRef = doc(db, 'role_grants', emailKey);
        try {
          const grantSnap = await getDocFromServer(grantRef);
          if (grantSnap.exists()) {
            roleGrant = grantSnap.data();
          }
        } catch (err: any) {
          const msg = String(err?.message || '').toLowerCase();
          if (err?.code === 'unavailable' || msg.includes('offline')) {
            try {
              const cachedSnap = await getDoc(grantRef);
              if (cachedSnap.exists()) {
                roleGrant = cachedSnap.data();
              }
            } catch {
              // Non-fatal
            }
          }
        }
      }

      // Strictly reject Google accounts that were NOT pre-created by an Admin
      const isAdminAuthorized = isBootstrappedAdmin || Boolean(roleGrant) || Boolean(validFallback);
      if (!isAdminAuthorized) {
        return null;
      }

      // Immediately reflect locked/inactive status without creating or mutating Firestore documents
      const preResolvedStatus: UserStatus = isBootstrappedAdmin
        ? 'active'
        : (roleGrant?.status as UserStatus) || (validFallback?.status as UserStatus) || 'active';

      if (preResolvedStatus === 'locked' || preResolvedStatus === 'inactive') {
        return enrichProfileMeta({
          id: roleGrant?.profile_id || validFallback?.id || uid,
          full_name:
            roleGrant?.full_name || validFallback?.full_name || currentUser.displayName || email,
          email,
          avatar_url: validFallback?.avatar_url || currentUser.photoURL || null,
          department_id: roleGrant?.department_id || validFallback?.department_id || null,
          department_ids:
            Array.isArray(roleGrant?.department_ids) && roleGrant.department_ids.length > 0
              ? roleGrant.department_ids
              : validFallback?.department_ids || [],
          subject_id: roleGrant?.subject_id || validFallback?.subject_id || null,
          role: (roleGrant?.role as UserRole) || validFallback?.role || 'TEACHER',
          status: preResolvedStatus,
          created_at: validFallback?.created_at || nowIso,
          updated_at: validFallback?.updated_at || nowIso,
        });
      }

      // If account was created by Admin in school DB (Supabase) but hasn't been synced to Firestore role_grants yet,
      // allow sign-in using the verified school profile without failing on Firestore rules.
      if (!isBootstrappedAdmin && !roleGrant && validFallback) {
        return enrichProfileMeta({
          ...validFallback,
          email,
          avatar_url: validFallback.avatar_url || currentUser.photoURL || null,
        });
      }

      // 2. Ensure /admins/{uid} for bootstrapped admin
      if (isBootstrappedAdmin) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email,
            role: 'ADMIN',
            createdAt: serverTimestamp(),
          });
        }
      }

      // 3. If a pre-authorized role_grant already points to an existing canonical profile doc,
      //    reuse it directly instead of creating a duplicate profiles_public/{firebaseUid} document.
      const canonicalProfileId =
        roleGrant?.profile_id && roleGrant.profile_id !== uid
          ? sanitizeFirestoreId(roleGrant.profile_id)
          : null;

      let canonicalPubData: any = null;
      if (canonicalProfileId) {
        try {
          const canonicalSnap = await getDoc(doc(db, 'profiles_public', canonicalProfileId));
          if (canonicalSnap.exists()) {
            canonicalPubData = canonicalSnap.data();
          }
        } catch {
          // Fallback to uid doc below
        }
      }

      const pubRef = doc(db, 'profiles_public', uid);
      const privRef = doc(db, 'profiles_private', uid);
      const [pubSnap, privSnap] = await Promise.all([getDoc(pubRef), getDoc(privRef)]);

      let pubData: any = canonicalPubData || (pubSnap.exists() ? pubSnap.data() : null);

      // If both a canonical UUID profile and a redundant Firebase Auth UID profile exist for the same email,
      // clean up stale admin doc for ducminh1973@gmail.com and avoid creating a duplicate doc.
      if (canonicalPubData) {
        if (email === CANONICAL_DUCMINH_EMAIL) {
          await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
          if (canonicalPubData.role !== 'TEACHER') {
            await updateDoc(doc(db, 'profiles_public', canonicalProfileId!), {
              role: 'TEACHER',
              updated_at: nowIso,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            canonicalPubData = { ...canonicalPubData, role: 'TEACHER' };
            pubData = canonicalPubData;
          }
          if (emailKey && roleGrant && roleGrant.role !== 'TEACHER') {
            await updateDoc(doc(db, 'role_grants', emailKey), {
              role: 'TEACHER',
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            roleGrant = { ...roleGrant, role: 'TEACHER' };
          }
        }
        // If current user is admin and a duplicate uid mirror doc exists, remove the redundant mirror doc
        if (isBootstrappedAdmin && pubSnap.exists()) {
          await deleteDoc(pubRef).catch(() => {});
          await deleteDoc(privRef).catch(() => {});
        }
      } else if (!pubData) {
        const displayName = truncateRequiredStr(
          roleGrant?.full_name || validFallback?.full_name || currentUser.displayName || email.split('@')[0],
          150,
          'Cán bộ Giáo viên'
        );
        const assignedRole: UserRole = isBootstrappedAdmin
          ? 'ADMIN'
          : (roleGrant?.role as UserRole) || 'TEACHER';
        const assignedStatus: UserStatus = isBootstrappedAdmin
          ? 'active'
          : (roleGrant?.status as UserStatus) || 'active';
        const deptIds: string[] = Array.isArray(roleGrant?.department_ids) && roleGrant.department_ids.length > 0
          ? roleGrant.department_ids.slice(0, 10)
          : (validFallback?.department_ids || []).slice(0, 10);
        const deptId = truncateStr(roleGrant?.department_id || validFallback?.department_id || deptIds[0] || null, 128);
        const subjectId = truncateStr(roleGrant?.subject_id || validFallback?.subject_id || null, 128);

        const newPub = {
          id: uid,
          uid,
          full_name: displayName,
          avatar_url: truncateStr(currentUser.photoURL || validFallback?.avatar_url, 1000),
          department_id: deptId,
          department_ids: deptIds,
          subject_id: subjectId,
          role: assignedRole,
          status: assignedStatus,
          created_at: nowIso,
          updated_at: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(pubRef, newPub);
        pubData = newPub;
      } else if (isBootstrappedAdmin && pubData.role !== 'ADMIN') {
        await updateDoc(pubRef, {
          role: 'ADMIN',
          status: 'active',
          updated_at: nowIso,
          updatedAt: serverTimestamp(),
        });
        pubData = { ...pubData, role: 'ADMIN', status: 'active' };
      } else if (
        !isBootstrappedAdmin &&
        (
          email === CANONICAL_DUCMINH_EMAIL ||
          (pubData.role === 'ADMIN' && roleGrant?.role !== 'ADMIN' && validFallback?.role === 'TEACHER')
        )
      ) {
        // Demote obsolete bootstrap admin records for ducminh1973@gmail.com to TEACHER
        try {
          await deleteDoc(doc(db, 'admins', uid));
        } catch {
          // ignore if no stale admin doc
        }
        if (pubData.role !== 'TEACHER') {
          await updateDoc(pubRef, {
            role: 'TEACHER',
            updated_at: nowIso,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          pubData = { ...pubData, role: 'TEACHER' };
        }
        if (roleGrant?.profile_id && roleGrant.profile_id !== uid && roleGrant.role !== 'TEACHER') {
          await updateDoc(doc(db, 'profiles_public', sanitizeFirestoreId(roleGrant.profile_id)), {
            role: 'TEACHER',
            updated_at: nowIso,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        if (emailKey && roleGrant && roleGrant.role !== 'TEACHER') {
          await updateDoc(doc(db, 'role_grants', emailKey), {
            role: 'TEACHER',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          roleGrant = { ...roleGrant, role: 'TEACHER' };
        }
      }

      // 4. Ensure profiles_private/{uid} only if no canonical UUID profile is already serving this account
      if (!canonicalPubData && !privSnap.exists() && email) {
        await setDoc(privRef, {
          id: uid,
          uid,
          email: truncateRequiredStr(email, 254, 'user@school.edu.vn'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const effectiveRole: UserRole = isBootstrappedAdmin
        ? 'ADMIN'
        : email === CANONICAL_DUCMINH_EMAIL
        ? 'TEACHER'
        : (roleGrant?.role as UserRole) || (pubData.role as UserRole) || 'TEACHER';
      const effectiveStatus: UserStatus = isBootstrappedAdmin
        ? 'active'
        : (roleGrant?.status as UserStatus) || (pubData.status as UserStatus) || 'active';
      const effectiveDeptIds: string[] =
        Array.isArray(roleGrant?.department_ids) && roleGrant.department_ids.length > 0
          ? roleGrant.department_ids
          : Array.isArray(pubData.department_ids) && pubData.department_ids.length > 0
          ? pubData.department_ids
          : validFallback?.department_ids || [];

      const hydrated: Profile = enrichProfileMeta({
        id: canonicalProfileId || roleGrant?.profile_id || pubData.id || uid,
        full_name:
          email === CANONICAL_DUCMINH_EMAIL
            ? 'Lê Đức Minh'
            : roleGrant?.full_name || pubData.full_name || currentUser.displayName || email,
        email,
        avatar_url: pubData.avatar_url || currentUser.photoURL || null,
        department_id: roleGrant?.department_id || pubData.department_id || effectiveDeptIds[0] || null,
        department_ids: effectiveDeptIds,
        subject_id: roleGrant?.subject_id || pubData.subject_id || null,
        role: effectiveRole,
        status: effectiveStatus,
        created_at: toIsoString(pubData.created_at || pubData.createdAt, nowIso),
        updated_at: toIsoString(pubData.updated_at || pubData.updatedAt, nowIso),
      });

      return hydrated;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles_public/${uid}`);
    }
  },

  async getProfiles(callerProfile: Profile | null): Promise<Profile[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    const isAdmin =
      callerProfile?.role === 'ADMIN' ||
      getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL;

    try {
      const pubQuery = isAdmin
        ? query(collection(db, 'profiles_public'), limit(500))
        : query(collection(db, 'profiles_public'), where('status', '==', 'active'), limit(500));

      const pubSnap = await getDocs(pubQuery);
      if (pubSnap.empty) return null;

      // Admin can also merge private emails
      const emailMap = new Map<string, string>();
      if (isAdmin) {
        try {
          const privSnap = await getDocs(query(collection(db, 'profiles_private'), limit(500)));
          privSnap.forEach((d) => {
            const data = d.data();
            if (data.email) emailMap.set(d.id, String(data.email).trim().toLowerCase());
          });
        } catch {
          // Non-fatal if private docs not readable
        }
      }

      const allMappedProfiles: Profile[] = pubSnap.docs.map((d) => {
        const data = d.data();
        const email =
          emailMap.get(d.id) ||
          (d.id === auth.currentUser?.uid ? getFirebaseUserEmail() || null : null);
        return enrichProfileMeta({
          id: data.id || d.id,
          full_name: data.full_name || 'Giáo viên',
          email,
          avatar_url: data.avatar_url || null,
          department_id: data.department_id || null,
          department_ids: Array.isArray(data.department_ids) ? data.department_ids : [],
          subject_id: data.subject_id || null,
          role: (data.role as UserRole) || 'TEACHER',
          status: (data.status as UserStatus) || 'active',
          created_at: toIsoString(data.created_at || data.createdAt),
          updated_at: toIsoString(data.updated_at || data.updatedAt),
        });
      });

      // Permanently delete any excluded accounts still lingering in Firestore (runs once per admin session)
      if (isAdmin && !hasPurgedRemovedAccountsFromFirestore) {
        hasPurgedRemovedAccountsFromFirestore = true;
        const toDeleteIds = new Set<string>(EXCLUDED_LEGACY_IDS);
        allMappedProfiles.forEach((p) => {
          if (isExcludedLegacyAccount(p)) toDeleteIds.add(p.id);
        });
        const deleteOps: Promise<any>[] = [];
        toDeleteIds.forEach((docId) => {
          deleteOps.push(deleteDoc(doc(db, 'profiles_public', docId)).catch(() => {}));
          deleteOps.push(deleteDoc(doc(db, 'profiles_private', docId)).catch(() => {}));
        });
        EXCLUDED_LEGACY_EMAILS.forEach((em) => {
          deleteOps.push(deleteDoc(doc(db, 'role_grants', em)).catch(() => {}));
        });
        void Promise.allSettled(deleteOps);
      }

      const rawProfiles: Profile[] = allMappedProfiles.filter((p) => !isExcludedLegacyAccount(p));

      // Deduplicate by email when both a Firebase Auth UID bootstrap doc and a canonical legacy UUID doc exist
      const byEmail = new Map<string, Profile>();
      const noEmailList: Profile[] = [];
      const duplicateDocsToClean: Array<{ dupId: string; canonicalId: string; canonicalName: string; emailKey: string }> = [];

      for (const p of rawProfiles) {
        const emailKey = (p.email || '').trim().toLowerCase();
        if (!emailKey) {
          noEmailList.push(p);
          continue;
        }
        const existing = byEmail.get(emailKey);
        if (!existing) {
          byEmail.set(emailKey, p);
        } else {
          // Prefer canonical UUID profile record (especially a5555555-... for ducminh1973@gmail.com)
          const pIsCanonicalDucMinh = emailKey === CANONICAL_DUCMINH_EMAIL && p.id === CANONICAL_DUCMINH_ID;
          const existingIsCanonicalDucMinh = emailKey === CANONICAL_DUCMINH_EMAIL && existing.id === CANONICAL_DUCMINH_ID;
          const pIsUuid = UUID_REGEX.test(p.id);
          const existingIsUuid = UUID_REGEX.test(existing.id);

          let primary = existing;
          let secondary = p;
          if (pIsCanonicalDucMinh && !existingIsCanonicalDucMinh) {
            primary = p;
            secondary = existing;
          } else if (!existingIsCanonicalDucMinh && pIsUuid && !existingIsUuid) {
            primary = p;
            secondary = existing;
          }

          if (secondary.id !== primary.id) {
            duplicateDocsToClean.push({
              dupId: secondary.id,
              canonicalId: primary.id,
              canonicalName: emailKey === CANONICAL_DUCMINH_EMAIL ? 'Lê Đức Minh' : primary.full_name,
              emailKey,
            });
          }

          const mergedRole: UserRole =
            emailKey === BOOTSTRAPPED_ADMIN_EMAIL
              ? 'ADMIN'
              : emailKey === CANONICAL_DUCMINH_EMAIL
              ? 'TEACHER'
              : primary.role;
          const mergedName = emailKey === CANONICAL_DUCMINH_EMAIL ? 'Lê Đức Minh' : primary.full_name;
          byEmail.set(
            emailKey,
            enrichProfileMeta({
              ...primary,
              full_name: mergedName,
              role: mergedRole,
              avatar_url: primary.avatar_url || secondary.avatar_url,
              department_id: primary.department_id || secondary.department_id,
              department_ids:
                primary.department_ids && primary.department_ids.length > 0
                  ? primary.department_ids
                  : secondary.department_ids || [],
              subject_id: primary.subject_id || secondary.subject_id,
            })
          );
        }
      }

      // Also deduplicate non-UUID docs in noEmailList (important when non-admin users read profiles_public without emailMap)
      const dedupedNoEmail: Profile[] = [];
      const canonicalByNameAndRole = new Map<string, Profile>();
      [...byEmail.values(), ...noEmailList].forEach((p) => {
        if (UUID_REGEX.test(p.id)) {
          const normKey = `${(p.full_name || '').trim().toLowerCase()}|${p.role}|${p.department_id || ''}`;
          canonicalByNameAndRole.set(normKey, p);
          if (p.id === CANONICAL_DUCMINH_ID) {
            canonicalByNameAndRole.set('lê đức minh|TEACHER', p);
            canonicalByNameAndRole.set('vũ đức minh (giáo viên tin học)|TEACHER', p);
          }
        }
      });

      for (const p of noEmailList) {
        if (!UUID_REGEX.test(p.id)) {
          const normName = (p.full_name || '').trim().toLowerCase();
          const normKey = `${normName}|${p.role}|${p.department_id || ''}`;
          const ducMinhMatch =
            (normName === 'lê đức minh' || normName.includes('đức minh')) &&
            p.role === 'TEACHER' &&
            canonicalByNameAndRole.get('lê đức minh|TEACHER');
          const matchedCanonical = ducMinhMatch || canonicalByNameAndRole.get(normKey);
          if (matchedCanonical && matchedCanonical.id !== p.id) {
            duplicateDocsToClean.push({
              dupId: p.id,
              canonicalId: matchedCanonical.id,
              canonicalName: matchedCanonical.id === CANONICAL_DUCMINH_ID ? 'Lê Đức Minh' : matchedCanonical.full_name,
              emailKey: (matchedCanonical.email || '').trim().toLowerCase(),
            });
            continue;
          }
        }
        dedupedNoEmail.push(p);
      }

      // Physically consolidate & remove duplicate Firestore docs once per admin session
      if (isAdmin && !hasConsolidatedDuplicateProfilesInFirestore && duplicateDocsToClean.length > 0) {
        hasConsolidatedDuplicateProfilesInFirestore = true;
        const nowIso = new Date().toISOString();
        void (async () => {
          for (const dup of duplicateDocsToClean) {
            try {
              // Repoint any resources referencing the duplicate owner_id / teacher_id to the canonical profile ID
              const dupResSnap = await getDocs(
                query(collection(db, 'resources'), where('owner_id', '==', dup.dupId), limit(500))
              );
              for (const rDoc of dupResSnap.docs) {
                await updateDoc(rDoc.ref, {
                  owner_id: dup.canonicalId,
                  teacher_id: dup.canonicalId,
                  owner_name: truncateStr(dup.canonicalName, 150),
                  updated_at: nowIso,
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              }

              // Ensure canonical Lê Đức Minh (ducminh1973@gmail.com) profile metadata is unified
              if (dup.canonicalId === CANONICAL_DUCMINH_ID) {
                await updateDoc(doc(db, 'profiles_public', CANONICAL_DUCMINH_ID), {
                  full_name: 'Lê Đức Minh',
                  role: 'TEACHER',
                  status: 'active',
                  department_id: 'd1111111-1111-1111-1111-111111111111',
                  department_ids: ['d1111111-1111-1111-1111-111111111111'],
                  subject_id: 'c2222222-2222-2222-2222-222222222222',
                  updated_at: nowIso,
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
                await updateDoc(doc(db, 'role_grants', CANONICAL_DUCMINH_EMAIL), {
                  profile_id: CANONICAL_DUCMINH_ID,
                  full_name: 'Lê Đức Minh',
                  role: 'TEACHER',
                  status: 'active',
                  department_id: 'd1111111-1111-1111-1111-111111111111',
                  department_ids: ['d1111111-1111-1111-1111-111111111111'],
                  subject_id: 'c2222222-2222-2222-2222-222222222222',
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              }

              // Delete the redundant duplicate profile docs
              await Promise.allSettled([
                deleteDoc(doc(db, 'profiles_public', dup.dupId)),
                deleteDoc(doc(db, 'profiles_private', dup.dupId)),
                dup.emailKey === CANONICAL_DUCMINH_EMAIL
                  ? deleteDoc(doc(db, 'admins', dup.dupId))
                  : Promise.resolve(),
              ]);
            } catch (err) {
              console.warn('[Firebase] Duplicate profile consolidation warning:', err);
            }
          }
        })();
      }

      const result = [...byEmail.values(), ...dedupedNoEmail].sort((a, b) =>
        (b.created_at || '').localeCompare(a.created_at || '')
      );
      return result;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'profiles_public');
    }
  },

  async upsertProfile(profile: Partial<Profile> & { id: string }): Promise<Profile> {
    if (!isFirebaseAuthenticated()) {
      throw new Error('Cần đăng nhập Google để lưu hồ sơ lên hệ thống.');
    }
    const cleanId = sanitizeFirestoreId(profile.id);
    const nowIso = new Date().toISOString();
    const pubRef = doc(db, 'profiles_public', cleanId);
    const privRef = doc(db, 'profiles_private', cleanId);

    try {
      const existingPub = await getDoc(pubRef);
      const deptIds = Array.isArray(profile.department_ids)
        ? profile.department_ids.filter(Boolean).slice(0, 10)
        : profile.department_id
        ? [profile.department_id]
        : [];

      if (existingPub.exists()) {
        const updates: Record<string, any> = {
          updated_at: nowIso,
          updatedAt: serverTimestamp(),
        };
        if (profile.full_name !== undefined) updates.full_name = truncateRequiredStr(profile.full_name, 150, 'Giáo viên');
        if (profile.avatar_url !== undefined) updates.avatar_url = truncateStr(profile.avatar_url, 1000);
        if (profile.department_id !== undefined) updates.department_id = truncateStr(profile.department_id, 128);
        if (profile.department_ids !== undefined) updates.department_ids = deptIds;
        if (profile.subject_id !== undefined) updates.subject_id = truncateStr(profile.subject_id, 128);
        if (profile.role !== undefined) updates.role = profile.role;
        if (profile.status !== undefined) updates.status = profile.status;
        await updateDoc(pubRef, updates);
      } else {
        await setDoc(pubRef, {
          id: cleanId,
          uid: cleanId,
          full_name: truncateRequiredStr(profile.full_name, 150, 'Giáo viên'),
          avatar_url: truncateStr(profile.avatar_url, 1000),
          department_id: truncateStr(profile.department_id, 128),
          department_ids: deptIds,
          subject_id: truncateStr(profile.subject_id, 128),
          role: profile.role || 'TEACHER',
          status: profile.status || 'active',
          created_at: profile.created_at || nowIso,
          updated_at: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const fresh = await getDoc(pubRef);
      const data = fresh.data() || {};

      let resolvedEmail = profile.email ? profile.email.trim().toLowerCase() : null;
      const existingPriv = await getDoc(privRef);
      if (resolvedEmail) {
        const cleanEmail = truncateRequiredStr(resolvedEmail, 254, 'user@school.edu.vn');
        if (existingPriv.exists()) {
          await updateDoc(privRef, {
            email: cleanEmail,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(privRef, {
            id: cleanId,
            uid: cleanId,
            email: cleanEmail,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else if (existingPriv.exists()) {
        resolvedEmail = String(existingPriv.data()?.email || '').trim().toLowerCase() || null;
      }

      // Keep admin-managed role_grants/{email} synchronized for Google Sign-In
      const emailKey = isValidEmailDocId(resolvedEmail);
      if (emailKey) {
        try {
          const grantDeptIds = Array.isArray(data.department_ids) ? data.department_ids.slice(0, 10) : deptIds;
          const grantPayload = {
            email: emailKey,
            profile_id: cleanId,
            full_name: truncateRequiredStr(data.full_name || profile.full_name, 150, 'Giáo viên'),
            role: (data.role as UserRole) || profile.role || 'TEACHER',
            status: (data.status as UserStatus) || profile.status || 'active',
            department_id: truncateStr(data.department_id || grantDeptIds[0] || null, 128),
            department_ids: grantDeptIds,
            subject_id: truncateStr(data.subject_id || null, 128),
            updatedAt: serverTimestamp(),
          };
          const grantRef = doc(db, 'role_grants', emailKey);
          const grantSnap = await getDoc(grantRef);
          if (grantSnap.exists()) {
            await updateDoc(grantRef, grantPayload);
          } else {
            await setDoc(grantRef, grantPayload);
          }
        } catch {
          // Non-fatal for non-admin self-profile edits
        }
      }

      return enrichProfileMeta({
        id: cleanId,
        full_name: data.full_name || profile.full_name || 'Giáo viên',
        email: resolvedEmail,
        avatar_url: data.avatar_url || null,
        department_id: data.department_id || null,
        department_ids: Array.isArray(data.department_ids) ? data.department_ids : deptIds,
        subject_id: data.subject_id || null,
        role: (data.role as UserRole) || 'TEACHER',
        status: (data.status as UserStatus) || 'active',
        created_at: toIsoString(data.created_at || data.createdAt, nowIso),
        updated_at: toIsoString(data.updated_at || data.updatedAt, nowIso),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles_public/${cleanId}`);
    }
  },

  async deleteProfile(profileId: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(profileId);
    try {
      let emailKey: string | null = null;
      try {
        const privSnap = await getDoc(doc(db, 'profiles_private', cleanId));
        if (privSnap.exists()) {
          emailKey = isValidEmailDocId(privSnap.data()?.email);
        }
      } catch {
        // ignore
      }
      const ops: Promise<any>[] = [
        deleteDoc(doc(db, 'profiles_public', cleanId)),
        deleteDoc(doc(db, 'profiles_private', cleanId)),
      ];
      if (emailKey) {
        ops.push(deleteDoc(doc(db, 'role_grants', emailKey)));
      }
      await Promise.allSettled(ops);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `profiles_public/${cleanId}`);
    }
  },

  /**
   * Automatically or manually transfers all previously created school accounts
   * (teachers, staff, subject leaders, vice principals, principal, admins)
   * from /api/users (Supabase + multi-department mappings) into Firebase Firestore
   * while preserving every account, role, status, and department/subject assignment.
   */
  async syncLegacyProfilesToFirebase(
    callerProfile: Profile | null,
    options: { force?: boolean } = {}
  ): Promise<{ total: number; created: number; updated: number; skipped: boolean }> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) {
      return { total: 0, created: 0, updated: 0, skipped: true };
    }

    const isAdmin =
      callerProfile?.role === 'ADMIN' ||
      getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL;
    if (!isAdmin) {
      return { total: 0, created: 0, updated: 0, skipped: true };
    }

    if (inFlightProfileSync && !options.force) {
      return inFlightProfileSync;
    }

    const runSync = async () => {
      const legacyProfiles = await fetchAllLegacyAccounts(callerProfile);
      if (legacyProfiles.length === 0) {
        return { total: 0, created: 0, updated: 0, skipped: true };
      }

      // Check persisted sentinel flag unless forced
      if (!options.force) {
        try {
          const syncFlag = await this.getSystemSetting('profiles_sync_status');
          if (
            syncFlag &&
            syncFlag.version >= 3 &&
            typeof syncFlag.syncedCount === 'number' &&
            syncFlag.syncedCount >= legacyProfiles.length
          ) {
            return { total: legacyProfiles.length, created: 0, updated: 0, skipped: true };
          }
        } catch {
          // Proceed with sync
        }
      }

      const [pubSnap, privSnap, grantSnap] = await Promise.all([
        getDocs(query(collection(db, 'profiles_public'), limit(500))),
        getDocs(query(collection(db, 'profiles_private'), limit(500))),
        getDocs(query(collection(db, 'role_grants'), limit(500))).catch(() => null),
      ]);

      const existingPubIds = new Set(pubSnap.docs.map((d) => d.id));
      const existingPrivIds = new Set(privSnap.docs.map((d) => d.id));
      const existingGrantIds = new Set(grantSnap ? grantSnap.docs.map((d) => d.id) : []);

      // Find any non-UUID Firebase Auth UID mirror docs for ducminh1973@gmail.com and merge them into canonical UUID
      const staleDucMinhUids = new Set<string>();
      privSnap.forEach((d) => {
        const em = String(d.data()?.email || '').trim().toLowerCase();
        if (em === CANONICAL_DUCMINH_EMAIL && d.id !== CANONICAL_DUCMINH_ID) {
          staleDucMinhUids.add(d.id);
        }
      });
      pubSnap.forEach((d) => {
        if (d.id === CANONICAL_DUCMINH_ID || UUID_REGEX.test(d.id)) return;
        const nameLower = String(d.data()?.full_name || '').trim().toLowerCase();
        if (
          (nameLower === 'lê đức minh' || nameLower.includes('đức minh')) &&
          d.data()?.role === 'TEACHER'
        ) {
          staleDucMinhUids.add(d.id);
        }
      });

      const nowIso = new Date().toISOString();
      const ops: Array<{
        isUpdate: boolean;
        ref: ReturnType<typeof doc>;
        data: Record<string, any>;
      }> = [];

      let created = 0;
      let updated = 0;

      for (const staleUid of staleDucMinhUids) {
        try {
          const dupResSnap = await getDocs(
            query(collection(db, 'resources'), where('owner_id', '==', staleUid), limit(500))
          );
          for (const rDoc of dupResSnap.docs) {
            await updateDoc(rDoc.ref, {
              owner_id: CANONICAL_DUCMINH_ID,
              teacher_id: CANONICAL_DUCMINH_ID,
              owner_name: 'Lê Đức Minh',
              updated_at: nowIso,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } catch {
          // Non-fatal
        }
        await Promise.allSettled([
          deleteDoc(doc(db, 'profiles_public', staleUid)),
          deleteDoc(doc(db, 'profiles_private', staleUid)),
          deleteDoc(doc(db, 'admins', staleUid)),
        ]);
      }

      for (const p of legacyProfiles) {
        const cleanId = sanitizeFirestoreId(p.id);
        const deptIds = getUserDepartmentIds(p).slice(0, 10);
        const primaryDeptId = p.department_id || deptIds[0] || null;
        const emailKey = isValidEmailDocId(p.email);
        // Preserve minhld@hue.edu.vn as default ADMIN and ducminh1973@gmail.com as TEACHER
        const effectiveRole: UserRole =
          emailKey === BOOTSTRAPPED_ADMIN_EMAIL
            ? 'ADMIN'
            : emailKey === 'ducminh1973@gmail.com'
            ? 'TEACHER'
            : p.role || 'TEACHER';

        const pubExists = existingPubIds.has(cleanId);
        const shouldForceRoleUpdate =
          options.force || emailKey === BOOTSTRAPPED_ADMIN_EMAIL || emailKey === 'ducminh1973@gmail.com';
        if (!pubExists) {
          created++;
          ops.push({
            isUpdate: false,
            ref: doc(db, 'profiles_public', cleanId),
            data: {
              id: cleanId,
              uid: cleanId,
              full_name: truncateRequiredStr(p.full_name, 150, 'Giáo viên'),
              avatar_url: truncateStr(p.avatar_url, 1000),
              department_id: truncateStr(primaryDeptId, 128),
              department_ids: deptIds,
              subject_id: truncateStr(p.subject_id, 128),
              role: effectiveRole,
              status: p.status || 'active',
              created_at: truncateStr(p.created_at || nowIso, 64),
              updated_at: truncateStr(p.updated_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          });
        } else if (shouldForceRoleUpdate) {
          updated++;
          ops.push({
            isUpdate: true,
            ref: doc(db, 'profiles_public', cleanId),
            data: {
              full_name: truncateRequiredStr(p.full_name, 150, 'Giáo viên'),
              avatar_url: truncateStr(p.avatar_url, 1000),
              department_id: truncateStr(primaryDeptId, 128),
              department_ids: deptIds,
              subject_id: truncateStr(p.subject_id, 128),
              role: effectiveRole,
              status: p.status || 'active',
              updated_at: nowIso,
              updatedAt: serverTimestamp(),
            },
          });
        }

        if (emailKey) {
          const privExists = existingPrivIds.has(cleanId);
          if (!privExists) {
            ops.push({
              isUpdate: false,
              ref: doc(db, 'profiles_private', cleanId),
              data: {
                id: cleanId,
                uid: cleanId,
                email: emailKey,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
            });
          } else if (options.force) {
            ops.push({
              isUpdate: true,
              ref: doc(db, 'profiles_private', cleanId),
              data: {
                email: emailKey,
                updatedAt: serverTimestamp(),
              },
            });
          }

          const grantExists = existingGrantIds.has(emailKey);
          if (!grantExists || shouldForceRoleUpdate) {
            ops.push({
              isUpdate: grantExists,
              ref: doc(db, 'role_grants', emailKey),
              data: {
                email: emailKey,
                profile_id: cleanId,
                full_name: truncateRequiredStr(p.full_name, 150, 'Giáo viên'),
                role: effectiveRole,
                status: p.status || 'active',
                department_id: truncateStr(primaryDeptId, 128),
                department_ids: deptIds,
                subject_id: truncateStr(p.subject_id, 128),
                updatedAt: serverTimestamp(),
              },
            });
          }
        }
      }

      const CHUNK = 200;
      for (let i = 0; i < ops.length; i += CHUNK) {
        const batch = writeBatch(db);
        ops.slice(i, i + CHUNK).forEach((op) => {
          if (op.isUpdate) {
            batch.update(op.ref, op.data);
          } else {
            batch.set(op.ref, op.data);
          }
        });
        await batch.commit();
      }

      // Prune orphan Firestore role_grants & self-registered non-admin profiles not present in live school DB
      const allowedEmails = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL]);
      const allowedProfileIds = new Set<string>();
      for (const p of legacyProfiles) {
        if (p.id) allowedProfileIds.add(sanitizeFirestoreId(p.id));
        const em = isValidEmailDocId(p.email);
        if (em) allowedEmails.add(em);
      }

      const orphanDeletes: Array<Promise<any>> = [];
      if (grantSnap) {
        grantSnap.forEach((d) => {
          const emailId = d.id.trim().toLowerCase();
          if (!allowedEmails.has(emailId)) {
            orphanDeletes.push(deleteDoc(doc(db, 'role_grants', d.id)).catch(() => {}));
          }
        });
      }
      privSnap.forEach((d) => {
        const emailId = String(d.data()?.email || '').trim().toLowerCase();
        if (emailId && !allowedEmails.has(emailId) && !allowedProfileIds.has(d.id)) {
          orphanDeletes.push(deleteDoc(doc(db, 'profiles_private', d.id)).catch(() => {}));
          orphanDeletes.push(deleteDoc(doc(db, 'profiles_public', d.id)).catch(() => {}));
        }
      });
      if (orphanDeletes.length > 0) {
        await Promise.allSettled(orphanDeletes);
      }

      await this.setSystemSetting(
        'profiles_sync_status',
        {
          version: 3,
          syncedCount: legacyProfiles.length,
          created,
          updated,
          syncedAt: nowIso,
        },
        auth.currentUser?.uid
      ).catch(() => {});

      return { total: legacyProfiles.length, created, updated, skipped: false };
    };

    inFlightProfileSync = runSync().finally(() => {
      inFlightProfileSync = null;
    });
    return inFlightProfileSync;
  },

  // =========================================================================
  // MASTER CATALOGS (Departments, Subjects, Grades, ResourceTypes, AcademicYears)
  // =========================================================================
  async getDepartments(): Promise<Department[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'departments'), where('name', '>', ''), orderBy('name'), limit(100))
      );
      if (snap.empty) return null;
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          description: data.description ?? null,
          leader_id: data.leader_id ?? null,
          created_at: toIsoString(data.created_at || data.createdAt),
          updated_at: toIsoString(data.updated_at || data.updatedAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'departments');
    }
  },

  async saveDepartment(dept: Partial<Department> & { id: string; name: string }, isCreate: boolean): Promise<Department> {
    const cleanId = sanitizeFirestoreId(dept.id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'departments', cleanId);
    try {
      const exists = isCreate ? false : (await getDoc(ref)).exists();
      const payload: Record<string, any> = {
        id: cleanId,
        name: truncateRequiredStr(dept.name, 150, 'Tổ chuyên môn'),
        description: truncateStr(dept.description, 1000),
        leader_id: truncateStr(dept.leader_id, 128),
        updated_at: nowIso,
        updatedAt: serverTimestamp(),
      };
      if (!exists) {
        payload.created_at = dept.created_at || nowIso;
        payload.createdAt = serverTimestamp();
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
      return {
        id: cleanId,
        name: payload.name,
        description: payload.description,
        leader_id: payload.leader_id,
        created_at: dept.created_at || nowIso,
        updated_at: nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `departments/${cleanId}`);
    }
  },

  async deleteDepartment(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'departments', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `departments/${cleanId}`);
    }
  },

  async getSubjects(): Promise<Subject[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'subjects'), where('name', '>', ''), orderBy('name'), limit(200))
      );
      if (snap.empty) return null;
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          code: data.code ?? null,
          department_id: data.department_id ?? null,
          created_at: toIsoString(data.created_at || data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'subjects');
    }
  },

  async saveSubject(sub: Partial<Subject> & { id: string; name: string }, isCreate: boolean): Promise<Subject> {
    const cleanId = sanitizeFirestoreId(sub.id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'subjects', cleanId);
    try {
      const exists = isCreate ? false : (await getDoc(ref)).exists();
      const payload: Record<string, any> = {
        id: cleanId,
        name: truncateRequiredStr(sub.name, 150, 'Môn học'),
        code: truncateStr(sub.code, 50),
        department_id: truncateStr(sub.department_id, 128),
        updatedAt: serverTimestamp(),
      };
      if (!exists) {
        payload.created_at = sub.created_at || nowIso;
        payload.createdAt = serverTimestamp();
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
      return {
        id: cleanId,
        name: payload.name,
        code: payload.code,
        department_id: payload.department_id,
        created_at: sub.created_at || nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `subjects/${cleanId}`);
    }
  },

  async deleteSubject(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'subjects', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `subjects/${cleanId}`);
    }
  },

  async getGrades(): Promise<Grade[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'grades'), where('name', '>', ''), orderBy('name'), limit(50))
      );
      if (snap.empty) return null;
      return snap.docs
        .map((d) => {
          const data = d.data();
          const num = parseInt(String(data.name || '').replace(/\D/g, ''), 10);
          return {
            id: data.id || d.id,
            name: data.name,
            level: data.level || (num <= 5 ? 'Tiểu học' : 'THCS'),
            created_at: toIsoString(data.created_at || data.createdAt),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'grades');
    }
  },

  async saveGrade(grade: Partial<Grade> & { id: string; name: string }, isCreate: boolean): Promise<Grade> {
    const cleanId = sanitizeFirestoreId(grade.id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'grades', cleanId);
    try {
      const exists = isCreate ? false : (await getDoc(ref)).exists();
      const payload: Record<string, any> = {
        id: cleanId,
        name: truncateRequiredStr(grade.name, 100, 'Khối'),
        level: truncateStr(grade.level, 50),
        updatedAt: serverTimestamp(),
      };
      if (!exists) {
        payload.created_at = grade.created_at || nowIso;
        payload.createdAt = serverTimestamp();
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
      return {
        id: cleanId,
        name: payload.name,
        level: payload.level || undefined,
        created_at: grade.created_at || nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `grades/${cleanId}`);
    }
  },

  async deleteGrade(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'grades', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `grades/${cleanId}`);
    }
  },

  async getResourceTypes(includeInactive = false): Promise<ResourceType[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'resource_types'), where('name', '>', ''), orderBy('name'), limit(100))
      );
      if (snap.empty) return null;
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          code: data.code ?? null,
          description: data.description ?? null,
          is_active: data.is_active !== false,
          created_at: toIsoString(data.created_at || data.createdAt),
        };
      });
      return includeInactive ? list : list.filter((item) => item.is_active);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'resource_types');
    }
  },

  async saveResourceType(rt: Partial<ResourceType> & { id: string; name: string }, isCreate: boolean): Promise<ResourceType> {
    const cleanId = sanitizeFirestoreId(rt.id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'resource_types', cleanId);
    try {
      const exists = isCreate ? false : (await getDoc(ref)).exists();
      const payload: Record<string, any> = {
        id: cleanId,
        name: truncateRequiredStr(rt.name, 150, 'Học liệu số'),
        code: truncateStr(rt.code, 50),
        description: truncateStr(rt.description, 500),
        is_active: rt.is_active !== undefined ? Boolean(rt.is_active) : true,
        updatedAt: serverTimestamp(),
      };
      if (!exists) {
        payload.created_at = rt.created_at || nowIso;
        payload.createdAt = serverTimestamp();
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
      return {
        id: cleanId,
        name: payload.name,
        code: payload.code,
        description: payload.description,
        is_active: payload.is_active,
        created_at: rt.created_at || nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `resource_types/${cleanId}`);
    }
  },

  async deleteResourceType(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'resource_types', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `resource_types/${cleanId}`);
    }
  },

  async getAcademicYears(): Promise<AcademicYear[] | null> {
    if (!isFirebaseAuthenticated()) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'academic_years'), where('name', '>', ''), orderBy('name', 'desc'), limit(50))
      );
      if (snap.empty) return null;
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          start_date: data.start_date || '',
          end_date: data.end_date || '',
          is_active: Boolean(data.is_active),
          created_at: toIsoString(data.created_at || data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'academic_years');
    }
  },

  async saveAcademicYear(ay: Partial<AcademicYear> & { id: string; name: string }, isCreate: boolean): Promise<AcademicYear> {
    const cleanId = sanitizeFirestoreId(ay.id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'academic_years', cleanId);
    try {
      const exists = isCreate ? false : (await getDoc(ref)).exists();
      const payload: Record<string, any> = {
        id: cleanId,
        name: truncateRequiredStr(ay.name, 64, '2026–2027'),
        start_date: truncateStr(ay.start_date, 32) || '',
        end_date: truncateStr(ay.end_date, 32) || '',
        is_active: Boolean(ay.is_active),
        updatedAt: serverTimestamp(),
      };
      if (!exists) {
        payload.created_at = ay.created_at || nowIso;
        payload.createdAt = serverTimestamp();
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
      return {
        id: cleanId,
        name: payload.name,
        start_date: payload.start_date,
        end_date: payload.end_date,
        is_active: payload.is_active,
        created_at: ay.created_at || nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `academic_years/${cleanId}`);
    }
  },

  async deleteAcademicYear(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'academic_years', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `academic_years/${cleanId}`);
    }
  },

  // =========================================================================
  // RESOURCES CRUD & WORKFLOW
  // =========================================================================
  async getResources(
    callerProfile: Profile | null,
    params: ResourceFilterParams = {}
  ): Promise<{ data: Resource[]; total: number; page: number; totalPages: number } | null> {
    if (!isFirebaseAuthenticated()) return null;

    const uid = auth.currentUser?.uid || '';
    const isPrivilegedReviewer =
      getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL ||
      ['ADMIN', 'SCHOOL_ADMIN', 'VICE_PRINCIPAL', 'SUBJECT_LEADER', 'VICE_SUBJECT_LEADER'].includes(
        callerProfile?.role || ''
      );

    try {
      let docsList: Resource[] = [];

      if (isPrivilegedReviewer) {
        const snap = await getDocs(query(collection(db, 'resources'), limit(1500)));
        if (snap.empty) return null;
        docsList = snap.docs.map((d) => hydrateResourceDoc(d.data()));
      } else {
        // Teacher: fetch approved resources + own resources via 2 rule-enforced queries
        const [approvedSnap, ownSnap] = await Promise.all([
          getDocs(query(collection(db, 'resources'), where('status', '==', 'approved'), limit(1000))),
          getDocs(query(collection(db, 'resources'), where('owner_uid', '==', uid), limit(300))),
        ]);
        const byId = new Map<string, Resource>();
        approvedSnap.docs.forEach((d) => {
          const r = hydrateResourceDoc(d.data());
          byId.set(r.id, r);
        });
        ownSnap.docs.forEach((d) => {
          const r = hydrateResourceDoc(d.data());
          byId.set(r.id, r);
        });
        if (byId.size === 0) return null;
        docsList = Array.from(byId.values());
      }

      // Apply filters in-memory (fast on <= 1500 docs, avoids needing dozens of composite Firestore indexes)
      let filtered = docsList.filter((r) => {
        if (params.status && params.status !== 'all') {
          if (params.status.includes(',')) {
            const list = params.status.split(',').map((s) => s.trim());
            if (!list.includes(r.status)) return false;
          } else if (r.status !== params.status) {
            return false;
          }
        } else if (params.statuses && params.statuses.length > 0) {
          if (!params.statuses.includes(r.status)) return false;
        } else if (r.status === 'archived') {
          return false;
        }

        if (params.only_approved && r.status !== 'approved') return false;
        if (params.source_type && params.source_type !== 'all' && r.source_type !== params.source_type) return false;
        if (params.department_id && params.department_id !== 'all' && r.department_id !== params.department_id) return false;
        if (params.departments && params.departments.length > 0 && (!r.department_id || !params.departments.includes(r.department_id))) return false;
        if (params.subject_id && params.subject_id !== 'all' && r.subject_id !== params.subject_id) return false;
        if (params.subjects && params.subjects.length > 0 && (!r.subject_id || !params.subjects.includes(r.subject_id))) return false;
        if (params.grade_id && params.grade_id !== 'all' && r.grade_id !== params.grade_id) return false;
        if (params.grades && params.grades.length > 0 && (!r.grade_id || !params.grades.includes(r.grade_id))) return false;
        if (params.class_name && params.class_name !== 'all' && r.class_name !== params.class_name) return false;
        if (params.school_year && params.school_year !== 'all') {
          const normParam = params.school_year.trim().replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-');
          const normRes = (r.school_year || '').trim().replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-');
          if (normRes !== normParam && r.academic_year_id !== params.school_year) return false;
        }
        if (params.resource_type && params.resource_type !== 'all' && r.resource_type !== params.resource_type) return false;
        if (params.resource_types && params.resource_types.length > 0 && !params.resource_types.includes(r.resource_type)) return false;

        const targetOwner = params.owner_id || params.teacher_id;
        if (targetOwner && r.owner_id !== targetOwner && r.teacher_id !== targetOwner) return false;

        if (params.date_from && r.created_at < params.date_from) return false;
        if (params.date_to && r.created_at > params.date_to + 'T23:59:59.999Z') return false;

        const q = (params.search || params.q || '').trim().toLowerCase();
        if (q) {
          const hay = `${r.title} ${r.description || ''} ${r.topic || ''} ${r.owner?.full_name || ''} ${r.subject?.name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const sortBy = params.sortBy || 'updated_at_desc';
      filtered.sort((a, b) => {
        if (sortBy === 'title_asc') return a.title.localeCompare(b.title, 'vi');
        if (sortBy === 'title_desc') return b.title.localeCompare(a.title, 'vi');
        if (sortBy === 'created_at_desc') return (b.created_at || '').localeCompare(a.created_at || '');
        if (sortBy === 'created_at_asc') return (a.created_at || '').localeCompare(b.created_at || '');
        if (sortBy === 'updated_at_asc') return (a.updated_at || '').localeCompare(b.updated_at || '');
        return (b.updated_at || '').localeCompare(a.updated_at || '');
      });

      const page = params.page || 1;
      const pageSize = params.pageSize || 20;
      const total = filtered.length;
      const start = (page - 1) * pageSize;
      const pageData = filtered.slice(start, start + pageSize);

      return {
        data: pageData,
        total,
        page,
        totalPages: Math.ceil(total / pageSize) || 1,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'resources');
    }
  },

  async getMyResources(callerProfile: Profile | null, statusTab = 'all'): Promise<Resource[] | null> {
    if (!isFirebaseAuthenticated() || !callerProfile) return null;
    const uid = auth.currentUser?.uid || '';
    try {
      const snap = await getDocs(
        query(collection(db, 'resources'), where('owner_uid', '==', uid), limit(500))
      );
      if (snap.empty) return null;
      let list = snap.docs.map((d) => hydrateResourceDoc(d.data()));
      if (statusTab !== 'all') {
        list = list.filter((r) => r.status === statusTab);
      }
      list.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'resources');
    }
  },

  async getResourceById(id: string): Promise<Resource | null> {
    if (!isFirebaseAuthenticated()) return null;
    const cleanId = sanitizeFirestoreId(id);
    try {
      const snap = await getDoc(doc(db, 'resources', cleanId));
      if (!snap.exists()) return null;
      return hydrateResourceDoc(snap.data());
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `resources/${cleanId}`);
    }
  },

  async getResourceByPublicToken(token: string): Promise<Resource | null> {
    if (!token) return null;
    try {
      const q = query(
        collection(db, 'resources'),
        where('status', '==', 'approved'),
        where('public_token', '==', token),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return hydrateResourceDoc(snap.docs[0].data());
      }
      const cleanId = sanitizeFirestoreId(token);
      const byId = await getDoc(doc(db, 'resources', cleanId));
      if (byId.exists() && byId.data()?.status === 'approved') {
        return hydrateResourceDoc(byId.data());
      }
      return null;
    } catch {
      return null;
    }
  },

  async createResource(input: Partial<Resource>, callerProfile: Profile): Promise<Resource> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) {
      throw new Error('Cần đăng nhập Google (Firebase) để lưu tài nguyên lên Firebase.');
    }
    const nowIso = new Date().toISOString();
    const id = sanitizeFirestoreId(input.id || crypto.randomUUID());
    const ownerUid = auth.currentUser.uid;
    const payload = buildResourceFirestorePayload(
      id,
      {
        ...input,
        id,
        owner_id: callerProfile.id || ownerUid,
        owner: {
          id: callerProfile.id || ownerUid,
          full_name: callerProfile.full_name,
          email: null,
          role: callerProfile.role,
        },
        created_at: nowIso,
        updated_at: nowIso,
      },
      ownerUid,
      nowIso,
      true
    );

    try {
      await setDoc(doc(db, 'resources', id), payload);
      return hydrateResourceDoc({ ...payload, created_at: nowIso, updated_at: nowIso });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `resources/${id}`);
    }
  },

  async updateResource(
    id: string,
    updates: Partial<Resource>,
    currentResource?: Partial<Resource> | null
  ): Promise<Resource | null> {
    if (!isFirebaseAuthenticated()) {
      throw new Error('Cần đăng nhập Google (Firebase) để cập nhật tài nguyên trên Firebase.');
    }
    const cleanId = sanitizeFirestoreId(id);
    const nowIso = new Date().toISOString();
    const ref = doc(db, 'resources', cleanId);

    const allowedKeys: Record<string, (v: any) => any> = {
      title: (v) => truncateRequiredStr(v, 500, 'Tài nguyên số'),
      description: (v) => truncateStr(v, 5000),
      department_id: (v) => truncateStr(v, 128),
      department_name: (v) => truncateStr(v, 150),
      subject_id: (v) => truncateStr(v, 128),
      subject_name: (v) => truncateStr(v, 150),
      subject_code: (v) => truncateStr(v, 50),
      grade_id: (v) => truncateStr(v, 128),
      grade_name: (v) => truncateStr(v, 100),
      class_name: (v) => truncateStr(v, 100),
      school_year: (v) => truncateStr(v, 64),
      academic_year_id: (v) => truncateStr(v, 128),
      topic: (v) => truncateStr(v, 500),
      resource_type: (v) => truncateRequiredStr(v, 150, 'Học liệu số'),
      resource_url: (v) => truncateRequiredStr(v, 2000, 'https://drive.google.com'),
      file_name: (v) => truncateStr(v, 300),
      file_extension: (v) => truncateStr(v, 32),
      file_size: (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null),
      status: (v) => v,
      submitted_at: (v) => truncateStr(v, 64),
      subject_leader_reviewed_at: (v) => truncateStr(v, 64),
      subject_leader_reviewed_by: (v) => truncateStr(v, 128),
      school_reviewed_at: (v) => truncateStr(v, 64),
      school_reviewed_by: (v) => truncateStr(v, 128),
      approved_at: (v) => truncateStr(v, 64),
      approved_by: (v) => truncateStr(v, 128),
      approver_name: (v) => truncateStr(v, 150),
      rejection_reason: (v) => truncateStr(v, 2000),
      archived_at: (v) => truncateStr(v, 64),
      archived_by: (v) => truncateStr(v, 128),
    };

    const patch: Record<string, any> = {
      updated_at: nowIso,
      updatedAt: serverTimestamp(),
    };

    for (const [key, transform] of Object.entries(allowedKeys)) {
      if ((updates as any)[key] !== undefined) {
        patch[key] = transform((updates as any)[key]);
      }
    }
    if (updates.department?.name) patch.department_name = truncateStr(updates.department.name, 150);
    if (updates.subject?.name) patch.subject_name = truncateStr(updates.subject.name, 150);
    if (updates.subject?.code) patch.subject_code = truncateStr(updates.subject.code, 50);
    if (updates.grade?.name) patch.grade_name = truncateStr(updates.grade.name, 100);
    if (updates.approver?.full_name) patch.approver_name = truncateStr(updates.approver.full_name, 150);

    try {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        if (currentResource && auth.currentUser) {
          const isAdminCaller = getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL;
          if (isAdminCaller) {
            const fullPayload = buildResourceFirestorePayload(
              cleanId,
              { ...currentResource, ...updates, updated_at: nowIso },
              sanitizeFirestoreId(currentResource.owner_id || auth.currentUser.uid),
              nowIso,
              true
            );
            await setDoc(ref, fullPayload);
            return hydrateResourceDoc({ ...fullPayload, created_at: currentResource.created_at || nowIso, updated_at: nowIso });
          }
        }
        return null;
      }

      await updateDoc(ref, patch);
      if (currentResource && currentResource.id) {
        return {
          ...(currentResource as Resource),
          ...updates,
          updated_at: nowIso,
        };
      }
      const snap = await getDoc(ref);
      return hydrateResourceDoc(snap.data() || { id: cleanId, ...updates, updated_at: nowIso });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `resources/${cleanId}`);
    }
  },

  async deleteResource(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'resources', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `resources/${cleanId}`);
    }
  },

  async batchDeleteResources(ids: string[]): Promise<void> {
    if (!isFirebaseAuthenticated() || ids.length === 0) return;
    try {
      for (let i = 0; i < ids.length; i += 400) {
        const chunk = ids.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach((id) => {
          batch.delete(doc(db, 'resources', sanitizeFirestoreId(id)));
        });
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'resources');
    }
  },

  // =========================================================================
  // APPROVAL HISTORY, NOTIFICATIONS, ACTIVITY LOGS, SAVED SEARCHES
  // =========================================================================
  async addApprovalHistory(entry: {
    resource_id: string;
    resource_owner_uid?: string | null;
    actor_id: string;
    actor_name?: string | null;
    actor_role?: string | null;
    action: string;
    previous_status: string;
    new_status: string;
    comment?: string | null;
  }): Promise<void> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return;
    const id = sanitizeFirestoreId(crypto.randomUUID());
    const nowIso = new Date().toISOString();
    try {
      await setDoc(doc(db, 'approval_history', id), {
        id,
        resource_id: sanitizeFirestoreId(entry.resource_id),
        resource_owner_uid: truncateStr(entry.resource_owner_uid, 128),
        actor_id: truncateRequiredStr(entry.actor_id, 128, auth.currentUser.uid),
        actor_uid: auth.currentUser.uid,
        actor_name: truncateStr(entry.actor_name, 150),
        actor_role: truncateStr(entry.actor_role, 50),
        action: entry.action,
        previous_status: truncateRequiredStr(entry.previous_status, 64, 'draft'),
        new_status: truncateRequiredStr(entry.new_status, 64, 'submitted'),
        comment: truncateStr(entry.comment, 2000),
        created_at: nowIso,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `approval_history/${id}`);
    }
  },

  async getApprovalHistory(resourceId?: string, callerProfile?: Profile | null): Promise<ApprovalHistory[] | null> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return null;
    const isReviewerRole =
      getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL ||
      ['ADMIN', 'SCHOOL_ADMIN', 'VICE_PRINCIPAL', 'SUBJECT_LEADER', 'VICE_SUBJECT_LEADER'].includes(
        callerProfile?.role || ''
      );

    try {
      const constraints: any[] = [];
      if (resourceId) {
        constraints.push(where('resource_id', '==', sanitizeFirestoreId(resourceId)));
      }
      if (!isReviewerRole) {
        constraints.push(where('resource_owner_uid', '==', auth.currentUser.uid));
      }
      constraints.push(limit(200));

      const snap = await getDocs(query(collection(db, 'approval_history'), ...constraints));
      if (snap.empty) return null;
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            resource_id: data.resource_id,
            actor_id: data.actor_id,
            action: data.action,
            previous_status: data.previous_status,
            new_status: data.new_status,
            comment: data.comment ?? null,
            created_at: toIsoString(data.created_at || data.createdAt),
            actor: {
              id: data.actor_id,
              full_name: data.actor_name || 'Cán bộ',
              role: (data.actor_role as UserRole) || 'TEACHER',
            },
          } as ApprovalHistory;
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'approval_history');
    }
  },

  async createNotification(payload: {
    recipient_id: string;
    recipient_uid?: string | null;
    actor_id: string;
    resource_id?: string | null;
    type: string;
    title: string;
    message: string;
  }): Promise<void> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return;
    const id = sanitizeFirestoreId(crypto.randomUUID());
    const nowIso = new Date().toISOString();
    try {
      await setDoc(doc(db, 'notifications', id), {
        id,
        recipient_id: truncateRequiredStr(payload.recipient_id, 128, auth.currentUser.uid),
        recipient_uid: truncateStr(payload.recipient_uid || payload.recipient_id, 128),
        actor_id: truncateRequiredStr(payload.actor_id, 128, auth.currentUser.uid),
        actor_uid: auth.currentUser.uid,
        resource_id: truncateStr(payload.resource_id, 128),
        type: truncateRequiredStr(payload.type, 64, 'SYSTEM_NOTIFICATION'),
        title: truncateRequiredStr(payload.title, 300, 'Thông báo'),
        message: truncateRequiredStr(payload.message, 2000, ''),
        is_read: false,
        read_at: null,
        created_at: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
    }
  },

  async getNotifications(): Promise<{ notifications: AppNotification[]; unreadCount: number } | null> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return null;
    const uid = auth.currentUser.uid;
    try {
      const snap = await getDocs(
        query(collection(db, 'notifications'), where('recipient_uid', '==', uid), limit(100))
      );
      const list: AppNotification[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            recipient_id: data.recipient_id,
            actor_id: data.actor_id,
            resource_id: data.resource_id ?? null,
            type: data.type,
            title: data.title,
            message: data.message,
            is_read: Boolean(data.is_read),
            read_at: data.read_at ?? null,
            created_at: toIsoString(data.created_at || data.createdAt),
            metadata: null,
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return {
        notifications: list,
        unreadCount: list.filter((n) => !n.is_read).length,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  },

  async markNotificationAsRead(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await updateDoc(doc(db, 'notifications', cleanId), {
        is_read: true,
        read_at: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${cleanId}`);
    }
  },

  async addActivityLog(entry: {
    user_id: string;
    actor_name?: string | null;
    actor_role?: string | null;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    description?: string | null;
  }): Promise<void> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return;
    const id = sanitizeFirestoreId(crypto.randomUUID());
    const nowIso = new Date().toISOString();
    try {
      await setDoc(doc(db, 'activity_logs', id), {
        id,
        user_id: truncateRequiredStr(entry.user_id, 128, auth.currentUser.uid),
        actor_uid: auth.currentUser.uid,
        actor_name: truncateStr(entry.actor_name, 150),
        actor_role: truncateStr(entry.actor_role, 50),
        action: truncateRequiredStr(entry.action, 64, 'UPDATE'),
        entity_type: truncateRequiredStr(entry.entity_type, 64, 'RESOURCE'),
        entity_id: truncateStr(entry.entity_id, 128),
        description: truncateStr(entry.description, 1000),
        created_at: nowIso,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `activity_logs/${id}`);
    }
  },

  async getActivityLogs(
    callerProfile: Profile | null,
    params: { page?: number; pageSize?: number; action?: string; entity_type?: string } = {}
  ): Promise<{ data: ActivityLog[]; total: number; page: number; totalPages: number } | null> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return null;
    const isManager =
      getFirebaseUserEmail() === BOOTSTRAPPED_ADMIN_EMAIL ||
      ['ADMIN', 'SCHOOL_ADMIN', 'VICE_PRINCIPAL'].includes(callerProfile?.role || '');

    try {
      const q = isManager
        ? query(collection(db, 'activity_logs'), limit(300))
        : query(collection(db, 'activity_logs'), where('actor_uid', '==', auth.currentUser.uid), limit(200));

      const snap = await getDocs(q);
      if (snap.empty) return null;
      let logs: ActivityLog[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            user_id: data.user_id,
            actor_id: data.user_id,
            action: data.action,
            entity_type: data.entity_type,
            entity_id: data.entity_id ?? null,
            description: data.description ?? null,
            metadata: null,
            created_at: toIsoString(data.created_at || data.createdAt),
            actor: {
              id: data.user_id,
              full_name: data.actor_name || 'Người dùng',
              email: null,
              role: (data.actor_role as UserRole) || 'TEACHER',
            },
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));

      if (params.action && params.action !== 'all') {
        logs = logs.filter((l) => l.action === params.action);
      }
      if (params.entity_type && params.entity_type !== 'all') {
        logs = logs.filter((l) => l.entity_type === params.entity_type);
      }

      const page = params.page || 1;
      const pageSize = params.pageSize || 20;
      const total = logs.length;
      return {
        data: logs.slice((page - 1) * pageSize, page * pageSize),
        total,
        page,
        totalPages: Math.ceil(total / pageSize) || 1,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'activity_logs');
    }
  },

  async getSavedSearches(): Promise<SavedSearch[] | null> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'saved_searches'), where('owner_uid', '==', auth.currentUser.uid), limit(50))
      );
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            user_id: data.user_id,
            name: data.name,
            filters_json: data.filters_json || {},
            created_at: toIsoString(data.created_at || data.createdAt),
            updated_at: toIsoString(data.updated_at || data.updatedAt),
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'saved_searches');
    }
  },

  async createSavedSearch(userId: string, name: string, filters: ResourceFilterParams): Promise<SavedSearch> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) {
      throw new Error('Cần đăng nhập Google (Firebase) để lưu bộ lọc.');
    }
    const id = sanitizeFirestoreId(crypto.randomUUID());
    const nowIso = new Date().toISOString();
    const cleanName = truncateRequiredStr(name, 150, 'Bộ lọc đã lưu');
    try {
      await setDoc(doc(db, 'saved_searches', id), {
        id,
        user_id: truncateRequiredStr(userId, 128, auth.currentUser.uid),
        owner_uid: auth.currentUser.uid,
        name: cleanName,
        filters_json: filters || {},
        created_at: nowIso,
        updated_at: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        id,
        user_id: userId,
        name: cleanName,
        filters_json: filters,
        created_at: nowIso,
        updated_at: nowIso,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `saved_searches/${id}`);
    }
  },

  async deleteSavedSearch(id: string): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanId = sanitizeFirestoreId(id);
    try {
      await deleteDoc(doc(db, 'saved_searches', cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `saved_searches/${cleanId}`);
    }
  },

  async getSystemSetting<T = Record<string, any>>(key: string): Promise<T | null> {
    if (!isFirebaseAuthenticated()) return null;
    const cleanKey = sanitizeFirestoreId(key);
    try {
      const snap = await getDoc(doc(db, 'system_settings', cleanKey));
      if (!snap.exists()) return null;
      return (snap.data()?.value as T) || null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `system_settings/${cleanKey}`);
    }
  },

  async setSystemSetting(key: string, value: Record<string, any>, updatedBy?: string | null): Promise<void> {
    if (!isFirebaseAuthenticated()) return;
    const cleanKey = sanitizeFirestoreId(key);
    const nowIso = new Date().toISOString();
    try {
      await setDoc(doc(db, 'system_settings', cleanKey), {
        key: cleanKey,
        value,
        updated_by: truncateStr(updatedBy || auth.currentUser?.uid, 128),
        updated_at: nowIso,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `system_settings/${cleanKey}`);
    }
  },

  async getGoogleDriveConfig(): Promise<GoogleDriveConfig | null> {
    return this.getSystemSetting<GoogleDriveConfig>('google_drive_config');
  },

  // =========================================================================
  // FIRESTORE COLLECTION COUNTS (Quota-Efficient via getCountFromServer)
  // =========================================================================
  async getFirestoreCollectionCounts(): Promise<FirestoreCollectionCounts> {
    if (!isFirebaseAuthenticated()) {
      return {
        resources: 0,
        departments: 0,
        subjects: 0,
        grades: 0,
        resourceTypes: 0,
        academicYears: 0,
        profiles: 0,
        approvalHistory: 0,
        lastMigratedAt: null,
      };
    }

    try {
      const [
        resCount,
        deptCount,
        subCount,
        gradeCount,
        rtCount,
        ayCount,
        profCount,
        histCount,
        migrationDoc,
      ] = await Promise.all([
        getCountFromServer(collection(db, 'resources')).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'departments'), where('name', '>', ''))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'subjects'), where('name', '>', ''))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'grades'), where('name', '>', ''))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'resource_types'), where('name', '>', ''))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'academic_years'), where('name', '>', ''))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(query(collection(db, 'profiles_public'), where('status', '==', 'active'))).catch(() => ({ data: () => ({ count: 0 }) })),
        getCountFromServer(collection(db, 'approval_history')).catch(() => ({ data: () => ({ count: 0 }) })),
        getDoc(doc(db, 'system_settings', 'firebase_migration_status')).catch(() => null),
      ]);

      return {
        resources: resCount.data().count,
        departments: deptCount.data().count,
        subjects: subCount.data().count,
        grades: gradeCount.data().count,
        resourceTypes: rtCount.data().count,
        academicYears: ayCount.data().count,
        profiles: profCount.data().count,
        approvalHistory: histCount.data().count,
        lastMigratedAt: migrationDoc?.exists() ? migrationDoc.data()?.value?.syncedAt || null : null,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'resources');
    }
  },

  // =========================================================================
  // ONE-CLICK DATA MIGRATION: SUPABASE / LOCAL STORE -> FIREBASE FIRESTORE
  // =========================================================================
  async migrateAllDataToFirebase(
    callerProfile: Profile | null,
    onProgress?: (progress: MigrationProgress) => void
  ): Promise<MigrationSummary> {
    if (!isFirebaseAuthenticated() || !auth.currentUser) {
      throw new Error('Vui lòng đăng nhập bằng tài khoản Google Quản trị trước khi chuyển dữ liệu lên Firebase.');
    }

    const adminUid = auth.currentUser.uid;
    const nowIso = new Date().toISOString();
    const client = getSupabaseClient();
    const store = MockDatabaseStore.getInstance();

    onProgress?.({ stage: 'Đang thu thập dữ liệu nguồn (Danh mục, Hồ sơ, Tài nguyên)...', completed: 0, total: 100 });

    // Gather live data from /api/users + Supabase (preserving multi-department mappings & excluding deleted accounts)
    let departments: Department[] = store.getDepartments(callerProfile);
    let subjects: Subject[] = store.getSubjects(callerProfile);
    let grades: Grade[] = store.getGrades(callerProfile);
    let resourceTypes: ResourceType[] = store.getResourceTypes(callerProfile, true);
    let academicYears: AcademicYear[] = store.getAcademicYears();
    let profiles: Profile[] = await fetchAllLegacyAccounts(callerProfile);
    let resources: Resource[] = store.getRawResources();

    if (client) {
      const [deptRes, subRes, gradeRes, rtRes, ayRes, resRes] = await Promise.all([
        client.from('departments').select('*'),
        client.from('subjects').select('*'),
        client.from('grades').select('*'),
        client.from('resource_types').select('*'),
        client.from('academic_years').select('*'),
        client
          .from('resources')
          .select(`
            *,
            owner:profiles!resources_owner_id_fkey(id, full_name, email, role),
            department:departments(id, name),
            subject:subjects(id, name, code),
            grade:grades(id, name),
            approver:profiles!resources_approved_by_fkey(id, full_name)
          `)
          .neq('status', 'archived')
          .range(0, 1999),
      ]);

      if (!deptRes.error && deptRes.data?.length) departments = deptRes.data as Department[];
      if (!subRes.error && subRes.data?.length) subjects = subRes.data as Subject[];
      if (!gradeRes.error && gradeRes.data?.length) grades = gradeRes.data as Grade[];
      if (!rtRes.error && rtRes.data?.length) resourceTypes = rtRes.data as ResourceType[];
      if (!ayRes.error && ayRes.data?.length) academicYears = ayRes.data as AcademicYear[];
      if (!resRes.error && resRes.data?.length) resources = resRes.data as unknown as Resource[];
    }

    const totalItems =
      departments.length +
      subjects.length +
      grades.length +
      resourceTypes.length +
      academicYears.length +
      profiles.length +
      resources.length;
    let completed = 0;

    const fetchExistingIds = async (colName: string, maxDocs = 500): Promise<Set<string>> => {
      try {
        const snap = await getDocs(query(collection(db, colName), limit(maxDocs)));
        return new Set(snap.docs.map((d) => d.id));
      } catch {
        return new Set();
      }
    };

    const commitBatches = async (
      stage: string,
      colName: string,
      items: Array<{ id: string; ref: ReturnType<typeof doc>; data: Record<string, any> }>,
      immutableUpdateFields: string[] = ['createdAt']
    ) => {
      const existingIds = await fetchExistingIds(colName, colName === 'resources' ? 2000 : 500);
      const CHUNK = 250;
      for (let i = 0; i < items.length; i += CHUNK) {
        const chunk = items.slice(i, i + CHUNK);
        const batch = writeBatch(db);
        for (const item of chunk) {
          if (existingIds.has(item.id)) {
            const updatePatch: Record<string, any> = { ...item.data };
            for (const field of immutableUpdateFields) {
              delete updatePatch[field];
            }
            batch.update(item.ref, updatePatch);
          } else {
            batch.set(item.ref, item.data);
          }
        }
        await batch.commit();
        completed += chunk.length;
        onProgress?.({ stage, completed: Math.min(completed, totalItems), total: totalItems });
      }
    };

    try {
      // 1. Departments
      await commitBatches(
        'Đang lưu Tổ chuyên môn lên Firebase...',
        'departments',
        departments.map((d) => {
          const cleanId = sanitizeFirestoreId(d.id);
          return {
            id: cleanId,
            ref: doc(db, 'departments', cleanId),
            data: {
              id: cleanId,
              name: truncateRequiredStr(d.name, 150, 'Tổ chuyên môn'),
              description: truncateStr(d.description, 1000),
              leader_id: truncateStr(d.leader_id, 128),
              created_at: truncateStr(d.created_at || nowIso, 64),
              updated_at: truncateStr(d.updated_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          };
        })
      );

      // 2. Subjects
      await commitBatches(
        'Đang lưu Môn học lên Firebase...',
        'subjects',
        subjects.map((s) => {
          const cleanId = sanitizeFirestoreId(s.id);
          return {
            id: cleanId,
            ref: doc(db, 'subjects', cleanId),
            data: {
              id: cleanId,
              name: truncateRequiredStr(s.name, 150, 'Môn học'),
              code: truncateStr(s.code, 50),
              department_id: truncateStr(s.department_id, 128),
              created_at: truncateStr(s.created_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          };
        })
      );

      // 3. Grades
      await commitBatches(
        'Đang lưu Khối lớp lên Firebase...',
        'grades',
        grades.map((g) => {
          const cleanId = sanitizeFirestoreId(g.id);
          return {
            id: cleanId,
            ref: doc(db, 'grades', cleanId),
            data: {
              id: cleanId,
              name: truncateRequiredStr(g.name, 100, 'Khối'),
              level: truncateStr(g.level, 50),
              created_at: truncateStr(g.created_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          };
        })
      );

      // 4. Resource Types
      await commitBatches(
        'Đang lưu Loại học liệu lên Firebase...',
        'resource_types',
        resourceTypes.map((rt) => {
          const cleanId = sanitizeFirestoreId(rt.id);
          return {
            id: cleanId,
            ref: doc(db, 'resource_types', cleanId),
            data: {
              id: cleanId,
              name: truncateRequiredStr(rt.name, 150, 'Học liệu số'),
              code: truncateStr(rt.code, 50),
              description: truncateStr(rt.description, 500),
              is_active: rt.is_active !== false,
              created_at: truncateStr(rt.created_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          };
        })
      );

      // 5. Academic Years
      await commitBatches(
        'Đang lưu Năm học lên Firebase...',
        'academic_years',
        academicYears.map((ay) => {
          const cleanId = sanitizeFirestoreId(ay.id);
          return {
            id: cleanId,
            ref: doc(db, 'academic_years', cleanId),
            data: {
              id: cleanId,
              name: truncateRequiredStr(ay.name, 64, '2026–2027'),
              start_date: truncateStr(ay.start_date, 32),
              end_date: truncateStr(ay.end_date, 32),
              is_active: Boolean(ay.is_active),
              created_at: truncateStr(ay.created_at || nowIso, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          };
        })
      );

      // 6. Profiles (Split Collection: profiles_public + profiles_private + role_grants)
      const [existingPubIds, existingPrivIds, existingGrantIds] = await Promise.all([
        fetchExistingIds('profiles_public', 500),
        fetchExistingIds('profiles_private', 500),
        fetchExistingIds('role_grants', 500),
      ]);
      const profileOps: Array<{
        id: string;
        isExisting: boolean;
        ref: ReturnType<typeof doc>;
        data: Record<string, any>;
        immutableFields?: string[];
      }> = [];

      for (const p of profiles) {
        const cleanId = sanitizeFirestoreId(p.id);
        const deptIds = getUserDepartmentIds(p).slice(0, 10);
        const primaryDeptId = p.department_id || deptIds[0] || null;
        const emailKey = isValidEmailDocId(p.email);
        const effectiveRole: UserRole =
          emailKey === BOOTSTRAPPED_ADMIN_EMAIL
            ? 'ADMIN'
            : emailKey === 'ducminh1973@gmail.com'
            ? 'TEACHER'
            : p.role || 'TEACHER';

        profileOps.push({
          id: cleanId,
          isExisting: existingPubIds.has(cleanId),
          ref: doc(db, 'profiles_public', cleanId),
          immutableFields: ['createdAt', 'id'],
          data: {
            id: cleanId,
            uid: cleanId,
            full_name: truncateRequiredStr(p.full_name, 150, 'Giáo viên'),
            avatar_url: truncateStr(p.avatar_url, 1000),
            department_id: truncateStr(primaryDeptId, 128),
            department_ids: deptIds,
            subject_id: truncateStr(p.subject_id, 128),
            role: effectiveRole,
            status: p.status || 'active',
            created_at: truncateStr(p.created_at || nowIso, 64),
            updated_at: truncateStr(p.updated_at || nowIso, 64),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
        if (emailKey) {
          profileOps.push({
            id: cleanId,
            isExisting: existingPrivIds.has(cleanId),
            ref: doc(db, 'profiles_private', cleanId),
            immutableFields: ['createdAt', 'id'],
            data: {
              id: cleanId,
              uid: cleanId,
              email: emailKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          });
          profileOps.push({
            id: emailKey,
            isExisting: existingGrantIds.has(emailKey),
            ref: doc(db, 'role_grants', emailKey),
            immutableFields: [],
            data: {
              email: emailKey,
              profile_id: cleanId,
              full_name: truncateRequiredStr(p.full_name, 150, 'Giáo viên'),
              role: effectiveRole,
              status: p.status || 'active',
              department_id: truncateStr(primaryDeptId, 128),
              department_ids: deptIds,
              subject_id: truncateStr(p.subject_id, 128),
              updatedAt: serverTimestamp(),
            },
          });
        }
      }
      // Commit profiles + role_grants in safe chunks
      const P_CHUNK = 200;
      for (let i = 0; i < profileOps.length; i += P_CHUNK) {
        const batch = writeBatch(db);
        profileOps.slice(i, i + P_CHUNK).forEach((item) => {
          if (item.isExisting) {
            const patch: Record<string, any> = { ...item.data };
            for (const f of item.immutableFields || ['createdAt', 'id']) {
              delete patch[f];
            }
            batch.update(item.ref, patch);
          } else {
            batch.set(item.ref, item.data);
          }
        });
        await batch.commit();
        onProgress?.({
          stage: 'Đang lưu Hồ sơ Cán bộ & Giáo viên lên Firebase...',
          completed: Math.min(completed + Math.floor(i / 3), totalItems),
          total: totalItems,
        });
      }
      await this.setSystemSetting(
        'profiles_sync_status',
        {
          version: 2,
          syncedCount: profiles.length,
          syncedAt: nowIso,
        },
        adminUid
      ).catch(() => {});
      completed += profiles.length;

      // 7. Resources
      await commitBatches(
        `Đang lưu ${resources.length} Tài nguyên số lên Firebase...`,
        'resources',
        resources.map((r) => {
          const cleanId = sanitizeFirestoreId(r.id);
          return {
            id: cleanId,
            ref: doc(db, 'resources', cleanId),
            data: buildResourceFirestorePayload(
              cleanId,
              r,
              sanitizeFirestoreId(r.owner_id || adminUid),
              nowIso,
              true
            ),
          };
        }),
        ['createdAt', 'owner_uid', 'id']
      );

      const summary: MigrationSummary = {
        departments: departments.length,
        subjects: subjects.length,
        grades: grades.length,
        resourceTypes: resourceTypes.length,
        academicYears: academicYears.length,
        profiles: profiles.length,
        resources: resources.length,
        syncedAt: nowIso,
      };

      await this.setSystemSetting('firebase_migration_status', summary, adminUid);
      onProgress?.({ stage: 'Hoàn tất lưu trữ dữ liệu lên Firebase!', completed: totalItems, total: totalItems });

      return summary;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'resources');
    }
  },
};
