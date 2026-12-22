-- El identificador de personal también es la clave de sesiones y confirmaciones.
-- Si un identificador de destino ya existe, se cancela toda la operación.
DO $$
DECLARE
  anterior text;
  nuevo text;
BEGIN
  IF EXISTS (SELECT 1 FROM dulcinea.tienda WHERE id=1 AND dominio_personal='duclinea.dnd' FOR UPDATE) THEN
    FOR anterior IN SELECT email FROM dulcinea.usuarios
      WHERE NOT admin AND split_part(email,'@',2)='duclinea.dnd' FOR UPDATE
    LOOP
      nuevo := split_part(anterior,'@',1) || '@dulcinea.dnd';
      INSERT INTO dulcinea.usuarios(email,admin,active,clave,factor,ultimo,vinculacion,cambio)
        SELECT nuevo,admin,active,clave,factor,ultimo,vinculacion,cambio
        FROM dulcinea.usuarios WHERE email=anterior;
      UPDATE dulcinea.sesiones SET email=nuevo WHERE email=anterior;
      UPDATE dulcinea.confirmaciones SET email=nuevo WHERE email=anterior;
      DELETE FROM dulcinea.usuarios WHERE email=anterior AND NOT admin;
    END LOOP;
    UPDATE dulcinea.tienda SET dominio_personal='dulcinea.dnd' WHERE id=1;
  END IF;
END $$;
