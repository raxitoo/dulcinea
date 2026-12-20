-- Cierre de instalación. Los identificadores y las preferencias se guardan en la base privada.
ALTER TABLE dulcinea.tienda ADD COLUMN vip text NOT NULL DEFAULT '';
CREATE TABLE dulcinea.fieles(
 id serial PRIMARY KEY, telefono text NOT NULL UNIQUE CHECK (telefono ~ '^[1-9][0-9]{7,14}$'),
 desde date NOT NULL);
REVOKE ALL ON dulcinea.fieles FROM PUBLIC;
