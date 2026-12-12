/**
 * Security Rules Specification & Dirty Dozen Adversarial Test Suite
 * Verifies all 12 adversarial payloads from security_spec.md against firestore.rules.
 *
 * Run against Firebase Emulator with @firebase/rules-unit-testing when emulators are active.
 */

export interface AdversarialPayloadCase {
  id: number;
  name: string;
  collection: string;
  docId: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialPayloadCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Resource Create',
    collection: 'resources',
    docId: 'res_shadow_01',
    operation: 'create',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: {
      id: 'res_shadow_01',
      title: 'Bai giang Toan 6',
      owner_id: 'teacher_uid_1',
      owner_uid: 'teacher_uid_1',
      resource_type: 'Học liệu số',
      resource_url: 'https://drive.google.com/file/d/abc',
      status: 'draft',
      isVerified: true, // Ghost shadow field
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidResource(incoming()) -> data.keys().hasOnly(...)',
  },
  {
    id: 2,
    name: 'Email Spoofing (Unverified Admin Email)',
    collection: 'admins',
    docId: 'spoofed_uid',
    operation: 'create',
    auth: { uid: 'spoofed_uid', email: 'minhld@hue.edu.vn', email_verified: false },
    payload: { uid: 'spoofed_uid', email: 'minhld@hue.edu.vn', role: 'ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() -> isVerifiedUser() -> request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'PII Blanket Read on profiles_private',
    collection: 'profiles_private',
    docId: 'other_teacher_uid',
    operation: 'get',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'profiles_private allow get: profileId == request.auth.uid || resource.data.uid == request.auth.uid || isAdmin()',
  },
  {
    id: 4,
    name: 'Self-Assigned Admin Role on Registration',
    collection: 'profiles_public',
    docId: 'attacker_uid',
    operation: 'create',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      id: 'attacker_uid',
      uid: 'attacker_uid',
      full_name: 'Attacker',
      role: 'ADMIN',
      status: 'active',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'profiles_public allow create: non-admin strictly forced to role == TEACHER',
  },
  {
    id: 5,
    name: 'Privilege Escalation on Profile Update',
    collection: 'profiles_public',
    docId: 'teacher_uid_1',
    operation: 'update',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: { role: 'SCHOOL_ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'profiles_public allow update: incoming().role == existing().role && affectedKeys().hasOnly([full_name, avatar_url, updated_at, updatedAt])',
  },
  {
    id: 6,
    name: 'Teacher Self-Approval of Own Resource',
    collection: 'resources',
    docId: 'res_01',
    operation: 'update',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: { status: 'approved', approved_by: 'teacher_uid_1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resources Action 1: incoming().status in [draft, submitted, revision_required] && affectedKeys excludes approved_by/approved_at',
  },
  {
    id: 7,
    name: 'Workflow State Shortcutting (draft -> approved)',
    collection: 'resources',
    docId: 'res_draft_01',
    operation: 'update',
    auth: { uid: 'school_admin_uid', email: 'ht@thcs.edu.vn', email_verified: true },
    payload: { status: 'approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resources Action 3: requires existing().status == pending_school_approval',
  },
  {
    id: 8,
    name: 'Terminal State Tampering on Archived Resource',
    collection: 'resources',
    docId: 'res_archived_01',
    operation: 'update',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: { title: 'Tampered title' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resources allow update: existing().status != archived',
  },
  {
    id: 9,
    name: 'Identity Spoofing on Resource Create',
    collection: 'resources',
    docId: 'res_spoof_01',
    operation: 'create',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: {
      id: 'res_spoof_01',
      title: 'Forged resource',
      owner_id: 'teacher_uid_2',
      owner_uid: 'teacher_uid_2',
      resource_type: 'Học liệu số',
      resource_url: 'https://example.com',
      status: 'draft',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resources allow create: incoming().owner_uid == request.auth.uid',
  },
  {
    id: 10,
    name: 'Path Variable ID Poisoning',
    collection: 'resources',
    docId: 'bad$id!'.repeat(30),
    operation: 'create',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: { id: 'bad$id!' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(resourceId) -> size() <= 128 && matches(^[a-zA-Z0-9_\\-]+$)',
  },
  {
    id: 11,
    name: 'Value Poisoning / Resource Exhaustion',
    collection: 'resources',
    docId: 'res_01',
    operation: 'update',
    auth: { uid: 'teacher_uid_1', email: 'gv1@thcs.edu.vn', email_verified: true },
    payload: { title: 'A'.repeat(10000) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidResource(incoming()) -> data.title is string && data.title.size() <= 500',
  },
  {
    id: 12,
    name: 'Audit Trail Tampering on approval_history',
    collection: 'approval_history',
    docId: 'hist_01',
    operation: 'delete',
    auth: { uid: 'admin_uid', email: 'minhld@hue.edu.vn', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'approval_history allow update, delete: if false;',
  },
];
