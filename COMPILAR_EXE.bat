@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo  Hinario Adventista Taquari - Compilador
echo ==========================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale Node.js LTS e tente novamente.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 goto erro
call npm run dist
if errorlevel 1 goto erro
if exist dist start "" "%CD%\dist"
echo Compilacao concluida.
pause
exit /b 0
:erro
echo Ocorreu um erro durante a compilacao.
pause
exit /b 1
