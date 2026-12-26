# Dulcinea

**[Descargar APK, IPA y Windows](Descargas/README.md)** · **[Instalación y firma desde Windows](INSTALACION.md)** · **[Abrir la guía de AWS Amplify](AMPLIFY.md)** · [Caja](https://dulcinea.amplify.app/) · [Carta](https://dulciclientes.amplify.app/) · [Estado del servidor](https://dulcinea.amplify.app/salud)

Dulcinea tiene una carta pública y un área de trabajo con dos perfiles. La versión web de producción usa Next.js y PostgreSQL administrado en Amplify Gen 3. El equipo y sus clientes usan la misma base en móvil y escritorio. La carpeta de Python ofrece una instalación local independiente con SQLite.

| Ruta | Uso |
| --- | --- |
| `/carta/` | Carta, selección de tamaños y adicionales, ruleta, carrito y estado de los pedidos de este navegador. |
| `/` con acceso de personal | Ventas, fiados, preparación y cobro de pedidos. |
| `/` con acceso de administración | Inventario, fotos, QR, equipo, pedidos, informes de ventas, gastos, rotación y cartera. |

Los importes están en pesos colombianos. La hora corresponde a Colombia (UTC−5). Una venta se contabiliza al confirmar la entrega. Los medios de pago y los QR registran la forma de cobro. El operador verifica el ingreso con su proveedor. La tarjeta es una vista de la caja.

## Jornada de caja en Adminea y Dulcipersonal

Por defecto, cada caja de Amplify empieza a las **06:00 de Colombia** y termina justo antes de las **06:00 del día siguiente**. La fecha que se elige es la de apertura. Por ejemplo, una venta del 28 a las 05:59 entra en la caja del 27 y otra del 28 a las 06:00 entra en la del 28.

Las ventas y los fiados vinculados se agrupan por la hora del cobro o cierre. Cada abono se cuenta en la jornada en que se recibió. El calendario aplica el mismo criterio al historial sin alterar las fechas ni las horas originales. Un registro manual sin hora conserva la fecha de caja indicada. El personal puede corregir sus propias ventas durante la jornada vigente.

Al confirmar **Cerrar caja**, Adminea liquida las cuentas abiertas en la jornada que termina, envía a Fiados solo los saldos pendientes y abre la siguiente jornada inmediatamente. Se puede cerrar también sin cuentas abiertas. Si se cierra la caja del 27 a las 02:00 del 28, las ventas posteriores pertenecen a la caja del 28. Al llegar las 06:00 se conserva esa misma fecha y vuelve a habilitarse el cierre manual.

El corte horario automático cambia la jornada de las nuevas ventas. Las cuentas abiertas se pueden seguir atendiendo hasta confirmar su cierre. Si la vista de confirmación queda abierta durante el cambio de jornada, hay que revisar los saldos de nuevo. La ruleta y los premios de la carta conservan el calendario civil.

## Nueva venta

En **Ventas** de Adminea o **Caja** de Dulcipersonal, abre **Nueva venta**. Escribe en la lupa o despliega el catálogo. Puedes buscar por nombre o categoría sin tildes. Toca un producto para agregarlo. En peceras y granizados, elige los adicionales que quieras y pulsa **Agregar al carrito**. Puedes combinar la misma bebida con distintas preparaciones.

Ajusta las unidades con los botones o escribe la cantidad. La papelera retira el producto. Verifica la fecha, el medio de pago y el total antes de pulsar **Guardar venta**. Los productos se registran juntos. Si eliges **Fiado**, escribe el nombre una sola vez. Si falta inventario o cambió un precio, la caja rechaza la venta completa.

En el historial, abre la venta para consultar el detalle y toca el producto para corregir su cantidad. Cero anula esa línea. El saldo del fiado se actualiza con el total de los demás productos y no puede quedar por debajo de los abonos.

## Accesos separados

En la portada de Dulcinea el sombrero de capitán identifica a Administración y el garfio a Personal. Mientras la sesión sea válida abre el panel asignado. En Wallet, administración puede registrar celulares con permiso del titular y consultar los fiados pagados en el historial. Desde el perfil se configura el teléfono público para solicitudes VIP.

[Dulciclientes](https://dulciclientes.amplify.app/) abre la misma animación que la caja y espera el toque en el monograma central. En la web, el teclado permite entrar con Tab y Entrar. El servidor de `carta-publica/` en AWS Amplify reenvía únicamente recursos de la carta, consultas públicas, giros y pedidos. Solo acepta la cookie del visitante. Las existencias, las ventas y los permisos los controla el servidor de [Dulcinea](https://dulcinea.amplify.app/).

En Adminea, el calendario flotante consulta el detalle diario. Los granizados y las peceras se venden sin descontar existencias. Los costos aproximados llevan la etiqueta de referencia y se pueden corregir en Inventario. Para publicar un producto sin precio, edítalo y asigna el precio de venta.

Las transiciones se sincronizan con la pantalla y respetan la opción de reducir el movimiento. La frecuencia efectiva depende del navegador, del dispositivo y del ahorro de batería.

## Producción en Amplify Gen 3

La configuración principal es `amplify.jsonc`. Consulta la [guía de activación](AMPLIFY.md) para conectar GitHub, comprobar el servidor, vincular el autenticador y abrir la carta. El dominio predeterminado de esta distribución es `dulcinea.amplify.app`. Los informes y gastos están en Wallet. El botón circular de Dulce se puede mover.

Para probar el servidor sin usar datos de producción, ejecuta estos comandos desde la raíz con Node.js 22.12 o posterior. La prueba crea una base PostgreSQL efímera con PGlite. No necesita permisos de AWS.

```sh
npm ci
npm test
node prueba_ia.js
npx @aws-amplifygen3/adapter-nextjs@1.1.0
```

El adaptador empaqueta la web y el servidor. Para ejecutar el conjunto local con la base de Amplify usa el entorno de desarrollo de Amplify Gen 3. La ruta de salud requiere una base conectada.

## Ejecutar el servidor local de Python en Windows

Usa Python 3.12 y trabaja desde la carpeta del repositorio. En PowerShell ejecuta el siguiente bloque. Escoge una clave exclusiva cuando la consola te la pida.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:DUL_ADMIN = "admin@example.org"
$env:DUL_DOMAIN = "equipo.example.org"
.\.venv\Scripts\python.exe app/server.py password
.\.venv\Scripts\python.exe app/server.py clave
.\.venv\Scripts\python.exe app/server.py
```

El comando `clave` muestra una semilla privada. Guárdala en tu autenticador TOTP, con SHA-1, seis cifras y un intervalo de 30 segundos. Nunca la compartas. Mantén la misma configuración en todas las ejecuciones. En macOS o Linux usa `python3 -m venv .venv`, `.venv/bin/python` y `export` para las variables.

1. Abre [la caja local](http://127.0.0.1:3180/) con el correo configurado, la clave y el código TOTP.
2. En Inventario establece el conteo real y comprueba los costos. Revisa los productos preparados bajo pedido. El repositorio trae un catálogo de muestra sin existencias físicas, costos ni movimientos.
3. En Mi cuenta crea un usuario de personal. En Pedidos abre Dulciclientes y activa la carta. Puedes activar la ruleta de forma independiente.
4. En una ventana privada abre [la carta](http://127.0.0.1:3180/carta/), envía un pedido y verifica en caja su preparación. Hazlo solo en una base de ensayo. El modo conectado guarda ventas.

## Asistente de cada perfil

`app/assets/dulce.js` clasifica frases en español por similitud local y calcula los resultados con los datos de la sesión. La selección de una acción abre la pantalla correspondiente. Las escrituras siguen exigiendo la confirmación del operador. El navegador del cliente recibe precios y disponibilidad. La sesión del personal recibe la información operativa. Los informes financieros requieren administración.

`app/asistente.py` integra opcionalmente Amazon Bedrock. Al usar `DUL_BEDROCK=1` con boto3 y los permisos adecuados, Nova Micro en us-east-1 recibe el texto admisible y el listado de intenciones del rol. Solo se utiliza una clasificación válida. Los importes se calculan en la aplicación. Si el servicio falla se usa el modo local. Límites diarios iniciales de 150 llamadas en conjunto y 25 por sujeto, más 6 por minuto por sujeto. Un navegador nuevo puede generar otra sesión de cliente. Revisa costos y privacidad antes de activarlo.

## Construir y probar

Desde la raíz con el entorno de Python seleccionado, Node.js 22 y las dependencias de desarrollo instaladas, ejecuta las pruebas y genera ambas demos desconectadas.

```sh
python prueba_v5.py
node prueba_ia.js
python Desarrollo/generar_demo.py
python Desarrollo/generar_carta.py
```

El primer ensayo crea una base temporal y tres sesiones HTTP. La llamada externa de IA se simula. Al generar la interfaz interna se usa `Desarrollo/demo.js` con datos artificiales. Los HTML independientes se escriben en `Clientes/Dulcinea.html` para el equipo y en `Dulciclientes/Dulcinea.html` para clientes. En la demo entra en Mi cuenta y Conectar al servidor para abrir la caja segura. En la carta toca el logo para indicar la URL de la carta. La demo no transfiere sus movimientos.

Cada una de esas carpetas incluye las fuentes de Android, iOS y escritorio. Ejecuta los comandos de construcción después de generar los dos HTML.

- Android usa JDK, SDK 35, `ANDROID_SDK_ROOT` y `bash Android/compilar.sh` desde la carpeta correspondiente. Proporciona `DUL_KEY` con la ruta del archivo de firma y `DUL_PASS` mediante tu gestor de secretos.
- iOS requiere macOS con Xcode y `bash iOS/compilar-mac.sh`. El paquete resultante requiere firma y un perfil de aprovisionamiento compatibles antes de su instalación.
- Escritorio usa Go y `bash Escritorio/compilar.sh`. El ejecutable abre la interfaz local en el navegador disponible. Los binarios de macOS necesitan firma y notarización para distribución normal.
- Usa identificadores y recursos de marca propios. Las actualizaciones de Android deben tener continuidad en la clave de firma.

Para generar los clientes conectados ejecuta `python Desarrollo/conectar.py` antes de los scripts de cada plataforma. Este paso sustituye los dos HTML de demostración por puntos de entrada HTTPS. El archivo `instalador/paquetes.py` recoge los clientes compilados. Busca las herramientas en `DUL_TOOLS`, con las carpetas `android/android-15` y `nsis/usr`. El ZIP de distribución contiene solo los instaladores. Guarda las claves de firma fuera del proyecto.

## Instalación alternativa en EC2 para Python

Este apartado corresponde a otra instalación. Omítelo si ya usas la base de Amplify. Crear las dos dejaría cajas independientes.

Antes de desplegar adapta `DUL_ADMIN` y `DUL_DOMAIN` en la configuración del servidor. La versión pública usa correos de ejemplo. Los scripts de AWS generan una pila nueva en Ohio con una máquina EC2 t3.micro, un disco cifrado, una IPv4 elástica, un rol de instancia y almacenamiento S3 privado. El servidor web se instala por Session Manager. La IP pública se asegura con Certbot, Nginx y un temporizador de renovación. Es una implementación inicial de un único servidor. Si falla la instancia, el servicio se interrumpe hasta recuperarla.

1. Ejecuta `python AWS/preparar.py` para generar el instalador de servidor localmente. Revísalo y sube únicamente el script generado a AWS CloudShell en us-east-2.
2. Ejecuta `bash Dulcinea-AWS-V5.sh revisar`. Comprueba la cuenta y los permisos. Verifica en Facturación tu saldo, la fecha límite y los recursos autorizados.
3. Si aceptas el consumo, ejecuta `bash Dulcinea-AWS-V5.sh crear`. Comprueba el nombre de la pila y confirma. Si interrumpes la sesión usa `reanudar` para recuperar el siguiente paso de una pila creada.
4. En EC2 abre la instancia desde Conectar y Session Manager. Sigue las líneas impresas en CloudShell. Lee las condiciones de Let's Encrypt y configura las credenciales en privado.
5. Comprueba HTTPS desde otra red. Accede a la caja en `https://IP/` y a la carta en `https://IP/carta/`. Sustituye IP por la IPv4 de la pila. No crees otra pila por dispositivo.

El contenedor guarda la base en el volumen `dulce-datos`. Se programa una copia por día en `copias/` de S3. El objeto vigente tiene caducidad de 35 días. Supervisa el temporizador y practica la restauración en un entorno de prueba. En una sesión de administrador en la instancia usa `cd /opt/dulcinea` y `bash respaldo.sh` para una copia adicional. Para recuperar, selecciona en S3 el respaldo verificado y coloca una copia en la raíz del bucket con el nombre `recuperar.sqlite3`. `bash recuperar.sh` solicita confirmación y reemplaza la caja completa. Borra el archivo de transferencia al terminar. Al eliminar la pila la plantilla retiene el depósito y el disco. Controla manualmente esos recursos y sus costos.

## Licencia y datos

La licencia MIT cubre el código. Nunito conserva su licencia OFL. Los logotipos, la mascota, las imágenes de marca y las fotos conservan los derechos de sus titulares. Sustitúyelos por recursos autorizados para tu negocio. Las cuentas reales, las bases y las claves de firma quedan fuera del repositorio. Revisa [SECURITY.md](SECURITY.md) antes de colaborar.

Desarrollado por dulcinea.dnd
