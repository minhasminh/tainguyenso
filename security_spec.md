# Security Specification — Digital Resource Management System (Firestore)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path under `/databases/{database}/documents` is denied (`allow read, write: if false`).
2. **Verified Identity**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Privileged Roles**: Non-admin users may only create their own `profiles_public` document with `role == 'TEACHER'` and `status == 'active'`, and may never modify `role`, `status`, `department_id`, or `department_ids` on update.
4. **PII Isolation**: Staff emails live strictly in `/profiles_private/{profileId}` and are readable/writable only by the owner (`uid == request.auth.uid || profileId == request.auth.uid`) or a verified admin.
5. **No Teacher Self-Approval**: Non-reviewer resource owners may only create resources with `status in ['draft', 'submitted']` and update resources while `existing().status in ['draft', 'revision_required']`, never transitioning to `pending_school_approval` or `approved` and never modifying `approved_at` or `approved_by`.
6. **Two-Tier Workflow & Terminal Locking**: `archived` resources cannot be modified by non-admins. Subject leaders/reviewers can only transition `submitted` -> `pending_school_approval | revision_required | rejected_by_subject_leader`. School managers (`SCHOOL_ADMIN`, `VICE_PRINCIPAL`) can only transition `pending_school_approval` -> `approved | revision_required | rejected_by_school`.
7. **Immutable Audit Trails**: `/approval_history/{historyId}` and `/activity_logs/{logId}` are append-only (`allow update, delete: if false`), and `approval_history` creation verifies `exists(/databases/$(database)/documents/resources/$(incoming().resource_id))`.
8. **Temporal Integrity & Immortal Fields**: `createdAt == request.time` on create, `updatedAt == request.time` on update, and `createdAt`, `owner_uid` remain immutable on update.
9. **Path Hardening & Size Bounds**: Every single-document operation validates `isValidId(...)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string enforces `.size()` limits, and `department_ids` enforces `.size() <= 10`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection**: Creating/updating `/resources/{id}` with extra undocumented field `{ "isVerified": true }`.
2. **Email Spoofing**: Accessing `/admins/{uid}` or admin writes with `email == 'minhld@hue.edu.vn'` and `email_verified == false`.
3. **PII Blanket Read**: Non-owner authenticated teacher calling `get` or `list` on `/profiles_private/{otherUserId}`.
4. **Self-Assigned Admin Role**: New user creating `/profiles_public/{uid}` with `{ "role": "ADMIN" }`.
5. **Privilege Escalation on Profile Update**: Teacher updating own `/profiles_public/{uid}` to set `role: "SCHOOL_ADMIN"`.
6. **Teacher Self-Approval**: Teacher updating own `/resources/{id}` to set `status: "approved"` or `approved_by: uid`.
7. **State Shortcutting**: Reviewer jumping a `draft` resource directly to `approved`.
8. **Terminal State Tampering**: Non-admin attempting to edit an `archived` resource.
9. **Identity Spoofing on Resource Create**: Teacher A creating `/resources/{id}` with `owner_uid: "teacher_B_uid"`.
10. **ID Poisoning**: Writing to `/resources/../../evil$id` or a 200-char document ID.
11. **Value Poisoning / Denial of Wallet**: Updating `/resources/{id}` `title` with a 10,000-char string or non-string boolean.
12. **Audit Trail Tampering / Client Timestamp Spoofing**: Updating/deleting `/approval_history/{id}` or creating `/resources/{id}` with backdated `createdAt`.
