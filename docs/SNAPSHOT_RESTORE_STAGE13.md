# Etapa 13 — restauracao de snapshots

## Implementado
- Endpoint GET /api/snapshot-restore.php lista ate 20 snapshots do workspace atual, sem devolver o conteudo do snapshot.
- Endpoint POST exige usuario autenticado, papel com permissao de escrita, token CSRF, snapshotId numerico, versao atual e confirmacao RESTAURAR.
- Servico valida se o snapshot pertence ao workspace e valida o payload com WorkspaceValidator.
- Transacao MySQL bloqueia a linha atual, verifica a versao, guarda o estado anterior, atualiza o estado com nova versao e sincroniza projecoes.
- Interface em Configuracoes permite consultar pontos de recuperacao, escolher versao, baixar backup local, criar snapshot de seguranca e solicitar restauracao.
- Ao concluir, o navegador recarrega para ler o estado restaurado.

## Testes obrigatorios antes do deploy
1. Owner/admin/member: listar e restaurar. Viewer: acesso negado.
2. CSRF ausente, versao incorreta, snapshot de outro workspace e confirmacao incorreta: bloquear.
3. Snapshot invalido ou incompatibilidade de schema: rejeitar sem alterar dados.
4. Testar falha durante DomainProjectionRepository::sync e confirmar rollback da transacao.
5. Testar restauracao com registros relacionados e verificar integridade das projecoes.
6. Confirmar que o estado anterior fica preservado como snapshot.
7. Testar restauracao concorrente em duas abas e conflito 409.
8. Testar interface e teclado no Android, iPhone e desktop.

## Limitacoes
- A captura previa e a restauracao sao duas requisicoes; conflitos continuam possiveis entre elas, mas o POST de restauracao verifica a versao novamente.
- A listagem mostra ate 20 pontos, sem paginacao.
- Ainda nao ha politica automatica de retencao de snapshots.
- Sem testes MySQL ou navegador executados, a etapa permanece pendente de validacao.
- Nenhuma publicacao em producao.
