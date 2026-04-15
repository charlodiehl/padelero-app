-- ============================================================
-- PAD-248: Sistema de Referidos y Crecimiento Viral
-- Extiende PAD-184 con referidos de club, notificaciones y créditos en checkout
-- ============================================================

-- Tabla de códigos de referido (jugadores Y clubes)
CREATE TABLE IF NOT EXISTS referral_codes (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        REFERENCES users(id) ON DELETE CASCADE,
  club_id         UUID        REFERENCES canchas(id) ON DELETE CASCADE,  -- nullable para jugadores
  codigo          TEXT        NOT NULL UNIQUE,
  tipo            TEXT        NOT NULL DEFAULT 'jugador'
                    CHECK (tipo IN ('jugador', 'club')),
  activo          BOOLEAN     NOT NULL DEFAULT true,
  usos_totales    INTEGER     NOT NULL DEFAULT 0,
  creditos_ganados_ars NUMERIC NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referral_codes_codigo_len CHECK (char_length(codigo) BETWEEN 5 AND 8),
  CONSTRAINT referral_codes_owner CHECK (
    (tipo = 'jugador' AND user_id IS NOT NULL AND club_id IS NULL) OR
    (tipo = 'club'    AND club_id IS NOT NULL AND user_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS referral_codes_user_id_idx  ON referral_codes (user_id)  WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS referral_codes_club_id_idx  ON referral_codes (club_id)  WHERE club_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS referral_codes_codigo_idx          ON referral_codes (codigo);

-- Tabla de referidos individuales
CREATE TABLE IF NOT EXISTS referrals (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_code_id        UUID        NOT NULL REFERENCES referral_codes(id) ON DELETE CASCADE,
  -- Referidos de jugador
  referred_user_id        UUID        REFERENCES users(id) ON DELETE SET NULL,
  -- Referidos de club (futuro)
  referred_club_id        UUID        REFERENCES canchas(id) ON DELETE SET NULL,
  estado                  TEXT        NOT NULL DEFAULT 'pendiente'
                            CHECK (estado IN ('pendiente','completado','expirado','fraude')),
  recompensa_referidor_ars NUMERIC    NOT NULL DEFAULT 500,
  recompensa_referido_pct  INTEGER    NOT NULL DEFAULT 20,
  reserva_trigger_id      UUID        REFERENCES reservas(id) ON DELETE SET NULL,
  completado_at           TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referrals_unique_referred_user UNIQUE (referred_user_id) -- un usuario solo puede ser referido una vez
);

CREATE INDEX IF NOT EXISTS referrals_referral_code_id_idx ON referrals (referral_code_id);
CREATE INDEX IF NOT EXISTS referrals_estado_idx           ON referrals (estado);

-- Tabla de créditos de usuario
CREATE TABLE IF NOT EXISTS user_credits (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  monto_ars       NUMERIC     NOT NULL,
  concepto        TEXT        NOT NULL DEFAULT 'referral'
                    CHECK (concepto IN ('referral','promo','compensacion','bienvenida')),
  referral_id     UUID        REFERENCES referrals(id) ON DELETE SET NULL,
  expira_at       TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
  usado_at        TIMESTAMPTZ,
  reserva_uso_id  UUID        REFERENCES reservas(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_credits_user_id_idx  ON user_credits (user_id);
CREATE INDEX IF NOT EXISTS user_credits_expira_at_idx ON user_credits (expira_at);

-- View: leaderboard de referentes del mes (jugadores)
CREATE OR REPLACE VIEW referral_leaderboard AS
SELECT
  u.id                AS user_id,
  u.email,
  rc.codigo,
  COUNT(r.id)         AS referidos_completados,
  SUM(r.recompensa_referidor_ars) AS creditos_ganados_ars
FROM referral_codes rc
JOIN users           u  ON u.id = rc.user_id
LEFT JOIN referrals  r  ON r.referral_code_id = rc.id
                       AND r.estado = 'completado'
                       AND r.completado_at >= date_trunc('month', NOW())
WHERE rc.tipo = 'jugador'
GROUP BY u.id, u.email, rc.codigo
ORDER BY referidos_completados DESC, creditos_ganados_ars DESC
LIMIT 10;

-- Función: generar código de referido único
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code  TEXT := '';
  i     INTEGER;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM referral_codes WHERE codigo = code);
  END LOOP;
  RETURN code;
END;
$$;

-- Función: obtener o crear código de referido para un jugador
CREATE OR REPLACE FUNCTION get_or_create_player_referral_code(p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_codigo TEXT;
BEGIN
  SELECT codigo INTO v_codigo FROM referral_codes WHERE user_id = p_user_id AND tipo = 'jugador';
  IF v_codigo IS NULL THEN
    v_codigo := generate_referral_code();
    INSERT INTO referral_codes (user_id, codigo, tipo) VALUES (p_user_id, v_codigo, 'jugador');
  END IF;
  RETURN v_codigo;
END;
$$;

-- Función: obtener o crear código de referido para un club
CREATE OR REPLACE FUNCTION get_or_create_club_referral_code(p_club_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_codigo TEXT;
BEGIN
  SELECT codigo INTO v_codigo FROM referral_codes WHERE club_id = p_club_id AND tipo = 'club';
  IF v_codigo IS NULL THEN
    v_codigo := generate_referral_code();
    INSERT INTO referral_codes (club_id, codigo, tipo, user_id) VALUES (p_club_id, v_codigo, 'club', NULL);
  END IF;
  RETURN v_codigo;
END;
$$;
