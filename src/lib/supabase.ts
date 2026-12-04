import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { DbConnectionMode, SupabaseConfig } from '../types/carpool';

const STORAGE_CONFIG_KEY = 'inhatc_supabase_config_v1';

export const DEFAULT_SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://nfudejviyxyumzbfrpgi.supabase.co';

export const DEFAULT_SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_RDoHdCR_7MVgbo5BMgEZdQ_bvIzowfz';

export function getSavedSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url && parsed.anonKey) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  try {
    localStorage.setItem(
      STORAGE_CONFIG_KEY,
      JSON.stringify({
        url: config.url.trim(),
        anonKey: config.anonKey.trim(),
      })
    );
  } catch {
    // ignore
  }
  supabaseClientInstance = null;
}

export function resetSupabaseConfig(): SupabaseConfig {
  try {
    localStorage.removeItem(STORAGE_CONFIG_KEY);
  } catch {
    // ignore
  }
  supabaseClientInstance = null;
  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
}

let supabaseClientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClientInstance) {
    const cfg = getSavedSupabaseConfig();
    supabaseClientInstance = createClient(cfg.url, cfg.anonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return supabaseClientInstance;
}

export async function probeSupabaseConnection(): Promise<{
  mode: DbConnectionMode;
  message: string;
  missingTables: string[];
}> {
  const client = getSupabaseClient();
  const requiredTables = [
    'profiles',
    'carpool_rooms',
    'room_participants',
    'chat_messages',
    'settlements',
    'reviews',
  ];
  const missingTables: string[] = [];

  try {
    const checks = await Promise.all(
      requiredTables.map(async (table) => {
        const { error } = await client.from(table).select('id', { count: 'exact', head: true }).limit(1);
        return { table, error };
      })
    );

    let hasPermissionIssue = false;
    for (const check of checks) {
      if (check.error) {
        if (check.error.code === 'PGRST205' || check.error.message?.includes('Could not find the table')) {
          missingTables.push(check.table);
        } else if (check.error.code === '42501') {
          hasPermissionIssue = true;
          missingTables.push(`${check.table}(권한 필요)`);
        }
      }
    }

    if (missingTables.length === 0) {
      return {
        mode: 'live',
        message: 'Supabase 실시간 데이터베이스 연결됨',
        missingTables: [],
      };
    }

    return {
      mode: 'needs_schema',
      message: hasPermissionIssue
        ? 'Supabase 테이블 생성 및 anon 권한 SQL 실행 필요 (로컬 실시간 동기화 모드로 정상 동작 중)'
        : 'Supabase 카풀 테이블 초기화 필요 (로컬 실시간 동기화 모드로 정상 동작 중)',
      missingTables,
    };
  } catch {
    return {
      mode: 'offline',
      message: '오프라인 동기화 모드로 동작 중',
      missingTables: requiredTables,
    };
  }
}

export async function uploadCarpoolImage(
  file: File,
  folder: 'student-cards' | 'chat' | 'receipts'
): Promise<string> {
  const client = getSupabaseClient();
  const ext = file.name.split('.').pop() || 'png';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  try {
    const { data, error } = await client.storage.from('carpool-images').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (!error && data) {
      const { data: publicUrlData } = client.storage.from('carpool-images').getPublicUrl(data.path);
      if (publicUrlData?.publicUrl) {
        return publicUrlData.publicUrl;
      }
    }
  } catch {
    // Fallback to local data URL when storage bucket is not yet provisioned
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('이미지 읽기에 실패했습니다.'));
    reader.readAsDataURL(file);
  });
}
