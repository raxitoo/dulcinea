-- Límite de la única apertura de caja. Esta migración no modifica movimientos ni existencias.
-- Una instalación vacía no recibe esta opción. Nunca se incluyen ventas posteriores.
CREATE TABLE dulcinea.apertura_caja (
 id smallint PRIMARY KEY CHECK(id=1),
 venta_hasta integer NOT NULL, pedido_hasta integer NOT NULL
);
REVOKE ALL ON TABLE dulcinea.apertura_caja FROM PUBLIC;
INSERT INTO dulcinea.apertura_caja(id,venta_hasta,pedido_hasta)
 SELECT 1,COALESCE((SELECT MAX(id) FROM dulcinea.ventas),0),COALESCE((SELECT MAX(id) FROM dulcinea.pedidos),0)
 WHERE EXISTS(SELECT 1 FROM dulcinea.usuarios WHERE admin AND active)
 AND (EXISTS(SELECT 1 FROM dulcinea.ventas) OR EXISTS(SELECT 1 FROM dulcinea.pedidos));
