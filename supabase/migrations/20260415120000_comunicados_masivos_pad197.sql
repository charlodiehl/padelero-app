-- PAD-197: Comunicados Masivos del Club a Jugadores
-- Tablas para el sistema de broadcasts masivos de clubes

-- ============================================================
-- 1. club_broadcasts — El comunicado en sí
-- ============================================================
CREATE TABLE IF NOT EXISTS club_broadcasts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id          UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  autor_id         UUID NOT NULL REFERENCES auth.users(id),
  titulo           TEXT NOT NULL CHECK (char_length(titulo) <= 50),
  mensaje          TEXT NOT NULL CHECK (char_length(mensaje) <= 300),
  segmento         TEXT NOT NULL DEFAULT 'all'
                     CHECK (segmento IN ('all', 'members', 'active_last_30d')),
  canal            TEXT NOT NULL DEFAULT 'push'
                     CHECK (canal IN ('whatsapp', 'push', 'ambos')),
  estado           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (estado IN ('draft', 'sent', 'failed')),
  total_destinatarios INTEGER DEFAULT 0,
  total_entregados    INTEGER DEFAULT 0,
  enviado_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_club_broadcasts_club_id  ON club_broadcasts(club_id);
CREATE INDEX IF NOT EXISTS idx_club_broadcasts_estado   ON club_broadcasts(estado);
CREATE INDEX IF NOT EXISTS idx_club_broadcasts_created  ON club_broadcasts(created_at DESC);

ALTER TABLE club_broadcasts ENABLE ROW LEVEL SECURITY;

-- Solo miembros activos del club pueden ver el historial
CREATE POLICY "club_broadcasts_select" ON club_broadcasts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM club_members
      WHERE club_members.club_id = club_broadcasts.club_id
        AND club_members.user_id = auth.uid()
        AND club_members.estado  = 'active'
    )
  );

-- Solo admin/owner pueden crear comunicados
CREATE POLICY "club_broadcasts_insert" ON club_broadcasts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM club_members
      WHERE club_members.club_id = club_broadcasts.club_id
        AND club_members.user_id = auth.uid()
        AND club_members.rol     IN ('admin', 'owner')
        AND club_members.estado  = 'active'
    )
  );

-- Solo admin/owner pueden actualizar (ej: marcar como enviado)
CREATE POLICY "club_broadcasts_update" ON club_broadcasts
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM club_members
      WHERE club_members.club_id = club_broadcasts.club_id
        AND club_members.user_id = auth.uid()
        AND club_members.rol     IN ('admin', 'owner')
        AND club_members.estado  = 'active'
    )
  );

-- ============================================================
-- 2. broadcast_recipients — Entrega por destinatario
-- ============================================================
CREATE TABLE IF NOT EXISTS broadcast_recipients (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_id  UUID NOT NULL REFERENCES club_broadcasts(id) ON DELETE CASCADE,
  usuario_id    UUID NOT NULL REFERENCES auth.users(id),
  canal         TEXT NOT NULL CHECK (canal IN ('whatsapp', 'push')),
  estado        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (estado IN ('pending', 'sent', 'failed', 'unsubscribed')),
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_broadcast_recipients_broadcast ON broadcast_recipients(broadcast_id);
CREATE INDEX IF NOT EXISTS idx_broadcast_recipients_usuario   ON broadcast_recipients(usuario_id);
CREATE INDEX IF NOT EXISTS idx_broadcast_recipients_estado    ON broadcast_recipients(estado);

ALTER TABLE broadcast_recipients ENABLE ROW LEVEL SECURITY;

-- Admin/owner del club pueden ver destinatarios
CREATE POLICY "broadcast_recipients_select" ON broadcast_recipients
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM club_broadcasts cb
      JOIN club_members cm ON cm.club_id = cb.club_id
      WHERE cb.id          = broadcast_recipients.broadcast_id
        AND cm.user_id     = auth.uid()
        AND cm.rol         IN ('admin', 'owner')
        AND cm.estado      = 'active'
    )
  );

-- Solo service role inserta/actualiza
CREATE POLICY "broadcast_recipients_insert" ON broadcast_recipients
  FOR INSERT WITH CHECK (false);  -- solo service role

CREATE POLICY "broadcast_recipients_update" ON broadcast_recipients
  FOR UPDATE USING (false);  -- solo service role

-- ============================================================
-- 3. club_notification_preferences — Preferencias por jugador
-- ============================================================
CREATE TABLE IF NOT EXISTS club_notification_preferences (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  club_id             UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  recibe_comunicados  BOOLEAN NOT NULL DEFAULT true,
  updated_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (usuario_id, club_id)
);

CREATE INDEX IF NOT EXISTS idx_club_notif_prefs_usuario ON club_notification_preferences(usuario_id);
CREATE INDEX IF NOT EXISTS idx_club_notif_prefs_club    ON club_notification_preferences(club_id);

ALTER TABLE club_notification_preferences ENABLE ROW LEVEL SECURITY;

-- El jugador ve y modifica sus propias preferencias
CREATE POLICY "club_notif_prefs_select" ON club_notification_preferences
  FOR SELECT USING (usuario_id = auth.uid());

CREATE POLICY "club_notif_prefs_insert" ON club_notification_preferences
  FOR INSERT WITH CHECK (usuario_id = auth.uid());

CREATE POLICY "club_notif_prefs_update" ON club_notification_preferences
  FOR UPDATE USING (usuario_id = auth.uid());

-- Admin/owner del club también pueden ver (para saber quién está unsub)
CREATE POLICY "club_notif_prefs_select_admin" ON club_notification_preferences
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM club_members
      WHERE club_members.club_id  = club_notification_preferences.club_id
        AND club_members.user_id  = auth.uid()
        AND club_members.rol      IN ('admin', 'owner')
        AND club_members.estado   = 'active'
    )
  );
