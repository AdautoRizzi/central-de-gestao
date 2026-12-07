import React, { useState } from 'react';
import {
  Dumbbell,
  Utensils,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Pill,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Bell,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import {
  AppDatabaseState,
  DayPeriod,
  Medication,
  PersonalRoutine,
  Reminder,
  RoutineCategory,
} from '../types';
import { getTodayISO } from '../lib/formatters';

interface PersonalRoutineModuleProps {
  db: AppDatabaseState;
  onSaveRoutine: (
    r: Omit<PersonalRoutine, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onToggleRoutineToday: (routineId: string) => void;
  onDeleteRoutine: (routineId: string) => void;
  onSaveMedication: (
    m: Omit<Medication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onToggleMedicationDoseToday: (medId: string, timeSlot: string) => void;
  onDeleteMedication: (medId: string) => void;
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

export const PersonalRoutineModule: React.FC<PersonalRoutineModuleProps> = ({
  db,
  onSaveRoutine,
  onToggleRoutineToday,
  onDeleteRoutine,
  onSaveMedication,
  onToggleMedicationDoseToday,
  onDeleteMedication,
  onCreateReminder,
}) => {
  const today = getTodayISO();
  const [subTab, setSubTab] = useState<
    'rotinas' | 'medicamentos' | 'lembretes_turnos'
  >('rotinas');

  const [rCategory, setRCategory] = useState<RoutineCategory>('treino');
  const [rPeriod, setRPeriod] = useState<DayPeriod>('manha');
  const [rTitle, setRTitle] = useState('');
  const [rDetails, setRDetails] = useState('');
  const [rTime, setRTime] = useState('07:00');
  const [rCreateReminder, setRCreateReminder] = useState(true);

  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTimesInput, setMedTimesInput] = useState('08:00, 20:00');
  const [medDoctor, setMedDoctor] = useState('');
  const [medInstructions, setMedInstructions] = useState('');
  const [medCreateReminders, setMedCreateReminders] = useState(true);

  const [pPeriod, setPPeriod] = useState<'manha' | 'tarde' | 'noite'>('manha');
  const [pTitle, setPTitle] = useState('');
  const [pTime, setPTime] = useState('08:00');

  const handleRoutineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim()) return;

    onSaveRoutine({
      category: rCategory,
      period: rPeriod,
      title: rTitle.trim(),
      details: rDetails.trim(),
      scheduledTime: rTime || '08:00',
      active: true,
      completedDates: [],
    });

    if (rCreateReminder) {
      onCreateReminder({
        companyId: null,
        title: `${
          rCategory === 'treino'
            ? 'Treino'
            : rCategory === 'refeicao'
            ? 'Refeição'
            : 'Hábito'
        }: ${rTitle.trim()}`,
        body: rDetails.trim() || 'Hora da sua rotina pessoal programada.',
        module: 'rotina',
        period: rPeriod,
        timeOfDay: rTime || '08:00',
        specificDate: today,
        recurrence: 'diario',
        enabled: true,
      });
    }

    setRTitle('');
    setRDetails('');
  };

  const handleMedicationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim() || !medDosage.trim()) return;

    const parsedTimes = medTimesInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => /^\d{2}:\d{2}$/.test(t));
    const finalTimes = parsedTimes.length > 0 ? parsedTimes : ['08:00'];

    onSaveMedication({
      medicationName: medName.trim(),
      prescribedDosage: medDosage.trim(),
      prescribedTimes: finalTimes,
      prescribingDoctor: medDoctor.trim(),
      instructions: medInstructions.trim(),
      active: true,
      takenLog: [],
    });

    if (medCreateReminders) {
      for (const timeSlot of finalTimes) {
        onCreateReminder({
          companyId: null,
          title: `Medicamento Prescrito: ${medName.trim()}`,
          body: `Conforme prescrição cadastrada: ${medDosage.trim()}. ${medInstructions.trim()}`,
          module: 'medicamento',
          period: 'horario_fixo',
          timeOfDay: timeSlot,
          specificDate: today,
          recurrence: 'diario',
          enabled: true,
        });
      }
    }

    setMedName('');
    setMedDosage('');
    setMedDoctor('');
    setMedInstructions('');
  };

  const handlePersonalPeriodReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    onCreateReminder({
      companyId: null,
      title: pTitle.trim(),
      body: `Lembrete pessoal do período da ${
        pPeriod === 'manha' ? 'Manhã' : pPeriod === 'tarde' ? 'Tarde' : 'Noite'
      }`,
      module: 'rotina',
      period: pPeriod,
      timeOfDay: pTime || '08:00',
      specificDate: today,
      recurrence: 'diario',
      enabled: true,
    });
    setPTitle('');
  };

  const routinesByPeriod = (period: DayPeriod) =>
    db.routines.filter((r) => r.period === period);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setSubTab('rotinas')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'rotinas'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Dumbbell className="w-4 h-4" />
          Treinos, Refeições & Hábitos ({db.routines.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('medicamentos')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'medicamentos'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Pill className="w-4 h-4" />
          Medicamentos Prescritos ({db.medications.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('lembretes_turnos')}
          className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'lembretes_turnos'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Sun className="w-4 h-4" />
          Lembretes Manhã, Tarde & Noite
        </button>
      </div>

      {subTab === 'rotinas' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRoutineSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Cadastrar Treino, Refeição ou Hábito Diário
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Categoria
                </label>
                <select
                  value={rCategory}
                  onChange={(e) =>
                    setRCategory(e.target.value as RoutineCategory)
                  }
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="treino">Treino / Atividade Física</option>
                  <option value="refeicao">Refeição / Dieta</option>
                  <option value="habito">Hábito Pessoal / Leitura</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Turno do Dia
                </label>
                <select
                  value={rPeriod}
                  onChange={(e) => setRPeriod(e.target.value as DayPeriod)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="manha">Manhã</option>
                  <option value="tarde">Tarde</option>
                  <option value="noite">Noite</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Horário
                </label>
                <input
                  type="time"
                  value={rTime}
                  onChange={(e) => setRTime(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={rTitle}
                  onChange={(e) => setRTitle(e.target.value)}
                  placeholder="Ex: Treino de Musculação A / Almoço Proteico"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-7">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Detalhes (Exercícios, Cardápio ou Meta)
                </label>
                <input
                  type="text"
                  value={rDetails}
                  onChange={(e) => setRDetails(e.target.value)}
                  placeholder="Ex: 40 min cardio + hidratação 3L..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-3 flex items-center pt-4">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={rCreateReminder}
                    onChange={(e) => setRCreateReminder(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  Ativar lembrete diário neste horário
                </label>
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar
                </button>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {(
              [
                {
                  id: 'manha',
                  title: 'Manhã',
                  icon: Sun,
                  accent: 'text-amber-600 bg-amber-50',
                },
                {
                  id: 'tarde',
                  title: 'Tarde',
                  icon: Sunset,
                  accent: 'text-orange-600 bg-orange-50',
                },
                {
                  id: 'noite',
                  title: 'Noite',
                  icon: Moon,
                  accent: 'text-indigo-600 bg-indigo-50',
                },
              ] as const
            ).map((col) => {
              const Icon = col.icon;
              const items = routinesByPeriod(col.id);
              return (
                <div
                  key={col.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${col.accent}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Rotina da {col.title}
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {items.length} itens
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      Nenhum item cadastrado para a {col.title.toLowerCase()}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {items.map((item) => {
                        const doneToday = item.completedDates.includes(today);
                        return (
                          <div
                            key={item.id}
                            className={`p-3.5 rounded-xl border transition flex items-start justify-between gap-3 ${
                              doneToday
                                ? 'bg-emerald-50/60 border-emerald-200'
                                : 'bg-slate-50 border-slate-200/80'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onToggleRoutineToday(item.id)}
                              className="flex items-start gap-3 text-left flex-1"
                            >
                              {doneToday ? (
                                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-6 h-6 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                    {item.scheduledTime}
                                  </span>
                                  <span className="text-xs font-bold uppercase text-indigo-700">
                                    {item.category === 'treino' ? (
                                      <span className="inline-flex items-center gap-1">
                                        <Dumbbell className="w-3 h-3" /> Treino
                                      </span>
                                    ) : item.category === 'refeicao' ? (
                                      <span className="inline-flex items-center gap-1">
                                        <Utensils className="w-3 h-3" />{' '}
                                        Refeição
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1">
                                        <Sparkles className="w-3 h-3" /> Hábito
                                      </span>
                                    )}
                                  </span>
                                </div>
                                <p
                                  className={`text-sm font-bold mt-1 ${
                                    doneToday
                                      ? 'line-through text-slate-400'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {item.details && (
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {item.details}
                                  </p>
                                )}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteRoutine(item.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'medicamentos' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900 leading-relaxed">
              <strong>Registro Fiel à Prescrição Médica:</strong> Este módulo
              registra exclusivamente os horários e a posologia exatamente como
              prescritos pelo seu médico ou profissional de saúde. O sistema{' '}
              <strong>nunca sugere ou calcula alterações de dose</strong>.
            </div>
          </div>

          <form
            onSubmit={handleMedicationSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Cadastrar Lembrete de Medicamento Prescrito
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome do Medicamento *
                </label>
                <input
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="Nome conforme receita médica"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Posologia Prescrita na Receita *
                </label>
                <input
                  type="text"
                  required
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                  placeholder="Exatamente como consta na prescrição"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Horários Prescritos (HH:mm separados por vírgula) *
                </label>
                <input
                  type="text"
                  required
                  value={medTimesInput}
                  onChange={(e) => setMedTimesInput(e.target.value)}
                  placeholder="Ex: 08:00, 16:00, 22:00"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Médico Prescritor (Opcional)
                </label>
                <input
                  type="text"
                  value={medDoctor}
                  onChange={(e) => setMedDoctor(e.target.value)}
                  placeholder="Dr(a). Nome do Médico"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Orientações da Receita
                </label>
                <input
                  type="text"
                  value={medInstructions}
                  onChange={(e) => setMedInstructions(e.target.value)}
                  placeholder="Ex: Tomar com água após refeição"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2 flex items-center pt-4">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={medCreateReminders}
                    onChange={(e) => setMedCreateReminders(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600"
                  />
                  Gerar alertas nos horários
                </label>
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
            {db.medications.length === 0 ? (
              <div className="p-10 text-center">
                <Pill className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">
                  Nenhum lembrete de medicamento cadastrado
                </p>
              </div>
            ) : (
              db.medications.map((med) => (
                <div
                  key={med.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-slate-900">
                        {med.medicationName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-bold">
                        Prescrição: {med.prescribedDosage}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {med.prescribingDoctor
                        ? `Prescrito por: ${med.prescribingDoctor} • `
                        : ''}
                      {med.instructions || 'Seguir estritamente a receita médica'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {med.prescribedTimes.map((timeSlot) => {
                      const logKey = `${today}|${timeSlot}`;
                      const isTaken = med.takenLog.includes(logKey);
                      return (
                        <button
                          key={timeSlot}
                          type="button"
                          onClick={() =>
                            onToggleMedicationDoseToday(med.id, timeSlot)
                          }
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                            isTaken
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 hover:bg-teal-50 text-slate-800 border-slate-300'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {timeSlot} — {isTaken ? 'Tomado Hoje ✓' : 'Confirmar'}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => onDeleteMedication(med.id)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'lembretes_turnos' && (
        <div className="space-y-6">
          <form
            onSubmit={handlePersonalPeriodReminderSubmit}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Criar Lembrete Pessoal de Manhã, Tarde ou Noite
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Período do Dia
                </label>
                <select
                  value={pPeriod}
                  onChange={(e) => {
                    const val = e.target.value as 'manha' | 'tarde' | 'noite';
                    setPPeriod(val);
                    if (val === 'manha') setPTime('08:00');
                    if (val === 'tarde') setPTime('14:30');
                    if (val === 'noite') setPTime('20:30');
                  }}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="manha">Manhã</option>
                  <option value="tarde">Tarde</option>
                  <option value="noite">Noite</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Horário do Alerta
                </label>
                <input
                  type="time"
                  value={pTime}
                  onChange={(e) => setPTime(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  O que lembrar? *
                </label>
                <input
                  type="text"
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  placeholder="Ex: Revisar agenda do dia / Preparar marmitas / Desligar telas"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  Criar Alerta
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3">
              Seus Lembretes Pessoais Ativos
            </h3>
            {db.reminders.filter(
              (r) => r.module === 'rotina' || r.module === 'medicamento'
            ).length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Nenhum lembrete pessoal configurado ainda.
              </p>
            ) : (
              <div className="space-y-2">
                {db.reminders
                  .filter(
                    (r) => r.module === 'rotina' || r.module === 'medicamento'
                  )
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 mr-2">
                          {r.timeOfDay}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {r.title}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          ({r.period})
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          r.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {r.enabled ? 'Ativo' : 'Desativado'}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
