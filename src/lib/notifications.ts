import { Reminder, ReminderDeliveryStatus } from '../types';
import { getCurrentTimeHHMM, getTodayISO } from './formatters';

export interface NotificationDiagnostics {
  supported: boolean;
  serviceWorkerSupported: boolean;
  serviceWorkerReady: boolean;
  permission: NotificationPermission | 'unsupported';
  canDeliverNative: boolean;
  statusMessage: string;
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const swPath = `${import.meta.env.BASE_URL}sw.js`;
    const reg = await navigator.serviceWorker.register(swPath);
    return reg;
  } catch (err) {
    console.warn('Não foi possível registrar o Service Worker:', err);
    return null;
  }
}

export function getNotificationDiagnostics(): NotificationDiagnostics {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      supported: false,
      serviceWorkerSupported: false,
      serviceWorkerReady: false,
      permission: 'unsupported',
      canDeliverNative: false,
      statusMessage:
        'Este navegador ou dispositivo não suporta a API de Notificações Web. Os lembretes serão exibidos apenas como alertas visuais dentro do painel.',
    };
  }

  const swSupported = 'serviceWorker' in navigator;
  const perm = Notification.permission;

  if (perm === 'denied') {
    return {
      supported: true,
      serviceWorkerSupported: swSupported,
      serviceWorkerReady: swSupported,
      permission: 'denied',
      canDeliverNative: false,
      statusMessage:
        'Permissão de notificações BLOQUEADA no navegador. Notificações externas não poderão ser entregues até que você libere nas configurações do navegador (ícone de cadeado na barra de endereço).',
    };
  }

  if (perm === 'default') {
    return {
      supported: true,
      serviceWorkerSupported: swSupported,
      serviceWorkerReady: swSupported,
      permission: 'default',
      canDeliverNative: false,
      statusMessage:
        'Permissão de notificações ainda não concedida. Clique em "Ativar Notificações neste Dispositivo" para receber alertas no celular ou computador.',
    };
  }

  return {
    supported: true,
    serviceWorkerSupported: swSupported,
    serviceWorkerReady: swSupported,
    permission: 'granted',
    canDeliverNative: true,
    statusMessage:
      'Notificações nativas ATIVAS e permitidas. Lembretes serão entregues pelo sistema operacional e Service Worker.',
  };
}

export async function requestBrowserNotificationPermission(): Promise<NotificationDiagnostics> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return getNotificationDiagnostics();
  }
  try {
    await Notification.requestPermission();
    await registerNotificationServiceWorker();
  } catch {
    // ignore
  }
  return getNotificationDiagnostics();
}

export async function triggerNativeOrFallbackNotification(
  title: string,
  body: string,
  tag?: string
): Promise<{
  deliveredNative: boolean;
  status: ReminderDeliveryStatus;
  reason: string;
}> {
  const diag = getNotificationDiagnostics();

  if (!diag.supported) {
    return {
      deliveredNative: false,
      status: 'falha_permissao',
      reason: 'Navegador sem suporte a notificações nativas (exibido alerta interno no painel).',
    };
  }

  if (diag.permission !== 'granted') {
    return {
      deliveredNative: false,
      status: 'falha_permissao',
      reason:
        diag.permission === 'denied'
          ? 'Permissão negada no navegador — exibido apenas no painel.'
          : 'Permissão pendente de confirmação — exibido apenas no painel.',
    };
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          tag: tag || 'central-gestao-notif',
          requireInteraction: true,
        });
        return {
          deliveredNative: true,
          status: 'entregue',
          reason: 'Entregue via Service Worker em segundo plano.',
        };
      }
    }

    new Notification(title, {
      body,
      tag: tag || 'central-gestao-notif',
    });

    return {
      deliveredNative: true,
      status: 'entregue',
      reason: 'Entregue via Notificação Nativa do Sistema.',
    };
  } catch (err) {
    return {
      deliveredNative: false,
      status: 'exibido_no_painel',
      reason:
        err instanceof Error
          ? `Restrição do sistema operacional (${err.message}). Exibido no painel.`
          : 'Exibido alerta no painel.',
    };
  }
}

export function shouldTriggerReminderNow(reminder: Reminder): {
  shouldTrigger: boolean;
  triggerKey: string;
} {
  if (!reminder.enabled) {
    return { shouldTrigger: false, triggerKey: '' };
  }

  const today = getTodayISO();
  const currentHHMM = getCurrentTimeHHMM();
  const dayOfWeek = new Date().getDay();

  if (reminder.recurrence === 'unico') {
    if (reminder.specificDate && reminder.specificDate !== today) {
      return { shouldTrigger: false, triggerKey: '' };
    }
  } else if (reminder.recurrence === 'dias_uteis') {
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return { shouldTrigger: false, triggerKey: '' };
    }
  }

  const triggerKey = `${today}|${reminder.timeOfDay}`;
  if (reminder.lastTriggeredKey === triggerKey) {
    return { shouldTrigger: false, triggerKey };
  }

  if (currentHHMM >= reminder.timeOfDay) {
    const [rH, rM] = reminder.timeOfDay.split(':').map(Number);
    const [cH, cM] = currentHHMM.split(':').map(Number);
    const diffMinutes = cH * 60 + cM - (rH * 60 + rM);
    if (diffMinutes >= 0 && diffMinutes <= 30) {
      return { shouldTrigger: true, triggerKey };
    }
  }

  return { shouldTrigger: false, triggerKey };
}
