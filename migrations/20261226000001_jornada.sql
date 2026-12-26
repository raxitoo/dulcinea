-- Un cierre manual queda registrado una sola vez por fecha de caja.
CREATE TABLE dulcinea.cierres_caja (
 day text PRIMARY KEY, fecha text NOT NULL, clock text NOT NULL,
 actor text NOT NULL, request text UNIQUE NOT NULL, creado timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE dulcinea.cierres_caja FROM PUBLIC;

-- La fecha civil se conserva. Las filas anteriores se consultan por el corte de las 06:00.
ALTER TABLE dulcinea.ventas ADD COLUMN jornada text;
ALTER TABLE dulcinea.abonos_cuenta ADD COLUMN jornada text;
ALTER TABLE dulcinea.cuentas_abiertas ADD COLUMN jornada text;
ALTER TABLE dulcinea.pedidos ADD COLUMN jornada text;
CREATE INDEX ventas_jornada ON dulcinea.ventas(jornada);
CREATE INDEX abonos_jornada ON dulcinea.abonos_cuenta(jornada);
CREATE INDEX pedidos_jornada ON dulcinea.pedidos(jornada);
