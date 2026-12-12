import { getSupabaseClient, ensureSupabaseConfigLoaded } from '../lib/supabase/client';
import { MockDatabaseStore } from '../lib/supabase/mockStore';
import { isFirebaseAuthenticated } from '../lib/firebase/client';
import { firestoreService } from '../lib/firebase/firestoreService';
import { realtimeService } from './realtimeService';
import { Profile, UserRole, UserStatus } from '../types';
import { getUserDepartmentIds } from '../utils/formatters';

const VALID_DEPT_IDS = new Set([
  'd1111111-1111-1111-1111-111111111111',
  'd2222222-2222-2222-2222-222222222222',
  'd3333333-3333-3333-3333-333333333333',
  'd4444444-4444-4444-4444-444444444444',
  'd5555555-5555-5555-5555-555555555555',
]);

const VALID_SUBJ_IDS = new Set([
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555',
  'c6666666-6666-6666-6666-666666666666',
  'c7777777-7777-7777-7777-777777777777',
  'c8888888-8888-8888-8888-888888888888',
  'c9999999-9999-9999-9999-999999999999',
  'caaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'cbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
]);

function sanitizeDepartmentId(id?: string | null): string | null {
  if (!id) return null;
  const trimmed = id.trim();
  if (VALID_DEPT_IDS.has(trimmed)) return trimmed;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return VALID_DEPT_IDS.has(trimmed.toLowerCase()) ? trimmed.toLowerCase() : null;
  }
  return null;
}

function sanitizeSubjectId(id?: string | null): string | null {
  if (!id) return null;
  let trimmed = id.trim();
  // Map s... to c... if from old mock format
  if (/^s([0-9a-f0-9]{7}-[0-9a-f0-9]{4}-[0-9a-f0-9]{4}-[0-9a-f0-9]{4}-[0-9a-f0-9]{12})$/i.test(trimmed)) {
    trimmed = 'c' + trimmed.slice(1);
  }
  if (VALID_SUBJ_IDS.has(trimmed.toLowerCase())) {
    return trimmed.toLowerCase();
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return VALID_SUBJ_IDS.has(trimmed.toLowerCase()) ? trimmed.toLowerCase() : null;
  }
  return null;
}

const isValidUUID = (str?: string | null): boolean =>
  Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

export const userService = {
  async getProfiles(callerProfile: Profile | null): Promise<Profile[]> {
    if (isFirebaseAuthenticated()) {
      // Automatically transfer all previously created school accounts into Firebase (runs once via sentinel flag)
      await firestoreService.syncLegacyProfilesToFirebase(callerProfile).catch((err) => {
        console.warn('[Firebase] Auto-sync legacy profiles warning:', err);
      });

      const fbProfiles = await firestoreService.getProfiles(callerProfile);
      // Only treat Firestore as complete when it contains more than just a single bootstrap admin profile
      if (fbProfiles && fbProfiles.length > 1) {
        MockDatabaseStore.getInstance().syncAllProfilesFromLive(fbProfiles);
        return fbProfiles;
      }
    }

    await ensureSupabaseConfigLoaded();

    // 1. Prioritize /api/users because it merges the persistent multi-department mapping (userDepartmentsMap)
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const enriched = json.data.map((u: Profile) => {
            const deptIds = getUserDepartmentIds(u);
            return {
              ...u,
              department_ids: deptIds,
            };
          });
          MockDatabaseStore.getInstance().syncAllProfilesFromLive(enriched);
          return enriched;
        }
      }
    } catch (e) {
      console.warn('Fetch /api/users failed, falling back to Supabase client:', e);
    }

    // 2. Direct Supabase query fallback
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('profiles')
          .select(`
            id,
            full_name,
            email,
            avatar_url,
            department_id,
            subject_id,
            role,
            status,
            password,
            created_at,
            updated_at,
            department:departments!profiles_department_id_fkey(id, name, description),
            subject:subjects!profiles_subject_id_fkey(id, name, code)
          `)
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const enriched = data.map((u: any) => {
            const deptIds = getUserDepartmentIds(u);
            return {
              ...u,
              department_ids: deptIds,
            };
          });
          MockDatabaseStore.getInstance().syncAllProfilesFromLive(enriched as any);
          return enriched as any;
        }
        if (error) {
          console.warn('[Supabase] getProfiles error:', error.message);
        }
      } catch (err: any) {
        console.warn('Supabase query failed:', err);
      }
    }

    return MockDatabaseStore.getInstance().getProfiles(callerProfile || null);
  },

  async getProfileById(id: string, callerProfile: Profile | null): Promise<Profile | null> {
    await ensureSupabaseConfigLoaded();

    // 1. Try /api/users first for multi-department resolution
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const found = json.data.find((p: any) => p.id === id);
          if (found) {
            found.department_ids = getUserDepartmentIds(found);
            MockDatabaseStore.getInstance().syncProfileFromLive(found);
            return found;
          }
        }
      }
    } catch {}

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('profiles')
          .select(`
            id,
            full_name,
            email,
            avatar_url,
            department_id,
            subject_id,
            role,
            status,
            password,
            created_at,
            updated_at,
            department:departments!profiles_department_id_fkey(id, name, description),
            subject:subjects!profiles_subject_id_fkey(id, name, code)
          `)
          .eq('id', id)
          .maybeSingle();

        if (!error && data) {
          const enriched = {
            ...data,
            department_ids: getUserDepartmentIds(data as any),
          };
          MockDatabaseStore.getInstance().syncProfileFromLive(enriched as any);
          return enriched as any;
        }
      } catch (err: any) {
        console.warn('Supabase query failed for single profile:', err);
      }
    }

    return MockDatabaseStore.getInstance().getProfileById(id, callerProfile);
  },

  async updateProfile(
    targetUserId: string,
    updates: Partial<Profile>,
    callerProfile: Profile | null
  ): Promise<Profile> {
    await ensureSupabaseConfigLoaded();

    const rawDeptIds = Array.isArray(updates.department_ids) ? updates.department_ids : null;
    if (rawDeptIds && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`user_department_ids_${targetUserId}`, JSON.stringify(rawDeptIds));
      } catch {}
    }

    const updatePayload: Record<string, any> = {
      ...updates,
      updated_at: new Date().toISOString(),
    };
    delete updatePayload.department;
    delete updatePayload.subject;
    delete updatePayload.department_ids;

    if (updatePayload.department_id !== undefined) {
      updatePayload.department_id = sanitizeDepartmentId(updatePayload.department_id);
    }
    if (updatePayload.subject_id !== undefined) {
      updatePayload.subject_id = sanitizeSubjectId(updatePayload.subject_id);
    }

    let updatedProfile: Profile | null = null;
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('profiles')
          .update(updatePayload)
          .eq('id', targetUserId)
          .select(`
            id,
            full_name,
            email,
            avatar_url,
            department_id,
            subject_id,
            role,
            status,
            password,
            created_at,
            updated_at,
            department:departments!profiles_department_id_fkey(id, name, description),
            subject:subjects!profiles_subject_id_fkey(id, name, code)
          `)
          .single();

        if (!error && data) {
          updatedProfile = data as any;
        }
      } catch (err: any) {
        console.warn('[Supabase] updateProfile error, trying /api/users:', err);
      }
    }

    // Always inform server /api/users to maintain persistent userDepartmentsMap
    try {
      const serverPayload: any = { ...updatePayload };
      if (rawDeptIds) {
        serverPayload.department_ids = rawDeptIds;
      }
      const res = await fetch(`/api/users/${targetUserId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serverPayload),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          if (!updatedProfile) {
            updatedProfile = json.data;
          } else if (Array.isArray(json.data.department_ids)) {
            updatedProfile.department_ids = json.data.department_ids;
          }
        }
      }
    } catch (e) {
      console.warn('PUT /api/users failed:', e);
    }

    if (updatedProfile) {
      if (rawDeptIds && rawDeptIds.length > 0) {
        updatedProfile.department_ids = rawDeptIds;
      } else if (!updatedProfile.department_ids || updatedProfile.department_ids.length === 0) {
        updatedProfile.department_ids = getUserDepartmentIds(updatedProfile);
      }
      if (isFirebaseAuthenticated()) {
        await firestoreService.upsertProfile(updatedProfile).catch((e) =>
          console.warn('[Firebase] upsertProfile sync warning:', e)
        );
      }
      MockDatabaseStore.getInstance().syncProfileFromLive(updatedProfile);
      realtimeService.broadcastLocalChange('profiles', 'UPDATE', updatedProfile);
      return updatedProfile;
    }

    if (isFirebaseAuthenticated()) {
      const fbUpdated = await firestoreService.upsertProfile({
        ...updates,
        id: targetUserId,
        department_ids: rawDeptIds || updates.department_ids,
      });
      MockDatabaseStore.getInstance().syncProfileFromLive(fbUpdated);
      realtimeService.broadcastLocalChange('profiles', 'UPDATE', fbUpdated);
      return fbUpdated;
    }

    const localUpdated = MockDatabaseStore.getInstance().updateProfile(targetUserId, updates, callerProfile);
    if (rawDeptIds && rawDeptIds.length > 0) {
      localUpdated.department_ids = rawDeptIds;
    }
    realtimeService.broadcastLocalChange('profiles', 'UPDATE', localUpdated);
    return localUpdated;
  },

  async updateStatus(
    targetUserId: string,
    status: UserStatus,
    callerProfile: Profile | null
  ): Promise<Profile> {
    return this.updateProfile(targetUserId, { status }, callerProfile);
  },

  async updateRole(
    targetUserId: string,
    role: UserRole,
    callerProfile: Profile | null
  ): Promise<Profile> {
    return this.updateProfile(targetUserId, { role }, callerProfile);
  },

  async createProfile(
    data: {
      id?: string;
      full_name: string;
      email: string;
      role: UserRole;
      status: UserStatus;
      department_id: string | null;
      department_ids?: string[];
      subject_id: string | null;
      avatar_url?: string;
    },
    callerProfile: Profile | null,
    initialPassword?: string
  ): Promise<Profile> {
    await ensureSupabaseConfigLoaded();
    const cleanDeptId = sanitizeDepartmentId(data.department_id);
    const cleanSubjId = sanitizeSubjectId(data.subject_id);
    const pwdToStore = (initialPassword && initialPassword.trim()) ? initialPassword.trim() : 'Giaovien@123';
    const id = data.id && isValidUUID(data.id) ? data.id : crypto.randomUUID();

    const client = getSupabaseClient();
    let savedProfile: Profile | null = null;
    let lastError: string | null = null;

    if (Array.isArray(data.department_ids) && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`user_department_ids_${id}`, JSON.stringify(data.department_ids));
      } catch {}
    }

    if (client) {
      try {
        const { data: inserted, error } = await client
          .from('profiles')
          .insert({
            id,
            full_name: data.full_name.trim(),
            email: data.email.trim().toLowerCase(),
            role: data.role,
            status: data.status,
            department_id: cleanDeptId,
            subject_id: cleanSubjId,
            avatar_url: data.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.full_name)}`,
            password: pwdToStore,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select(`
            id,
            full_name,
            email,
            avatar_url,
            department_id,
            subject_id,
            role,
            status,
            password,
            created_at,
            updated_at,
            department:departments!profiles_department_id_fkey(id, name, description),
            subject:subjects!profiles_subject_id_fkey(id, name, code)
          `)
          .single();

        if (!error && inserted) {
          savedProfile = inserted as unknown as Profile;
        } else if (error) {
          lastError = error.message;
          console.warn('[Supabase] createProfile error:', error.message);
        }
      } catch (err: any) {
        lastError = err?.message || String(err);
        console.warn('[Supabase] createProfile exception:', err);
      }
    }

    // Inform server /api/users to maintain persistent userDepartmentsMap
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          full_name: data.full_name,
          email: data.email,
          role: data.role,
          status: data.status,
          department_id: cleanDeptId,
          department_ids: data.department_ids,
          subject_id: cleanSubjId,
          avatar_url: data.avatar_url,
          password: pwdToStore,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          if (!savedProfile) {
            savedProfile = json.data as Profile;
          } else if (Array.isArray(json.data.department_ids)) {
            savedProfile.department_ids = json.data.department_ids;
          }
        } else if (json.message && !savedProfile) {
          lastError = json.message;
        }
      } else if (!savedProfile) {
        const errData = await res.json().catch(() => ({}));
        lastError = errData.message || `Server error (${res.status})`;
      }
    } catch (apiErr: any) {
      if (!savedProfile) lastError = apiErr?.message || String(apiErr);
      console.warn('POST /api/users fallback failed:', apiErr);
    }

    if (savedProfile) {
      if (Array.isArray(data.department_ids) && data.department_ids.length > 0) {
        savedProfile.department_ids = data.department_ids;
      } else if (!savedProfile.department_ids || savedProfile.department_ids.length === 0) {
        savedProfile.department_ids = getUserDepartmentIds(savedProfile);
      }
      if (isFirebaseAuthenticated()) {
        await firestoreService.upsertProfile(savedProfile).catch((e) =>
          console.warn('[Firebase] createProfile sync warning:', e)
        );
      }
      MockDatabaseStore.getInstance().syncProfileFromLive(savedProfile, pwdToStore);
      realtimeService.broadcastLocalChange('profiles', 'INSERT', savedProfile);
      return savedProfile;
    }

    if (isFirebaseAuthenticated()) {
      const fbCreated = await firestoreService.upsertProfile({
        id,
        full_name: data.full_name.trim(),
        email: data.email.trim().toLowerCase(),
        role: data.role,
        status: data.status,
        department_id: cleanDeptId,
        department_ids: data.department_ids || (cleanDeptId ? [cleanDeptId] : []),
        subject_id: cleanSubjId,
        avatar_url: data.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.full_name)}`,
      });
      MockDatabaseStore.getInstance().syncProfileFromLive(fbCreated, pwdToStore);
      realtimeService.broadcastLocalChange('profiles', 'INSERT', fbCreated);
      return fbCreated;
    }

    // If online was attempted and failed, do not silently swallow unless strictly offline
    if (lastError && (lastError.includes('duplicate key') || lastError.includes('already exists') || lastError.includes('đã tồn tại'))) {
      throw new Error(`Email ${data.email} đã tồn tại trong hệ thống.`);
    }

    // Offline fallback to mockStore
    const localProfile = MockDatabaseStore.getInstance().createProfile(
      {
        full_name: data.full_name,
        email: data.email,
        role: data.role,
        status: data.status,
        department_id: cleanDeptId,
        department_ids: data.department_ids,
        subject_id: cleanSubjId,
        avatar_url: data.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.full_name)}`,
      },
      callerProfile,
      pwdToStore
    );
    realtimeService.broadcastLocalChange('profiles', 'INSERT', localProfile);
    return localProfile;
  },

  async resetPassword(
    targetUserId: string,
    newPassword: string,
    callerProfile: Profile | null
  ): Promise<{ success: boolean; newPassword: string; user?: Profile }> {
    await ensureSupabaseConfigLoaded();
    const client = getSupabaseClient();
    const trimmed = newPassword.trim();

    if (client) {
      try {
        await client
          .from('profiles')
          .update({ password: trimmed, updated_at: new Date().toISOString() })
          .eq('id', targetUserId);
      } catch (err) {
        console.warn('Live reset password error, trying /api/users:', err);
      }
    }

    try {
      await fetch(`/api/users/${targetUserId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: trimmed }),
      });
    } catch {
      // ignore
    }

    MockDatabaseStore.getInstance().setUserPassword(targetUserId, trimmed);
    realtimeService.broadcastLocalChange('profiles', 'UPDATE', { id: targetUserId, password: trimmed });
    return MockDatabaseStore.getInstance().resetPassword(targetUserId, newPassword, callerProfile);
  },

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    callerProfile: Profile | null
  ): Promise<{ success: boolean; message: string }> {
    await ensureSupabaseConfigLoaded();
    const client = getSupabaseClient();
    const trimmedNew = newPassword.trim();

    if (client) {
      try {
        await client
          .from('profiles')
          .update({ password: trimmedNew, updated_at: new Date().toISOString() })
          .eq('id', userId);
      } catch (err) {
        console.warn('Live change password error:', err);
      }
    }

    try {
      await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: trimmedNew }),
      });
    } catch {
      // ignore
    }

    MockDatabaseStore.getInstance().setUserPassword(userId, trimmedNew);
    realtimeService.broadcastLocalChange('profiles', 'UPDATE', { id: userId, password: trimmedNew });
    return MockDatabaseStore.getInstance().changeOwnPassword(userId, currentPassword, newPassword);
  },

  async deleteProfile(
    userId: string,
    callerProfile: Profile | null
  ): Promise<void> {
    if (isFirebaseAuthenticated()) {
      await firestoreService.deleteProfile(userId);
    }

    await ensureSupabaseConfigLoaded();
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client.from('profiles').delete().eq('id', userId);
        if (!error) {
          MockDatabaseStore.getInstance().deleteProfile(userId, callerProfile);
          realtimeService.broadcastLocalChange('profiles', 'DELETE', { id: userId });
          return;
        }
      } catch (err: any) {
        console.warn('Supabase delete profile failed, trying /api/users:', err);
      }
    }

    try {
      await fetch(`/api/users/${userId}`, { method: 'DELETE' });
    } catch {
      // ignore
    }

    MockDatabaseStore.getInstance().deleteProfile(userId, callerProfile);
    realtimeService.broadcastLocalChange('profiles', 'DELETE', { id: userId });
  },
};
