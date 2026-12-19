-- Solo el servidor accede a este esquema. La API pública de datos no recibe permisos.
CREATE SCHEMA dulcinea;
REVOKE ALL ON SCHEMA dulcinea FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA dulcinea REVOKE ALL ON TABLES FROM PUBLIC;
CREATE TABLE dulcinea.alta (codigo text PRIMARY KEY DEFAULT gen_random_uuid()::text);
INSERT INTO dulcinea.alta DEFAULT VALUES;
CREATE TABLE dulcinea.usuarios (
 email text PRIMARY KEY, admin boolean NOT NULL, active boolean DEFAULT true NOT NULL,
 clave text NOT NULL, factor text, ultimo bigint DEFAULT -1,
 CHECK (NOT admin OR factor IS NOT NULL)
);
CREATE UNIQUE INDEX solo_un_admin ON dulcinea.usuarios(admin) WHERE admin;
CREATE TABLE dulcinea.sesiones (
 token text PRIMARY KEY, email text NOT NULL REFERENCES dulcinea.usuarios, csrf text NOT NULL, fin timestamptz NOT NULL
);
CREATE TABLE dulcinea.limites (llave text PRIMARY KEY, cuenta integer NOT NULL, fin timestamptz NOT NULL);
CREATE TABLE dulcinea.tienda (id integer PRIMARY KEY CHECK (id=1), active boolean DEFAULT false, wheel boolean DEFAULT false);
INSERT INTO dulcinea.tienda(id) VALUES (1);
CREATE TABLE dulcinea.productos (
 id serial PRIMARY KEY, name text UNIQUE NOT NULL, category text NOT NULL, stock integer NOT NULL CHECK(stock>=0),
 price integer NOT NULL CHECK(price>=0), cost integer NOT NULL DEFAULT 0, pack integer NOT NULL CHECK(pack>0),
 ref integer NOT NULL DEFAULT 0, free integer NOT NULL CHECK(free IN (0,1)), photo text NOT NULL DEFAULT '',
 version integer NOT NULL DEFAULT 0
);
CREATE TABLE dulcinea.archivos (llave text PRIMARY KEY, tag text NOT NULL, cuerpo bytea NOT NULL);
CREATE TABLE dulcinea.pedidos (
 id serial PRIMARY KEY, day text NOT NULL, clock text NOT NULL, guest text NOT NULL, request text NOT NULL,
 estado text NOT NULL, contenido jsonb NOT NULL, actor text, UNIQUE(guest,request)
);
CREATE INDEX pedidos_dia ON dulcinea.pedidos(day);
CREATE UNIQUE INDEX pedido_activo ON dulcinea.pedidos(guest) WHERE estado IN ('Recibido','Preparando');
CREATE TABLE dulcinea.sorteos (
 guest text NOT NULL, day text NOT NULL, percent integer CHECK(percent IN (5,10,15)), canje integer REFERENCES dulcinea.pedidos, PRIMARY KEY(guest,day)
);
CREATE TABLE dulcinea.ventas (
 id serial PRIMARY KEY, day text NOT NULL, clock text, product integer REFERENCES dulcinea.productos,
 name text NOT NULL, price integer NOT NULL, qty integer NOT NULL CHECK(qty>=0), cost integer NOT NULL,
 ref integer NOT NULL, payment text NOT NULL, actor text NOT NULL, request text NOT NULL UNIQUE,
 weborder integer REFERENCES dulcinea.pedidos
);
CREATE INDEX ventas_dia ON dulcinea.ventas(day);
CREATE TABLE dulcinea.fiados (
 id serial PRIMARY KEY, day text NOT NULL, name text NOT NULL, amount integer NOT NULL CHECK(amount>=0),
 paid integer NOT NULL DEFAULT 0 CHECK(paid>=0 AND paid<=amount), actor text NOT NULL, request text UNIQUE NOT NULL
);
CREATE TABLE dulcinea.gastos (
 id serial PRIMARY KEY, day text NOT NULL, category text NOT NULL, label text NOT NULL, amount integer NOT NULL CHECK(amount>0),
 actor text NOT NULL, request text UNIQUE NOT NULL, anulado boolean NOT NULL DEFAULT false
);

INSERT INTO dulcinea.productos(name,category,price,stock,pack,free) VALUES
('Mítica','Cervezas',5000,0,1,0),
('Águila','Cervezas',5000,0,1,0),
('Red verde','Cervezas',6000,0,1,0),
('Club Colombia','Cervezas',7000,0,1,0),
('Corona','Cervezas',7000,0,1,0),
('Coronita','Cervezas',5000,0,1,0),
('Heineken','Cervezas',7000,0,1,0),
('Budweiser','Cervezas',5000,0,1,0),
('Media de Putumayo','Licores',45000,0,1,0),
('Botella de Putumayo','Licores',75000,0,1,0),
('Botella de Smirnoff','Licores',75000,0,1,0),
('Media de Olmeca','Licores',70000,0,1,0),
('Botella de Olmeca','Licores',110000,0,1,0),
('Media de Amarillo','Licores',45000,0,1,0),
('Botella de Amarillo','Licores',75000,0,1,0),
('Media de Antioqueño','Licores',45000,0,1,0),
('Botella de Antioqueño','Licores',75000,0,1,0),
('Bombombum · 10 oz','Granizados',13000,0,1,1),
('Bombombum · 16 oz','Granizados',16000,0,1,1),
('Piña colada · 10 oz','Granizados',13000,0,1,1),
('Piña colada · 16 oz','Granizados',16000,0,1,1),
('Mora azul y arándanos · 10 oz','Granizados',13000,0,1,1),
('Mora azul y arándanos · 16 oz','Granizados',16000,0,1,1),
('Pecera Dulce y Nea · 3,5 vasos','Peceras',25000,0,1,1),
('Pecera Mero Drama · 5 vasos','Peceras',45000,0,1,1),
('Pecera Qué Visaje · 8 vasos','Peceras',60000,0,1,1),
('Agua','Bebidas',2000,0,1,0),
('Gatorade','Bebidas',4000,0,1,0),
('Bretaña','Bebidas',3500,0,1,0),
('Perlas explosivas · Granizado','Adicionales',2000,0,1,1),
('Chamoy · Granizado','Adicionales',2000,0,1,1),
('Tajín · Granizado','Adicionales',2000,0,1,1),
('Shot de trago · Granizado','Adicionales',5000,0,1,1),
('Chamoy · Pecera','Adicionales',5000,0,1,1),
('Tajín · Pecera','Adicionales',5000,0,1,1),
('Shot de trago · Pecera','Adicionales',5000,0,1,1);
