-- La primera línea identifica la venta. Los registros anteriores siguen siendo individuales.
ALTER TABLE dulcinea.ventas ADD COLUMN ticket integer REFERENCES dulcinea.ventas(id);
CREATE INDEX ventas_ticket ON dulcinea.ventas(ticket) WHERE ticket IS NOT NULL;
