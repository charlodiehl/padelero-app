-- PAD-194: Roles y Permisos para Staff de Clubes (multi-admin)
-- Crea las tablas club_members y club_invitations

-- =============================================
-- TABLA: club_members
-- Registra qué usuarios pertenecen a cada club y con qué rol
-- =============================================
CREATE TABLE IF NOT EXISTS club_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id         UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rol             TEXT NOT NULL CHECK (rol IN ('owner', 'admin', 'staff', 'coach', 'viewer')),
  invitado_por    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  estado          TEXT NOT NULL DEFAULT 'active' CHECK (estado IN ('active', 'invited', 'removed')),
  invited_at      TIMESTAMPTZ,
  joined_at       TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(club_id, user_id)
);

-- =============================================
-- TABLA: club_invitations
-- Token-based invitations para agregar staff
-- =============================================
CREATE TABLE IF NOT EXISTS club_invitations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id         UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  email_invitado  TEXT NOT NULL,
  rol             TEXT NOT NULL CHECK (rol IN ('admin', 'staff', 'coach', 'viewer')),
  token           UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  invitado_por    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  expira_at       TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  estado          TEXT NOT NULL DEFAULT 'pending' CHECK (estado IN ('pending', 'accepted', 'expired')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ÍNDICES
-- =============================================
CREATE INDEX IF NOT EXISTS idx_club_members_club_id ON club_members(club_id);
CREATE INDEX IF NOT EXISTS idx_club_members_user_id ON club_members(user_id);
CREATE INDEX IF NOT EXISTS idx_club_invitations_token ON club_invitations(token);
CREATE INDEX IF NOT EXISTS idx_club_invitations_club_id ON club_invitations(club_id);
CREATE INDEX IF NOT EXISTS idx_club_invitations_email ON club_invitations(email_invitado);

-- =============================================
-- RLS: club_members
-- =============================================
ALTER TABLE club_members ENABLE ROW LEVEL SECURITY;

-- Miembros activos del club pueden ver a todos los otros miembros
CREATE POLICY "Miembros ven a los demás miembros de su club"
  ON club_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM club_members cm
      WHERE cm.club_id = club_members.club_id
        AND cm.user_id = auth.uid()
        AND cm.estado = 'active'
    )
  );

-- Solo owner puede insertar nuevos miembros directamente
CREATE POLICY "Owner puede agregar miembros"
  ON club_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM club_members cm
      WHERE cm.club_id = club_members.club_id
        AND cm.user_id = auth.uid()
        AND cm.rol = 'owner'
        AND cm.estado = 'active'
    )
  );

-- Owner puede actualizar roles; cada usuario puede actualizarse a sí mismo (para aceptar invitación)
CREATE POLICY "Owner puede actualizar roles"
  ON club_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM club_members cm
      WHERE cm.club_id = club_members.club_id
        AND cm.user_id = auth.uid()
        AND cm.rol IN ('owner', 'admin')
        AND cm.estado = 'active'
    )
    OR auth.uid() = club_members.user_id
  );

-- =============================================
-- RLS: club_invitations
-- =============================================
ALTER TABLE club_invitations ENABLE ROW LEVEL SECURITY;

-- Miembros activos pueden ver invitaciones pendientes de su club
CREATE POLICY "Miembros ven invitaciones de su club"
  ON club_invitations FOR SELECT
  USING (
    -- Para validar token (sin auth): se hace via service role en la API
    auth.uid() IS NULL
    OR EXISTS (
      SELECT 1 FROM club_members cm
      WHERE cm.club_id = club_invitations.club_id
        AND cm.user_id = auth.uid()
        AND cm.estado = 'active'
        AND cm.rol IN ('owner', 'admin')
    )
  );

-- Owner/admin pueden crear invitaciones
CREATE POLICY "Owner y admin pueden crear invitaciones"
  ON club_invitations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM club_members cm
      WHERE cm.club_id = club_invitations.club_id
        AND cm.user_id = auth.uid()
        AND cm.estado = 'active'
        AND cm.rol IN ('owner', 'admin')
    )
  );

-- =============================================
-- FUNCIÓN: updated_at trigger para club_members
-- =============================================
CREATE OR REPLACE FUNCTION update_club_members_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_club_members_updated_at
  BEFORE UPDATE ON club_members
  FOR EACH ROW EXECUTE FUNCTION update_club_members_updated_at();
