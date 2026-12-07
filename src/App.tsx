import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Building2,
  ShoppingBag,
  Truck,
  Instagram,
  HeartPulse,
  Calendar,
  Settings,
  Search,
  Bell,
  LogOut,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import {
  ActivityLog,
  AppDatabaseState,
  Company,
  Contact,
  Delivery,
  Medication,
  NavigationTab,
  PersonalRoutine,
  Purchase,
  Reminder,
  Sale,
  SocialPost,
  TaskItem,
  TaskPriority,
  TaskStatus,
  UserAccount,
} from './types';
import {
  EMPTY_DATABASE_STATE,
  getStoredSession,
  loadWorkspaceFromStorage,
  saveStoredSession,
  saveWorkspaceToStorage,
  syncStateWithSupabase,
} from './lib/storage';
import {
  getNotificationDiagnostics,
  NotificationDiagnostics,
  registerNotificationServiceWorker,
  requestBrowserNotificationPermission,
  shouldTriggerReminderNow,
  triggerNativeOrFallbackNotification,
} from './lib/notifications';
import { generateId, getTodayISO } from './lib/formatters';
import { AuthScreen } from './components/AuthScreen';
import { DashboardModule } from './components/DashboardModule';
import { TasksModule } from './components/TasksModule';
import { CompaniesModule } from './components/CompaniesModule';
import { CommerceModule } from './components/CommerceModule';
import { DistributionModule } from './components/DistributionModule';
import { InstagramModule } from './components/InstagramModule';
import { PersonalRoutineModule } from './components/PersonalRoutineModule';
import { CalendarHistoryModule } from './components/CalendarHistoryModule';
import { SettingsRemindersModule } from './components/SettingsRemindersModule';

interface NavItem {
  id: NavigationTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'painel',
    label: 'Painel Principal',
    shortLabel: 'Painel',
    icon: LayoutDashboard,
  },
  {
    id: 'tarefas',
    label: 'Tarefas & Compromissos',
    shortLabel: 'Tarefas',
    icon: CheckSquare,
  },
  {
    id: 'empresas',
    label: 'Empresas & Negócios',
    shortLabel: 'Empresas',
    icon: Building2,
  },
  {
    id: 'compras_vendas',
    label: 'Compras & Vendas',
    shortLabel: 'Comercial',
    icon: ShoppingBag,
  },
  {
    id: 'distribuicao',
    label: 'Distribuição & Entregas',
    shortLabel: 'Entregas',
    icon: Truck,
  },
  {
    id: 'instagram',
    label: 'Instagram & Anúncios',
    shortLabel: 'Instagram',
    icon: Instagram,
  },
  {
    id: 'rotina',
    label: 'Rotina & Medicamentos',
    shortLabel: 'Rotina',
    icon: HeartPulse,
  },
  {
    id: 'calendario_historico',
    label: 'Calendário & Histórico',
    shortLabel: 'Agenda',
    icon: Calendar,
  },
  {
    id: 'configuracoes',
    label: 'Lembretes & Banco',
    shortLabel: 'Ajustes',
    icon: Settings,
  },
];

export function App() {
  const [account, setAccount] = useState<UserAccount | null>(() =>
    getStoredSession()
  );
  const [db, setDb] = useState<AppDatabaseState>(EMPTY_DATABASE_STATE);
  const [dbLoaded, setDbLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState<NavigationTab>('painel');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState<'salvo' | 'salvando'>('salvo');
  const [lastSavedTime, setLastSavedTime] = useState<string>('');
  const [notificationDiag, setNotificationDiag] =
    useState<NotificationDiagnostics>(() => getNotificationDiagnostics());
  const [inAppAlerts, setInAppAlerts] = useState<
    { id: string; title: string; body: string; reason: string }[]
  >([]);

  useEffect(() => {
    registerNotificationServiceWorker().then(() => {
      setNotificationDiag(getNotificationDiagnostics());
    });
  }, []);

  useEffect(() => {
    if (!account) {
      setDbLoaded(false);
      return;
    }
    let mounted = true;
    loadWorkspaceFromStorage(account.id).then((loadedState) => {
      if (mounted) {
        setDb(loadedState);
        setDbLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, [account]);

  useEffect(() => {
    if (!account || !dbLoaded) return;
    setSaveStatus('salvando');
    const timer = setTimeout(async () => {
      await saveWorkspaceToStorage(account.id, db);
      await syncStateWithSupabase(account.id, db);
      const now = new Date();
      setLastSavedTime(
        now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      );
      setSaveStatus('salvo');
    }, 250);
    return () => clearTimeout(timer);
  }, [db, account, dbLoaded]);

  useEffect(() => {
    if (!account || !dbLoaded) return;
    const checkReminders = async () => {
      setNotificationDiag(getNotificationDiagnostics());
      let updatedAny = false;
      const updatedReminders = [...db.reminders];

      for (let i = 0; i < updatedReminders.length; i++) {
        const rem = updatedReminders[i];
        const check = shouldTriggerReminderNow(rem);
        if (check.shouldTrigger) {
          const delivery = await triggerNativeOrFallbackNotification(
            rem.title,
            rem.body || 'Lembrete agendado na Central de Gestão',
            `rem-${rem.id}`
          );
          updatedReminders[i] = {
            ...rem,
            lastTriggeredKey: check.triggerKey,
            deliveryStatus: delivery.status,
            deliveryStatusReason: delivery.reason,
            updatedAt: new Date().toISOString(),
          };
          updatedAny = true;

          setInAppAlerts((prev) => [
            {
              id: generateId(),
              title: rem.title,
              body: rem.body,
              reason: delivery.reason,
            },
            ...prev.slice(0, 4),
          ]);
        }
      }

      if (updatedAny) {
        setDb((prev) => ({
          ...prev,
          reminders: updatedReminders,
        }));
      }
    };

    checkReminders();
    const interval = setInterval(checkReminders, 20000);
    return () => clearInterval(interval);
  }, [account, dbLoaded, db.reminders]);

  const appendLog = useCallback(
    (
      state: AppDatabaseState,
      module: string,
      action: string,
      description: string,
      companyId: string | null = null
    ): ActivityLog[] => {
      if (!account) return state.activityLogs;
      const entry: ActivityLog = {
        id: generateId(),
        userId: account.id,
        companyId,
        module,
        action,
        description,
        createdAt: new Date().toISOString(),
      };
      return [entry, ...state.activityLogs.slice(0, 299)];
    },
    [account]
  );

  const handleSaveTask = (
    taskData: Omit<TaskItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        const tasks = prev.tasks.map((t) =>
          t.id === existingId ? { ...t, ...taskData, updatedAt: now } : t
        );
        return {
          ...prev,
          tasks,
          activityLogs: appendLog(
            prev,
            'Tarefas',
            'Edição',
            `Tarefa atualizada: ${taskData.title}`,
            taskData.companyId
          ),
        };
      } else {
        const newTask: TaskItem = {
          ...taskData,
          id: generateId(),
          userId: account.id,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          tasks: [newTask, ...prev.tasks],
          activityLogs: appendLog(
            prev,
            'Tarefas',
            'Cadastro',
            `Nova tarefa cadastrada: ${taskData.title}`,
            taskData.companyId
          ),
        };
      }
    });
  };

  const handleQuickAddTask = (
    title: string,
    dueDate: string,
    dueTime: string,
    priority: TaskPriority,
    category: 'tarefa' | 'compromisso',
    companyId: string | null
  ) => {
    handleSaveTask({
      companyId,
      title,
      description: '',
      dueDate,
      dueTime,
      priority,
      status: 'pendente',
      category,
      completedAt: null,
    });
  };

  const handleToggleTask = (taskId: string) => {
    const now = new Date().toISOString();
    setDb((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target) return prev;
      const nextStatus: TaskStatus =
        target.status === 'concluida' ? 'pendente' : 'concluida';
      const tasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'concluida' ? now : null,
              updatedAt: now,
            }
          : t
      );
      return {
        ...prev,
        tasks,
        activityLogs: appendLog(
          prev,
          'Tarefas',
          nextStatus === 'concluida' ? 'Conclusão' : 'Reabertura',
          `${
            nextStatus === 'concluida' ? 'Concluída' : 'Reaberta'
          }: ${target.title}`,
          target.companyId
        ),
      };
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setDb((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        activityLogs: target
          ? appendLog(
              prev,
              'Tarefas',
              'Exclusão',
              `Tarefa removida: ${target.title}`,
              target.companyId
            )
          : prev.activityLogs,
      };
    });
  };

  const handleSaveCompany = (
    compData: Omit<Company, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          companies: prev.companies.map((c) =>
            c.id === existingId ? { ...c, ...compData, updatedAt: now } : c
          ),
          activityLogs: appendLog(
            prev,
            'Empresas',
            'Edição',
            `Empresa atualizada: ${compData.name}`,
            existingId
          ),
        };
      } else {
        const newComp: Company = {
          ...compData,
          id: generateId(),
          userId: account.id,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          companies: [...prev.companies, newComp],
          activityLogs: appendLog(
            prev,
            'Empresas',
            'Cadastro',
            `Empresa cadastrada: ${compData.name}`,
            newComp.id
          ),
        };
      }
    });
  };

  const handleDeleteCompany = (companyId: string) => {
    setDb((prev) => {
      const target = prev.companies.find((c) => c.id === companyId);
      if (selectedCompanyId === companyId) setSelectedCompanyId('ALL');
      return {
        ...prev,
        companies: prev.companies.filter((c) => c.id !== companyId),
        activityLogs: target
          ? appendLog(
              prev,
              'Empresas',
              'Exclusão',
              `Empresa excluída: ${target.name}`,
              null
            )
          : prev.activityLogs,
      };
    });
  };

  const handleSaveContact = (
    cData: Omit<Contact, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === existingId ? { ...c, ...cData, updatedAt: now } : c
          ),
        };
      }
      const newContact: Contact = {
        ...cData,
        id: generateId(),
        userId: account.id,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        contacts: [newContact, ...prev.contacts],
        activityLogs: appendLog(
          prev,
          'Comercial',
          'Contato',
          `Cadastrado ${cData.type}: ${cData.name}`,
          cData.companyId
        ),
      };
    });
  };

  const handleDeleteContact = (id: string) => {
    setDb((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
    }));
  };

  const handleSavePurchase = (
    pData: Omit<Purchase, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          purchases: prev.purchases.map((p) =>
            p.id === existingId ? { ...p, ...pData, updatedAt: now } : p
          ),
          activityLogs: appendLog(
            prev,
            'Compras',
            'Atualização',
            `Compra atualizada (${pData.stage}): ${pData.titleOrItems}`,
            pData.companyId
          ),
        };
      }
      const newPur: Purchase = {
        ...pData,
        id: generateId(),
        userId: account.id,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        purchases: [newPur, ...prev.purchases],
        activityLogs: appendLog(
          prev,
          'Compras',
          'Nova Compra',
          `Registrada compra (${pData.stage}): ${pData.titleOrItems}`,
          pData.companyId
        ),
      };
    });
  };

  const handleDeletePurchase = (id: string) => {
    setDb((prev) => ({
      ...prev,
      purchases: prev.purchases.filter((p) => p.id !== id),
    }));
  };

  const handleSaveSale = (
    sData: Omit<Sale, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    sendToDelivery?: boolean
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          sales: prev.sales.map((s) =>
            s.id === existingId ? { ...s, ...sData, updatedAt: now } : s
          ),
          activityLogs: appendLog(
            prev,
            'Vendas',
            'Atualização',
            `Venda atualizada (${sData.paymentStatus}): ${sData.customerName}`,
            sData.companyId
          ),
        };
      }
      const saleId = generateId();
      const newSale: Sale = {
        ...sData,
        id: saleId,
        userId: account.id,
        createdAt: now,
        updatedAt: now,
      };

      const nextDeliveries = [...prev.deliveries];
      if (sendToDelivery) {
        const customerObj = prev.contacts.find(
          (c) => c.id === sData.customerId
        );
        nextDeliveries.unshift({
          id: generateId(),
          userId: account.id,
          companyId: sData.companyId,
          saleId,
          orderCode: `PED-${String(prev.deliveries.length + 1).padStart(
            4,
            '0'
          )}`,
          customerName: sData.customerName,
          destinationAddress:
            customerObj?.cityOrAddress || 'Endereço a confirmar com o cliente',
          responsibleName: 'A definir',
          scheduledDate: sData.saleDate,
          scheduledTime: '',
          status: 'aguardando',
          notes: sData.itemsDescription,
          createdAt: now,
          updatedAt: now,
        });
      }

      return {
        ...prev,
        sales: [newSale, ...prev.sales],
        deliveries: nextDeliveries,
        activityLogs: appendLog(
          prev,
          'Vendas',
          'Nova Venda',
          `Venda registrada para ${sData.customerName}`,
          sData.companyId
        ),
      };
    });
  };

  const handleDeleteSale = (id: string) => {
    setDb((prev) => ({
      ...prev,
      sales: prev.sales.filter((s) => s.id !== id),
    }));
  };

  const handleSaveDelivery = (
    dData: Omit<Delivery, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          deliveries: prev.deliveries.map((d) =>
            d.id === existingId ? { ...d, ...dData, updatedAt: now } : d
          ),
          activityLogs: appendLog(
            prev,
            'Distribuição',
            'Status de Entrega',
            `Entrega ${dData.orderCode} (${dData.customerName}) -> ${dData.status}`,
            dData.companyId
          ),
        };
      }
      const newDel: Delivery = {
        ...dData,
        id: generateId(),
        userId: account.id,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        deliveries: [newDel, ...prev.deliveries],
        activityLogs: appendLog(
          prev,
          'Distribuição',
          'Nova Entrega',
          `Entrega programada ${dData.orderCode} para ${dData.customerName}`,
          dData.companyId
        ),
      };
    });
  };

  const handleDeleteDelivery = (id: string) => {
    setDb((prev) => ({
      ...prev,
      deliveries: prev.deliveries.filter((d) => d.id !== id),
    }));
  };

  const handleSavePost = (
    postData: Omit<SocialPost, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          socialPosts: prev.socialPosts.map((p) =>
            p.id === existingId ? { ...p, ...postData, updatedAt: now } : p
          ),
          activityLogs: appendLog(
            prev,
            'Instagram',
            'Status Publicação',
            `Publicação "${postData.productName}" marcada como ${postData.status}`,
            postData.companyId
          ),
        };
      }
      const newPost: SocialPost = {
        ...postData,
        id: generateId(),
        userId: account.id,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        socialPosts: [newPost, ...prev.socialPosts],
        activityLogs: appendLog(
          prev,
          'Instagram',
          'Planejamento',
          `Novo conteúdo (${postData.format}): ${postData.productName}`,
          postData.companyId
        ),
      };
    });
  };

  const handleDeletePost = (id: string) => {
    setDb((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.filter((p) => p.id !== id),
    }));
  };

  const handleSaveRoutine = (
    rData: Omit<PersonalRoutine, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    const newRoutine: PersonalRoutine = {
      ...rData,
      id: generateId(),
      userId: account.id,
      createdAt: now,
      updatedAt: now,
    };
    setDb((prev) => ({
      ...prev,
      routines: [...prev.routines, newRoutine],
      activityLogs: appendLog(
        prev,
        'Rotina Pessoal',
        'Cadastro',
        `Adicionado ${rData.category}: ${rData.title}`
      ),
    }));
  };

  const handleToggleRoutineToday = (routineId: string) => {
    const today = getTodayISO();
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => {
        if (r.id !== routineId) return r;
        const exists = r.completedDates.includes(today);
        const nextDates = exists
          ? r.completedDates.filter((d) => d !== today)
          : [...r.completedDates, today];
        return { ...r, completedDates: nextDates, updatedAt: now };
      }),
    }));
  };

  const handleDeleteRoutine = (routineId: string) => {
    setDb((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== routineId),
    }));
  };

  const handleSaveMedication = (
    mData: Omit<Medication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    const newMed: Medication = {
      ...mData,
      id: generateId(),
      userId: account.id,
      createdAt: now,
      updatedAt: now,
    };
    setDb((prev) => ({
      ...prev,
      medications: [...prev.medications, newMed],
      activityLogs: appendLog(
        prev,
        'Medicamentos',
        'Prescrição Registrada',
        `Lembrete de medicamento cadastrado: ${mData.medicationName} (${mData.prescribedDosage})`
      ),
    }));
  };

  const handleToggleMedicationDoseToday = (medId: string, timeSlot: string) => {
    const today = getTodayISO();
    const key = `${today}|${timeSlot}`;
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      medications: prev.medications.map((m) => {
        if (m.id !== medId) return m;
        const exists = m.takenLog.includes(key);
        const nextLog = exists
          ? m.takenLog.filter((k) => k !== key)
          : [...m.takenLog, key];
        return { ...m, takenLog: nextLog, updatedAt: now };
      }),
    }));
  };

  const handleDeleteMedication = (medId: string) => {
    setDb((prev) => ({
      ...prev,
      medications: prev.medications.filter((m) => m.id !== medId),
    }));
  };

  const handleSaveReminder = (
    rData: Omit<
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
  ) => {
    if (!account) return;
    const now = new Date().toISOString();
    const diag = getNotificationDiagnostics();
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          reminders: prev.reminders.map((r) =>
            r.id === existingId
              ? {
                  ...r,
                  ...rData,
                  deliveryStatus: diag.canDeliverNative
                    ? 'pendente'
                    : 'falha_permissao',
                  deliveryStatusReason: diag.statusMessage,
                  updatedAt: now,
                }
              : r
          ),
        };
      }
      const newRem: Reminder = {
        ...rData,
        id: generateId(),
        userId: account.id,
        lastTriggeredKey: '',
        deliveryStatus: diag.canDeliverNative ? 'pendente' : 'falha_permissao',
        deliveryStatusReason: diag.statusMessage,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        reminders: [newRem, ...prev.reminders],
        activityLogs: appendLog(
          prev,
          'Lembretes',
          'Configuração',
          `Lembrete configurado (${rData.timeOfDay}): ${rData.title}`,
          rData.companyId
        ),
      };
    });
  };

  const handleToggleReminderEnabled = (id: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled, updatedAt: now } : r
      ),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setDb((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  const handleRequestNotifications = async () => {
    const diag = await requestBrowserNotificationPermission();
    setNotificationDiag(diag);
  };

  const handleLogout = () => {
    saveStoredSession(null);
    setAccount(null);
  };

  if (!account) {
    return <AuthScreen onAuthenticated={(acc) => setAccount(acc)} />;
  }

  const currentNav =
    NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-slate-900 text-white shrink-0 border-r border-slate-800 select-none">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center font-extrabold text-lg shadow-lg shadow-indigo-600/30">
              CG
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                Central de Gestão
              </h1>
              <p className="text-xs text-slate-400 truncate max-w-[170px]">
                {account.name}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
              Filtrar por Empresa / Negócio
            </label>
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">🏢 Todas as Empresas ({db.companies.length})</option>
              {db.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  • {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm font-bold transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-800/70 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              {saveStatus === 'salvando' ? 'Salvando...' : 'Salvo automático'}
            </span>
            <span className="text-slate-400">{lastSavedTime}</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            Sair da Conta
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                aria-label="Abrir Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {currentNav.label}
                </h2>
                <p className="text-xs text-slate-500 hidden sm:block">
                   Salvamento automático em tempo real •{' '}
                  {selectedCompanyId === 'ALL'
                    ? 'Visão consolidada de todas as operações'
                    : `Empresa ativa: ${
                        db.companies.find((c) => c.id === selectedCompanyId)
                          ?.name || ''
                      }`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tarefas, vendas, clientes..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-indigo-500 text-xs sm:text-sm outline-none transition"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('configuracoes')}
                className={`p-2.5 rounded-xl border transition relative ${
                  notificationDiag.canDeliverNative
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-amber-50 border-amber-300 text-amber-700'
                }`}
                title={notificationDiag.statusMessage}
              >
                <Bell className="w-5 h-5" />
                {!notificationDiag.canDeliverNative && (
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600 absolute -top-0.5 -right-0.5" />
                )}
              </button>
            </div>
          </div>

          {db.companies.length > 0 && (
            <div className="lg:hidden mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCompanyId('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                  selectedCompanyId === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Todas ({db.companies.length})
              </button>
              {db.companies.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCompanyId(c.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 ${
                    selectedCompanyId === c.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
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
        </header>

        {inAppAlerts.length > 0 && (
          <div className="px-4 sm:px-6 pt-4 space-y-2">
            {inAppAlerts.map((alertItem) => (
              <div
                key={alertItem.id}
                className="p-4 rounded-2xl bg-indigo-950 text-white shadow-lg flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <Bell className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-extrabold">{alertItem.title}</p>
                    {alertItem.body && (
                      <p className="text-xs text-indigo-200">{alertItem.body}</p>
                    )}
                    <p className="text-[11px] text-amber-300 mt-0.5">
                      {alertItem.reason}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setInAppAlerts((prev) =>
                      prev.filter((a) => a.id !== alertItem.id)
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold"
                >
                  OK, Entendi
                </button>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'painel' && (
            <DashboardModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              onNavigate={setActiveTab}
              onToggleTask={handleToggleTask}
              onQuickAddTask={handleQuickAddTask}
              notificationDiag={notificationDiag}
              onRequestNotifications={handleRequestNotifications}
            />
          )}

          {activeTab === 'tarefas' && (
            <TasksModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              searchQuery={searchQuery}
              onSaveTask={handleSaveTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'empresas' && (
            <CompaniesModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              onSelectCompany={setSelectedCompanyId}
              onSaveCompany={handleSaveCompany}
              onDeleteCompany={handleDeleteCompany}
            />
          )}

          {activeTab === 'compras_vendas' && (
            <CommerceModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              searchQuery={searchQuery}
              onSaveContact={handleSaveContact}
              onDeleteContact={handleDeleteContact}
              onSavePurchase={handleSavePurchase}
              onDeletePurchase={handleDeletePurchase}
              onSaveSale={handleSaveSale}
              onDeleteSale={handleDeleteSale}
            />
          )}

          {activeTab === 'distribuicao' && (
            <DistributionModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              searchQuery={searchQuery}
              onSaveDelivery={handleSaveDelivery}
              onDeleteDelivery={handleDeleteDelivery}
            />
          )}

          {activeTab === 'instagram' && (
            <InstagramModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              searchQuery={searchQuery}
              onSavePost={handleSavePost}
              onDeletePost={handleDeletePost}
              onCreateReminder={handleSaveReminder}
            />
          )}

          {activeTab === 'rotina' && (
            <PersonalRoutineModule
              db={db}
              onSaveRoutine={handleSaveRoutine}
              onToggleRoutineToday={handleToggleRoutineToday}
              onDeleteRoutine={handleDeleteRoutine}
              onSaveMedication={handleSaveMedication}
              onToggleMedicationDoseToday={handleToggleMedicationDoseToday}
              onDeleteMedication={handleDeleteMedication}
              onCreateReminder={handleSaveReminder}
            />
          )}

          {activeTab === 'calendario_historico' && (
            <CalendarHistoryModule
              db={db}
              selectedCompanyId={selectedCompanyId}
              searchQuery={searchQuery}
            />
          )}

          {activeTab === 'configuracoes' && (
            <SettingsRemindersModule
              userId={account.id}
              db={db}
              notificationDiag={notificationDiag}
              onRequestNotificationPermission={handleRequestNotifications}
              onSaveReminder={handleSaveReminder}
              onToggleReminderEnabled={handleToggleReminderEnabled}
              onDeleteReminder={handleDeleteReminder}
              onImportDatabase={(imported) =>
                setDb({ ...EMPTY_DATABASE_STATE, ...imported })
              }
            />
          )}
        </main>
      </div>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-slate-900 text-white h-full flex flex-col z-10 p-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="text-lg font-extrabold">Central de Gestão</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 py-4 space-y-1.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-xl bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sair ({account.email})
            </button>
          </div>
        </div>
      )}

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-5 gap-1 shadow-lg">
        {(
          [
            NAV_ITEMS[0],
            NAV_ITEMS[1],
            NAV_ITEMS[3],
            NAV_ITEMS[5],
            NAV_ITEMS[6],
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                isActive
                  ? 'text-indigo-600 font-extrabold bg-indigo-50/80'
                  : 'text-slate-500 font-semibold'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] mt-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
export default App;
