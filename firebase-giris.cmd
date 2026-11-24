@echo off
rem Firebase girisi (tek seferlik). Tarayici acilir, Google hesabinla giris yap.
rem Sifre bu pencereye yazilmaz; giris Google sayfasinda olur.
cd /d "%~dp0"
call firebase login
echo.
echo Mevcut Firebase projelerin:
call firebase projects:list
echo.
echo Bitti. Claude'a "firebase giris yaptim" yazman yeterli; gerisini o yapar.
pause
