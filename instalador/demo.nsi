Unicode true
Target amd64-unicode
!include "MUI2.nsh"
Name "Dulcinea"
OutFile "..\Instalar-Dulcinea.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Dulcinea"
SetCompressor /SOLID lzma
!define MUI_ICON "..\Clientes\Iconos\Dulcinea.ico"
!define MUI_UNICON "..\Clientes\Iconos\Dulcinea.ico"
!define MUI_WELCOMEPAGE_TITLE "Instalar Dulcinea"
!define MUI_WELCOMEPAGE_TEXT "Se instala solo para tu usuario. Abre la web del negocio en dulcinea.amplify.app mediante HTTPS. Necesitas Internet."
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
