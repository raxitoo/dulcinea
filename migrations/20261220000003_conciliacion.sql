-- Conservar los saldos anteriores en el esquema privado junto al comprobante de apertura.
ALTER TABLE dulcinea.recepcion ADD COLUMN historial jsonb;
