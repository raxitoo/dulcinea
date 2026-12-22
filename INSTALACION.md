# Instalar Dulcinea 10.16.2026

<img src="app/assets/192.png" width="76" alt="Ícono de Dulcinea"> <img src="app/assets/perfil.png" width="76" alt="Foto del perfil">

La aplicación siempre consulta el servidor de AWS. Necesitas internet. El equipo puede usar su acceso aunque el computador de la oficina esté apagado.

| Para quién | Carpeta de Dulcinea-10.16.2026.zip | Enlace directo |
| --- | --- | --- |
| Dueño y personal | `Administracion-y-Personal` | [Caja de Dulcinea](https://dulcinea.amplify.app/) |
| Clientes | `Clientes` | [Dulciclientes](https://dulciclientes.amplify.app/) |

Primero comprueba el [estado del servidor](https://dulcinea.amplify.app/salud). Debe aparecer `{"ok":true,"version":"10.16.2026"}`. Si acabas de abrir el negocio, sigue la [guía de primera activación](AMPLIFY.md#2-vincular-el-teléfono-de-administración). En la portada, el sombrero de capitán abre Adminea y el garfio abre Dulcipersonal. En comercios con un terminal compartido, cierra sesión al terminar el turno.

## Descarga y comprobación

También puedes obtener los [instaladores por separado](Descargas/README.md). Para tener los paquetes de todas las plataformas usa el archivo **Dulcinea-10.16.2026.zip** entregado con esta versión. En Windows abre PowerShell en la carpeta de descarga y comprueba el archivo antes de extraerlo.

```powershell
Get-FileHash -LiteralPath .\Dulcinea-10.16.2026.zip -Algorithm SHA256
```

El resultado del paquete original, sin importar mayúsculas, debe ser `9472fc11a8a4fc3ca8e0baca9a4c153bd1d5df7e5dd1a137ab11c26ee25a2d11`. Si difiere, detente y revisa la procedencia. El ZIP que genera GitHub con **Download ZIP** contiene las fuentes y tiene otra huella.

## iPhone y iPad

### Uso diario desde la pantalla de inicio

1. En Safari abre la caja o la carta desde la tabla. Usa la dirección principal, incluso si todavía debes activar la caja.
2. Toca **Compartir** y **Agregar a Inicio**. Cuando aparezca la opción **Abrir como app web**, actívala y pulsa **Agregar**.
3. Abre el ícono del monograma. Para disponer de los dos accesos repite el proceso con la otra dirección. Revisa el nombre que aparece debajo del ícono.

### Probar la IPA desde Windows

Los archivos para pruebas requieren iOS o iPadOS 16 o posterior y una firma para tu dispositivo. Tocar el archivo en el chat o en Archivos por sí solo no completa la instalación. Con una cuenta gratuita la firma de prueba requiere renovaciones. Para uso diario, la instalación desde Safari evita depender de ese proceso.

1. Extrae el ZIP. Dentro de `iPhone-iPad-Requiere-firma` elige `Dulcinea-para-firmar.ipa` para el equipo o `Dulciclientes-para-firmar.ipa` para la carta. Conserva la extensión `.ipa`. Pasa solo el archivo elegido a la app Archivos del iPhone mediante tu almacenamiento privado.
2. Consulta la [guía oficial de AltStore Classic para Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows). Es una herramienta de terceros. Si quieres utilizarla para una prueba privada, instala iTunes y AltServer desde los enlaces del proveedor y abre AltServer.
3. Conecta el iPhone desbloqueado por USB a tu propio PC. Confirma la relación de confianza si reconoces el equipo. Abre iTunes, selecciona tu teléfono y habilita la sincronización por Wi-Fi.
4. En la bandeja de Windows abre AltServer. Elige **Install AltStore** y selecciona tu dispositivo. La firma requiere tu cuenta de Apple. Introduce los datos personalmente en la herramienta, nunca en la carta, el chat o el repositorio.
5. En el iPhone comprueba que el perfil de desarrollador de **Configuración**, **General**, **Administración de dispositivos** corresponde a tu cuenta. Para esta prueba AltStore requiere el modo de desarrollador de **Privacidad y seguridad**. Si prefieres conservar la configuración habitual, utiliza el acceso de Safari.
6. Mantén AltServer abierto y los dos dispositivos conectados. Abre AltStore Classic, entra en **My Apps**, pulsa **+** y elige la IPA en Archivos. Espera hasta que el nombre aparezca en la lista. Abre la app y comprueba que carga la caja o la carta.
7. En la modalidad gratuita usa **Refresh All** antes de que transcurran siete días, con AltServer accesible. Ese plazo afecta a la instalación de prueba. El servidor permanece en AWS y tiene sus propios límites de uso.

Si iOS rechaza la firma, conserva el texto del error sin mostrar tu cuenta, los códigos, el QR ni la contraseña. Comprueba la vigencia de la firma, la comunicación con AltServer y el límite de apps del dispositivo. La firma de prueba es personal. Para distribuir a terceros por canales de Apple hacen falta las credenciales y el proceso de distribución correspondientes.

## Android y Lenovo

Los APK conservan el acceso firmado de la primera entrega. La pantalla breve de conexión puede mostrar el crédito anterior. La web ya muestra el crédito actualizado solo después de entrar.

1. Extrae el paquete y abre `Android/Dulcinea.apk` o `Android/Dulciclientes.apk`. Los dos APK se firmaron con la misma llave nueva para la primera instalación. Requieren Android 8 o posterior y una vista web del sistema actualizada.
2. Comprueba el nombre y el origen del archivo. Sigue el instalador del sistema si tu dispositivo permite aplicaciones de prueba. Conserva las protecciones de Android. Si tu organización o Play Protect bloquean la instalación, utiliza el enlace web y revisa el mensaje con tu administrador.
3. Si aparece un conflicto con una instalación anterior, verifica que hayas escogido el paquete correcto y que la firma sea compatible. Antes de considerar la desinstalación conserva una copia de los datos de demos locales. Las demos antiguas se guardaban en el dispositivo y sus movimientos no se transfieren automáticamente a AWS.

## Windows, macOS y Linux

Los paquetes de escritorio abren la aplicación HTTPS con el navegador del sistema. La instalación no crea otra caja ni otra base de datos.

Los instaladores de Windows registran **10.16.2026** y **Developed by dulcinea.dnd S.A.S & Ceege** como versión y editor. Para actualizar esos datos en un PC que ya tiene la aplicación, ejecuta el instalador nuevo. Esta identificación es independiente del certificado de firma de código de Windows.

- **Windows de 64 bits**. Extrae la carpeta completa y abre `Windows/Instalar-Dulcinea.exe` o `Windows/Instalar-Dulciclientes.exe`. Instala para el usuario actual y abre el acceso del escritorio. El instalador contiene las versiones x64 y ARM64. Carece de firma comercial de Windows.
- **macOS**. Extrae la carpeta en el Mac para que se conserven los permisos. El paquete `.app` incluye Intel y Apple Silicon. La compilación de prueba carece de notarización. Si macOS la bloquea, usa el acceso HTTPS.
- **Debian o Ubuntu**. Ejecuta `dpkg --print-architecture`. En la carpeta Linux del perfil elige el archivo `.deb` cuyo sufijo coincida con `amd64` o `arm64`. Ábrelo con el instalador de paquetes del sistema.

Si ves una advertencia de seguridad, usa el enlace web mientras verificas el origen y la firma. Las compilaciones se verificaron mediante sus archivos y pruebas automatizadas. Queda pendiente la prueba en cada equipo físico.

## Antes del primer turno

Abre [la caja](https://dulcinea.amplify.app/) en un equipo y [la carta](https://dulciclientes.amplify.app/) en otro. Desde el perfil de la pantera revisa los accesos de personal y asigna a cada uno una clave temporal diferente. Verifica el conteo de productos y los costos. Carga los QR oficiales y confirma a quién pertenece cada uno. Activa pedidos y ruleta por separado únicamente cuando estés listo. La vista de cliente indica si los pedidos están en pausa.

## Referencias

- [Apple Colombia · Convertir un sitio web en una app](https://support.apple.com/es-co/guide/iphone/iphea86e5236/ios)
- [AltStore Classic · Instalación en Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows)
- [AltStore Classic · Renovar apps](https://faq.altstore.io/altstore-classic/your-altstore)
- [Google · Instalar apps en Android](https://support.google.com/android/answer/9457058?hl=es-419)
- [Microsoft · Get-FileHash](https://learn.microsoft.com/es-es/powershell/module/microsoft.powershell.utility/get-filehash)
