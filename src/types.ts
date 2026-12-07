export type CompanyType = 'empresa' | 'negocio_paralelo' | 'pessoal';

export interface Company {
  id: string;
  userId: string;
  name: string;
  type: CompanyType;
  cnpjOrDoc: string;
  sector: string;
  color: string;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'alta' | 'media' | 'baixa';
export type TaskStatus = 'pendente' | 'concluida';
export type TaskCategory = 'tarefa' | 'compromisso' | 'financeiro' | 'operacional';

export interface TaskItem {
  id: string;
  userId: string;
  companyId: string | null;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategory;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ContactType = 'cliente' | 'fornecedor' | 'ambos';

export interface Contact {
  id: string;
  userId: string;
  companyId: string | null;
  type: ContactType;
  name: string;
  phone: string;
  email: string;
  document: string;
  cityOrAddress: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type PurchaseStage = 'cotacao' | 'pedido' | 'recebido' | 'cancelado';
export type PaymentStatus = 'pendente' | 'parcial' | 'pago';

export interface Purchase {
  id: string;
  userId: string;
  companyId: string | null;
  supplierId: string | null;
  supplierName: string;
  titleOrItems: string;
  stage: PurchaseStage;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  paidAmount: number;
  orderDate: string;
  expectedReceiptDate: string;
  receivedDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: string;
  userId: string;
  companyId: string | null;
  customerId: string | null;
  customerName: string;
  itemsDescription: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  saleDate: string;
  dueDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type DeliveryStatus = 'aguardando' | 'separacao' | 'em_rota' | 'entregue' | 'ocorrencia';

export interface Delivery {
  id: string;
  userId: string;
  companyId: string | null;
  saleId: string | null;
  orderCode: string;
  customerName: string;
  destinationAddress: string;
  responsibleName: string;
  scheduledDate: string;
  scheduledTime: string;
  status: DeliveryStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type SocialFormat = 'post' | 'story' | 'reel' | 'video_produto' | 'anuncio';
export type SocialStatus = 'planejada' | 'pronta' | 'publicada';

export interface SocialPost {
  id: string;
  userId: string;
  companyId: string | null;
  format: SocialFormat;
  productName: string;
  caption: string;
  scheduledDate: string;
  scheduledTime: string;
  status: SocialStatus;
  campaignGoal: string;
  adBudget: number;
  resultsNotes: string;
  createReminder: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RoutineCategory = 'treino' | 'refeicao' | 'habito';
export type DayPeriod = 'manha' | 'tarde' | 'noite';

export interface PersonalRoutine {
  id: string;
  userId: string;
  category: RoutineCategory;
  period: DayPeriod;
  title: string;
  details: string;
  scheduledTime: string;
  active: boolean;
  completedDates: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Medication {
  id: string;
  userId: string;
  medicationName: string;
  prescribedDosage: string;
  prescribedTimes: string[];
  prescribingDoctor: string;
  instructions: string;
  active: boolean;
  takenLog: string[];
  createdAt: string;
  updatedAt: string;
}

export type ReminderRecurrence = 'unico' | 'diario' | 'dias_uteis' | 'semanal';
export type ReminderDeliveryStatus =
  | 'pendente'
  | 'entregue'
  | 'falha_permissao'
  | 'exibido_no_painel';

export interface Reminder {
  id: string;
  userId: string;
  companyId: string | null;
  title: string;
  body: string;
  module: 'geral' | 'tarefa' | 'instagram' | 'rotina' | 'medicamento' | 'financeiro';
  period: 'manha' | 'tarde' | 'noite' | 'horario_fixo';
  timeOfDay: string;
  specificDate: string;
  recurrence: ReminderRecurrence;
  enabled: boolean;
  lastTriggeredKey: string;
  deliveryStatus: ReminderDeliveryStatus;
  deliveryStatusReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  companyId: string | null;
  module: string;
  action: string;
  description: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  createdAt: string;
  authMode: 'local' | 'supabase';
}

export interface SupabaseConnectionConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
  lastSyncAt: string | null;
  syncError: string | null;
}

export interface AppDatabaseState {
  companies: Company[];
  tasks: TaskItem[];
  contacts: Contact[];
  purchases: Purchase[];
  sales: Sale[];
  deliveries: Delivery[];
  socialPosts: SocialPost[];
  routines: PersonalRoutine[];
  medications: Medication[];
  reminders: Reminder[];
  activityLogs: ActivityLog[];
}

export type NavigationTab =
  | 'painel'
  | 'tarefas'
  | 'empresas'
  | 'compras_vendas'
  | 'distribuicao'
  | 'instagram'
  | 'rotina'
  | 'calendario_historico'
  | 'configuracoes';
