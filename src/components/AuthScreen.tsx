import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  Database,
  CheckCircle2,
  AlertCircle,
  Cloud,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import { SupabaseConnectionConfig, UserAccount } from '../types';
import {
  getStoredAccounts,
  saveStoredAccounts,
  saveStoredSession,
  getSupabaseConfig,
  saveSupabaseConfig,
  getSupabaseClient,
} from '../lib/storage';
import { generateId, hashPassword } from '../lib/formatters';

interface AuthScreenProps {
  onAuthenticated: (account: UserAccount) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const existingAccounts = getStoredAccounts();
  const [mode, setMode] = useState<'login' | 'register' | 'cloud'>(
    existingAccounts.length === 0 ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [sbConfig, setSbConfig] = useState<SupabaseConnectionConfig>(() =>
    getSupabaseConfig()
  );
  const [sbSuccess, setSbSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        setError('Preencha seu e-mail e sua senha.');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.');
        setLoading(false);
        return;
      }

      const client = getSupabaseClient();

      if (client && sbConfig.enabled) {
        if (mode === 'register') {
          const { data, error: sbErr } = await client.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { full_name: name.trim() || cleanEmail } },
          });
          if (sbErr) throw new Error(sbErr.message);
          const userId = data.user?.id || generateId();
          const account: UserAccount = {
            id: userId,
            name: name.trim() || cleanEmail.split('@')[0],
            email: cleanEmail,
            createdAt: new Date().toISOString(),
            authMode: 'supabase',
          };
          saveStoredSession(account);
          onAuthenticated(account);
          return;
        } else {
          const { data, error: sbErr } = await client.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (sbErr) throw new Error(sbErr.message);
          const userId = data.user?.id || generateId();
          const account: UserAccount = {
            id: userId,
            name:
              (data.user?.user_metadata?.full_name as string) ||
              cleanEmail.split('@')[0],
            email: cleanEmail,
            createdAt: new Date().toISOString(),
            authMode: 'supabase',
          };
          saveStoredSession(account);
          onAuthenticated(account);
          return;
        }
      }

      const accounts = getStoredAccounts();
      const pwdHash = await hashPassword(password);

      if (mode === 'register') {
        if (!name.trim()) {
          setError('Informe seu nome para criar sua conta.');
          setLoading(false);
          return;
        }
        const exists = accounts.find((a) => a.email === cleanEmail);
        if (exists) {
          setError('Este e-mail já está cadastrado. Use a aba "Entrar".');
          setLoading(false);
          return;
        }

        const newAccount: UserAccount = {
          id: generateId(),
          name: name.trim(),
          email: cleanEmail,
          passwordHash: pwdHash,
          createdAt: new Date().toISOString(),
          authMode: 'local',
        };

        const updated = [...accounts, newAccount];
        saveStoredAccounts(updated);
        saveStoredSession(newAccount);
        onAuthenticated(newAccount);
      } else {
        const found = accounts.find((a) => a.email === cleanEmail);
        if (!found || found.passwordHash !== pwdHash) {
          setError('E-mail ou senha incorretos.');
          setLoading(false);
          return;
        }
        saveStoredSession(found);
        onAuthenticated(found);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao processar autenticação.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSbSuccess('');
    const updated: SupabaseConnectionConfig = {
      ...sbConfig,
      url: sbConfig.url.trim(),
      anonKey: sbConfig.anonKey.trim(),
      enabled: Boolean(sbConfig.url.trim() && sbConfig.anonKey.trim()),
    };
    saveSupabaseConfig(updated);
    setSbConfig(updated);
    setSbSuccess(
      updated.enabled
        ? 'Conexão Supabase salva e ativada! Agora você pode entrar ou criar conta sincronizada na nuvem.'
        : 'Modo de persistência local (IndexedDB + Auto-Save) mantido.'
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-6 sm:p-8 text-white">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
              <ShieldCheck className="w-7 h-7 text-indigo-200" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                Central de Gestão
              </h1>
              <p className="text-xs text-indigo-200 font-medium">
                Empresas • Negócios • Vendas • Rotina Pessoal
              </p>
            </div>
          </div>
          <p className="text-sm text-indigo-100 leading-relaxed">
            Seu painel central 100% real, sem dados fictícios, com salvamento
            automático e sincronização segura.
          </p>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-3.5 text-center transition-colors ${
              mode === 'login'
                ? 'bg-white text-indigo-700 border-b-2 border-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-3.5 text-center transition-colors ${
              mode === 'register'
                ? 'bg-white text-indigo-700 border-b-2 border-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Criar Conta
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('cloud');
              setError('');
            }}
            className={`py-3.5 text-center transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'cloud'
                ? 'bg-white text-indigo-700 border-b-2 border-indigo-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cloud className="w-4 h-4" />
            Supabase
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'cloud' ? (
            <form onSubmit={handleSaveSupabase} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900 leading-relaxed">
                <strong>Banco de Dados Persistente:</strong> Seus dados são
                salvos automaticamente no banco local (IndexedDB + LocalStorage).
                Para sincronizar entre celular e computador via{' '}
                <strong>Supabase / Lovable Cloud</strong>, insira a URL e a
                Anon Key do seu projeto abaixo.
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                  URL do Projeto Supabase
                </label>
                <input
                  type="url"
                  value={sbConfig.url}
                  onChange={(e) =>
                    setSbConfig({ ...sbConfig, url: e.target.value })
                  }
                  placeholder="https://seu-projeto.supabase.co"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                  Chave Pública (Anon / Public Key)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={sbConfig.anonKey}
                    onChange={(e) =>
                      setSbConfig({ ...sbConfig, anonKey: e.target.value })
                    }
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>
              </div>

              {sbSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{sbSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-600/20 transition flex items-center justify-center gap-2"
              >
                <Database className="w-4 h-4" />
                Salvar Configuração de Banco
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">
                    Seu Nome Completo
                  </label>
                  <div className="relative">
                    <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Carlos Mendes"
                      className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-300 text-base focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">
                  Seu E-mail
                </label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@empresa.com.br"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-300 text-base focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1.5">
                  Senha de Acesso
                </label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-300 text-base focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2"
              >
                <span>
                  {loading
                    ? 'Autenticando...'
                    : mode === 'register'
                    ? 'Criar Minha Central Agora'
                    : 'Entrar no Painel'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>

              {existingAccounts.length > 0 && mode === 'login' && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500 mb-2 font-medium">
                    Contas salvas neste dispositivo:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {existingAccounts.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setEmail(acc.email)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-medium transition"
                      >
                        {acc.name} ({acc.email})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
