-- Las correcciones cambian el comprobante completo. Conservar el fiado
-- retirado permite deshacer un error sin borrar movimientos ni crear un abono.
ALTER TABLE dulcinea.ventas ADD COLUMN revision_pago integer NOT NULL DEFAULT 0;
ALTER TABLE dulcinea.fiados ADD COLUMN retirado boolean NOT NULL DEFAULT false
 CHECK (NOT retirado OR paid=0);
CREATE TABLE dulcinea.cambios_pago (
 id serial PRIMARY KEY, venta integer NOT NULL, anterior text NOT NULL, nuevo text NOT NULL,
 importe integer NOT NULL CHECK(importe>0), actor text NOT NULL, fecha timestamptz NOT NULL DEFAULT now(),
 request text UNIQUE NOT NULL, huella text NOT NULL
);
REVOKE ALL ON TABLE dulcinea.cambios_pago FROM PUBLIC;
