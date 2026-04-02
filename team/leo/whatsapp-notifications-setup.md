# Setup: WhatsApp Notifications (PAD-30)

## Variables de entorno a configurar en Vercel

| Variable | Descripción |
|---|---|
| `KAPSO_API_KEY` | API Key de Kapso (ya configurada en .env.local) |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Token de verificación de webhook |
| `NEXT_PUBLIC_WHATSAPP_BOT_PHONE` | Número del bot (+541130049724) |
| `NEXT_PUBLIC_MOCK_WHATSAPP` | `false` en producción |
| `WEBHOOK_SECRET` | Secret aleatorio para proteger el endpoint |
| `CRON_SECRET` | Secret aleatorio para proteger el cron |

## Migración de base de datos

Ejecutar en Supabase Dashboard > SQL Editor:

```
supabase/migrations/20260402_whatsapp_notifications.sql
```

Esto agrega:
- Columna `phone` a tabla `users`
- Columna `whatsapp_opt_in` a tabla `users` (default `true`)
- Tabla `notification_logs` para trackear todos los envíos
- Vista `notification_stats` para el dashboard

## Configurar Webhook en Supabase

1. Ir a **Supabase Dashboard > Database > Webhooks**
2. Crear nuevo webhook:
   - **Name**: `whatsapp-reservas`
   - **Table**: `reservas`
   - **Events**: `INSERT`, `UPDATE`
   - **URL**: `https://padelero.app/api/whatsapp/notify`
   - **HTTP Headers**:
     - `x-webhook-secret`: (valor de `WEBHOOK_SECRET`)
3. Guardar

## Flujo de notificaciones

```
Nueva reserva (INSERT)
    → Supabase Webhook → /api/whatsapp/notify
    → Kapso API → WhatsApp del jugador
    → "✅ Reserva confirmada en Club X el lunes 5 de mayo..."

24hs antes (Cron 10:00 AM ARG)
    → /api/cron/whatsapp-reminders (Vercel Cron)
    → Por cada reserva confirmada del día siguiente
    → Kapso API → WhatsApp del jugador
    → "⏰ Recordatorio: mañana jugás en Club X..."

Cancelación (UPDATE estado→cancelada)
    → Supabase Webhook → /api/whatsapp/notify
    → Kapso API → WhatsApp del jugador
    → "❌ Tu reserva en Club X fue cancelada..."
```

## Dashboard

URL: `/dashboard/notificaciones`

Muestra:
- Total enviados (últimos 30 días)
- Conteo por tipo (confirmaciones, recordatorios, cancelaciones)
- Tasa de entrega
- Tabla de actividad día por día

## Teléfono del usuario

Actualmente los usuarios no tienen `phone` en la tabla `users`. Para que las notificaciones funcionen:
1. La app debe pedir el número al momento del registro/perfil
2. Guardar en formato local argentino (ej: `1155443322`) — el cliente lo normaliza a E.164 automáticamente

## Testing local

```bash
# Mock mode (no envía mensajes reales)
NEXT_PUBLIC_MOCK_WHATSAPP=true npm run dev

# Test webhook manualmente
curl -X POST http://localhost:3000/api/whatsapp/notify \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: tu-secret" \
  -d '{
    "type": "INSERT",
    "table": "reservas",
    "record": {
      "id": "test-123",
      "usuario_id": "user-456",
      "cancha_id": "cancha-789",
      "fecha": "2026-04-03",
      "hora_inicio": "20:00:00",
      "hora_fin": "21:30:00",
      "precio_total": 26000,
      "estado": "confirmada"
    }
  }'

# Test cron manualmente
curl -H "Authorization: Bearer tu-cron-secret" \
  http://localhost:3000/api/cron/whatsapp-reminders
```
