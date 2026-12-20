-- El canje se reserva con el pedido. La caja libera las reservas canceladas.
ALTER TABLE dulcinea.tienda ADD COLUMN radio boolean NOT NULL DEFAULT false;
CREATE TABLE dulcinea.cupones_radio (
 day text NOT NULL, guest text NOT NULL, premio smallint NOT NULL CHECK(premio BETWEEN 1 AND 24),
 pedido integer UNIQUE NOT NULL REFERENCES dulcinea.pedidos(id),
 PRIMARY KEY(day,guest), UNIQUE(day,premio)
);
REVOKE ALL ON TABLE dulcinea.cupones_radio FROM PUBLIC;
CREATE INDEX pedidos_visita ON dulcinea.pedidos(guest,id DESC);
