-- PAD-200: Importación Masiva de Jugadores por CSV
-- Tablas para el sistema de import de jugadores vía CSV

CREATE TABLE IF NOT EXISTS import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL,
  admin_id UUID NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pending' CHECK (estado IN ('pending', 'processing', 'done', 'failed')),
  total_filas INTEGER NOT NULL DEFAULT 0,
  filas_ok INTEGER NOT NULL DEFAULT 0,
  filas_error INTEGER NOT NULL DEFAULT 0,
  errores JSONB DEFAULT '[]'::jsonb,
  archivo_nombre TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS import_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_job_id UUID NOT NULL REFERENCES import_jobs(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  nombre TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  enviado BOOLEAN NOT NULL DEFAULT false,
  aceptado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_import_jobs_club_id ON import_jobs(club_id);
CREATE INDEX IF NOT EXISTS idx_import_jobs_admin_id ON import_jobs(admin_id);
CREATE INDEX IF NOT EXISTS idx_import_invitations_import_job_id ON import_invitations(import_job_id);
CREATE INDEX IF NOT EXISTS idx_import_invitations_token ON import_invitations(token);
CREATE INDEX IF NOT EXISTS idx_import_invitations_email ON import_invitations(email);
