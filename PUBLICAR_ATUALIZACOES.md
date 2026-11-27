# Publicar atualizacoes - Hinario Adventista Taquari

## O que ja existe no projeto

O aplicativo ja utiliza `electron-updater` e esta configurado para consultar o GitHub Releases:
- ao abrir o aplicativo;
- a cada 30 minutos enquanto estiver aberto;
- quando o usuario solicita a verificacao no menu de configuracoes.

Quando uma versao nova e encontrada, a interface permite baixar e instalar a atualizacao. O Electron reinicia o aplicativo para concluir a instalacao.

Repositorio configurado em `package.json`:
`iasd-taquari/hinario-adventista-taquari`

## Como publicar uma nova versao

1. Abra `package.json`.
2. Altere o campo `version` para um numero maior que o da versao publicada. Exemplo: `0.1.8` para `0.1.9`.
3. Salve o arquivo.
4. No computador de desenvolvimento, configure a variavel de ambiente `GH_TOKEN` com um token do GitHub que tenha permissao de escrita no repositorio.
5. Execute `PUBLICAR_ATUALIZACAO_GITHUB.bat`.
6. Aguarde a compilacao e o envio dos arquivos.
7. Acesse a pagina Releases do repositorio e confira se a nova Release foi criada e se os arquivos de atualizacao foram enviados.

O comando usado pelo script e `npm run dist -- --publish always`. O `electron-builder` gera os instaladores e os metadados usados pelo atualizador e publica os artefatos no GitHub.

## Como configurar o GH_TOKEN

Crie um token no GitHub com acesso de escrita ao repositorio `iasd-taquari/hinario-adventista-taquari`. Para um token fine-grained, conceda acesso somente a esse repositorio e permissao de escrita em Contents (e Releases, quando apresentada separadamente).

No Windows, abra o Prompt de Comando e execute:

`set GH_TOKEN=SEU_TOKEN`

Depois, na mesma janela, execute `PUBLICAR_ATUALIZACAO_GITHUB.bat`.

Para nao deixar o token salvo no projeto:
- nao coloque o token dentro do `package.json`, de arquivos `.bat` ou do codigo-fonte;
- nao envie o token junto com o ZIP;
- se o token for exposto, revogue-o no GitHub e crie outro.

## Importante: formato de instalacao

A atualizacao automatica do `electron-updater` para Windows requer a distribuicao NSIS instalada. Os usuarios devem instalar o aplicativo pelo instalador `Hinário Adventista Taquari-<versao>-x64.exe`.

O executavel portatil (`Hinario_Adventista_Taquari_Portatil.exe`) nao deve ser usado como canal de atualizacao automatica. Para esses usuarios, distribua manualmente a nova versao ou migre-os para a instalacao NSIS.

## Cuidados ao publicar

- Nunca reutilize uma versao ja publicada. Sempre incremente `version` em `package.json`.
- Teste primeiro em um computador com a versao anterior instalada.
- Confirme na Release que os arquivos `latest.yml`, o instalador `.exe` e o arquivo `.blockmap` (quando gerado) foram enviados.
- Nao apague as Releases anteriores sem avaliar o impacto.
- As configuracoes e bibliotecas locais devem permanecer fora da pasta de instalacao do aplicativo. O atualizador substitui os arquivos do programa, nao deve apagar os dados do usuario.
- O computador do usuario precisa ter acesso a internet para consultar e baixar atualizacoes.

## Fluxo do usuario

1. O aplicativo instalado verifica se existe uma nova versao.
2. Se houver, exibe a disponibilidade no menu de atualizacoes.
3. O usuario clica para baixar.
4. Quando o download termina, aparece a opcao para instalar e reiniciar.
5. O aplicativo reinicia ja na nova versao.

A publicacao nao atualiza os computadores instantaneamente: eles recebem a notificacao na proxima verificacao, enquanto estiverem conectados a internet.
