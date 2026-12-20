-- Una recepción de cuentas solo para una caja vacía. Se cierra con el alta.
ALTER TABLE dulcinea.alta
 ADD COLUMN publica text,
 ADD COLUMN privada text,
 ADD COLUMN vence timestamptz NOT NULL DEFAULT (now()+interval '90 minutes');
