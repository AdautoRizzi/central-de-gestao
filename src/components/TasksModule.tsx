import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Edit3,
  Filter,
  Calendar,
  Clock,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  AppDatabaseState,
  TaskCategory,
  TaskItem,
  TaskPriority,
} from '../types';
import { formatDateBR, getTodayISO } from '../lib/formatters';

interface TasksModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  searchQuery: string;
  onSaveTask: (
    task: Omit<TaskItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export const TasksModule: React.FC<TasksModuleProps> = ({
  db,
  selectedCompanyId,
  searchQuery,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const today = getTodayISO();
  const [filterView, setFilterView] = useState<
    'todas' | 'hoje' | 'atrasadas' | 'pendentes' | 'concluidas'
  >('todas');
  const [filterPriority, setFilterPriority] = useState<string>('todas');
  const [filterCategory, setFilterCategory] = useState<string>('todas');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('media');
  const [category, setCategory] = useState<TaskCategory>('tarefa');
  const [companyId, setCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setDueDate(today);
    setDueTime('');
    setPriority('media');
    setCategory('tarefa');
    setCompanyId(selectedCompanyId !== 'ALL' ? selectedCompanyId : '');
  };

  const handleEdit = (t: TaskItem) => {
    setEditingId(t.id);
    setTitle(t.title);
    setDescription(t.description);
    setDueDate(t.dueDate);
    setDueTime(t.dueTime);
    setPriority(t.priority);
    setCategory(t.category);
    setCompanyId(t.companyId || '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const existing = db.tasks.find((t) => t.id === editingId);
    onSaveTask(
      {
        companyId: companyId || null,
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate || today,
        dueTime: dueTime.trim(),
        priority,
        category,
        status: existing ? existing.status : 'pendente',
        completedAt: existing ? existing.completedAt : null,
      },
      editingId || undefined
    );
    resetForm();
  };

  const filteredTasks = db.tasks
    .filter((t) => {
      if (selectedCompanyId !== 'ALL' && t.companyId !== selectedCompanyId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = t.description.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      if (filterView === 'hoje' && t.dueDate !== today) return false;
      if (
        filterView === 'atrasadas' &&
        !(t.status === 'pendente' && t.dueDate < today)
      )
        return false;
      if (filterView === 'pendentes' && t.status !== 'pendente') return false;
      if (filterView === 'concluidas' && t.status !== 'concluida') return false;
      if (filterPriority !== 'todas' && t.priority !== filterPriority)
        return false;
      if (filterCategory !== 'todas' && t.category !== filterCategory)
        return false;
      return true;
    })
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'pendente' ? -1 : 1;
      }
      return `${a.dueDate} ${a.dueTime || '23:59'}`.localeCompare(
        `${b.dueDate} ${b.dueTime || '23:59'}`
      );
    });

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {editingId
              ? 'Editar Tarefa ou Compromisso'
              : 'Nova Tarefa ou Compromisso'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancelar Edição
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Título da Tarefa / Compromisso *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Reunião com fornecedor de embalagens"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Empresa / Negócio
            </label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="">Pessoal / Sem empresa específica</option>
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="tarefa">Tarefa</option>
              <option value="compromisso">Compromisso</option>
              <option value="financeiro">Financeiro</option>
              <option value="operacional">Operacional</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Prioridade
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="alta">Alta Prioridade</option>
              <option value="media">Média Prioridade</option>
              <option value="baixa">Baixa Prioridade</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Data *
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Horário (Opcional)
            </label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Observações / Detalhes
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Anotações adicionais, links ou passos necessários..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Atualizar' : 'Cadastrar'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'todas', label: 'Todas' },
              { id: 'hoje', label: 'De Hoje' },
              { id: 'atrasadas', label: 'Atrasadas' },
              { id: 'pendentes', label: 'Pendentes' },
              { id: 'concluidas', label: 'Concluídas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterView(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                filterView === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
          >
            <option value="todas">Todas Prioridades</option>
            <option value="alta">Prioridade Alta</option>
            <option value="media">Prioridade Média</option>
            <option value="baixa">Prioridade Baixa</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
          >
            <option value="todas">Todas Categorias</option>
            <option value="tarefa">Tarefas</option>
            <option value="compromisso">Compromissos</option>
            <option value="financeiro">Financeiro</option>
            <option value="operacional">Operacional</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-bold text-slate-700">
              Nenhuma tarefa encontrada para os filtros selecionados
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Cadastre uma nova tarefa ou compromisso usando o formulário acima.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const company = db.companies.find((c) => c.id === task.companyId);
            const isOverdue =
              task.status === 'pendente' && task.dueDate < today;

            return (
              <div
                key={task.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="mt-0.5 shrink-0"
                    title={
                      task.status === 'concluida'
                        ? 'Reabrir tarefa'
                        : 'Confirmar conclusão'
                    }
                  >
                    {task.status === 'concluida' ? (
                      <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                    ) : (
                      <Circle className="w-7 h-7 text-slate-400 hover:text-indigo-600" />
                    )}
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-base font-bold ${
                          task.status === 'concluida'
                            ? 'line-through text-slate-400'
                            : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </span>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-xs font-extrabold">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Atrasada
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-xs text-slate-600 mt-1">
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateBR(task.dueDate)}
                      </span>
                      {task.dueTime && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                          <Clock className="w-3.5 h-3.5" />
                          {task.dueTime}
                        </span>
                      )}
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg uppercase ${
                          task.priority === 'alta'
                            ? 'bg-rose-100 text-rose-700'
                            : task.priority === 'media'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Prioridade {task.priority}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 capitalize">
                        {task.category}
                      </span>
                      {company && (
                        <span
                          className="text-xs font-bold px-2.5 py-1 rounded-lg text-white"
                          style={{ backgroundColor: company.color }}
                        >
                          {company.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      task.status === 'concluida'
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                    }`}
                  >
                    {task.status === 'concluida'
                      ? 'Reabrir'
                      : 'Confirmar Concluída'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(task)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 transition"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
