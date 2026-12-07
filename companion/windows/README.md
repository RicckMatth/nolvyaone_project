# Nolvya Deck Companion beta · Windows

Versão de teste para Windows 10/11 x64 e ARM64. Não pede administrador nem
abre portas. Clique em **Instalar e iniciar com o Windows** e confirme.
Isso copia o Companion para seu perfil, cria um atalho no menu Iniciar
e configura o início automático na bandeja. O vínculo e os atalhos locais
são mantidos. **Desativar início** remove o início automático sem
desinstalar. Fechar a janela mantém o ícone ao lado do relógio; para
encerrar de verdade, use **Sair do Companion** no menu desse ícone.

## Atalhos do PC

1. Com o PC vinculado, abra **Meus atalhos** na barra lateral do Companion.
2. Selecione um programa registrado no Windows ou use **Procurar…** para
   escolher um executável já instalado em disco local. Também há ações de
   mídia e links HTTPS (habilite a categoria antes de executar).
3. Dê um nome, opcionalmente cole um link HTTPS de imagem e salve. Sem habilitar o compartilhamento, a lista
   de programas não é enviada ao site. Apenas o nome, o tipo, o ícone
   escolhido e o identificador dos atalhos salvos entram no catálogo.
4. No site, abra **Ferramentas → Stream Deck → Atalhos do PC → Ver atalhos
   do PC → Adicionar ao Deck**. Salve o botão na página desejada. Ele sempre
   aponta para o PC que publicou aquele atalho. Você também pode mudar o
   ícone de qualquer botão já no editor do site.

## Apps do Windows disponíveis no site

No Companion, selecione **Compartilhar apps do Windows**. É uma permissão
local, desativada por padrão. O app combina programas registrados, atalhos
do menu Iniciar e apps instalados da Microsoft Store reconhecidos pelo
Windows. Não varre todos os discos. Programas portáteis ou instalações sem
registro podem ser acrescentados pelo botão **Procurar…** no editor local.
Terminais, instaladores, scripts e atalhos que exigem argumentos livres
não entram no catálogo.

Na sua conta, acesse **Ferramentas → Stream Deck → Apps do Windows** para
buscar pelo nome e adicionar um botão. O servidor recebe apenas o nome e
um identificador específico do PC, sem caminhos ou argumentos. Para
retirar a permissão, clique novamente no botão no Companion. Ele bloqueia
execuções na hora e limpa o catálogo da conta quando voltar a conectar.
O painel também pode remover o vínculo do PC.

Para editar um ícone, entre no editor do Deck, abra o botão e informe o
**Link do ícone (HTTPS)**. O desenho padrão permanece se o link falhar. O
navegador carrega a imagem diretamente e não envia o endereço do Nolvya
como referência.

## Primeiro teste

**Pré-requisitos:** endpoint e painel deste PR publicados, migração
`database/migrations/20261207_pulse_deck_companion.sql` e `database/migrations/20261207_pulse_deck_native_shortcuts.sql` aplicadas para a versão 0.4, Discord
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


## Botão de download no site

O Deck mostra os links de download quando há um manifesto válido em
`/downloads/nolvya-deck/releases.json`. Para prepará-lo após assinar as
duas arquiteturas com o certificado confiável da Nolvya, rode
`scripts/prepare-deck-download.ps1` no PowerShell 7, informando
`-Version`, `-X64`, `-Arm64` e `-PublisherThumbprint`. O script verifica
as assinaturas Authenticode, o publicador e as arquiteturas antes de
preparar os arquivos públicos. Nenhum pacote beta sem assinatura deve
ser colocado nessa pasta. Não altere as proteções do Windows para instalar
um beta que o sistema bloquear.

## Convite de beta 0.5

O teste privado usa o link de convite em `/deck-beta.php`. A página entrega
o `.exe` direto (x64 ou ARM64), sem ZIP. O código expira e não habilita o
botão de distribuição pública. Em máquinas de trabalho, confirme a
permissão da empresa. Se a política do Windows bloquear o beta sem
assinatura, não altere as proteções; use uma versão aprovada pela TI.

O fluxo de publicação compila apenas as duas arquiteturas do Companion
com o Go fixado, verifica o mesmo pacote nas duas etapas e mantém os
binários em `app/deck-beta/`, fora da raiz pública. Use a instrução da
seção de downloads assinados para a distribuição normal.
