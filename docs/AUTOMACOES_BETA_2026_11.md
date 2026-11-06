# Automações Beta — Gerador local de scripts

## Revisão simplificada (novembro de 2026)

A aba `#/automations` agora funciona **sem servidor de scripts, armazenamento, busca, catálogo ou moderação**. O usuário escreve um código JavaScript para um domínio autorizado, gera um arquivo `.user.js` no próprio navegador e o importa manualmente no Pacific Automate.

**Não é preciso executar nenhuma migração SQL nem configurar `AUTOMATIONS_ADMIN_EMAILS`.**

O botão **Usar no Chrome** abre a página oficial informada pelo proprietário da extensão:

https://chromewebstore.google.com/detail/pacific-automate/gmmfnnoghpfjnligdlfepkoaiplomhbo?authuser=2&hl=pt-BR

O link não tenta baixar arquivos do repositório privado. Na Chrome Web Store, a instalação depende do usuário e das permissões do Chrome.

## Como funciona

1. Na aba Automações Beta, informe título, endereço (padrão `@match`) e código JavaScript. A descrição é opcional.
2. Clique em **Gerar arquivo .user.js**. O arquivo é criado com `Blob` e `URL.createObjectURL`, exclusivamente no navegador. Também é possível **Copiar .user.js**.
3. Abra a extensão com **Usar no Chrome**, instale-a (se necessário) e importe o arquivo gerado.
4. Revise o código, conceda permissão apenas ao site autorizado e habilite o script manualmente na extensão.

A criação e geração do arquivo não fazem chamadas de rede e não utilizam localStorage, sessionStorage ou IndexedDB; quando o usuário sai da página, os campos são descartados. O arquivo baixado fica apenas no dispositivo que o usuário escolheu. O script **não é executado** no Nolvya.

A antiga API `/api/automations.php` passou a retornar **HTTP 410 Gone** para métodos GET e POST, sem incluir bootstrap e sem conectar ao banco. Isso desativa a publicação ou armazenamento legado inclusive se as tabelas antigas já tiverem sido criadas. As tabelas legadas não são apagadas automaticamente para não destruir dados.

## Verificação

- `node tests/automations_contract.test.cjs`
- `node --check public/assets/automations.js`
- Testes PHP, MySQL e de interface existentes na CI de pré-produção.

## Limitações

Scripts instalados na extensão podem ler ou alterar conteúdo das páginas autorizadas. A página Nolvya apenas gera texto e não executa, valida a segurança ou instala scripts automaticamente. Ao usar o link da Web Store em celular, o próprio Chrome pode limitar a instalação da extensão.
