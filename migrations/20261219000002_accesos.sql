-- Conserva usuarios y sesiones existentes. La vinculación se consume al verificar el TOTP.
ALTER TABLE dulcinea.usuarios
 ADD COLUMN vinculacion text CHECK(vinculacion IS NULL OR admin),
 ADD COLUMN cambio boolean NOT NULL DEFAULT false CHECK(NOT cambio OR NOT admin);
ALTER TABLE dulcinea.tienda ADD COLUMN dominio_personal text;
CREATE TABLE dulcinea.confirmaciones (
 email text PRIMARY KEY REFERENCES dulcinea.usuarios(email) ON DELETE CASCADE,
 token text UNIQUE NOT NULL, vence timestamptz NOT NULL
);
REVOKE ALL ON TABLE dulcinea.confirmaciones FROM PUBLIC;
