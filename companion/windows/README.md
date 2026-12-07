# Nolvya Deck Companion · Windows

Primeira versão portátil de teste para Windows 10/11 x64 e ARM64. Não é um
serviço, não pede administrador e não abre portas. A janela do Companion deve
ficar aberta (pode ser minimizada). A inicialização com o usuário do Windows
é opcional e só é ativada pelo próprio usuário em **Iniciar com o Windows**. Para essa opção,
deixe o .exe em uma pasta permanente e use **Não iniciar com o Windows** antes de movê-lo.

## Primeiro teste

**Pré-requisitos:** endpoint e painel deste PR publicados, migração
`database/migrations/20261207_pulse_deck_companion.sql` aplicada, Discord
instalado pelo instalador padrão e Windows com as proteções habilitadas.
Os binários de beta são **sem assinatura Authenticode**. Se o Windows não
autorizar a execução, não desative nenhuma proteção; use uma versão assinada.

1. Abra o Companion no PC. A janela verifica se a API e o banco estão
   disponíveis antes de mostrar o QR.
2. Escaneie o QR. Confira a referência no celular, entre no Nolvya se
   solicitado e toque em **Vincular meu PC**. O Windows detecta a aprovação
   automaticamente. Você também pode gerar um código manual no Deck e
   colar no campo de pareamento do Companion.
3. No Deck, selecione o PC marcado como online. Edite ou crie um botão,
   escolha **Abrir programa no PC → Discord**, salve e toque no botão.
   O painel só acusa aceitação depois da resposta do Companion. Confira
   se a janela do Discord realmente abriu. Bloco de Notas e Calculadora
   são alternativas para testar sem Discord.
4. Feche e reabra o Companion: o mesmo PC deve voltar a ficar online,
   sem segundo QR. Se ativar **Iniciar com o Windows**, repita após fazer login no Windows.
5. Use **Pausar conexão** ou feche a janela para sair. No painel, use
   **Desvincular PC** para revogar acesso e descartar comandos pendentes.

Abrir sites HTTPS e enviar atalhos limitados são opcionais e começam
desligados no PC (**Sites HTTPS** e **Atalhos**). Não há scripts de shell,
parâmetros de execução livres, leitura do clipboard ou injeção de texto.

## Segurança e transporte

- O PC consulta por HTTPS o domínio fixo `nolvyaone.com.br`. Não segue
  redirecionamentos. A conta aprova o pareamento e só pode operar os PCs
  vinculados a ela.
- O QR contém apenas a impressão do segredo, a referência do PC e a validade.
  O segredo aleatório de 256 bits não sai do cliente exceto no cabeçalho
  autenticado via HTTPS. O banco armazena somente o hash. No Windows, o
  segredo é guardado com DPAPI no perfil do usuário. O código manual é
  aleatório, de uso único e dura 5 minutos.
- O servidor reserva um comando fresco uma única vez. Se a resposta se
  perder, não repete o comando. Prazo de até 12 segundos; não dispara um
  comando vencido quando a internet volta. Abertura confirmada pela API
  do Windows significa que o pedido foi aceito, não que uma janela tenha
  sido inspecionada.

## Compilar e publicar

Dentro desta pasta, com Go 1.25.11:

```powershell
go mod verify
go test ./...
go vet ./...
go build -trimpath -ldflags="-H=windowsgui -s -w" -o Nolvya-Deck-Companion.exe .
```

No servidor, aplique a migração antes de promover o painel. A HostGator
recebe apenas PHP, SQL e os arquivos web por meio do fluxo normal.
O build do Companion é separado e não compila os motores do Docs nem
de outras ferramentas. Antes de disponibilizar um link público para o
executável, valide o teste acima em Windows real e assine a distribuição.
