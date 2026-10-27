# Universo e Membro One — 27/10/2026

## Implementação

- Galáxia espiral em Canvas atrás do mapa SVG, com nebulosa e estrelas, três paletas e configuração de movimento. Textura calculada uma vez; renderização limitada a 30 fps, DPR máximo 1,5, menos estrelas em telas pequenas, pausa por visibilidade/interseção e respeito a movimento reduzido. O SVG continua responsável por foco, teclado, conexões e arraste.
- Transições de página com Web Animations (260 ms), cancelamento da transição anterior e respeito a movimento reduzido.
- Central Membro One acessível pelo menu, com dialog nativo e layout móvel.
- Níveis gratuitos por workspace: Explorer (0–2 marcos), Orbit (3–4), One Premium (5–6). Os marcos refletem o estado persistido atual, portanto arquivar/remover conteúdo pode reduzir o nível. Não é uma assinatura ou controle de cobrança. Dados de exemplo salvos também contam. Funções existentes não foram restringidas.
- Orbit: relatório de portfólio, progresso e bloqueios por projeto.
- One Premium: CSV protegido contra injeção de fórmulas e backup criptografado AES-256-GCM, PBKDF2-SHA256 com 600 mil iterações, salt/nonce aleatórios e formato versionado autenticado. Descriptografia permanece disponível em todos os níveis.
- Foco de 25 minutos na aba atual; não persistido entre recargas.
- Abertura do backup baixa JSON em claro para o fluxo existente de importação com confirmação. Senha não é enviada ao backend nem persistida.

## Integração e segurança

Nenhuma migração SQL ou alteração dos dados existentes. `Membership::describe` deriva o nível no servidor; parâmetros do cliente não concedem recursos. API exige autenticação e resolve o workspace pelo usuário autenticado antes de leitura. Rotas apenas GET, cache desabilitado, dados escapados no HTML e CSV sanitizado. Scripts locais compatíveis com a CSP existente.

Criptografia adicionada protege arquivos exportados, não o banco, snapshots ou transporte além do HTTPS existente. Não é criptografia ponta a ponta do workspace. Senha perdida não pode ser recuperada.

## Revisão da estrutura existente e próxima etapa

Revisados os fluxos de bootstrap, autenticação, sessão/CSRF, autorização de workspace, persistência versionada, projeção relacional, snapshots, planilhas, UI monolítica e publicação FTPS. Não constitui auditoria independente nem comprovação de superioridade a concorrentes.

Pontos prioritários para a etapa de segurança: política de chaves/rotação e migração recuperável antes de criptografar dados no banco; proteção de cópias e projeções também (não só payload); expiração de sessão e MFA; revisão da confiança em headers de proxy; ampliação dos testes de autorização entre workspaces e APIs; extração gradual do HTML/JS monolítico. Os headers/CSP atuais e a validação concorrente do workspace foram preservados.

## Verificação

Testes adicionados: limites e progressão de níveis, exclusão de arquivados, contagem de relatórios, neutralização de CSV, criptografia com roundtrip Unicode, senhas incorretas, alteração do ciphertext e versão/KDF inválidos; HTTP 401/403/405 e tentativa de nível forjado; navegador desktop/celular com relatório escapado, foco, paleta e ciclo de vida de Canvas.

A publicação continua condicionada ao workflow de verificações existente. Sem PHP/Chromium locais, os testes PHP/MySQL e navegador devem passar no GitHub Actions antes de publicar.
