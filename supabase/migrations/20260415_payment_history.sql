-- Migration: PAD-237 — Historial de Pagos y Comprobantes para Jugadores
-- Creates payment_history and refund_requests tables

-- ─────────────────────────────────────────────
-- payment_history
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payment_history (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id            UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  club_id               UUID REFERENCES public.canchas(club_id),  -- denormalised for fast filtering
  reserva_id            UUID REFERENCES public.reservas(id) ON DELETE SET NULL,
  membresia_id          UUID,          -- FK to membresías when F9 is implemented
  torneo_id             UUID,          -- FK to torneos when implemented
  mp_payment_id         TEXT,          -- MercadoPago payment ID
  monto_ars             NUMERIC(12,2) NOT NULL,
  monto_descuento_ars   NUMERIC(12,2) NOT NULL DEFAULT 0,
  concepto              TEXT NOT NULL, -- e.g. 'reserva', 'membresia', 'torneo'
  estado                TEXT NOT NULL DEFAULT 'paid'
                          CHECK (estado IN ('paid','pending','refunded','failed')),
  metodo_pago           TEXT,          -- e.g. 'mercadopago', 'pago_en_club', 'tarjeta'
  comprobante_pdf_url   TEXT,          -- optional pre-generated PDF link
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_history_usuario ON public.payment_history(usuario_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_club    ON public.payment_history(club_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_fecha   ON public.payment_history(created_at DESC);

-- Row-Level Security
ALTER TABLE public.payment_history ENABLE ROW LEVEL SECURITY;

-- Jugador: ve solo sus propios pagos
CREATE POLICY payment_history_select_own
  ON public.payment_history FOR SELECT
  USING (auth.uid()::text = usuario_id::text);

-- Service role (backend) puede insertar/actualizar
CREATE POLICY payment_history_insert_service
  ON public.payment_history FOR INSERT
  WITH CHECK (true);

CREATE POLICY payment_history_update_service
  ON public.payment_history FOR UPDATE
  USING (true);

-- ─────────────────────────────────────────────
-- refund_requests
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.refund_requests (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id            UUID NOT NULL REFERENCES public.payment_history(id) ON DELETE CASCADE,
  usuario_id            UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  motivo                TEXT NOT NULL,
  estado                TEXT NOT NULL DEFAULT 'pending'
                          CHECK (estado IN ('pending','approved','rejected')),
  mp_refund_id          TEXT,          -- MercadoPago refund ID
  monto_reembolso_ars   NUMERIC(12,2),
  procesado_at          TIMESTAMPTZ,
  nota_club             TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refund_requests_payment  ON public.refund_requests(payment_id);
CREATE INDEX IF NOT EXISTS idx_refund_requests_usuario  ON public.refund_requests(usuario_id);
CREATE INDEX IF NOT EXISTS idx_refund_requests_estado   ON public.refund_requests(estado);

ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY refund_requests_select_own
  ON public.refund_requests FOR SELECT
  USING (auth.uid()::text = usuario_id::text);

CREATE POLICY refund_requests_insert_own
  ON public.refund_requests FOR INSERT
  WITH CHECK (auth.uid()::text = usuario_id::text);

CREATE POLICY refund_requests_update_service
  ON public.refund_requests FOR UPDATE
  USING (true);
