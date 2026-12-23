-- Las cuentas en curso reservan existencias, pero aún no son ventas ni fiados.
CREATE TABLE dulcinea.cuentas_abiertas (
 id serial PRIMARY KEY,
 cliente text NOT NULL CHECK (length(cliente) BETWEEN 1 AND 100),
 day text NOT NULL, clock text NOT NULL,
 version integer NOT NULL DEFAULT 1,
 lineas jsonb NOT NULL CHECK (jsonb_typeof(lineas)='array' AND jsonb_array_length(lineas) BETWEEN 1 AND 50),
 total integer NOT NULL CHECK (total BETWEEN 1 AND 1000000000)
);
-- El identificador de operación sigue vigente aunque la cuenta ya se haya cerrado.
CREATE TABLE dulcinea.operaciones_cuenta (
 request text PRIMARY KEY, huella text NOT NULL
);
REVOKE ALL ON TABLE dulcinea.cuentas_abiertas, dulcinea.operaciones_cuenta FROM PUBLIC;
ALTER TABLE dulcinea.ventas ADD COLUMN cliente text, ADD COLUMN cuenta integer;
