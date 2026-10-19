# Etapa 12 — preparo da liberacao (sem deploy)

## Novo gate de arquivos
O comando `php scripts/check-release-files.php` verifica somente a arvore de arquivos local:
- Arquivos essenciais de autenticacao, validacao, snapshots, API e CI.
- Presenca da tabela de snapshots no schema e da chamada de recuperacao no frontend.
- Ausencia de `.env` real no pacote de release e de alguns arquivos privados no diretorio publico.

O workflow de verificacao executa esse gate. Nao acessa banco, nao publica, nao modifica arquivos.

## Obrigatorio antes de producao
1. Obter CI verde na branch integrada. Se os runners ficarem em fila, nao interpretar como aprovado.
2. Executar testes reais PHP/MySQL em staging com base isolada, incluindo snapshots, concorrencia e restore.
3. Testar navegadores desktop e Android/iPhone, importacao, limpeza, offline, conflito 409, cadastro e login.
4. Verificar as migracoes existentes e o schema real do banco, sem alterar dados de producao.
5. Rotacionar credenciais que tenham sido expostas, inclusive historico do Git.
6. Criar backup verificavel de banco e arquivos e documentar restauracao e rollback.
7. Confirmar permissoes de arquivos, `.env` fora do docroot, APP_DEBUG=false, cookies seguros e TLS.
8. Revisar o diff integrado, obter aprovacao e so entao planejar publicacao.

## Limites
Esse gate e estrutural: nao detecta todos os segredos, nao verifica permissoes reais, nao garante testes funcionais, nem certifica seguranca. A aplicacao ainda nao esta liberada para deploy.
