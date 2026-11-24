@echo off
rem Azure Static Web Apps girisi (tek seferlik). Tarayici acilir, Microsoft hesabinla giris yap.
rem Sifre bu pencereye yazilmaz; giris Microsoft sayfasinda olur.
cd /d "%~dp0"
call npx -y @azure/static-web-apps-cli@2 login
echo.
echo Giris tamam. Claude'a "azure giris yaptim" yazman yeterli.
pause
