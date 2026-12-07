import React, { useState } from 'react';
import {
  Calendar,
  History,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Truck,
  Instagram,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { AppDatabaseState } from '../types';
import {
  formatCurrencyBRL,
  formatDateBR,
  formatDateTimeBR,
  getTodayISO,
} from '../lib/formatters';

interface CalendarHistoryModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  searchQuery: string;
}

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const CalendarHistoryModule: React.FC<CalendarHistoryModuleProps> = ({
  db,
  selectedCompanyId,
  searchQuery,
}) => {
  const today = getTodayISO();
  const [subTab, setSubTab] = useState<'calendario' | 'historico'>('calendario');
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarDays: (string | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
      d
    ).padStart(2, '0')}`;
    calendarDays.push(iso);
  }

  const filterComp = <T extends { companyId?: string | null }>(items: T[]) => {
    if (selectedCompanyId === 'ALL') return items;
    return items.filter((i) => i.companyId === selectedCompanyId);
  };

  const getEventsForDate = (dateIso: string) => {
    const tasks = filterComp(db.tasks).filter((t) => t.dueDate === dateIso);
    const deliveries = filterComp(db.deliveries).filter(
      (d) => d.scheduledDate === dateIso
    );
    const posts = filterComp(db.socialPosts).filter(
      (p) => p.scheduledDate === dateIso
    );
    const sales = filterComp(db.sales).filter(
      (s) => s.saleDate === dateIso || s.dueDate === dateIso
    );
    const purchases = filterComp(db.purchases).filter(
      (p) =>
        p.orderDate === dateIso ||
        p.expectedReceiptDate === dateIso ||
        p.receivedDate === dateIso
    );
    return {
      tasks,
      deliveries,
      posts,
      sales,
      purchases,
      total:
        tasks.length +
        deliveries.length +
        posts.length +
        sales.length +
        purchases.length,
    };
  };

  const selectedDayEvents = getEventsForDate(selectedDate);

  const filteredLogs = db.activityLogs.filter((log) => {
    if (selectedCompanyId !== 'ALL' && log.companyId !== selectedCompanyId) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.description.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setSubTab('calendario')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'calendario'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Calendário Integrado
        </button>

        <button
          type="button"
          onClick={() => setSubTab('historico')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'historico'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <History className="w-4 h-4" />
          Histórico Completo de Operações ({filteredLogs.length})
        </button>
      </div>

      {subTab === 'calendario' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {MONTHS_PT[viewMonth]} de {viewYear}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setViewYear(now.getFullYear());
                    setViewMonth(now.getMonth());
                    setSelectedDate(today);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-slate-500 mb-2">
              <div>Dom</div>
              <div>Seg</div>
              <div>Ter</div>
              <div>Qua</div>
              <div>Qui</div>
              <div>Sex</div>
              <div>Sáb</div>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((iso, idx) => {
                if (!iso) {
                  return <div key={`empty-${idx}`} className="h-16" />;
                }
                const dayNum = Number(iso.split('-')[2]);
                const ev = getEventsForDate(iso);
                const isSelected = iso === selectedDate;
                const isToday = iso === today;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`h-16 rounded-xl p-1.5 border text-left flex flex-col justify-between transition ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : isToday
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                        : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200/80 text-slate-800'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{dayNum}</span>
                    {ev.total > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md self-end ${
                          isSelected
                            ? 'bg-white text-indigo-700'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {ev.total} {ev.total === 1 ? 'item' : 'itens'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase text-indigo-600">
                Agenda do Dia
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                {formatDateBR(selectedDate)}
              </h3>
            </div>

            {selectedDayEvents.total === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Nenhuma tarefa, entrega, publicação ou movimentação financeira
                registrada para {formatDateBR(selectedDate)}.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.category} • {t.dueTime || 'Dia todo'} ({t.status})
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {selectedDayEvents.deliveries.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center gap-2.5"
                  >
                    <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Entrega {d.orderCode} — {d.customerName}
                      </p>
                      <p className="text-xs text-blue-800">
                        Resp: {d.responsibleName} • Status: {d.status}
                      </p>
                    </div>
                  </div>
                ))}

                {selectedDayEvents.posts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-pink-50/70 border border-pink-200 flex items-center gap-2.5"
                  >
                    <Instagram className="w-4 h-4 text-pink-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Instagram ({p.format}): {p.productName}
                      </p>
                      <p className="text-xs text-pink-800">
                        Horário: {p.scheduledTime} • Status: {p.status}
                      </p>
                    </div>
                  </div>
                ))}

                {selectedDayEvents.sales.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2.5"
                  >
                    <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Venda: {s.customerName} (
                        {formatCurrencyBRL(s.totalAmount)})
                      </p>
                      <p className="text-xs text-emerald-800">
                        {s.itemsDescription}
                      </p>
                    </div>
                  </div>
                ))}

                {selectedDayEvents.purchases.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-2.5"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Compra: {p.titleOrItems} (
                        {formatCurrencyBRL(p.totalAmount)})
                      </p>
                      <p className="text-xs text-amber-800">
                        Fornecedor: {p.supplierName} • Etapa: {p.stage}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Nenhuma atividade registrada no histórico ainda. Todas as suas
              ações no sistema aparecem automaticamente aqui.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-extrabold uppercase">
                    {log.module}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {log.description}
                    </p>
                    <p className="text-xs text-slate-500">{log.action}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {formatDateTimeBR(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
