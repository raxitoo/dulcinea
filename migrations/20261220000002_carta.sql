-- Ajuste de catálogo. No sustituir precios de ventas anteriores ni cambiar los identificadores.
UPDATE dulcinea.productos p SET name=v.nombre,price=v.precio,version=p.version+1 FROM (VALUES
 ('Mítica','Cerveza Mítica Original',5000),
 ('Águila','Cerveza Águila',5000),
 ('Red verde','Cerveza Red Verde',6000),
 ('Club Colombia','Cerveza Club Colombia',7000),
 ('Corona','Cerveza Corona',7000),
 ('Coronita','Cerveza Coronita',5000),
 ('Heineken','Cerveza Heineken',7000),
 ('Budweiser','Cerveza Budweiser',6000),
 ('Media de Putumayo','Aguardiente Putumayo · Media',45000),
 ('Botella de Putumayo','Aguardiente Putumayo · Botella',75000),
 ('Botella de Smirnoff','Smirnoff de Tamarindo · Botella',75000),
 ('Media de Olmeca','Tequila Olmeca · Media',70000),
 ('Botella de Olmeca','Tequila Olmeca · Botella',110000),
 ('Media de Amarillo','Aguardiente Amarillo · Media',45000),
 ('Botella de Amarillo','Aguardiente Amarillo · Botella',75000),
 ('Media de Antioqueño','Aguardiente Antioqueño · Media',45000),
 ('Botella de Antioqueño','Aguardiente Antioqueño · Botella',75000),
 ('Bombombum · 10 oz','Granizado Bombombum · 10 oz',13000),
 ('Bombombum · 16 oz','Granizado Bombombum · 16 oz',16000),
 ('Piña colada · 10 oz','Granizado Piña colada · 10 oz',13000),
 ('Piña colada · 16 oz','Granizado Piña colada · 16 oz',16000),
 ('Mora azul y arándanos · 10 oz','Granizado Mora azul y arándanos · 10 oz',13000),
 ('Mora azul y arándanos · 16 oz','Granizado Mora azul y arándanos · 16 oz',16000),
 ('Gatorade','Gatorade S',4000)
) AS v(anterior,nombre,precio)
WHERE p.name=v.anterior AND NOT EXISTS(SELECT 1 FROM dulcinea.productos o WHERE o.name=v.nombre);
INSERT INTO dulcinea.productos(name,price,category,stock,free,pack) VALUES
 ('Cerveza Mítica Ligera',5000,'Cervezas',0,0,1),
 ('Cerveza Red Rosada',6000,'Cervezas',0,0,1),
 ('Whisky Buchanan’s · Botella',0,'Licores',0,0,1),
 ('Tequila 3 Caballos · Botella',140000,'Licores',0,0,1)
ON CONFLICT(name) DO NOTHING;
UPDATE dulcinea.productos SET free=1, stock=0,pack=1,version=version+1
 WHERE category IN ('Granizados','Peceras') AND (free<>1 OR stock<>0 OR pack<>1);
