import React, { useState } from 'react';
import {
  Truck,
  Plus,
  MapPin,
  UserCheck,
  Calendar,
  CheckCircle2,
  Trash2,
  Edit3,
  Package,
  X,
} from 'lucide-react';
import { AppDatabaseState, Delivery, DeliveryStatus } from '../types';
import { formatDateBR, getTodayISO } from '../lib/formatters';

interface DistributionModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  searchQuery: string;
  onSaveDelivery: (
    d: Omit<Delivery, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeleteDelivery: (id: string) => void;
}

const STATUS_LABELS: Record<
  DeliveryStatus,
  { label: string; badgeClass: string }
> = {
  aguardando: {
    label: 'Aguardando',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
  separacao: {
    label: 'Em Separação',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  em_rota: {
    label: 'Em Rota de Entrega',
    badgeClass: 'bg-blue-100 text-blue-800',
  },
  entregue: {
    label: 'Entregue',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  ocorrencia: {
    label: 'Ocorrência / Atraso',
    badgeClass: 'bg-rose-100 text-rose-700',
  },
};

export const DistributionModule: React.FC<DistributionModuleProps> = ({
  db,
  selectedCompanyId,
  searchQuery,
  onSaveDelivery,
  onDeleteDelivery,
}) => {
  const today = getTodayISO();
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [companyId, setCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [orderCode, setOrderCode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [scheduledDate, setScheduledDate] = useState(today);
  const [scheduledTime, setScheduledTime] = useState('');
  const [status, setStatus] = useState<DeliveryStatus>('aguardando');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setOrderCode('');
    setCustomerName('');
    setDestinationAddress('');
    setResponsibleName('');
    setScheduledDate(today);
    setScheduledTime('');
    setStatus('aguardando');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !destinationAddress.trim()) return;
    const generatedCode =
      orderCode.trim() ||
      `PED-${String(db.deliveries.length + 1).padStart(4, '0')}`;

    onSaveDelivery(
      {
        companyId: companyId || null,
        saleId: null,
        orderCode: generatedCode,
        customerName: customerName.trim(),
        destinationAddress: destinationAddress.trim(),
        responsibleName: responsibleName.trim() || 'A definir',
        scheduledDate: scheduledDate || today,
        scheduledTime: scheduledTime.trim(),
        status,
        notes: notes.trim(),
      },
      editingId || undefined
    );
    resetForm();
  };

  const handleUpdateStatus = (d: Delivery, nextStatus: DeliveryStatus) => {
    onSaveDelivery(
      {
        companyId: d.companyId,
        saleId: d.saleId,
        orderCode: d.orderCode,
        customerName: d.customerName,
        destinationAddress: d.destinationAddress,
        responsibleName: d.responsibleName,
        scheduledDate: d.scheduledDate,
        scheduledTime: d.scheduledTime,
        status: nextStatus,
        notes: d.notes,
      },
      d.id
    );
  };

  const filteredDeliveries = db.deliveries.filter((d) => {
    if (selectedCompanyId !== 'ALL' && d.companyId !== selectedCompanyId) {
      return false;
    }
    if (statusFilter !== 'todos' && d.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return JSON.stringify(d).toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingId
                ? 'Editar Pedido / Entrega'
                : 'Programar Entrega / Distribuição'}
            </h2>
            <p className="text-xs text-slate-500">
              Organize pedidos, endereços de entrega, motoristas/responsáveis,
              datas e status.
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
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Código Pedido
            </label>
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="Auto (PED-0001)"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Empresa
            </label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Geral</option>
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Cliente / Destinatário *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nome do cliente recebedor"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Responsável / Motorista *
            </label>
            <input
              type="text"
              required
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              placeholder="Nome do entregador/responsável"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Endereço Completo de Entrega *
            </label>
            <input
              type="text"
              required
              value={destinationAddress}
              onChange={(e) => setDestinationAddress(e.target.value)}
              placeholder="Rua, Número, Bairro, Cidade, Ponto de referência..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Data da Entrega *
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Horário Previsto
            </label>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Status Inicial
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DeliveryStatus)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="aguardando">Aguardando</option>
              <option value="separacao">Em Separação</option>
              <option value="em_rota">Em Rota de Entrega</option>
              <option value="entregue">Entregue</option>
              <option value="ocorrencia">Ocorrência / Problema</option>
            </select>
          </div>

          <div className="md:col-span-9">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Observações do Pedido / Volumes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Quantidade de caixas, observação de recebimento ou cobrança na entrega..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Salvar Entrega' : 'Cadastrar Entrega'}
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'todos', label: `Todos (${db.deliveries.length})` },
            { id: 'aguardando', label: 'Aguardando' },
            { id: 'separacao', label: 'Em Separação' },
            { id: 'em_rota', label: 'Em Rota' },
            { id: 'entregue', label: 'Entregues' },
            { id: 'ocorrencia', label: 'Com Ocorrência' },
          ] as const
        ).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              statusFilter === st.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {filteredDeliveries.length === 0 ? (
          <div className="p-10 text-center">
            <Truck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              Nenhuma entrega ou distribuição registrada neste filtro
            </p>
          </div>
        ) : (
          filteredDeliveries.map((del) => {
            const stInfo = STATUS_LABELS[del.status];
            const comp = db.companies.find((c) => c.id === del.companyId);

            return (
              <div
                key={del.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                      {del.orderCode}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {del.customerName}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${stInfo.badgeClass}`}
                    >
                      {stInfo.label}
                    </span>
                    {comp && (
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded-md text-white"
                        style={{ backgroundColor: comp.color }}
                      >
                        {comp.name}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    {del.destinationAddress}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                    <span className="flex items-center gap-1 font-semibold">
                      <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                      Responsável: {del.responsibleName}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDateBR(del.scheduledDate)}
                      {del.scheduledTime ? ` às ${del.scheduledTime}` : ''}
                    </span>
                    {del.notes && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <Package className="w-3.5 h-3.5" />
                        {del.notes}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
                  <select
                    value={del.status}
                    onChange={(e) =>
                      handleUpdateStatus(del, e.target.value as DeliveryStatus)
                    }
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50"
                  >
                    <option value="aguardando">Aguardando</option>
                    <option value="separacao">Em Separação</option>
                    <option value="em_rota">Em Rota</option>
                    <option value="entregue">Entregue</option>
                    <option value="ocorrencia">Ocorrência</option>
                  </select>

                  {del.status !== 'entregue' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(del, 'entregue')}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Concluir Entrega
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(del.id);
                      setCompanyId(del.companyId || '');
                      setOrderCode(del.orderCode);
                      setCustomerName(del.customerName);
                      setDestinationAddress(del.destinationAddress);
                      setResponsibleName(del.responsibleName);
                      setScheduledDate(del.scheduledDate);
                      setScheduledTime(del.scheduledTime);
                      setStatus(del.status);
                      setNotes(del.notes);
                    }}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteDelivery(del.id)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600"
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
