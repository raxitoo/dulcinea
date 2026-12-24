# Publicar Dulcinea en AWS Amplify Gen 3

Las dos aplicaciones de Ohio usan HTTPS y comparten una base de datos PostgreSQL administrada por Dulcinea. Cada dispositivo se conecta al mismo entorno de producción. Puedes apagar el portátil una vez publicada la aplicación.

| Enlace | Uso |
| --- | --- |
| [Caja](https://dulcinea.amplify.app/) | Selecciona tu perfil. La sesión autorizada abre Adminea o Dulcipersonal. |
| [Carta](https://dulciclientes.amplify.app/) | Enlace que puedes compartir con tus clientes. |
| [Estado](https://dulcinea.amplify.app/salud) | Comprueba que el servidor pueda leer la tabla de configuración. |
| [Activación inicial](https://dulcinea.amplify.app/activar) | Vincula el teléfono de administración una sola vez. |

## 1. Confirmar origen y despliegue

1. Entra en AWS con tu usuario habitual. Escoge **Ohio (us-east-2)** y abre **Amplify**, aplicación **dulcinea**. Conserva el plan actual. Examina el saldo y la fecha de vencimiento en Facturación.
2. En **Settings**, revisa la conexión de Git con **raxitoo/dulcinea**, rama **main**, y la carpeta raíz del repositorio. En **Deployments** abre el entorno **production**. El último despliegue debe corresponder al commit de Git que contiene la nueva versión. Un despliegue anterior con origen *Zip upload* puede seguir figurando como activo mientras el nuevo se compila.
3. Si no aparece el commit, confirma que la integración de GitHub tenga acceso al repositorio y que la rama de producción sea **main**. Inicia un nuevo despliegue desde Git en la consola. Si prefieres la CLI de Gen 3 y ya tienes el proyecto conectado, desde un clon actualizado puedes ejecutar `aws amplifygen3 deploy --app dulcinea --env production` con el perfil y la región correctos. Es una publicación de producción y puede consumir créditos. No subas los instaladores como si fueran la web.
4. `amplify.jsonc` define la instalación con `npm ci` y la compilación con el adaptador de Next.js. La salida es `.amplify`. El directorio `migrations` instala las tablas privadas del negocio en la base del entorno. Amplify gestiona el certificado HTTPS de la dirección que asignó.
5. Abre **Estado**. El resultado esperado es `{"ok":true,"version":"10.16.2026"}`. Compruébalo también desde el teléfono con datos móviles. Si falla, resuélvelo antes de registrar ventas.

El sitio **dulciclientes** usa el directorio raíz `carta-publica` de la misma rama, con el adaptador definido en su propio `amplify.jsonc`. Las consultas públicas pasan al servidor central por HTTPS. El sitio de clientes no recibe las variables privadas de la caja. Tras un cambio revisa ambos despliegues. Es normal que el segundo espere en la cola si la cuenta admite una sola compilación a la vez.

## 2. Vincular el teléfono de administración

1. Si el sombrero te pide los seis dígitos del autenticador, ya tienes el vínculo y puedes pasar al punto 3. Si te pide vincularlo, abre **Activación inicial** con el correo, la contraseña y el código de administración que elegiste. Pulsa **Mostrar mi QR** y agrega la cuenta en Google Authenticator. Si usas el mismo dispositivo, abre **Clave para copiar** e introduce la clave en la opción basada en tiempo.
2. Guarda la clave en un lugar privado. Ingresa los seis dígitos y toca **Activar Adminea** antes de cinco minutos. Si se vence el formulario, vuelve al enlace de activación. El código de administración se consume al confirmar la vinculación.
3. A partir de entonces entra en **Caja** y elige el sombrero de capitán para Administración o el garfio para Personal. La sesión verificada abre directamente el panel y se renueva con el uso. Tras 90 días de inactividad se debe volver a ingresar. La IP nunca sustituye la cookie de sesión. Cierra sesión en los equipos compartidos. Los códigos de seis dígitos son de un solo uso.
4. Los identificadores del equipo funcionan dentro de la app. En el primer ingreso cada empleado debe definir una contraseña nueva. En **Personal**, desde la pantera, puedes desactivar accesos o restablecer claves. Asigna una clave distinta a cada empleado antes de entregarle el acceso. El personal registra ventas, fiados y pedidos.
5. Solo en otra implementación con una base recién creada y vacía se usa la consulta de lectura `SELECT codigo FROM dulcinea.alta;` del editor SQL para crear al primer administrador por **Activación inicial**. Nunca publiques el resultado.

## 3. Preparar la apertura

### Puesta a cero de las ventas anteriores al carrito

Actualizar la aplicación no borra movimientos. La migración registra los límites de ventas y pedidos en la caja existente. Si había movimientos, **Adminea → Mi cuenta → Reiniciar ventas** permite revisar los totales y efectuar una única limpieza. Es irreversible. La aplicación no genera una copia. Escribe **REINICIAR** y usa un código de Google Authenticator distinto del utilizado para entrar. Una vez completada, la opción desaparece.

Se devuelven las unidades efectivamente vendidas de productos con control de inventario. Se eliminan las ventas anteriores, los fiados vinculados con sus abonos y los pedidos anteriores con sus canjes. Los pedidos antiguos entregados después de la actualización se mantienen con su venta. Se conservan los giros sin canje, los gastos, los fiados independientes, el catálogo, los clientes, las cuentas y los ajustes. Ninguna venta nueva entra en el reinicio.

### Revisión antes de vender

- En **Inventario**, pulsa **Agregar producto**. Elige una sección de la carta, indica precio y existencias, o venta bajo pedido. Oculto conserva la referencia solo en caja.
- En **Dulciclientes · VIP y carta** escribe el WhatsApp del negocio. El número será público. El botón VIP prepara una solicitud de reserva con hora de Colombia para que el cliente la envíe. La reserva depende de la confirmación de la barra.
- **Inventario** reúne 40 referencias iniciales. Una instalación nueva comienza con cantidades y costos en cero. Compáralos con el conteo de tu negocio y las facturas. Una referencia con precio de venta en cero solo aparece en administración. Los granizados y las peceras están siempre disponibles. En los demás productos, revisa las unidades, la presentación y el origen de cada costo antes de usar los márgenes.
- **Calendario** abre la venta, las unidades y los gastos de cada día. Pulsa el día y luego **Ver ventas** para ir al detalle. Solo administración puede hacerlo. Los informes siguen en Wallet.
- **Perfil**, **QR de cobro** acepta las imágenes oficiales de Nequi y Bre-B. Verifica destinatario, importe y recepción en la cuenta de cobro. Los registros de tarjeta, efectivo, PayPal, Nequi y Bre-B describen el pago confirmado por el operador. No se procesan tarjetas ni se consulta al banco.
- **Perfil**, **Dulciclientes** permite activar los pedidos y, por separado, la ruleta. Empiezan en pausa. Los premios son 5 %, 10 % o 15 % del precio base de los granizados. El límite se guarda por cookie del navegador y día de Colombia. Una ventana privada o borrar cookies puede permitir otro giro. Verifica el cumplimiento de las condiciones de tu promoción.
- **Inicio**, **Pedidos** muestra las órdenes de la carta. La venta y el descuento de inventario se registran al confirmar la entrega. Revisa existencia, pago y edad cuando corresponda. Si cancelas antes de entregar no se crea una venta.
- **Wallet** contiene Fiados, Clientes fieles, Informes y Gastos. En un fiado, pulsa **Saldar fiado** y **Actualizar saldo** para moverlo de pendientes al historial de pagos. En Clientes fieles registra solo el número, con permiso de la persona. Una venta fiada se registra como venta y saldo pendiente. No sumes de nuevo el abono como ingreso de ventas. DULCICARD es una visualización del balance.
- El botón circular de Dulce se mueve al arrastrarlo. Interpreta consultas frecuentes con el clasificador local y usa los datos permitidos por el rol. En Amplify no requiere una clave de IA.

## 4. Comprobar y mantener

Prueba primero con datos de ensayo en un entorno separado. Si usas un dominio distinto configura `DUL_PUBLIC_ORIGIN` con su origen HTTPS exacto, sin barra final. Personaliza también los enlaces de los clientes en `Desarrollo/conectar.py` antes de compilarlos. En producción abre la carta desde otro teléfono y verifica una operación real de principio a fin, con la caja abierta. Solo comparte el enlace de la carta.

| Síntoma | Comprobación |
| --- | --- |
| Página antigua o error 404 | Comprueba el origen, rama, raíz y commit en Deployments. Revisa el primer error de compilación. |
| `/salud` da 503 | Consulta **Database** y **Logs**. Revisa que la base de producción esté disponible, el esquema se haya aplicado y el rol de ejecución permita la conexión al backend de esa aplicación. Verifica `amplifygen3:Connect` con el mínimo alcance. Amplify proporciona el host y los tokens temporales. No publiques credenciales. |
| La tabla de activación no existe | Confirma región, entorno y estado de la migración. Conserva el registro del error. Nunca borres una base para resolver un fallo de despliegue. |
| Se muestran productos agotados | Registra stock real o revisa el modo bajo pedido. Revisa el estado de la carta en el perfil. |
| La base del plan gratuito está pausada | Reanuda la rama de producción en Database o usa la CLI de Amplify Gen 3. Revisa el estado antes de abrir el local. |
| Código del autenticador rechazado | Comprueba la hora automática, usa un código nuevo y verifica que sea el registro del QR más reciente. |

Los créditos son limitados. Activa avisos de gasto y revisa el consumo, la fecha límite y las condiciones del plan. Exporta la base periódicamente y comprueba la restauración en otra base antes de depender de ella. Con la CLI de Gen 3 configurada en la cuenta correcta, ejecuta `aws amplifygen3 db dump --app dulcinea --env production --output-file respaldo.sql` desde una carpeta privada. Protege el respaldo cifrado y fuera de Git. Una reversión del código no revierte la base.

## Documentación oficial

- [Next.js en Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html)
- [Despliegues y migraciones](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-deployments.html)
- [Conexión al PostgreSQL administrado](https://docs.aws.amazon.com/amplify/latest/userguide/backend-database-connect.html)
- [Tablas y migraciones](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html)

## Dulcinea Radio

En la [carta pública](https://dulciclientes.amplify.app/) toca el monograma de entrada. La burbuja musical abre la radio sobre tu pedido. Puedes arrastrarla y mover el asistente por separado. Cada botón recuerda su propia posición en el dispositivo. Cierra el panel con la equis para seguir en la carta o pausa la canción antes de cerrarlo. La lista se puede filtrar por título y artista. El modo aleatorio se inicia en cada entrada y la repetición se aplica al tema elegido.

**Guardar lista en Spotify** abre la [playlist Dulcinea Radio](https://open.spotify.com/playlist/7d2XiRgOIzexHx4MQRaKCS) para que cada visitante la añada a su biblioteca con el botón + de Spotify. El enlace requiere que la lista sea pública. **Abrir tema** lleva al tema actual. El audio procede del reproductor oficial de Spotify. La reproducción completa depende de la sesión, el dispositivo y las condiciones de Spotify para cada oyente. Si el navegador pide otro toque o solo ofrece una muestra, usa **Abrir tema**. La cuenta de quien administra la lista sigue siendo privada.

La renovación de los viernes reemplaza 76 de los 80 temas de la misma playlist. Se conservan MI KYLOO, BVLGARI y LA YZ de RAXT y La Jumpa de Arcángel y Bad Bunny. La tarea programada usa las conexiones de Spotify y GitHub del propietario. Si se desconectan, comprueba que la selección de la web y la lista de Spotify sigan coincidiendo. El despliegue de Amplify se inicia con el cambio en la rama `main`.

Para habilitar los beneficios, entra en **Adminea**, abre **Pedidos** y pulsa **Dulciclientes**. Activa la recepción de pedidos y las promociones de Dulcinea Radio. Revisa los quince beneficios en `nube/radio.mjs` antes de activarlos. Toca la portada central para voltearla y vuelve a tocarla para regresar. La promoción aparece únicamente en el reverso de la canción correspondiente. Puedes recorrer la lista, deslizar las portadas o usar las teclas de dirección. Descubrir una promoción no exige reproducir, compartir ni seguir un tema. Cada premio tiene un cupo diario para todo el local. Cada visitante puede canjear uno al día según su cookie. Un cambio de navegador puede cambiar el identificador. Se confirma al enviar el pedido y se libera al cancelar. No se acumula con la ruleta y nunca se descuentan los adicionales. El equipo debe verificar el total antes de preparar y entregar.

Mantén idénticos `app/carta/seleccion.json` y `carta-publica/public/carta/seleccion.json`, solo con identificador, título y artista. El proceso de construcción comprueba que haya 80 pistas únicas y estén presentes las cuatro fijas. La caja usa únicamente el campo privado `sal` de `DUL_PORTADAS` (32 bytes aleatorios en hexadecimal). Al cambiar la fecha en Bogotá se asignan las quince promociones a otras portadas. El servidor calcula el reparto cuando se consulta la primera portada del día. El antiguo mapa `temas` se ignora. Nunca publiques la clave ni la selección de premios. El servicio `POST /carta/reverso` consulta una pista por solicitud y vincula cada pase al visitante, la canción, la promoción y la fecha. Un pase emitido antes de la renovación semanal sigue siendo válido hasta el cambio de día, sujeto a los cupos y a que estén activos los canjes.

Después de editar la interfaz pública o la lista, ejecuta `node carta-publica/preparar.mjs` desde la raíz y confirma los cambios generados junto con la fuente. Esta copia incluye solo recursos de clientes. La aplicación no guarda audio. Los datos de caja, los pedidos y los QR se consultan siempre en el servicio de administración. Si falla una consulta, hay un reintento y se espacian las comprobaciones. Las operaciones de escritura nunca se repiten automáticamente.

En vertical y en dispositivos de baja potencia, una gota se transforma en el icono de la marca mediante capas ligeras. En horizontal se conserva el lienzo de escritorio. El modo de movimiento reducido muestra una firma breve y estática. Las secuencias dibujadas por la aplicación buscan un máximo de 60 imágenes por segundo y se ajustan a las oportunidades de dibujo del navegador. El ahorro de datos, un equipo de capacidad reducida o la preferencia de reducir movimiento limitan los efectos.

Para el mantenimiento del acceso, una huella privada nueva en `DUL_REVINCULAR` prepara una única renovación al verificar el estado del servidor. Retira la variable tras la operación. El enlace requiere el correo, la contraseña vigente y el código privado. Nunca los subas al repositorio. Se cierran las sesiones y se descartan confirmaciones anteriores. Comprueba el QR antes de retomar la caja.

## Cola musical

En Dulciclientes el botón de música abre el catálogo de Dulcinea Radio. Se conserva el borrador en el navegador. Cada visita puede mantener hasta cinco canciones en espera. La cola de solicitudes se comparte entre equipos y las solicitudes expiran a las 12 horas. Los premios siguen dependiendo del reverso de cada portada.

En Adminea abre **Inicio → Cola musical**. Puedes pausar la recepción, quitar una petición y marcar cuál suena. El estado «Suena» lo comunica la barra. Guardar un enlace de perfil o iniciar sesión en la web de Spotify no da permisos al servidor.

### Conexión opcional a Spotify

La cola local funciona sin variables adicionales. Mantén el conector desactivado hasta contar con autorización de Spotify para esta integración y su uso concreto. Una cuenta Premium por sí sola no autoriza la reproducción pública en el negocio. Revisa la [política](https://developer.spotify.com/business/documentation/policy), los [niveles de acceso](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) y la [referencia de la cola](https://developer.spotify.com/business/documentation/web-api/reference/add-to-queue).

1. En la aplicación autorizada registra exactamente `https://dulcinea.amplify.app/spotify/retorno`. Con un dominio distinto, usa el origen de producción de `DUL_PUBLIC_ORIGIN` seguido de `/spotify/retorno`.
2. Solo en el servidor de Adminea configura `DUL_SPOTIFY_CLIENT_ID` y un secreto independiente `DUL_SPOTIFY_KEY` de 32 bytes aleatorios codificados en hexadecimal. Guarda este último como secreto de ejecución. Nunca lo incluyas en el repositorio, la carta ni el navegador. El flujo usa PKCE sin Client Secret.
3. Abre **Cola musical → Mi cuenta de Spotify → Conectar Spotify** en Adminea. Revisa la cuenta y autoriza en Spotify. El único permiso solicitado es `user-modify-playback-state`. La ruta de envío solo añade identificadores de la selección de la radio a la cola del dispositivo activo.
4. La conexión dura 12 horas. Solo se envían las solicitudes nuevas. Mantén abierto el panel para continuar lotes pendientes. Si no se confirma un envío, comprueba la cola de Spotify antes de reenviar. Ante una incidencia basta desconectar para continuar recibiendo en Adminea. Quitar una solicitud local no modifica una cola externa. Para retirar también el permiso de la cuenta, usa la gestión de aplicaciones de Spotify.
