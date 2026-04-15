import webpush from 'web-push';
import { createServerClient } from './supabase-server';

webpush.setVapidDetails(
  'mailto:' + process.env.VAPID_EMAIL!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tipo: string;
};

/**
 * Envía una notificación push a todas las suscripciones activas del usuario.
 * Registra cada envío en push_notifications_log.
 */
export async function sendPushToUser(usuarioId: string, payload: PushPayload) {
  const supabase = createServerClient();

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('usuario_id', usuarioId)
    .eq('activa', true);

  if (error || !subs || subs.length === 0) return;

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? '/',
  });

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          message
        );
      } catch (err: any) {
        // Si el endpoint ya no existe (410/404), desactivar suscripción
        if (err.statusCode === 410 || err.statusCode === 404) {
          await supabase
            .from('push_subscriptions')
            .update({ activa: false })
            .eq('id', sub.id);
        }
      }
    })
  );

  // Log de envío
  await supabase.from('push_notifications_log').insert({
    usuario_id: usuarioId,
    tipo: payload.tipo,
    titulo: payload.title,
    cuerpo: payload.body,
    data: payload.url ? { url: payload.url } : null,
  });
}
