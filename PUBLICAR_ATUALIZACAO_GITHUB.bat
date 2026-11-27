@echo off
setlocal
cd /d "%~dp0"
title Publicar atualizacao - Hinario Adventista Taquari

echo ==================================================
echo  PUBLICAR ATUALIZACAO - HINARIO ADVENTISTA TAQUARI
echo ==================================================
echo.
echo Antes de continuar:
echo 1. Altere a versao em package.json (ex.: 0.1.8 para 0.1.9).
echo 2. Salve e feche o package.json.
echo 3. Configure a variavel GH_TOKEN com um token do GitHub
echo    que tenha permissao de escrita no repositorio.
echo.
echo Repositorio configurado: iasd-taquari/hinario-adventista-taquari
echo.

if "%GH_TOKEN%"=="" (
  echo ERRO: GH_TOKEN nao esta configurado nesta janela.
  echo Configure um token do GitHub com permissao para publicar Releases.
  echo Consulte PUBLICAR_ATUALIZACOES.md.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo ERRO: Node.js nao encontrado. Instale o Node.js LTS.
  pause
  exit /b 1
)

echo Instalando dependencias...
call npm install
if errorlevel 1 goto erro

echo.
echo Compilando e publicando instaladores e arquivos de atualizacao...
call npm run dist -- --publish always
if errorlevel 1 goto erro

echo.
echo Publicacao solicitada. Confira a Release no GitHub antes de considerar
echo a atualizacao disponivel para os usuarios.
pause
exit /b 0

:erro
echo.
echo Ocorreu um erro durante a publicacao.
echo Confira a mensagem acima, a versao e as permissoes do GH_TOKEN.
pause
exit /b 1
