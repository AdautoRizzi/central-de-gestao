import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Briefcase,
  ArrowRight,
  X,
} from 'lucide-react';
import { AppDatabaseState, Company, CompanyType } from '../types';
import { formatCurrencyBRL } from '../lib/formatters';

interface CompaniesModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  onSelectCompany: (companyId: string) => void;
  onSaveCompany: (
    company: Omit<Company, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeleteCompany: (companyId: string) => void;
}

const PRESET_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#e11d48',
  '#0284c7',
  '#7c3aed',
  '#0f172a',
];

export const CompaniesModule: React.FC<CompaniesModuleProps> = ({
  db,
  selectedCompanyId,
  onSelectCompany,
  onSaveCompany,
  onDeleteCompany,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<CompanyType>('empresa');
  const [cnpjOrDoc, setCnpjOrDoc] = useState('');
  const [sector, setSector] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [description, setDescription] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setType('empresa');
    setCnpjOrDoc('');
    setSector('');
    setColor(PRESET_COLORS[db.companies.length % PRESET_COLORS.length]);
    setDescription('');
  };

  const handleEdit = (c: Company) => {
    setEditingId(c.id);
    setName(c.name);
    setType(c.type);
    setCnpjOrDoc(c.cnpjOrDoc);
    setSector(c.sector);
    setColor(c.color);
    setDescription(c.description);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveCompany(
      {
        name: name.trim(),
        type,
        cnpjOrDoc: cnpjOrDoc.trim(),
        sector: sector.trim(),
        color,
        description: description.trim(),
        active: true,
      },
      editingId || undefined
    );
    resetForm();
  };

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
                ? 'Editar Empresa ou Negócio'
                : 'Cadastrar Empresa ou Negócio Paralelo'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Separe tarefas, compras, vendas, clientes, entregas e campanhas por
              empresa.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancelar
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Nome da Empresa / Negócio *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Distribuidora Central / Loja Online"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Tipo de Operação
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CompanyType)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-600 outline-none"
            >
              <option value="empresa">Empresa Principal</option>
              <option value="negocio_paralelo">Negócio Paralelo</option>
              <option value="pessoal">Projeto Pessoal</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              CNPJ / Documento
            </label>
            <input
              type="text"
              value={cnpjOrDoc}
              onChange={(e) => setCnpjOrDoc(e.target.value)}
              placeholder="00.000.000/0001-00"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Segmento / Ramo
            </label>
            <input
              type="text"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="Ex: Comércio, Serviços, Atacado..."
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Descrição / Observações da Operação
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Metas, conta bancária vinculada ou resumo do negócio..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              Cor de Identificação
            </label>
            <div className="flex items-center gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-xl transition transform ${
                    color === c
                      ? 'scale-110 ring-2 ring-offset-2 ring-slate-900'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-indigo-950 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-indigo-300 font-bold uppercase">
            Contexto Ativo do Painel
          </p>
          <p className="text-sm font-medium mt-0.5">
            {selectedCompanyId === 'ALL'
              ? 'Visualizando TODAS as empresas e negócios simultaneamente.'
              : `Filtrando dados exclusivamente de: ${
                  db.companies.find((c) => c.id === selectedCompanyId)?.name ||
                  'Empresa selecionada'
                }`}
          </p>
        </div>
        {selectedCompanyId !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectCompany('ALL')}
            className="px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs shrink-0 hover:bg-indigo-100 transition"
          >
            Mostrar Todas as Empresas
          </button>
        )}
      </div>

      {db.companies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            Nenhuma empresa ou negócio cadastrado ainda
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Cadastre suas empresas principais e negócios paralelos acima para
            separar tarefas, vendas, compras, fornecedores e clientes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {db.companies.map((company) => {
            const compTasks = db.tasks.filter(
              (t) => t.companyId === company.id
            );
            const compPendingTasks = compTasks.filter(
              (t) => t.status === 'pendente'
            );
            const compContacts = db.contacts.filter(
              (c) => c.companyId === company.id
            );
            const compSales = db.sales.filter(
              (s) => s.companyId === company.id
            );
            const compPurchases = db.purchases.filter(
              (p) => p.companyId === company.id && p.stage !== 'cancelado'
            );

            const totalRevenue = compSales.reduce(
              (acc, s) => acc + s.totalAmount,
              0
            );
            const totalExpenses = compPurchases.reduce(
              (acc, p) => acc + p.totalAmount,
              0
            );
            const balance = totalRevenue - totalExpenses;
            const isSelected = selectedCompanyId === company.id;

            return (
              <div
                key={company.id}
                className={`bg-white rounded-2xl border-2 transition shadow-sm overflow-hidden ${
                  isSelected
                    ? 'border-indigo-600 ring-2 ring-indigo-600/15'
                    : 'border-slate-200'
                }`}
              >
                <div
                  className="h-2.5 w-full"
                  style={{ backgroundColor: company.color }}
                />
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 font-bold shadow-sm"
                        style={{ backgroundColor: company.color }}
                      >
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-extrabold text-slate-900">
                            {company.name}
                          </h3>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {company.type === 'empresa'
                              ? 'Empresa'
                              : company.type === 'negocio_paralelo'
                              ? 'Negócio Paralelo'
                              : 'Projeto Pessoal'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {company.sector || 'Sem setor informado'}
                          {company.cnpjOrDoc ? ` • ${company.cnpjOrDoc}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(company)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600"
                        title="Editar empresa"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCompany(company.id)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600"
                        title="Excluir empresa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {company.description && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                      {company.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[11px] font-bold uppercase text-slate-500 block">
                        Tarefas Pendentes
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {compPendingTasks.length} / {compTasks.length}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[11px] font-bold uppercase text-slate-500 block">
                        Clientes / Fornec.
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {compContacts.length}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                      <span className="text-[11px] font-bold uppercase text-emerald-700 block">
                        Vendas
                      </span>
                      <span className="text-sm font-extrabold text-emerald-800">
                        {formatCurrencyBRL(totalRevenue)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                      <span className="text-[11px] font-bold uppercase text-amber-700 block">
                        Compras
                      </span>
                      <span className="text-sm font-extrabold text-amber-900">
                        {formatCurrencyBRL(totalExpenses)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-xs">
                      <span className="text-slate-500 font-medium">
                        Saldo Movimentado:{' '}
                      </span>
                      <span
                        className={`font-extrabold ${
                          balance >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {formatCurrencyBRL(balance)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectCompany(isSelected ? 'ALL' : company.id)
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 hover:bg-indigo-600 text-white'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Focada no Painel
                        </>
                      ) : (
                        <>
                          Filtrar por esta Empresa
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
