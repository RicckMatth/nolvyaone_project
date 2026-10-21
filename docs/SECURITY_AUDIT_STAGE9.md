# Auditoria de seguranca — substituicao de workspace

## Corrigido nesta etapa
- O fluxo legado `baseImport` agora usa a mesma confirmacao explicita, backup JSON e snapshot remoto dos outros fluxos de importacao.
- A validacao automatica do GitHub verifica a existencia das protecoes do fluxo legado, da autorizacao no endpoint e do bloqueio transacional por versao.
- O comando de lint PHP nao falha simplesmente porque uma pasta opcional nao existe.

## Riscos e limites restantes
- O endpoint de snapshot protege o estado persistido, mas a captura e o salvamento subsequente sao requisicoes separadas. A verificacao de versao do salvamento continua indispensavel.
- O download JSON iniciado pelo navegador nao comprova que o arquivo foi salvo.
- O snapshot existe no banco, mas a restauracao controlada pelo usuario ainda nao foi implementada.
- Os testes estaticos verificam presenca de protecoes, nao substituem testes de integracao com MySQL nem testes E2E.
- Necessario revisar outros caminhos de substituicao, importacao, restauracao, limpeza e possiveis scripts administrativos.

## Casos para testar
1. Importacao antiga sem confirmacao deve falhar.
2. Usuario viewer nao pode criar snapshot.
3. CSRF ausente ou incorreto deve falhar.
4. Snapshot com versao antiga retorna conflito 409.
5. Erro de banco nao pode limpar dados locais.
6. Snapshot valido seguido de edicao em outra aba deve provocar conflito no salvamento.
7. CI deve validar PHP e JavaScript sem publicar producao.
