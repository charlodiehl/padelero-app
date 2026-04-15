'use client';

/**
 * Hook para solicitar permisos de notificaciones push y suscribir al usuario.
 * Usar en el contexto de confirmación de reserva (alta tasa de aceptación).
 *
 * Ejemplo de uso:
 *   const { subscribe } = usePushNotifications();
 *   // Llamar subscribe(usuarioId) después de confirmar la primera reserva
 */
export function usePushNotifications() {
  const subscribe = async (usuarioId: string): Promise<boolean> => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return false;

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;

    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''
        ),
      }));

    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, usuarioId }),
    });

    return true;
  };

  return { subscribe };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
