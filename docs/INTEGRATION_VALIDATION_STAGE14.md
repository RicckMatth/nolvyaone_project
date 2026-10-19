# Etapa 14 — validacao integrada e regressao

## Novos testes automatizados
- `tests/timeline_large_workspace.test.cjs`: extrai a funcao de linha do tempo do HTML real e executa com 120.000 entidades, incluindo datas invalidas, em contexto isolado Node.js.
- Workflow `preproduction-checks.yml` executa o teste de linha do tempo e verifica os controles estruturais da API de restauracao e da transacao.
- Verificacoes estaticas de codigo sao gates preventivos, nao garantias de comportamento ou seguranca.

## Estado de execucao
Os runners GitHub Actions consultados permaneceram na fila. Nenhum resultado verde foi confirmado. A integracao MySQL e testes de navegador continuam pendentes.

## Matriz de validacao manual em staging
1. Login e cadastro: usuarios autorizados, negacao de acesso e bloqueio por tentativas.
2. Edicao e autosave: 200, 409, 422, falha de rede, reconexao e duas abas.
3. Importacao: fluxos novo e legado, backup local, confirmacao, versao divergente.
4. Limpeza: confirmar, cancelar, falha de snapshot, salvar e recarregar.
5. Restauracao: listar, permissao viewer, snapshot de outro workspace, confirmar, rollback e sincronizacao de entidades.
6. Grafo: arrastar, zoom, pinch, foco e arestas com centenas/milhares de relacionamentos.
7. Mobile: Android Chrome e iPhone Safari, viewport, teclado, modais e navegacao.
8. Seguranca: payload SVG/HTML, CSRF, controle de acesso, segredos e headers.
9. Operacao: backup/rollback, integridade de schema, performance e log de erros.

## Bloqueios para producao
- CI precisa executar e passar.
- Testes reais de banco e browser precisam ser realizados em staging isolado.
- Credenciais expostas precisam ser rotacionadas.
- Backup e procedimento de rollback devem ser verificados.
- Nenhuma alteracao foi publicada na HostGator nesta etapa.
