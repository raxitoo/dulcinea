-- Una venta reabierta conserva las líneas originales para el historial.
-- El nuevo cierre usa el mismo número de comprobante.
ALTER TABLE dulcinea.ventas ADD COLUMN en_cuenta integer;
ALTER TABLE dulcinea.cuentas_abiertas ADD COLUMN origen integer, ADD COLUMN pedido integer;
ALTER TABLE dulcinea.fiados ADD COLUMN traslado integer;
ALTER TABLE dulcinea.tienda ADD COLUMN michelada integer CHECK(michelada BETWEEN 0 AND 100000000);
CREATE TABLE dulcinea.abonos_cuenta (
 id serial PRIMARY KEY, cuenta integer NOT NULL, venta integer REFERENCES dulcinea.ventas ON DELETE CASCADE,
 importe integer NOT NULL CHECK(importe BETWEEN 1 AND 1000000000),
 medio text NOT NULL, day text NOT NULL, clock text, actor text NOT NULL
);
REVOKE ALL ON TABLE dulcinea.abonos_cuenta FROM PUBLIC;
CREATE INDEX abono_ticket ON dulcinea.abonos_cuenta(venta);
CREATE INDEX abono_fecha ON dulcinea.abonos_cuenta(day);
CREATE INDEX cuenta_sin_cerrar ON dulcinea.abonos_cuenta(cuenta) WHERE venta IS NULL;
