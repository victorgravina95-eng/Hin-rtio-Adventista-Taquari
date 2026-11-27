# Hinário Adventista Taquari — Aplicativo Windows (.EXE)

Projeto convertido para **aplicativo nativo Windows utilizando Electron**, mantendo **100% da interface, funcionalidades, atalhos, miniatura ao vivo, projeção em segundo monitor e persistência de biblioteca** do projeto original.

---

## O que foi mantido e aprimorado no aplicativo Windows

1. **Interface e funções 100% preservadas:** Pesquisa por número exato ou nome, edição manual de título/número (`⋯`), atualização da lista com numeração oficial da CPB, miniatura ao vivo, controle de slides, sincronização e atalhos (`Enter`, `ESC`, `← / →`).
2. **Independência total do Google Chrome:** Roda em janela própria do Windows através de um único `.exe` ou atalho na Área de Trabalho e Menu Iniciar.
3. **Abertura nativa no Louvor JA:** Ao clicar em um hino (ou apertar `Enter`), o Electron aciona diretamente o Windows Shell (`shell.openPath`) para abrir o arquivo `.slja` no programa associado (**Louvor JA**), iniciando o Louvor JA automaticamente mesmo que esteja fechado. Caso a extensão ainda não esteja associada no registro do Windows, o aplicativo também procura o executável do Louvor JA nas pastas padrão de instalação e o inicia diretamente.
4. **Persistência completa:** A lista de hinos, edições manuais e caminhos reais dos arquivos permanecem salvos automaticamente entre sessões.

---

## Estrutura do Projeto

```text
hinario-electron/
├── main.js               # Processo principal Windows (janela, integração Louvor JA, diálogo nativo)
├── preload.js            # Ponte segura (contextBridge) entre interface e sistema Windows
├── package.json          # Configuração do Electron e do gerador de instalador/portátil (electron-builder)
├── COMPILAR_EXE.bat      # Script automático de 1 clique para gerar os arquivos .EXE no Windows
├── LEIA-ME.md            # Este guia de compilação e instalação
├── assets/
│   └── icon.ico          # Ícone oficial do executável e atalhos do Windows
└── renderer/
    └── index.html        # Interface e lógica originais intactas com gancho nativo Electron
```

---

## Como gerar o Instalador (.EXE) e o Executável de Distribuição

> **Nota:** A compilação final do binário `.exe` do Windows precisa ser executada em um computador Windows com **Node.js (versão 18 ou superior)** instalado.

### Passo 1 — Instalar o Node.js (apenas no PC que vai compilar)
1. Baixe e instale o **Node.js LTS** em: `https://nodejs.org/`
2. Durante a instalação, mantenha todas as opções padrão marcadas.

### Passo 2 — Gerar os executáveis (1 clique)
1. Extraia este arquivo `.zip` em uma pasta do seu computador (ex.: `C:\Hinario-Projeto\`).
2. Dê um duplo clique no arquivo **`COMPILAR_EXE.bat`**.
3. Aguarde a instalação automática do Electron e a geração dos executáveis.

*(Opcional via linha de comando dentro da pasta `hinario-electron`: execute `npm install` e depois `npm run dist`.)*

### Passo 3 — Arquivos gerados para distribuição
Ao finalizar, a pasta **`dist\`** será aberta automaticamente contendo dois arquivos prontos para usar e distribuir em outros computadores Windows:

1. **`Hinário Adventista Taquari-1.0.0-x64.exe` (Instalador Windows completo):**
   - Cria atalho na **Área de Trabalho** e no **Menu Iniciar**.
   - Permite escolher a pasta de instalação.
   - Não exige Node.js, Chrome nem qualquer programa auxiliar nos computadores onde for instalado.
2. **`Hinario_Adventista_Taquari_Portatil.exe` (Executável Único Portátil):**
   - Pode ser colocado em um pendrive ou pasta da igreja e executado diretamente com duplo clique, sem precisar instalar.

---

## Configuração nos computadores Windows de uso

1. **Instale o aplicativo** usando o instalador gerado na pasta `dist\` (ou copie o executável portátil).
2. **Associação do Louvor JA:** Certifique-se de que o **Louvor JA** esteja instalado no computador e associado aos arquivos `.slja` (basta ter aberto um arquivo `.slja` uma vez no Windows ou usar a opção *"Abrir com > Sempre usar este aplicativo"*).
3. **Primeiro uso:** Abra o **Hinário Adventista Taquari** pelo atalho na Área de Trabalho, clique no ícone de pasta no canto superior direito e selecione a pasta onde estão seus hinos. A lista ficará salva automaticamente.


## Atualização alpha 0.0.6 / pacote 1.0.1

- Pesquisa tolerante a acentos, pontuação, hífens, maiúsculas/minúsculas e ordem das palavras.
- Configurações de monitor movidas para a engrenagem; a lista de telas usa a API nativa do Electron no Windows.
- Cabeçalho reorganizado, com símbolo e nome do aplicativo maiores.
- Ao abrir um arquivo `.slja`, o Hinário também carrega os slides localmente e inicia sua própria janela de projeção, além de enviar o arquivo ao Louvor JA.
- Mensagens de erro de reprodução do áudio local agora mostram o código e o detalhe informado pelo navegador.

**Limitação de integração:** o Louvor JA é um programa externo e o projeto recebido não contém API, protocolo ou código-fonte dele. Portanto, o Hinário não consegue ler o estado de reprodução/tempo do áudio que está tocando dentro do Louvor JA, nem corrigir um código 5 gerado internamente por esse programa. A projeção automática desta versão é acionada quando o hino é aberto pelo Hinário; a sincronização fina das letras com o áudio externo ainda depende de uma interface de integração fornecida pelo Louvor JA. O áudio interno do Hinário não é iniciado automaticamente quando o arquivo já foi enviado ao Louvor JA, evitando reprodução duplicada.


## Atualização 1.1.0 — Melhorias Implementadas

1. **Pesquisa e reconhecimento inteligente:**
   - Reconhece hinos mesmo quando o nome do arquivo não é idêntico ao título oficial, preservando intactos os nomes originais dos arquivos no computador.
   - Permite múltiplos hinos com o mesmo número e nomes diferentes.
   - Mantém **587A** e **587B** separados e pesquisáveis individualmente (`587A`, `587B`) ou em conjunto ao pesquisar `587`.
   - Ignora acentuação, pontuação e caracteres especiais, tolerando pequenas diferenças nas palavras.
2. **Interface e histórico:**
   - O aplicativo inicia sempre maximizado.
   - Menu da engrenagem padronizado em formato de lista.
   - Histórico limitado aos **7 hinos** reproduzidos mais recentemente.
3. **Atualização automática via GitHub Releases (`electron-updater`):**
   - Verifica novas versões automaticamente ao abrir o aplicativo e a cada 30 minutos enquanto estiver aberto, além de botão manual na engrenagem.
   - Preserva integralmente as configurações locais e as pastas de músicas de cada computador durante a atualização.
   - Para ativar no seu repositório GitHub, ajuste `"owner"` e `"repo"` em `package.json` (`build.publish`) e publique os instaladores gerados (`dist\*.exe` e `latest.yml`) nas Releases do GitHub.


## Atualização alpha 0.1.1 — Bibliotecas separadas

- Três abas independentes: Hinário Adventista 2022, Hinário antigo e Todos.
- Pastas e hinos individuais são adicionados à biblioteca selecionada; na aba Todos, o aplicativo pergunta qual biblioteca deve receber os arquivos.
- A pesquisa respeita a aba ativa; Todos pesquisa as duas bibliotecas.
- A detecção automática pela lista oficial CPB permanece exclusiva do Hinário Adventista 2022. O Hinário antigo aceita numeração explícita no nome do arquivo e ficará preparado para receber sua lista própria.
- Cada hino mostra discretamente a biblioteca à qual pertence. As bibliotecas e suas categorias são salvas localmente no computador.


## Publicar novas atualizacoes online

O projeto ja possui integracao com GitHub Releases por meio do `electron-updater`. Para publicar uma nova versao, incremente o campo `version` em `package.json`, configure `GH_TOKEN` no Windows e execute `PUBLICAR_ATUALIZACAO_GITHUB.bat`. O passo a passo, incluindo os cuidados com o token e a limitacao do executavel portatil, esta em `PUBLICAR_ATUALIZACOES.md`.


A verificacao de atualizacoes apenas avisa quando uma versao nova esta disponivel. O usuario escolhe Sim ou Nao antes do download; depois do download, tambem precisa escolher instalar e reiniciar. Nao ha download nem instalacao silenciosa.
