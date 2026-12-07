import React, { useState } from 'react';
import {
  Instagram,
  Plus,
  Bell,
  CheckCircle2,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  MessageSquare,
  BarChart3,
  Megaphone,
  X,
} from 'lucide-react';
import {
  AppDatabaseState,
  Reminder,
  SocialFormat,
  SocialPost,
  SocialStatus,
} from '../types';
import {
  formatCurrencyBRL,
  formatDateBR,
  getTodayISO,
} from '../lib/formatters';

interface InstagramModuleProps {
  db: AppDatabaseState;
  selectedCompanyId: string;
  searchQuery: string;
  onSavePost: (
    post: Omit<SocialPost, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDeletePost: (id: string) => void;
  onCreateReminder: (
    r: Omit<
      Reminder,
      | 'id'
      | 'userId'
      | 'lastTriggeredKey'
      | 'deliveryStatus'
      | 'deliveryStatusReason'
      | 'createdAt'
      | 'updatedAt'
    >
  ) => void;
}

const FORMAT_LABELS: Record<SocialFormat, string> = {
  post: 'Post no Feed / Carrossel',
  story: 'Stories',
  reel: 'Reels',
  video_produto: 'Vídeo de Produto',
  anuncio: 'Anúncio Patrocinado (Tráfego)',
};

export const InstagramModule: React.FC<InstagramModuleProps> = ({
  db,
  selectedCompanyId,
  searchQuery,
  onSavePost,
  onDeletePost,
  onCreateReminder,
}) => {
  const today = getTodayISO();
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [companyId, setCompanyId] = useState<string>(
    selectedCompanyId !== 'ALL' ? selectedCompanyId : ''
  );
  const [format, setFormat] = useState<SocialFormat>('reel');
  const [productName, setProductName] = useState('');
  const [caption, setCaption] = useState('');
  const [scheduledDate, setScheduledDate] = useState(today);
  const [scheduledTime, setScheduledTime] = useState('12:00');
  const [status, setStatus] = useState<SocialStatus>('planejada');
  const [adBudget, setAdBudget] = useState('');
  const [resultsNotes, setResultsNotes] = useState('');
  const [createReminder, setCreateReminder] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setProductName('');
    setCaption('');
    setScheduledDate(today);
    setScheduledTime('12:00');
    setStatus('planejada');
    setAdBudget('');
    setResultsNotes('');
    setCreateReminder(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;

    onSavePost(
      {
        companyId: companyId || null,
        format,
        productName: productName.trim(),
        caption: caption.trim(),
        scheduledDate: scheduledDate || today,
        scheduledTime: scheduledTime || '12:00',
        status,
        campaignGoal: '',
        adBudget: Number(adBudget || 0),
        resultsNotes: resultsNotes.trim(),
        createReminder,
      },
      editingId || undefined
    );

    if (!editingId && createReminder) {
      onCreateReminder({
        companyId: companyId || null,
        title: `Publicar ${FORMAT_LABELS[format]}: ${productName.trim()}`,
        body: caption.trim() || 'Hora de publicar e divulgar seu produto!',
        module: 'instagram',
        period: 'horario_fixo',
        timeOfDay: scheduledTime || '12:00',
        specificDate: scheduledDate || today,
        recurrence: 'unico',
        enabled: true,
      });
    }

    resetForm();
  };

  const handleUpdateStatus = (post: SocialPost, newStatus: SocialStatus) => {
    onSavePost(
      {
        companyId: post.companyId,
        format: post.format,
        productName: post.productName,
        caption: post.caption,
        scheduledDate: post.scheduledDate,
        scheduledTime: post.scheduledTime,
        status: newStatus,
        campaignGoal: post.campaignGoal,
        adBudget: post.adBudget,
        resultsNotes: post.resultsNotes,
        createReminder: post.createReminder,
      },
      post.id
    );
  };

  const handleQuickInstagramReminder = (
    type: 'divulgar' | 'mensagens' | 'resultados',
    time: string
  ) => {
    const map = {
      divulgar: {
        title: 'Divulgar Produtos nos Stories / Feed',
        body: 'Postar ofertas do dia, mostrar bastidores e produtos em destaque.',
      },
      mensagens: {
        title: 'Responder Directs, Comentários e WhatsApp',
        body: 'Atender leads de anúncios e fechar pedidos pendentes no Direct.',
      },
      resultados: {
        title: 'Acompanhar Resultados de Anúncios e Alcance',
        body: 'Conferir métricas do Meta Ads, custo por conversa e vendas do dia.',
      },
    };

    onCreateReminder({
      companyId: selectedCompanyId !== 'ALL' ? selectedCompanyId : null,
      title: map[type].title,
      body: map[type].body,
      module: 'instagram',
      period: 'horario_fixo',
      timeOfDay: time,
      specificDate: today,
      recurrence: 'diario',
      enabled: true,
    });
  };

  const filteredPosts = db.socialPosts.filter((p) => {
    if (selectedCompanyId !== 'ALL' && p.companyId !== selectedCompanyId) {
      return false;
    }
    if (statusFilter !== 'todos' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return JSON.stringify(p).toLowerCase().includes(q);
    }
    return true;
  });

  const igReminders = db.reminders.filter((r) => r.module === 'instagram');

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-pink-600 via-rose-600 to-amber-600 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Lembretes Diários de Divulgação, Mensagens e Resultados
            </h3>
            <p className="text-xs text-pink-100 mt-0.5">
              Ative com 1 clique lembretes recorrentes para não esquecer de
              divulgar produtos, responder clientes e medir resultados.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleQuickInstagramReminder('divulgar', '09:30')}
              className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Megaphone className="w-4 h-4" />
              + Lembrete Divulgar (09:30)
            </button>
            <button
              type="button"
              onClick={() => handleQuickInstagramReminder('mensagens', '14:00')}
              className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <MessageSquare className="w-4 h-4" />
              + Responder Mensagens (14:00)
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickInstagramReminder('resultados', '18:30')
              }
              className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <BarChart3 className="w-4 h-4" />
              + Acompanhar Resultados (18:30)
            </button>
          </div>
        </div>

        {igReminders.length > 0 && (
          <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap gap-2">
            {igReminders.map((r) => (
              <span
                key={r.id}
                className="text-xs px-3 py-1 rounded-full bg-black/25 text-white font-semibold"
              >
                ⏰ {r.timeOfDay} — {r.title} ({r.recurrence})
              </span>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingId
                ? 'Editar Publicação ou Anúncio'
                : 'Planejar Post, Story, Reels ou Vídeo de Produto'}
            </h2>
            <p className="text-xs text-slate-500">
              Cadastre o produto, legenda, data, horário e acompanhe se está
              planejada, pronta ou publicada.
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
          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Formato *
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as SocialFormat)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="reel">Reels</option>
              <option value="story">Stories</option>
              <option value="post">Post no Feed / Carrossel</option>
              <option value="video_produto">Vídeo de Produto</option>
              <option value="anuncio">Anúncio Patrocinado</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Empresa / Marca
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

          <div className="md:col-span-6">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Produto em Destaque / Tema *
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Ex: Kit Promocional Linha Premium - Demonstração"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Legenda / Roteiro / Chamada (Copy)
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Escreva a legenda da publicação, hashtags, link ou roteiro do vídeo..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Data da Publicação *
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Horário *
            </label>
            <input
              type="time"
              required
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Status da Publicação
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SocialStatus)}
              className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="planejada">1. Planejada</option>
              <option value="pronta">2. Pronta (Gravada/Editada)</option>
              <option value="publicada">3. Publicada</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Verba Anúncio (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={adBudget}
              onChange={(e) => setAdBudget(e.target.value)}
              placeholder="0,00"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Salvar' : 'Agendar'}
            </button>
          </div>

          <div className="md:col-span-8">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Anotações de Resultados (Alcance, Cliques, Vendas Geradas)
            </label>
            <input
              type="text"
              value={resultsNotes}
              onChange={(e) => setResultsNotes(e.target.value)}
              placeholder="Ex: 14 directs recebidos, 5 vendas fechadas..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {!editingId && (
            <div className="md:col-span-4 flex items-center pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={createReminder}
                  onChange={(e) => setCreateReminder(e.target.checked)}
                  className="w-4 h-4 rounded text-pink-600"
                />
                Criar lembrete automático no horário da publicação
              </label>
            </div>
          )}
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'todos', label: `Todas (${db.socialPosts.length})` },
            { id: 'planejada', label: 'Planejadas' },
            { id: 'pronta', label: 'Prontas para Postar' },
            { id: 'publicada', label: 'Publicadas' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              statusFilter === tab.id
                ? 'bg-pink-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {filteredPosts.length === 0 ? (
          <div className="p-10 text-center">
            <Instagram className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              Nenhuma publicação encontrada neste filtro
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const comp = db.companies.find((c) => c.id === post.companyId);
            return (
              <div
                key={post.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 border border-pink-200 text-xs font-extrabold">
                      {FORMAT_LABELS[post.format]}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {post.productName}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        post.status === 'publicada'
                          ? 'bg-emerald-100 text-emerald-800'
                          : post.status === 'pronta'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {post.status}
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

                  {post.caption && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl whitespace-pre-line">
                      {post.caption}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-pink-600" />
                      {formatDateBR(post.scheduledDate)}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-pink-600" />
                      {post.scheduledTime}
                    </span>
                    {post.adBudget > 0 && (
                      <span className="font-bold text-indigo-700">
                        Investimento: {formatCurrencyBRL(post.adBudget)}
                      </span>
                    )}
                    {post.resultsNotes && (
                      <span className="text-emerald-700 font-semibold">
                        Resultados: {post.resultsNotes}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 self-end lg:self-center">
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(post, 'planejada')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      post.status === 'planejada'
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Planejada
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(post, 'pronta')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      post.status === 'pronta'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Pronta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(post, 'publicada')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                      post.status === 'publicada'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Publicada
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(post.id);
                      setCompanyId(post.companyId || '');
                      setFormat(post.format);
                      setProductName(post.productName);
                      setCaption(post.caption);
                      setScheduledDate(post.scheduledDate);
                      setScheduledTime(post.scheduledTime);
                      setStatus(post.status);
                      setAdBudget(String(post.adBudget || ''));
                      setResultsNotes(post.resultsNotes);
                    }}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeletePost(post.id)}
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
