-- Buzón de un solo uso para el conteo inicial. Nunca se entregan cantidades a la carta.
CREATE TABLE dulcinea.recepcion (
 id smallint PRIMARY KEY CHECK(id=1),
 publica text, privada text, aplicado timestamptz
);
REVOKE ALL ON dulcinea.recepcion FROM PUBLIC;
INSERT INTO dulcinea.recepcion(id) VALUES(1);
