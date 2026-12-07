import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Plus,
  Calendar,
  Building2,
  ArrowUpRight,
  Bell,
  TrendingUp,
  ShoppingBag,
  Truck,
  Instagram,
  Sparkles,
} from 'lucide-react';
import {
  AppDatabaseState,
  Company,
  NavigationTab,
  TaskItem,
  TaskPriority,
} from '../types';
import {
  formatCurrencyBRL,
  formatDateBR,
  getTodayISO,
} from '../lib/formatters';
import { NotificationDiagnostics } from '../lib/notifications';

interface DashboardModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  onNavigate: (tab: NavigationTab) => void;
  onToggleTask: (taskId: string) => void;
  onQuickAddTask: (
    title: string,
    dueDate: string,
    dueTime: string,
    priority: TaskPriority,
    category: 'tarefa' | 'compromisso',
    companyId: string | null
  ) => void;
  notificationDiag: NotificationDiagnostics;
  onRequestNotifications: () => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  db,
  selectedCompanyId,
  onNavigate,
  onToggleTask,
  onQuickAddTask,
  notificationDiag,
  onRequestNotifications,
}) => {
  const today = getTodayISO();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDate, setQuickDate] = useState(today);
  const [quickTime, setQuickTime] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('alta');
  const [quickCategory, setQuickCategory] = useState<'tarefa' | 'compromisso'>(
    'tarefa'
  );
  const [quickCompanyId, setQuickCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [taskSubTab, setTaskSubTab] = useState<
    'hoje' | 'atrasadas' | 'pendentes' | 'concluidas'
  >('hoje');

  const filterByCompany = <T extends { companyId?: string | null }>(
    items: T[]
  ): T[] => {
    if (selectedCompanyId === 'ALL') return items;
    return items.filter((i) => i.companyId === selectedCompanyId);
  };

  const tasks = filterByCompany(db.tasks);
  const sales = filterByCompany(db.sales);
  const purchases = filterByCompany(db.purchases);
  const deliveries = filterByCompany(db.deliveries);
  const socialPosts = filterByCompany(db.socialPosts);

  const tasksToday = tasks.filter((t) => t.dueDate === today);
  const tasksOverdue = tasks.filter(
    (t) => t.status === 'pendente' && t.dueDate < today
  );
  const tasksPending = tasks.filter((t) => t.status === 'pendente');
  const tasksCompleted = tasks.filter((t) => t.status === 'concluida');

  const routinesActive = db.routines.filter((r) => r.active);
  const routinesDoneToday = routinesActive.filter((r) =>
    r.completedDates.includes(today)
  ).length;
  const tasksTodayDone = tasksToday.filter(
    (t) => t.status === 'concluida'
  ).length;

  const totalDailyItems = tasksToday.length + routinesActive.length;
  const completedDailyItems = tasksTodayDone + routinesDoneToday;
  const dailyProgressPercent =
    totalDailyItems > 0
      ? Math.round((completedDailyItems / totalDailyItems) * 100)
      : tasksCompleted.length > 0
      ? 100
      : 0;

  const highPriorityPending = tasksPending
    .filter((t) => t.priority === 'alta')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const upcomingAppointments = tasksPending
    .filter(
      (t) =>
        (t.category === 'compromisso' || Boolean(t.dueTime)) &&
        t.dueDate >= today
    )
    .sort((a, b) =>
      `${a.dueDate} ${a.dueTime || '23:59'}`.localeCompare(
        `${b.dueDate} ${b.dueTime || '23:59'}`
      )
    );

  const totalSalesAmount = sales.reduce((acc, s) => acc + s.totalAmount, 0);
  const pendingReceivables = sales.reduce(
    (acc, s) => acc + Math.max(0, s.totalAmount - s.paidAmount),
    0
  );
  const pendingPayables = purchases
    .filter((p) => p.stage !== 'cancelado')
    .reduce((acc, p) => acc + Math.max(0, p.totalAmount - p.paidAmount), 0);

  const getCompanyById = (id: string | null): Company | undefined =>
    db.companies.find((c) => c.id === id);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask(
      quickTitle.trim(),
      quickDate || today,
      quickTime,
      quickPriority,
      quickCategory,
      quickCompanyId ||
        (selectedCompanyId !== 'ALL' ? selectedCompanyId : null)
    );
    setQuickTitle('');
    setQuickTime('');
  };

  const displayedTasks: TaskItem[] =
    taskSubTab === 'hoje'
      ? tasksToday
      : taskSubTab === 'atrasadas'
      ? tasksOverdue
      : taskSubTab === 'pendentes'
      ? tasksPending
      : tasksCompleted;

  return (
    <div className="space-y-6">
      {!notificationDiag.canDeliverNative && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bell className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Status de Entrega de Notificações
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                {notificationDiag.statusMessage}
              </p>
            </div>
          </div>
          {notificationDiag.permission === 'default' && (
            <button
              type="button"
              onClick={onRequestNotifications}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 shadow-sm transition"
            >
              Ativar Notificações Agora
            </button>
          )}
        </div>
      )}

      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Resumo Diário • {formatDateBR(today)}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Progresso do Seu Dia: {dailyProgressPercent}%
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              {totalDailyItems === 0
                ? 'Nenhuma tarefa ou rotina agendada para hoje ainda. Cadastre suas prioridades abaixo para acompanhar seu progresso em tempo real.'
                : `Você já concluiu ${completedDailyItems} de ${totalDailyItems} itens programados para hoje (${tasksTodayDone}/${tasksToday.length} tarefas de hoje e ${routinesDoneToday}/${routinesActive.length} hábitos/rotinas).`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setTaskSubTab('hoje')}
              className="bg-white/10 hover:bg-white/15 transition rounded-2xl p-3.5 text-left border border-white/10"
            >
              <span className="text-xs text-indigo-200 font-medium block">
                Para Hoje
              </span>
              <span className="text-2xl font-extrabold mt-0.5 block">
                {tasksToday.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTaskSubTab('atrasadas')}
              className="bg-red-500/20 hover:bg-red-500/30 transition rounded-2xl p-3.5 text-left border border-red-400/30"
            >
              <span className="text-xs text-red-200 font-medium block">
                Atrasadas
              </span>
              <span className="text-2xl font-extrabold text-red-200 mt-0.5 block">
                {tasksOverdue.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTaskSubTab('pendentes')}
              className="bg-amber-500/20 hover:bg-amber-500/30 transition rounded-2xl p-3.5 text-left border border-amber-400/30"
            >
              <span className="text-xs text-amber-200 font-medium block">
                Pendentes
              </span>
              <span className="text-2xl font-extrabold text-amber-100 mt-0.5 block">
                {tasksPending.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTaskSubTab('concluidas')}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 transition rounded-2xl p-3.5 text-left border border-emerald-400/30"
            >
              <span className="text-xs text-emerald-200 font-medium block">
                Concluídas
              </span>
              <span className="text-2xl font-extrabold text-emerald-100 mt-0.5 block">
                {tasksCompleted.length}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-5 w-full bg-slate-800 rounded-full h-3.5 overflow-hidden p-0.5">
          <div
            className="bg-gradient-to-r from-indigo-400 via-emerald-400 to-teal-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(4, dailyProgressPercent))}%` }}
          />
        </div>
      </div>

      <form
        onSubmit={handleQuickSubmit}
        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            Adicionar Tarefa ou Compromisso Rápido
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('tarefas')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            Gerenciador Completo
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <input
              type="text"
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="O que precisa ser feito ou qual o compromisso?"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={quickCategory}
              onChange={(e) =>
                setQuickCategory(e.target.value as 'tarefa' | 'compromisso')
              }
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="tarefa">Tarefa</option>
              <option value="compromisso">Compromisso</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={quickDate}
              onChange={(e) => setQuickDate(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>
          <div className="md:col-span-1">
            <input
              type="time"
              value={quickTime}
              onChange={(e) => setQuickTime(e.target.value)}
              className="w-full px-2.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
              title="Horário (opcional)"
            />
          </div>
          <div className="md:col-span-1">
            <select
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
              className="w-full px-2.5 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Salvar
            </button>
          </div>
        </div>

        {db.companies.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Vincular empresa:</span>
            <button
              type="button"
              onClick={() => setQuickCompanyId('')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                quickCompanyId === ''
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Geral / Pessoal
            </button>
            {db.companies.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setQuickCompanyId(c.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition flex items-center gap-1.5 ${
                  quickCompanyId === c.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
                {c.name}
              </button>
            ))}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Controle de Tarefas
            </h3>
            <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setTaskSubTab('hoje')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  taskSubTab === 'hoje'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hoje ({tasksToday.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskSubTab('atrasadas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  taskSubTab === 'atrasadas'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Atrasadas ({tasksOverdue.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskSubTab('pendentes')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  taskSubTab === 'pendentes'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pendentes ({tasksPending.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskSubTab('concluidas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  taskSubTab === 'concluidas'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Concluídas ({tasksCompleted.length})
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 divide-y divide-slate-100">
            {displayedTasks.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Nenhum item nesta visualização
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Use o formulário acima para registrar suas tarefas reais.
                </p>
              </div>
            ) : (
              displayedTasks.map((task) => {
                const company = getCompanyById(task.companyId);
                const isOverdue =
                  task.status === 'pendente' && task.dueDate < today;
                return (
                  <div
                    key={task.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      {task.status === 'concluida' ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-6 h-6 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            task.status === 'concluida'
                              ? 'line-through text-slate-400'
                              : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                              isOverdue
                                ? 'bg-red-100 text-red-700 font-bold'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {formatDateBR(task.dueDate)}
                            {task.dueTime ? ` às ${task.dueTime}` : ''}
                          </span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-md uppercase ${
                              task.priority === 'alta'
                                ? 'bg-rose-100 text-rose-700'
                                : task.priority === 'media'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {task.priority}
                          </span>
                          {company && (
                            <span
                              className="text-xs font-semibold px-2 py-0.5 rounded-md text-white"
                              style={{ backgroundColor: company.color }}
                            >
                              {company.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                        task.status === 'concluida'
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      {task.status === 'concluida' ? 'Reabrir' : 'Confirmar'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Prioridades Alta Pendentes ({highPriorityPending.length})
              </h3>
            </div>
            {highPriorityPending.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Nenhuma tarefa de prioridade alta pendente no momento.
              </p>
            ) : (
              <div className="space-y-2.5">
                {highPriorityPending.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-xs text-rose-700 font-medium mt-0.5">
                        Prazo: {formatDateBR(item.dueDate)}
                        {item.dueTime ? ` às ${item.dueTime}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTask(item.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0"
                    >
                      Concluir
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                Próximos Compromissos ({upcomingAppointments.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('calendario_historico')}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Ver Calendário
              </button>
            </div>
            {upcomingAppointments.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Nenhum compromisso com horário agendado. Ao criar uma tarefa,
                selecione "Compromisso" ou defina um horário.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingAppointments.slice(0, 5).map((app) => (
                  <div
                    key={app.id}
                    className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex flex-col items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {app.title}
                        </p>
                        <p className="text-xs text-indigo-700 font-semibold">
                          {formatDateBR(app.dueDate)}{' '}
                          {app.dueTime ? `às ${app.dueTime}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTask(app.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold"
                    >
                      Feito
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('empresas')}
          className="bg-white hover:border-indigo-400 p-4 rounded-2xl border border-slate-200 shadow-sm text-left transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3 group-hover:bg-indigo-600 group-hover:text-white transition">
            <Building2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">
            Empresas & Negócios
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            {db.companies.length} cadastradas
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('compras_vendas')}
          className="bg-white hover:border-emerald-400 p-4 rounded-2xl border border-slate-200 shadow-sm text-left transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition">
            <TrendingUp className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">
            Vendas Realizadas
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            {formatCurrencyBRL(totalSalesAmount)}
          </p>
          <p className="text-xs text-amber-600 font-medium mt-1">
            A receber: {formatCurrencyBRL(pendingReceivables)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('compras_vendas')}
          className="bg-white hover:border-amber-400 p-4 rounded-2xl border border-slate-200 shadow-sm text-left transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:bg-amber-600 group-hover:text-white transition">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">
            Compras & Cotações
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            {purchases.length} registros
          </p>
          <p className="text-xs text-rose-600 font-medium mt-1">
            A pagar: {formatCurrencyBRL(pendingPayables)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('distribuicao')}
          className="bg-white hover:border-blue-400 p-4 rounded-2xl border border-slate-200 shadow-sm text-left transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition">
            <Truck className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">
            Distribuição & Entregas
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            {deliveries.filter((d) => d.status !== 'entregue').length} em aberto
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('instagram')}
          className="bg-white hover:border-pink-400 p-4 rounded-2xl border border-slate-200 shadow-sm text-left transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center mb-3 group-hover:bg-pink-600 group-hover:text-white transition">
            <Instagram className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">
            Instagram & Anúncios
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            {socialPosts.filter((p) => p.status !== 'publicada').length}{' '}
            planejadas
          </p>
        </button>
      </div>
    </div>
  );
};
