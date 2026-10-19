# Etapa 8 — snapshot previo a importacao e limpeza

## Implementado
- Novo servico `WorkspaceSnapshotService::capture`, usando transacao e SELECT FOR UPDATE para conferir a versao persistida.
- Snapshot da versao atual em `workspace_server_snapshots`, sem duplicar registros que ja existem.
- Endpoint autenticado `POST /api/snapshot.php`, com CSRF, verificacao de permissao de escrita e retorno HTTP 409 para conflito.
- O frontend aguarda confirmacao do endpoint antes de importar ou limpar.
- Operacoes sao bloqueadas enquanto houver edicoes pendentes, salvamento em curso ou conflito de versao.
- Backup JSON no navegador e confirmacao explicita da etapa anterior continuam exigidos.

## Limitacoes
- Nao ha interface de restauracao nem API de rollback.
- Snapshot registra apenas estado persistido, nao edicoes locais nao salvas.
- A verificacao de versao no snapshot e o save posterior sao requisicoes separadas. Um conflito 409 no save posterior ainda pode ocorrer; nao existe garantia de atomicidade da operacao completa.
- O download JSON iniciado no navegador nao garante que o arquivo foi gravado.
- Nao ha politica de retencao, limites de espaco ou testes de integracao MySQL concluidos.
- Fluxos alternativos de importacao devem ser auditados para evitar contorno do endpoint.

## Testes pendentes
1. Executar lint PHP e sintaxe JavaScript no CI.
2. Testar owner/admin/member com snapshot 200, viewer com 403.
3. Testar CSRF invalido, metodo GET e versao incorreta (409).
4. Conferir idempotencia do snapshot por (workspace_id, state_version).
5. Simular edicoes nao salvas e rede offline: importacao/limpeza devem ser bloqueadas.
6. Confirmar que o estado original fica recuperavel no MySQL apos a substituicao.
7. Testar concorrencia de dois navegadores e conflito posterior ao snapshot.
8. Implementar restauracao segura como proxima etapa.
