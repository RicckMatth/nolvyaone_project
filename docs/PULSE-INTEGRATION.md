# Nolvya Pulse — integração HostGator

A nova interface é aditiva. Nenhum diretório public/tools, motor WASM, login, tabela de dados antiga ou API original é substituído.

1. Fazer backup de arquivos e banco.
2. Publicar os arquivos da release pelo fluxo de CI existente.
3. No phpMyAdmin do banco atual, executar database/migrations/20261205_pulse.sql. São cinco tabelas novas.
4. Autenticar normalmente e abrir /pulse.php. Testar os módulos, persistência, convites, biblioteca, ferramentas e logoff.
5. Após homologar, adicionar NOLVYA_PULSE_ENABLED=1 ao .env existente, sem substituir suas demais entradas. O index mantém a interface antiga se as tabelas não estiverem disponíveis. Remover a configuração ou definir 0 reverte a raiz.
6. /legacy.php mantém o acesso ao workspace anterior e aos documentos e equipes legados. Os dados dos dois modelos não sincronizam automaticamente.

Na aba Ferramentas, os 11 aplicativos abrem os mesmos caminhos /tools/{slug}/index.html. A Biblioteca de arquivos do Pulse é separada da biblioteca individual original dos editores. A seção Arquivos dos editores permite consultar e baixar arquivos originais e o backup ZIP. A política de retenção semanal original continua ativa; consultar ou baixar após o vencimento pode iniciar um novo ciclo. Exporte os arquivos antes do fim do ciclo.

Para copiar os registros pessoais antigos, use Configurações > Dados e backup > Copiar registros da versão anterior. Isso cria uma cópia independente, sem mudar user_states. Documentos e equipes antigos continuam disponíveis em /legacy.php. Os convites são códigos privados entregues manualmente ao destinatário. Não há edição simultânea em tempo real.

A migração não é executada pelo deploy FTPS. Não aplique DDL destrutivo ou substitua .env. Os testes MySQL usam exclusivamente banco descartável nolvya_test. Homologação autenticada na HostGator é necessária antes da ativação.
