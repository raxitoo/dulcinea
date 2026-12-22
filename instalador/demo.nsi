Unicode true
Target amd64-unicode
!include "MUI2.nsh"
Name "Dulcinea"
OutFile "..\Instalar-Dulcinea.exe"
RequestExecutionLevel user
!define VERSION "10.16.2026"
!define EDITOR "Developed by dulcinea.dnd S.A.S & Ceege"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Dulcinea"
VIAddVersionKey "FileDescription" "Instalador de Dulcinea"
VIAddVersionKey "CompanyName" "${EDITOR}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "© 2026"
BrandingText "Dulcinea · v${VERSION}"
InstallDir "$LOCALAPPDATA\Programs\Dulcinea"
SetCompressor /SOLID lzma
!define MUI_ICON "..\Clientes\Iconos\Dulcinea.ico"
!define MUI_UNICON "..\Clientes\Iconos\Dulcinea.ico"
!define MUI_WELCOMEPAGE_TITLE "Instalar Dulcinea"
!define MUI_WELCOMEPAGE_TEXT "Se instala solo para tu usuario. Abre Dulcinea mediante HTTPS en el navegador del equipo. Necesitas internet.$\r$\n$\r$\nDeveloped by dulcinea.dnd S.A.S && Ceege$\r$\nv${VERSION}"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Dulcinea.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
Section "Dulcinea"
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File "..\Clientes\Dulcinea.exe"
 File "..\LICENSE.txt"
 File "..\app\assets\OFL-Nunito.txt"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 CreateShortCut "$DESKTOP\Dulcinea.lnk" "$INSTDIR\Dulcinea.exe"
 CreateShortCut "$SMPROGRAMS\Dulcinea.lnk" "$INSTDIR\Dulcinea.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo" "DisplayName" "Dulcinea"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo" "Publisher" "${EDITOR}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo" "DisplayIcon" "$INSTDIR\Dulcinea.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 Delete "$DESKTOP\Dulcinea.lnk"
 Delete "$SMPROGRAMS\Dulcinea.lnk"
 Delete "$INSTDIR\Dulcinea.exe"
 Delete "$INSTDIR\Desinstalar.exe"
 Delete "$INSTDIR\LICENSE.txt"
 Delete "$INSTDIR\OFL-Nunito.txt"
 Delete "$LOCALAPPDATA\Dulcinea\Demo\Dulcinea.html"
 RMDir "$LOCALAPPDATA\Dulcinea\Demo"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\DulcineaDemo"
SectionEnd
