# Landing page e Google OAuth — Nolvya One

## Comportamento
- **GET /** sem sessao autenticada: pagina publica de apresentacao em `resources/welcome.php`, estilizada por `public/assets/welcome.css`, exibindo beneficios e previa ilustrativa.
- **GET /** com sessao valida: workspace normal, preservando rotas existentes e hash navigation.
- **/login.php**: login exclusivamente com e-mail e senha; o acesso Google permanece desativado na interface.
- **/logout.php**: ao encerrar sessao, retorna para a pagina publica.
- A pagina publica oferece apenas o acesso tradicional por e-mail e senha.
- O botao, o aviso e qualquer chamada visual de login Google foram removidos da interface publica; a integracao permanece desativada por `GOOGLE_OAUTH_ENABLED=false`.

## Google OAuth — implementacao segura, opt-in
Backend disponivel em `/auth/google.php` e `/auth/google-callback.php`. Usa OpenID Connect authorization code com PKCE S256, state de uso unico, nonce de uso unico, timeout de 5 min, token exchange HTTPS, validacao local de assinatura JWT RSA SHA-256 contra chaves publicas JWKS Google e checagem estrita de `iss`, `aud`, `azp`, `exp`, `iat`, `nonce` e `email_verified`.

**Importante:** por seguranca, este fluxo **somente permite acesso a contas Nolvya ja existentes com o MESMO endereco Gmail/Googlemail verificado**. Nao cria contas automaticamente, nao vincula dominios de e-mail de terceiros e nao persiste tokens Google. Para logar com Google, antes e preciso ter uma conta Nolvya com o endereco Gmail correspondente. Google Workspace e contas nao-Gmail ainda exigem fluxo de vinculacao separado.

## Como habilitar no servidor (depois de validar a release em staging)
1. No Google Cloud Console, crie um cliente **OAuth 2.0 / Aplicativo da Web** e configure a tela de consentimento OAuth com escopos `openid email profile`. Se em modo de teste, autorize os usuarios de teste.
2. Adicione a URI de redirecionamento autorizada **exata**:
   `https://nolvyaone.com.br/auth/google-callback.php`
3. No **.env privado** da raiz (nunca em `public/` ou GitHub), configure:
   `GOOGLE_OAUTH_ENABLED=true`
   `GOOGLE_CLIENT_ID=(novo client ID valido .apps.googleusercontent.com)`
   `GOOGLE_CLIENT_SECRET=(novo segredo do cliente)`
   Confira `APP_URL=https://nolvyaone.com.br` sem barra final.
4. PHP precisa das extensoes `curl`, `openssl` e `mbstring`; HTTPS/certificados CA precisam estar ativos.
5. Teste login existente, Google com Gmail correspondente, cancelamento, conta Gmail inexistente, CSRF state invalido, retorno com codigo falso e logout. Nao habilite sem teste fim a fim com cliente real.
6. Credenciais expostas anteriormente devem ser revogadas/rotacionadas. Use novos segredos.

Para desabilitar o OAuth completamente, mantenha `GOOGLE_OAUTH_ENABLED=false` no `.env` privado. O login tradicional continua funcionando.

## Testes adicionados
- PHP offline: RSA/JWKS sintentico, JWT autentico vs forjado, assinatura invalida, emissor/audiencia/nonce, expiracao, e-mail nao verificado e dominio nao Gmail.
- HTTP com MySQL temporario: landing para visitante, login tradicional, Google desabilitado, workspace para sessao autenticada, autorizacao/CSRF ja existentes.
- CI verifica arquivos de release antes de gerar o ZIP unificado.

## Sem deploy automatico
O PR #7 apenas prepara a release. **Qualquer ZIP anterior a esta alteracao nao contem a landing page.** Baixe apenas o artefato do ultimo CI verde. Backups de arquivos e MySQL, homologacao, configuracao real e rollback permanecem obrigatorios.
