# Auditoria da migração Nolvya — 09/11/2026

Status: preparação; migração e publicação NÃO executadas.

## Referências fixadas
- Produção: RicckMatth/nolvyaone_project, master, d999dfd3fcfa6ec596c701543d249bf5baed8a7e.
- Next: RicckMatth/nolvyaonenext, main, 03623f024f71cfab54f0a1b561519de31ffac71c.
- Branch de retorno criada: rollback/pre-next-20261109.
- Branch de trabalho criada: migration/next-preserve-landing-galaxies.
- O usuário informou que ainda não existe backup nem ambiente de teste. Branch Git não substitui backup do banco, .env ou arquivos enviados por usuários.

## Incompatibilidades que impedem copiar o Next diretamente
| Área | Produção | Next | Consequência |
|---|---|---|---|
| Nome do usuário | users.name, public_id obrigatório | users.display_name | Login/cadastro incompatíveis |
| Controle de tentativas | email_hash, ip_hash, success | identity_digest, ip_digest | Queries incompatíveis |
| Configuração | DB_DATABASE, DB_USERNAME, DB_PASSWORD | DB_NAME, DB_USER, DB_PASS | .env atual não atende o Next |
| Sessão | nolvya_session / user_id / workspace_id | NOLVYANEXTSESSID / next_uid | Sessões e autorização diferentes |
| Dados | workspace_states por workspace e membros | user_states por usuário | Perda de acesso lógico aos dados existentes |
| Formato JSON | schemaVersion 3, entidades, tarefas, relações | schema 1, projects, pages, blocks | Conversão explícita necessária |
| Limites | até 8 MiB por padrão | 3 MB, 350 projetos, 2500 páginas | Dados válidos antigos podem ser recusados |

CREATE TABLE IF NOT EXISTS não adapta colunas de tabelas existentes. Não importar o schema do Next no banco atual como se fosse uma migração.

## Preservação visual e funcional
A landing depende de resources/welcome.php e assets públicos associados. Manter esses arquivos e suas dependências sem alterações, incluindo condições de cadastro.
Galáxias integra o template resources/NolvyaOne.server.html, os dados de domínio, rotas e assets one-universe/galaxias-vivas. Copiar apenas o canvas não preserva a página nem suas interações.
Não remover endpoints, classes ou tabelas antes de provar que landing, Galáxias, autenticação e dados preservados não dependem deles.

## Caminho de implementação
1. Backup consistente do banco, arquivos da hospedagem, configurações privadas e uploads; conferir a integridade e ensaiar a restauração em ambiente separado.
2. Manter autenticação, configuração e autorização por workspace da produção; adaptar o Next a esses contratos.
3. Definir conversão sem perda e tratamento dos módulos antigos sem equivalente no Next (tarefas, metas, contas, fluxos, planilhas etc.). Preservar o original e evitar substituição silenciosa por estado vazio.
4. Implementar em branch isolada, com teste de migração repetível sobre cópia protegida do banco, contagens e verificações de vínculos.
5. Validar login, logout, permissões, gravação, recarga, conflito entre abas, editor, referências, importação/exportação, landing e Galáxias em desktop e celular.
6. Publicar pela pipeline apenas o candidato validado; confirmar o commit no servidor e executar testes reais.
7. Remover código obsoleto somente após mapear dependências. Nenhuma exclusão de dados é necessária para substituir a interface.

## Deploy e rollback
A pipeline deploy-hostgator.yml consome um artefato aprovado, valida o SHA de master e a integridade, usa FTPS com validação TLS, verifica .env antes/depois e não executa SQL nem exclui arquivos remotos.
O upload troca arquivos individualmente: não é uma troca atômica da aplicação inteira e não cria backup remoto prévio. Interrupção pode deixar versões misturadas.
O último deploy registrado foi bem-sucedido: execução 42653617526, mesmo SHA da referência de produção.
A branch de rollback preserva o código. A pipeline atual rejeita artefato antigo cujo SHA não seja o master atual; recuperação deve criar e validar um novo commit que restaure a árvore conhecida. Reavaliar compatibilidade do banco antes do deploy de retorno.
Não usar reset forçado de master nem prometer que a branch restaura o banco.

## Verificações desta sessão
- Consulta dos dois repositórios e dos contratos PHP/MySQL.
- Teste Node tests/home_galaxy.test.cjs do Next: aprovado.
- Sintaxe de assets/app.js e assets/home-galaxy.js do Next: aprovada.
- HTTPS da página inicial: HTTP 200.
- Sem PHP instalado neste ambiente; testes PHP/MySQL e de migração ainda não executados.
- Nenhuma alteração de aplicação, SQL ou publicação executada.
