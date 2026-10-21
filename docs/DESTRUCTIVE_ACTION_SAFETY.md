# Protecao contra perda de dados em operacoes destrutivas

## Mudanca implementada
- Importar e limpar workspace exigem texto exato CONFIRMAR e confirmacao por checkbox.
- Antes de aplicar a operacao, o sistema serializa o estado atual e inicia download de backup JSON nomeado com data e motivo.
- Se a serializacao ou preparacao do arquivo falhar, a operacao e cancelada.
- Os fluxos existentes de salvamento assincrono foram mantidos.

## Limitacoes importantes
- Iniciar o download **nao comprova** que o arquivo foi salvo em disco. O usuario deve verificar seu backup.
- O backup e do estado em memoria do navegador, que pode incluir edicoes ainda nao confirmadas no servidor.
- Ainda nao existe endpoint de snapshot transacional previo a importacao/limpeza nem restauracao automatica do servidor.
- A operacao continua sujeita a falhas de rede, conflitos 409 e problemas de sincronizacao; testar em conjunto com PR #2.
- O fluxo legado `baseImport` e outros caminhos de substituicao precisam de auditoria separada para garantir que nao contornem a confirmacao.

## Testes antes de producao
1. Abrir reset e clicar sem preencher confirmacao: nenhuma mudanca.
2. Preencher CONFIRMAR sem marcar checkbox: nenhuma mudanca.
3. Marcar checkbox e confirmar: backup JSON deve ser oferecido e so depois iniciar limpeza.
4. Repetir testes com importacao de JSON valido.
5. Importar arquivo malformado: nenhuma alteracao.
6. Simular falha de serializacao do backup: operacao bloqueada.
7. Simular offline e conflito 409: confirmar que os dados remotos nao sao substituidos silenciosamente.
8. Abrir o backup baixado e comparar colecoes/entidades com o workspace original.
