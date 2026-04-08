-- Migration: Panel de Caja — Payment Status
-- Date: 2026-04-08
-- Feature: PAD-43 — Panel de Caja para Clubes

-- 1. Agregar campo payment_status a reservas
ALTER TABLE public.reservas
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('paid', 'pending', 'cancelled'));

-- Índice para filtrar por estado de pago
CREATE INDEX IF NOT EXISTS idx_reservas_payment_status ON public.reservas(payment_status);
CREATE INDEX IF NOT EXISTS idx_reservas_club_fecha ON public.reservas(cancha_id, fecha DESC);

-- 2. RLS: admins del club pueden ver y actualizar payment_status de sus reservas
-- (La política existente de service_role ya permite todo; acá agregamos para anon/auth)

-- Política de lectura: los admins del club pueden ver reservas de sus canchas
-- Nota: usamos club_id embebido en canchas → reservas.cancha_id
CREATE POLICY IF NOT EXISTS "Club admins can view their reservas"
  ON public.reservas FOR SELECT
  USING (
    auth.role() = 'service_role'
    OR
    -- El usuario autenticado es admin del club que tiene la cancha
    EXISTS (
      SELECT 1 FROM public.canchas c
      WHERE c.id = reservas.cancha_id
        AND c.admin_user_id = auth.uid()
    )
  );

-- Política de update para payment_status: solo admins del club
CREATE POLICY IF NOT EXISTS "Club admins can update payment_status"
  ON public.reservas FOR UPDATE
  USING (
    auth.role() = 'service_role'
    OR
    EXISTS (
      SELECT 1 FROM public.canchas c
      WHERE c.id = reservas.cancha_id
        AND c.admin_user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.role() = 'service_role'
    OR
    EXISTS (
      SELECT 1 FROM public.canchas c
      WHERE c.id = reservas.cancha_id
        AND c.admin_user_id = auth.uid()
    )
  );

-- 3. Vista para el panel de caja
CREATE OR REPLACE VIEW public.caja_reservas AS
SELECT
  r.id,
  r.fecha,
  r.hora_inicio,
  r.hora_fin,
  r.precio_total,
  r.estado,
  r.payment_status,
  r.created_at,
  c.id AS cancha_id,
  c.nombre AS cancha_nombre,
  c.numero AS cancha_numero,
  c.club_id,
  u.id AS usuario_id,
  u.email AS usuario_email,
  u.phone AS usuario_phone
FROM public.reservas r
JOIN public.canchas c ON c.id = r.cancha_id
JOIN public.users u ON u.id = r.usuario_id;

COMMENT ON TABLE public.reservas IS 'Reservas de canchas; payment_status: paid=cobrado, pending=pendiente, cancelled=cancelado';
COMMENT ON COLUMN public.reservas.payment_status IS 'Estado de pago: paid, pending, cancelled';
