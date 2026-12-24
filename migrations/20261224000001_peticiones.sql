-- Las peticiones y la promoción de portadas tienen ciclos independientes.
ALTER TABLE dulcinea.tienda ADD COLUMN peticiones boolean NOT NULL DEFAULT true,
 ADD COLUMN perfil_musical text NOT NULL DEFAULT '';
CREATE TABLE dulcinea.cola_musical (
 id serial PRIMARY KEY, visita text NOT NULL, solicitud text NOT NULL,
 posicion smallint NOT NULL, tema text NOT NULL, titulo text NOT NULL, artista text NOT NULL,
 creado timestamptz NOT NULL DEFAULT now(), estado text NOT NULL DEFAULT 'espera'
 CHECK (estado IN ('espera','sonando','fin')),
 UNIQUE(visita,solicitud,posicion)
);
REVOKE ALL ON TABLE dulcinea.cola_musical FROM PUBLIC;
CREATE UNIQUE INDEX un_tema_actual ON dulcinea.cola_musical(estado) WHERE estado='sonando';
CREATE UNIQUE INDEX tema_en_cola ON dulcinea.cola_musical(tema) WHERE estado<>'fin';
CREATE INDEX cola_por_fecha ON dulcinea.cola_musical(creado);
-- Conector opcional. Sin credenciales y consentimiento solo funciona la cola interna.
ALTER TABLE dulcinea.cola_musical ADD COLUMN envio text NOT NULL DEFAULT 'local'
 CHECK(envio IN ('local','pendiente','enviando','enviado','revisar')), ADD COLUMN intento timestamptz;
CREATE TABLE dulcinea.sesion_musical(
 id smallint PRIMARY KEY CHECK(id=1), vinculo text, estado text, verificador text,
 vence timestamptz, credencial text, generacion text, hasta timestamptz, aviso text NOT NULL DEFAULT ''
);
REVOKE ALL ON TABLE dulcinea.sesion_musical FROM PUBLIC;
INSERT INTO dulcinea.sesion_musical(id) VALUES(1);
