import { getSupabaseClient } from '../lib/supabase/client';
import { MockDatabaseStore } from '../lib/supabase/mockStore';
import { isFirebaseAuthenticated } from '../lib/firebase/client';
import { firestoreService } from '../lib/firebase/firestoreService';
import { ResourceType, Profile } from '../types';

export const resourceTypeService = {
  async getResourceTypes(
    callerProfile: Profile | null,
    includeInactive = false
  ): Promise<ResourceType[]> {
    if (isFirebaseAuthenticated()) {
      const fbTypes = await firestoreService.getResourceTypes(includeInactive);
      if (fbTypes && fbTypes.length > 0) {
        return fbTypes;
      }
    }

    const client = getSupabaseClient();
    if (client && callerProfile) {
      try {
        let query = client.from('resource_types').select('*').order('name');
        if (!includeInactive) {
          query = query.eq('is_active', true);
        }
        const { data, error } = await query;

        if (!error && data && data.length > 0) {
          return data as ResourceType[];
        }
      } catch (e) {
        console.warn('Supabase getResourceTypes failed:', e);
      }
    }

    return MockDatabaseStore.getInstance().getResourceTypes(callerProfile, includeInactive);
  },

  async createResourceType(
    payload: { name: string; code?: string | null; description?: string | null; is_active?: boolean },
    callerProfile: Profile | null
  ): Promise<ResourceType> {
    if (isFirebaseAuthenticated()) {
      return firestoreService.saveResourceType(
        {
          id: crypto.randomUUID(),
          name: payload.name.trim(),
          code: payload.code ? payload.code.trim().toUpperCase() : null,
          description: payload.description ? payload.description.trim() : null,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
        },
        true
      );
    }

    const client = getSupabaseClient();
    if (client && callerProfile) {
      try {
        const { data, error } = await client
          .from('resource_types')
          .insert({
            name: payload.name.trim(),
            code: payload.code ? payload.code.trim().toUpperCase() : null,
            description: payload.description ? payload.description.trim() : null,
            is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
          })
          .select('*')
          .single();

        if (!error && data) {
          return data as ResourceType;
        }
      } catch (e) {
        console.warn('Supabase createResourceType fallback:', e);
      }
    }

    return MockDatabaseStore.getInstance().createResourceType(payload, callerProfile);
  },

  async updateResourceType(
    id: string,
    updates: { name?: string; code?: string | null; description?: string | null; is_active?: boolean },
    callerProfile: Profile | null
  ): Promise<ResourceType> {
    if (isFirebaseAuthenticated()) {
      return firestoreService.saveResourceType(
        {
          id,
          name: updates.name?.trim() || 'Học liệu số',
          code: updates.code !== undefined ? (updates.code ? updates.code.trim().toUpperCase() : null) : null,
          description: updates.description !== undefined ? updates.description : null,
          is_active: updates.is_active !== undefined ? Boolean(updates.is_active) : true,
        },
        false
      );
    }

    const client = getSupabaseClient();
    if (client && callerProfile) {
      try {
        const { data, error } = await client
          .from('resource_types')
          .update(updates)
          .eq('id', id)
          .select('*')
          .single();

        if (!error && data) {
          return data as ResourceType;
        }
      } catch (e) {
        console.warn('Supabase updateResourceType fallback:', e);
      }
    }

    return MockDatabaseStore.getInstance().updateResourceType(id, updates, callerProfile);
  },

  async deleteResourceType(id: string, callerProfile: Profile | null): Promise<void> {
    if (isFirebaseAuthenticated()) {
      await firestoreService.deleteResourceType(id);
      return;
    }

    const client = getSupabaseClient();
    if (client && callerProfile) {
      try {
        const { error } = await client.from('resource_types').delete().eq('id', id);
        if (!error) return;
      } catch (e) {
        console.warn('Supabase deleteResourceType fallback:', e);
      }
    }

    MockDatabaseStore.getInstance().deleteResourceType(id, callerProfile);
  },

  async toggleResourceTypeActive(id: string, callerProfile: Profile | null): Promise<ResourceType> {
    if (isFirebaseAuthenticated()) {
      const existing = (await firestoreService.getResourceTypes(true))?.find((r) => r.id === id);
      if (existing) {
        return firestoreService.saveResourceType({ ...existing, is_active: !existing.is_active }, false);
      }
    }
    return MockDatabaseStore.getInstance().toggleResourceTypeActive(id, callerProfile);
  },
};

