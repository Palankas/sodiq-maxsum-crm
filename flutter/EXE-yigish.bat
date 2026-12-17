@echo off
setlocal
cd /d "%~dp0"
where flutter >nul 2>nul
if errorlevel 1 (
 echo Flutter SDK topilmadi. README.md ni oching.
 goto failed
)
call flutter pub get
if errorlevel 1 goto failed
call flutter test --no-pub
if errorlevel 1 goto failed
call dart tool\check.dart
if errorlevel 1 goto failed
call flutter build windows --release --no-pub
if errorlevel 1 goto failed
set "DEST=%CD%\build\windows\x64\runner\Release"
for %%F in (sm_v40.exe flutter_windows.dll data\app.so runtime\node.exe runtime\crm\dist\server\index.js Serverni-ishga-tushirish.bat) do (
 if not exist "%DEST%\%%F" (
 echo Fayl topilmadi - %%F
 goto failed
 )
)
echo Tayyor. Release papkasini barcha fayllari bilan saqlang.
explorer "%DEST%"
pause
exit /b 0
:failed
echo Yigish tugamadi. Yuqoridagi xabarni tekshiring.
pause
exit /b 1
