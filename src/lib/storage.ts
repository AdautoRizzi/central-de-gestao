import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AppDatabaseState,
  SupabaseConnectionConfig,
  UserAccount,
} from '../types';

const STORAGE_PREFIX = 'central_gestao_v1_';
const ACCOUNTS_KEY = `${STORAGE_PREFIX}accounts`;
const SESSION_KEY = `${STORAGE_PREFIX}current_session`;
const SUPABASE_CONFIG_KEY = `${STORAGE_PREFIX}supabase_config`;
const IDB_NAME = 'CentralDeGestaoDB';
const IDB_STORE = 'user_workspaces';

export const EMPTY_DATABASE_STATE: AppDatabaseState = {
  companies: [],
  tasks: [],
  contacts: [],
  purchases: [],
  sales: [],
  deliveries: [],
  socialPosts: [],
  routines: [],
  medications: [],
  reminders: [],
  activityLogs: [],
};

// Configuração Supabase (suporta variáveis de ambiente ou configuração direta na interface)
export function getSupabaseConfig(): SupabaseConnectionConfig {
  const envUrl =
    import.meta.env.VITE_SUPABASE_URL ||
    'https://mfoidderwfnaljgeohqt.supabase.co';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  try {
    const saved = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as SupabaseConnectionConfig;
      return {
        url: parsed.url || envUrl,
        anonKey: parsed.anonKey || envKey,
        enabled: Boolean(parsed.url && parsed.anonKey && parsed.enabled),
        lastSyncAt: parsed.lastSyncAt || null,
        syncError: parsed.syncError || null,
      };
    }
  } catch {
    // ignore
  }

  return {
    url: envUrl,
    anonKey: envKey,
    enabled: Boolean(envUrl && envKey),
    lastSyncAt: null,
    syncError: null,
  };
}

export function saveSupabaseConfig(config: SupabaseConnectionConfig): void {
  localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
  cachedClient = null;
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.enabled || !cfg.url || !cfg.anonKey) return null;
  if (!cachedClient) {
    try {
      cachedClient = createClient(cfg.url.trim(), cfg.anonKey.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });
    } catch {
      return null;
    }
  }
  return cachedClient;
}

function getWorkspaceKey(userId: string): string {
  return `${STORAGE_PREFIX}workspace_${userId}`;
}

function openIndexedDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveWorkspaceToStorage(
  userId: string,
  state: AppDatabaseState
): Promise<void> {
  const key = getWorkspaceKey(userId);
  const serialized = JSON.stringify(state);
  try {
    localStorage.setItem(key, serialized);
  } catch (err) {
    console.error('Erro ao salvar no localStorage:', err);
  }

  try {
    const idb = await openIndexedDB();
    if (idb) {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, key);
    }
  } catch {
    // fallback silencioso para localStorage
  }
}

export async function loadWorkspaceFromStorage(
  userId: string
): Promise<AppDatabaseState> {
  const key = getWorkspaceKey(userId);

  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...EMPTY_DATABASE_STATE, ...parsed };
    }
  } catch {
    // tenta IndexedDB
  }

  try {
    const idb = await openIndexedDB();
    if (idb) {
      const fromIdb = await new Promise<AppDatabaseState | null>((resolve) => {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (fromIdb) {
        return { ...EMPTY_DATABASE_STATE, ...fromIdb };
      }
    }
  } catch {
    // ignore
  }

  return { ...EMPTY_DATABASE_STATE };
}

export function getStoredAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredAccounts(accounts: UserAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getStoredSession(): UserAccount | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(account: UserAccount | null): void {
  if (!account) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(account));
  }
}

export async function syncStateWithSupabase(
  userId: string,
  state: AppDatabaseState
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  try {
    if (state.companies.length > 0) {
      const rows = state.companies.map((c) => ({
        id: c.id,
        user_id: userId,
        name: c.name,
        type: c.type,
        cnpj_or_doc: c.cnpjOrDoc,
        sector: c.sector,
        color: c.color,
        description: c.description,
        active: c.active,
        updated_at: c.updatedAt,
      }));
      const { error } = await client.from('companies').upsert(rows);
      if (error) throw error;
    }

    if (state.tasks.length > 0) {
      const rows = state.tasks.map((t) => ({
        id: t.id,
        user_id: userId,
        company_id: t.companyId,
        title: t.title,
        description: t.description,
        due_date: t.dueDate,
        due_time: t.dueTime,
        priority: t.priority,
        status: t.status,
        category: t.category,
        completed_at: t.completedAt,
        updated_at: t.updatedAt,
      }));
      const { error } = await client.from('tasks').upsert(rows);
      if (error) throw error;
    }

    const cfg = getSupabaseConfig();
    saveSupabaseConfig({
      ...cfg,
      lastSyncAt: new Date().toISOString(),
      syncError: null,
    });

    return { ok: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Falha ao sincronizar com Supabase';
    const cfg = getSupabaseConfig();
    saveSupabaseConfig({
      ...cfg,
      syncError: message,
    });
    return { ok: false, error: message };
  }
}
