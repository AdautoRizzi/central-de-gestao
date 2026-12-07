import React, { useState } from 'react';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  Power,
  Send,
  Download,
  Upload,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AppDatabaseState,
  Reminder,
  ReminderRecurrence,
  SupabaseConnectionConfig,
} from '../types';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  syncStateWithSupabase,
} from '../lib/storage';
import {
  NotificationDiagnostics,
  triggerNativeOrFallbackNotification,
} from '../lib/notifications';
import { formatDateTimeBR, getTodayISO } from '../lib/formatters';

interface SettingsRemindersModuleProps {
  userId: string;
  db: AppDatabaseState;
  notificationDiag: NotificationDiagnostics;
  onRequestNotificationPermission: () => void;
  onSaveReminder: (
    r: Omit<
      Reminder,
      | 'id'
      | 'userId'
      | 'lastTriggeredKey'
      | 'deliveryStatus'
      | 'deliveryStatusReason'
      | 'createdAt'
      | 'updatedAt'
    >,
    existingId?: string
  ) => void;
  onToggleReminderEnabled: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onImportDatabase: (newDb: AppDatabaseState) => void;
}

export const SettingsRemindersModule: React.FC<
  SettingsRemindersModuleProps
> = ({
  userId,
  db,
  notificationDiag,
  onRequestNotificationPermission,
  onSaveReminder,
  onToggleReminderEnabled,
  onDeleteReminder,
  onImportDatabase,
}) => {
  const today = getTodayISO();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [module, setModule] = useState<Reminder['module']>('geral');
  const [period, setPeriod] = useState<Reminder['period']>('manha');
  const [timeOfDay, setTimeOfDay] = useState('09:00');
  const [specificDate, setSpecificDate] = useState(today);
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('diario');
  const [companyId, setCompanyId] = useState('');

  const [sbConfig, setSbConfig] = useState<SupabaseConnectionConfig>(() =>
    getSupabaseConfig()
  );
  const [syncMessage, setSyncMessage] = useState('');
  const [testResultMsg, setTestResultMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setModule('geral');
    setPeriod('manha');
    setTimeOfDay('09:00');
    setSpecificDate(today);
    setRecurrence('diario');
    setCompanyId('');
  };

  const handleReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSaveReminder(
      {
        companyId: companyId || null,
        title: title.trim(),
        body: body.trim(),
        module,
        period,
        timeOfDay: timeOfDay || '09:00',
        specificDate: specificDate || today,
        recurrence,
        enabled: true,
      },
      editingId || undefined
    );
    resetForm();
  };

  const handleTestNotification = async () => {
    const res = await triggerNativeOrFallbackNotification(
      'Teste de Alerta — Central de Gestão',
      'Sua central está pronta para disparar lembretes recorrentes!'
    );
    setTestResultMsg(`${res.status.toUpperCase()}: ${res.reason}`);
  };

  const handleSaveSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig: SupabaseConnectionConfig = {
      ...sbConfig,
      url: sbConfig.url.trim(),
      anonKey: sbConfig.anonKey.trim(),
      enabled: Boolean(sbConfig.url.trim() && sbConfig.anonKey.trim()),
    };
    saveSupabaseConfig(nextConfig);
    setSbConfig(nextConfig);

    if (nextConfig.enabled) {
      setSyncMessage('Sincronizando dados com Supabase...');
      const res = await syncStateWithSupabase(userId, db);
      if (res.ok) {
        setSyncMessage('Sincronização com Supabase concluída com sucesso!');
        setSbConfig(getSupabaseConfig());
      } else {
        setSyncMessage(`Aviso na sincronização: ${res.error}`);
      }
    } else {
      setSyncMessage(
        'Modo de salvamento automático local (IndexedDB + LocalStorage) ativo.'
      );
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-central-de-gestao-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onImportDatabase(parsed);
      } catch {
        alert('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl p-5 sm:p-6 border ${
          notificationDiag.canDeliverNative
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {notificationDiag.canDeliverNative ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-7 h-7 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Status de Entrega de Notificações e Segundo Plano
              </h2>
              <p className="text-xs text-slate-700 mt-1">
                {notificationDiag.statusMessage}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-lg bg-white/80 border border-slate-200">
                  API Web Notification:{' '}
                  {notificationDiag.supported ? 'Suportada' : 'Não suportada'}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/80 border border-slate-200">
                  Permissão Atual: {notificationDiag.permission}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/80 border border-slate-200">
                  Service Worker (Segundo Plano):{' '}
                  {notificationDiag.serviceWorkerSupported
                    ? 'Registrado (sw.js)'
                    : 'Indisponível'}
                </span>
              </div>
              {testResultMsg && (
                <p className="text-xs font-bold text-indigo-800 mt-2">
                  Resultado do disparo: {testResultMsg}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {notificationDiag.permission !== 'granted' && (
              <button
                type="button"
                onClick={onRequestNotificationPermission}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition"
              >
                Solicitar Permissão do Navegador
              </button>
            )}
            <button
              type="button"
              onClick={handleTestNotification}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Send className="w-3.5 h-3.5" />
              Testar Entrega Agora
            </button>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleReminderSubmit}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {editingId
                ? 'Editar Lembrete Recorrente'
                : 'Configurar Novo Lembrete / Alerta Recorrente'}
            </h3>
            <p className="text-xs text-slate-500">
              Configure, edite ou desative lembretes para qualquer módulo da sua
              central.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <X className="w-4 h-4" /> Cancelar
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Título do Lembrete *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Conferir caixa e entregas do dia"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Módulo
            </label>
            <select
              value={module}
              onChange={(e) => setModule(e.target.value as Reminder['module'])}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="geral">Geral</option>
              <option value="tarefa">Tarefa</option>
              <option value="instagram">Instagram</option>
              <option value="rotina">Rotina Pessoal</option>
              <option value="medicamento">Medicamento</option>
              <option value="financeiro">Financeiro</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Recorrência
            </label>
            <select
              value={recurrence}
              onChange={(e) =>
                setRecurrence(e.target.value as ReminderRecurrence)
              }
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="diario">Todos os Dias</option>
              <option value="dias_uteis">Segunda a Sexta</option>
              <option value="semanal">Semanal</option>
              <option value="unico">Data Única</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Horário *
            </label>
            <input
              type="time"
              required
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Período
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as Reminder['period'])}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="manha">Manhã</option>
              <option value="tarde">Tarde</option>
              <option value="noite">Noite</option>
              <option value="horario_fixo">Horário Fixo</option>
            </select>
          </div>

          <div className="md:col-span-7">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Mensagem / Detalhes do Alerta
            </label>
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Texto que aparecerá na notificação..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Empresa (Opcional)
            </label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Pessoal / Geral</option>
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        <div className="p-4 sm:p-5 bg-slate-50/70 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">
            Lembretes Cadastrados ({db.reminders.length})
          </h3>
        </div>
        {db.reminders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhum lembrete configurado ainda.
          </div>
        ) : (
          db.reminders.map((rem) => (
            <div
              key={rem.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-extrabold">
                    {rem.timeOfDay}
                  </span>
                  <span
                    className={`text-base font-extrabold ${
                      rem.enabled
                        ? 'text-slate-900'
                        : 'line-through text-slate-400'
                    }`}
                  >
                    {rem.title}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                    {rem.recurrence}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      rem.deliveryStatus === 'entregue'
                        ? 'bg-emerald-100 text-emerald-800'
                        : rem.deliveryStatus === 'falha_permissao'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rem.deliveryStatus === 'entregue'
                      ? 'Último Disparo: Entregue'
                      : rem.deliveryStatus === 'falha_permissao'
                      ? 'Permissão Pendente (Exibido no Painel)'
                      : 'Aguardando Horário'}
                  </span>
                </div>
                {rem.body && (
                  <p className="text-xs text-slate-600">{rem.body}</p>
                )}
                {rem.deliveryStatusReason && (
                  <p className="text-[11px] text-amber-700 font-semibold">
                    Diagnóstico: {rem.deliveryStatusReason}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => onToggleReminderEnabled(rem.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                    rem.enabled
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {rem.enabled ? 'Ativo' : 'Desativado'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingId(rem.id);
                    setTitle(rem.title);
                    setBody(rem.body);
                    setModule(rem.module);
                    setPeriod(rem.period);
                    setTimeOfDay(rem.timeOfDay);
                    setRecurrence(rem.recurrence);
                    setCompanyId(rem.companyId || '');
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveSupabase}
          className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-extrabold text-slate-900">
              Conexão Supabase / Lovable Cloud (PostgreSQL)
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Seus dados já são salvos automaticamente a cada alteração no banco
            persistente local (IndexedDB + LocalStorage). Conecte abaixo seu
            projeto Supabase para sincronizar na nuvem entre dispositivos.
          </p>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={sbConfig.url}
              onChange={(e) =>
                setSbConfig({ ...sbConfig, url: e.target.value })
              }
              placeholder="https://xyzcompany.supabase.co"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Supabase Anon / Public Key
            </label>
            <input
              type="password"
              value={sbConfig.anonKey}
              onChange={(e) =>
                setSbConfig({ ...sbConfig, anonKey: e.target.value })
              }
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {sbConfig.lastSyncAt && (
            <p className="text-xs text-emerald-700 font-semibold">
              Última sincronização: {formatDateTimeBR(sbConfig.lastSyncAt)}
            </p>
          )}
          {syncMessage && (
            <p className="text-xs font-bold text-indigo-700">{syncMessage}</p>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-bold text-xs transition"
          >
            Salvar e Sincronizar Banco de Dados
          </button>
        </form>

        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-extrabold text-slate-900">
                Portabilidade & Permissões Necessárias
              </h3>
            </div>
            <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
              <li>
                <strong>Notificações no Celular e PC:</strong> Requer protocolo{' '}
                <code>HTTPS</code> (ou <code>localhost</code>), permissão{' '}
                <code>Notification.requestPermission()</code> concedida e o
                Service Worker (<code>sw.js</code>) ativo. No iOS (iPhone),
                adicione o app à Tela de Início (PWA) para receber Web Push.
              </li>
              <li>
                <strong>Publicação Direta no Instagram (Opcional):</strong> Para
                publicar automaticamente sem intervenção manual, conecte uma
                conta Instagram Profissional/Creator vinculada a uma Página do
                Facebook via <strong>Meta Graph API</strong> com as permissões{' '}
                <code>instagram_basic</code>,{' '}
                <code>instagram_content_publish</code> e{' '}
                <code>pages_read_engagement</code>.
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              Exportar Backup JSON
            </button>

            <label className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
              <Upload className="w-4 h-4" />
              Restaurar Backup
              <input
                type="file"
                accept=".json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
