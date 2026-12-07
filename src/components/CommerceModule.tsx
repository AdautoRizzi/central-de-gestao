import React, { useState } from 'react';
import {
  ShoppingBag,
  TrendingUp,
  Users,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Truck,
  X,
} from 'lucide-react';
import {
  AppDatabaseState,
  Contact,
  ContactType,
  PaymentStatus,
  Purchase,
  PurchaseStage,
  Sale,
} from '../types';
import {
  formatCurrencyBRL,
  formatDateBR,
  getTodayISO,
} from '../lib/formatters';

interface CommerceModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  searchQuery: string;
  onSaveContact: (
    c: Omit<Contact, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeleteContact: (id: string) => void;
  onSavePurchase: (
    p: Omit<Purchase, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeletePurchase: (id: string) => void;
  onSaveSale: (
    s: Omit<Sale, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    sendToDelivery?: boolean
  ) => void;
  onDeleteSale: (id: string) => void;
}

export const CommerceModule: React.FC<CommerceModuleProps> = ({
  db,
  selectedCompanyId,
  searchQuery,
  onSaveContact,
  onDeleteContact,
  onSavePurchase,
  onDeletePurchase,
  onSaveSale,
  onDeleteSale,
}) => {
  const today = getTodayISO();
  const [subTab, setSubTab] = useState<'vendas' | 'compras' | 'contatos'>(
    'vendas'
  );

  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [saleCompanyId, setSaleCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [saleCustomerId, setSaleCustomerId] = useState('');
  const [saleCustomerName, setSaleCustomerName] = useState('');
  const [saleItems, setSaleItems] = useState('');
  const [saleTotal, setSaleTotal] = useState('');
  const [salePaid, setSalePaid] = useState('');
  const [salePaymentMethod, setSalePaymentMethod] = useState('PIX');
  const [saleDate, setSaleDate] = useState(today);
  const [saleDueDate, setSaleDueDate] = useState(today);
  const [saleNotes, setSaleNotes] = useState('');
  const [saleAutoDelivery, setSaleAutoDelivery] = useState(false);

  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(
    null
  );
  const [purCompanyId, setPurCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [purSupplierId, setPurSupplierId] = useState('');
  const [purSupplierName, setPurSupplierName] = useState('');
  const [purTitle, setPurTitle] = useState('');
  const [purStage, setPurStage] = useState<PurchaseStage>('cotacao');
  const [purTotal, setPurTotal] = useState('');
  const [purPaid, setPurPaid] = useState('');
  const [purOrderDate, setPurOrderDate] = useState(today);
  const [purExpectedDate, setPurExpectedDate] = useState('');
  const [purNotes, setPurNotes] = useState('');

  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [conCompanyId, setConCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [conType, setConType] = useState<ContactType>('cliente');
  const [conName, setConName] = useState('');
  const [conPhone, setConPhone] = useState('');
  const [conEmail, setConEmail] = useState('');
  const [conDoc, setConDoc] = useState('');
  const [conAddress, setConAddress] = useState('');
  const [conNotes, setConNotes] = useState('');

  const filterItem = <T extends { companyId: string | null }>(items: T[]) => {
    return items.filter((item) => {
      if (selectedCompanyId !== 'ALL' && item.companyId !== selectedCompanyId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return JSON.stringify(item).toLowerCase().includes(q);
      }
      return true;
    });
  };

  const salesList = filterItem(db.sales);
  const purchasesList = filterItem(db.purchases);
  const contactsList = filterItem(db.contacts);

  const customers = db.contacts.filter(
    (c) => c.type === 'cliente' || c.type === 'ambos'
  );
  const suppliers = db.contacts.filter(
    (c) => c.type === 'fornecedor' || c.type === 'ambos'
  );

  const totalSold = salesList.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalReceived = salesList.reduce((acc, s) => acc + s.paidAmount, 0);
  const totalReceivablePending = Math.max(0, totalSold - totalReceived);

  const activePurchases = purchasesList.filter((p) => p.stage !== 'cancelado');
  const totalPurchased = activePurchases.reduce(
    (acc, p) => acc + p.totalAmount,
    0
  );
  const totalPurchasePaid = activePurchases.reduce(
    (acc, p) => acc + p.paidAmount,
    0
  );
  const totalPayablePending = Math.max(0, totalPurchased - totalPurchasePaid);

  const computePaymentStatus = (total: number, paid: number): PaymentStatus => {
    if (paid >= total && total > 0) return 'pago';
    if (paid > 0 && paid < total) return 'parcial';
    return 'pendente';
  };

  const handleSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleItems.trim()) return;
    const totalNum = Number(saleTotal || 0);
    const paidNum = Number(salePaid || 0);
    const selectedCustomer = customers.find((c) => c.id === saleCustomerId);
    const finalCustomerName =
      saleCustomerName.trim() || selectedCustomer?.name || 'Cliente Direto';

    onSaveSale(
      {
        companyId: saleCompanyId || null,
        customerId: saleCustomerId || null,
        customerName: finalCustomerName,
        itemsDescription: saleItems.trim(),
        totalAmount: totalNum,
        paidAmount: paidNum,
        paymentStatus: computePaymentStatus(totalNum, paidNum),
        paymentMethod: salePaymentMethod,
        saleDate: saleDate || today,
        dueDate: saleDueDate || today,
        notes: saleNotes.trim(),
      },
      editingSaleId || undefined,
      !editingSaleId && saleAutoDelivery
    );

    setEditingSaleId(null);
    setSaleCustomerId('');
    setSaleCustomerName('');
    setSaleItems('');
    setSaleTotal('');
    setSalePaid('');
    setSaleNotes('');
    setSaleAutoDelivery(false);
  };

  const handleMarkSalePaid = (sale: Sale) => {
    onSaveSale(
      {
        companyId: sale.companyId,
        customerId: sale.customerId,
        customerName: sale.customerName,
        itemsDescription: sale.itemsDescription,
        totalAmount: sale.totalAmount,
        paidAmount: sale.totalAmount,
        paymentStatus: 'pago',
        paymentMethod: sale.paymentMethod,
        saleDate: sale.saleDate,
        dueDate: sale.dueDate,
        notes: sale.notes,
      },
      sale.id
    );
  };

  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purTitle.trim()) return;
    const totalNum = Number(purTotal || 0);
    const paidNum = Number(purPaid || 0);
    const selectedSupplier = suppliers.find((s) => s.id === purSupplierId);
    const finalSupplierName =
      purSupplierName.trim() || selectedSupplier?.name || 'Fornecedor Geral';

    onSavePurchase(
      {
        companyId: purCompanyId || null,
        supplierId: purSupplierId || null,
        supplierName: finalSupplierName,
        titleOrItems: purTitle.trim(),
        stage: purStage,
        paymentStatus: computePaymentStatus(totalNum, paidNum),
        totalAmount: totalNum,
        paidAmount: paidNum,
        orderDate: purOrderDate || today,
        expectedReceiptDate: purExpectedDate,
        receivedDate: purStage === 'recebido' ? today : '',
        notes: purNotes.trim(),
      },
      editingPurchaseId || undefined
    );

    setEditingPurchaseId(null);
    setPurSupplierId('');
    setPurSupplierName('');
    setPurTitle('');
    setPurStage('cotacao');
    setPurTotal('');
    setPurPaid('');
    setPurExpectedDate('');
    setPurNotes('');
  };

  const handleAdvancePurchaseStage = (
    purchase: Purchase,
    nextStage: PurchaseStage
  ) => {
    onSavePurchase(
      {
        companyId: purchase.companyId,
        supplierId: purchase.supplierId,
        supplierName: purchase.supplierName,
        titleOrItems: purchase.titleOrItems,
        stage: nextStage,
        paymentStatus: purchase.paymentStatus,
        totalAmount: purchase.totalAmount,
        paidAmount: purchase.paidAmount,
        orderDate: purchase.orderDate,
        expectedReceiptDate: purchase.expectedReceiptDate,
        receivedDate:
          nextStage === 'recebido' ? today : purchase.receivedDate,
        notes: purchase.notes,
      },
      purchase.id
    );
  };

  const handleMarkPurchasePaid = (purchase: Purchase) => {
    onSavePurchase(
      {
        companyId: purchase.companyId,
        supplierId: purchase.supplierId,
        supplierName: purchase.supplierName,
        titleOrItems: purchase.titleOrItems,
        stage: purchase.stage,
        paymentStatus: 'pago',
        totalAmount: purchase.totalAmount,
        paidAmount: purchase.totalAmount,
        orderDate: purchase.orderDate,
        expectedReceiptDate: purchase.expectedReceiptDate,
        receivedDate: purchase.receivedDate,
        notes: purchase.notes,
      },
      purchase.id
    );
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conName.trim()) return;
    onSaveContact(
      {
        companyId: conCompanyId || null,
        type: conType,
        name: conName.trim(),
        phone: conPhone.trim(),
        email: conEmail.trim(),
        document: conDoc.trim(),
        cityOrAddress: conAddress.trim(),
        notes: conNotes.trim(),
      },
      editingContactId || undefined
    );

    setEditingContactId(null);
    setConName('');
    setConPhone('');
    setConEmail('');
    setConDoc('');
    setConAddress('');
    setConNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-500">
            Total em Vendas
          </span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {formatCurrencyBRL(totalSold)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Recebido: {formatCurrencyBRL(totalReceived)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-amber-700">
            Pendências a Receber (Clientes)
          </span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">
            {formatCurrencyBRL(totalReceivablePending)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {salesList.filter((s) => s.paymentStatus !== 'pago').length} vendas
            com saldo pendente
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-slate-500">
            Compras & Pedidos
          </span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatCurrencyBRL(totalPurchased)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Pago: {formatCurrencyBRL(totalPurchasePaid)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-sm">
          <span className="text-xs font-bold uppercase text-rose-700">
            Pendências a Pagar (Fornecedores)
          </span>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">
            {formatCurrencyBRL(totalPayablePending)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {
              activePurchases.filter((p) => p.paymentStatus !== 'pago').length
            }{' '}
            compras em aberto
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setSubTab('vendas')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'vendas'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Vendas, Valores & Pendências ({salesList.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('compras')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'compras'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          Compras, Cotações & Recebimentos ({purchasesList.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('contatos')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'contatos'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          Clientes & Fornecedores ({contactsList.length})
        </button>
      </div>

      {subTab === 'vendas' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaleSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingSaleId
                  ? 'Editar Venda'
                  : 'Registrar Nova Venda / Pedido de Cliente'}
              </h3>
              {editingSaleId && (
                <button
                  type="button"
                  onClick={() => setEditingSaleId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Cancelar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Empresa
                </label>
                <select
                  value={saleCompanyId}
                  onChange={(e) => setSaleCompanyId(e.target.value)}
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
                  Cliente Cadastrado (ou digite ao lado)
                </label>
                <select
                  value={saleCustomerId}
                  onChange={(e) => {
                    setSaleCustomerId(e.target.value);
                    const found = customers.find(
                      (c) => c.id === e.target.value
                    );
                    if (found) setSaleCustomerName(found.name);
                  }}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Selecionar cliente da lista...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  required
                  value={saleCustomerName}
                  onChange={(e) => setSaleCustomerName(e.target.value)}
                  placeholder="Nome do cliente ou empresa compradora"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Produtos / Serviços Vendidos *
                </label>
                <input
                  type="text"
                  required
                  value={saleItems}
                  onChange={(e) => setSaleItems(e.target.value)}
                  placeholder="Ex: 20 caixas Produto X + Frete"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Valor Total (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={saleTotal}
                  onChange={(e) => setSaleTotal(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Valor Já Pago (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={salePaid}
                  onChange={(e) => setSalePaid(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={salePaymentMethod}
                  onChange={(e) => setSalePaymentMethod(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="Boleto">Boleto Bancário</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Transferência">Transferência / TED</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="A Prazo">Faturado / A Prazo</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Data da Venda
                </label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Vencimento do Saldo
                </label>
                <input
                  type="date"
                  value={saleDueDate}
                  onChange={(e) => setSaleDueDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4 flex items-center pt-5">
                {!editingSaleId && (
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={saleAutoDelivery}
                      onChange={(e) => setSaleAutoDelivery(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <Truck className="w-4 h-4 text-blue-600" />
                    Gerar pedido automaticamente na Distribuição
                  </label>
                )}
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {editingSaleId ? 'Salvar' : 'Registrar Venda'}
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
            {salesList.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Nenhuma venda registrada ainda.
              </div>
            ) : (
              salesList.map((sale) => {
                const pending = Math.max(0, sale.totalAmount - sale.paidAmount);
                const comp = db.companies.find((c) => c.id === sale.companyId);
                return (
                  <div
                    key={sale.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-slate-900">
                          {sale.customerName}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            sale.paymentStatus === 'pago'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sale.paymentStatus === 'parcial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {sale.paymentStatus === 'pago'
                            ? 'Pago Integral'
                            : sale.paymentStatus === 'parcial'
                            ? 'Pago Parcial'
                            : 'Pagamento Pendente'}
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
                      <p className="text-sm text-slate-700 font-medium">
                        {sale.itemsDescription}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>Venda: {formatDateBR(sale.saleDate)}</span>
                        <span>Vencimento: {formatDateBR(sale.dueDate)}</span>
                        <span>Forma: {sale.paymentMethod}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 self-end sm:self-center">
                      <div className="text-right">
                        <p className="text-base font-extrabold text-slate-900">
                          {formatCurrencyBRL(sale.totalAmount)}
                        </p>
                        {pending > 0 ? (
                          <p className="text-xs font-bold text-rose-600">
                            Falta receber: {formatCurrencyBRL(pending)}
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-emerald-600">
                            Quitado
                          </p>
                        )}
                      </div>

                      {sale.paymentStatus !== 'pago' && (
                        <button
                          type="button"
                          onClick={() => handleMarkSalePaid(sale)}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Quitar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSaleId(sale.id);
                          setSaleCompanyId(sale.companyId || '');
                          setSaleCustomerId(sale.customerId || '');
                          setSaleCustomerName(sale.customerName);
                          setSaleItems(sale.itemsDescription);
                          setSaleTotal(String(sale.totalAmount));
                          setSalePaid(String(sale.paidAmount));
                          setSalePaymentMethod(sale.paymentMethod);
                          setSaleDate(sale.saleDate);
                          setSaleDueDate(sale.dueDate);
                        }}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSale(sale.id)}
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
      )}

      {subTab === 'compras' && (
        <div className="space-y-6">
          <form
            onSubmit={handlePurchaseSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingPurchaseId
                  ? 'Editar Compra / Cotação'
                  : 'Nova Cotação, Pedido de Compra ou Recebimento'}
              </h3>
              {editingPurchaseId && (
                <button
                  type="button"
                  onClick={() => setEditingPurchaseId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Cancelar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Empresa
                </label>
                <select
                  value={purCompanyId}
                  onChange={(e) => setPurCompanyId(e.target.value)}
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
                  Fornecedor Cadastrado
                </label>
                <select
                  value={purSupplierId}
                  onChange={(e) => {
                    setPurSupplierId(e.target.value);
                    const found = suppliers.find(
                      (s) => s.id === e.target.value
                    );
                    if (found) setPurSupplierName(found.name);
                  }}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Selecionar fornecedor...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome do Fornecedor *
                </label>
                <input
                  type="text"
                  required
                  value={purSupplierName}
                  onChange={(e) => setPurSupplierName(e.target.value)}
                  placeholder="Nome da distribuidora ou fornecedor"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Itens / Mercadorias / Insumos *
                </label>
                <input
                  type="text"
                  required
                  value={purTitle}
                  onChange={(e) => setPurTitle(e.target.value)}
                  placeholder="Ex: Lote 500 unidades matéria-prima"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Etapa da Compra
                </label>
                <select
                  value={purStage}
                  onChange={(e) => setPurStage(e.target.value as PurchaseStage)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="cotacao">1. Em Cotação</option>
                  <option value="pedido">2. Pedido Realizado</option>
                  <option value="recebido">3. Mercadoria Recebida</option>
                  <option value="cancelado">Cancelado</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Valor Total (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={purTotal}
                  onChange={(e) => setPurTotal(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Valor Pago (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={purPaid}
                  onChange={(e) => setPurPaid(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Data do Pedido / Cotação
                </label>
                <input
                  type="date"
                  value={purOrderDate}
                  onChange={(e) => setPurOrderDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Previsão de Recebimento
                </label>
                <input
                  type="date"
                  value={purExpectedDate}
                  onChange={(e) => setPurExpectedDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Observações / Condições
                </label>
                <input
                  type="text"
                  value={purNotes}
                  onChange={(e) => setPurNotes(e.target.value)}
                  placeholder="Prazo, nota fiscal ou transportadora..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {editingPurchaseId ? 'Atualizar' : 'Salvar Compra'}
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
            {purchasesList.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Nenhuma cotação ou pedido de compra cadastrado ainda.
              </div>
            ) : (
              purchasesList.map((pur) => {
                const pending = Math.max(0, pur.totalAmount - pur.paidAmount);
                return (
                  <div
                    key={pur.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-slate-900">
                          {pur.titleOrItems}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            pur.stage === 'recebido'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pur.stage === 'pedido'
                              ? 'bg-blue-100 text-blue-800'
                              : pur.stage === 'cotacao'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {pur.stage === 'cotacao'
                            ? 'Em Cotação'
                            : pur.stage === 'pedido'
                            ? 'Pedido Feito'
                            : pur.stage === 'recebido'
                            ? 'Recebido'
                            : 'Cancelado'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-600">
                        Fornecedor: {pur.supplierName}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>Data: {formatDateBR(pur.orderDate)}</span>
                        {pur.expectedReceiptDate && (
                          <span>
                            Previsão: {formatDateBR(pur.expectedReceiptDate)}
                          </span>
                        )}
                        {pur.receivedDate && (
                          <span className="text-emerald-700 font-semibold">
                            Recebido em: {formatDateBR(pur.receivedDate)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      <div className="text-right mr-2">
                        <p className="text-base font-extrabold text-slate-900">
                          {formatCurrencyBRL(pur.totalAmount)}
                        </p>
                        {pending > 0 ? (
                          <p className="text-xs font-bold text-rose-600">
                            A pagar: {formatCurrencyBRL(pending)}
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-emerald-600">
                            Pago
                          </p>
                        )}
                      </div>

                      {pur.stage === 'cotacao' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAdvancePurchaseStage(pur, 'pedido')
                          }
                          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                        >
                          Aprovar Pedido
                        </button>
                      )}

                      {pur.stage === 'pedido' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAdvancePurchaseStage(pur, 'recebido')
                          }
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Confirmar Recebimento
                        </button>
                      )}

                      {pur.paymentStatus !== 'pago' && (
                        <button
                          type="button"
                          onClick={() => handleMarkPurchasePaid(pur)}
                          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                        >
                          Marcar Pago
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeletePurchase(pur.id)}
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
      )}

      {subTab === 'contatos' && (
        <div className="space-y-6">
          <form
            onSubmit={handleContactSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {editingContactId
                ? 'Editar Cliente ou Fornecedor'
                : 'Cadastrar Cliente ou Fornecedor'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Tipo de Cadastro
                </label>
                <select
                  value={conType}
                  onChange={(e) => setConType(e.target.value as ContactType)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="cliente">Cliente</option>
                  <option value="fornecedor">Fornecedor</option>
                  <option value="ambos">Cliente e Fornecedor</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Empresa Vinculada
                </label>
                <select
                  value={conCompanyId}
                  onChange={(e) => setConCompanyId(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todas as Empresas</option>
                  {db.companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-6">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome Completo / Razão Social *
                </label>
                <input
                  type="text"
                  required
                  value={conName}
                  onChange={(e) => setConName(e.target.value)}
                  placeholder="Ex: Supermercado Alvorada / Atacado Sul"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  WhatsApp / Telefone
                </label>
                <input
                  type="text"
                  value={conPhone}
                  onChange={(e) => setConPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  CPF / CNPJ
                </label>
                <input
                  type="text"
                  value={conDoc}
                  onChange={(e) => setConDoc(e.target.value)}
                  placeholder="Documento"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Cidade / Endereço de Entrega
                </label>
                <input
                  type="text"
                  value={conAddress}
                  onChange={(e) => setConAddress(e.target.value)}
                  placeholder="Rua, número, bairro, cidade..."
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-bold text-sm transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
            {contactsList.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Nenhum cliente ou fornecedor cadastrado ainda.
              </div>
            ) : (
              contactsList.map((c) => (
                <div
                  key={c.id}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {c.name}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                          c.type === 'cliente'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.type === 'fornecedor'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {c.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {c.phone || 'Sem telefone'}{' '}
                      {c.cityOrAddress ? `• ${c.cityOrAddress}` : ''}{' '}
                      {c.document ? `• Doc: ${c.document}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteContact(c.id)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
