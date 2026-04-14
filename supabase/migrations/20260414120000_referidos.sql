-- ============================================================
-- PAD-184: Sistema de Referidos entre Jugadores
-- ============================================================

-- Tabla de códigos de referido (uno por usuario)
CREATE TABLE IF NOT EXISTS referral_codes (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  codigo          TEXT        NOT NULL UNIQUE,
  usos_totales    INTEGER     NOT NULL DEFAULT 0,
  creditos_ganados_ars NUMERIC NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referral_codes_codigo_len CHECK (char_length(codigo) = 6)
);

CREATE UNIQUE INDEX IF NOT EXISTS referral_codes_usuario_id_idx ON referral_codes (usuario_id);
CREATE INDEX IF NOT EXISTS referral_codes_codigo_idx ON referral_codes (codigo);

-- Tabla de referidos individuales
CREATE TABLE IF NOT EXISTS referrals (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  referente_id          UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referido_id           UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  codigo_usado          TEXT        NOT NULL,
  estado                TEXT        NOT NULL DEFAULT 'pending'
                          CHECK (estado IN ('pending','completed','expired','fraud')),
  reserva_trigger_id    UUID        REFERENCES reservas(id) ON DELETE SET NULL,
  beneficio_referente_ars NUMERIC   NOT NULL DEFAULT 500,
  beneficio_referido_ars  NUMERIC   NOT NULL DEFAULT 500,
  completado_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referrals_no_auto_referido CHECK (referente_id <> referido_id),
  CONSTRAINT referrals_unique_referido  UNIQUE (referido_id)  -- un usuario solo puede ser referido una vez
);

CREATE INDEX IF NOT EXISTS referrals_referente_id_idx ON referrals (referente_id);
CREATE INDEX IF NOT EXISTS referrals_estado_idx       ON referrals (estado);

-- Tabla de créditos de usuario
CREATE TABLE IF NOT EXISTS user_credits (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  monto_ars       NUMERIC     NOT NULL,
  origen          TEXT        NOT NULL DEFAULT 'referral'
                    CHECK (origen IN ('referral','promo','compensacion')),
  referral_id     UUID        REFERENCES referrals(id) ON DELETE SET NULL,
  vence_at        TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
  usado_at        TIMESTAMPTZ,
  reserva_uso_id  UUID        REFERENCES reservas(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_credits_usuario_id_idx   ON user_credits (usuario_id);
CREATE INDEX IF NOT EXISTS user_credits_vence_at_idx     ON user_credits (vence_at);

-- View: leaderboard de referentes del mes
CREATE OR REPLACE VIEW referral_leaderboard AS
SELECT
  u.id          AS usuario_id,
  u.email,
  rc.codigo,
  COUNT(r.id)   AS referidos_completados,
  SUM(r.beneficio_referente_ars) AS creditos_ganados_ars
FROM referral_codes rc
JOIN users           u  ON u.id = rc.usuario_id
LEFT JOIN referrals  r  ON r.referente_id = rc.usuario_id
                       AND r.estado = 'completed'
                       AND r.completado_at >= date_trunc('month', NOW())
GROUP BY u.id, u.email, rc.codigo
ORDER BY referidos_completados DESC, creditos_ganados_ars DESC
LIMIT 10;

-- Función: generar código de referido único de 6 chars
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

-- Función: obtener o crear código de referido para un usuario
CREATE OR REPLACE FUNCTION get_or_create_referral_code(p_usuario_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_codigo TEXT;
BEGIN
  SELECT codigo INTO v_codigo FROM referral_codes WHERE usuario_id = p_usuario_id;
  IF v_codigo IS NULL THEN
    v_codigo := generate_referral_code();
    INSERT INTO referral_codes (usuario_id, codigo) VALUES (p_usuario_id, v_codigo);
  END IF;
  RETURN v_codigo;
END;
$$;
