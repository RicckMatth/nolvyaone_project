# Nolvya One — níveis, preço e experiência de aplicativo (27/10/2026)

## Decisões de produto
- Nível 1: Explorer, gratuito e imediato.
- Nível 2: Orbit, gratuito a partir de 3 dos 6 marcos de produtividade salvos. Os marcos podem diminuir se o usuário remover ou arquivar elementos.
- Nível 3: One Premium, preço de referência **R$ 25/mês**. **Não existe checkout, cobrança, compra ou assinatura em operação.**
- Apenas contas inscritas pelo operador em `PREMIUM_EARLY_ACCESS_PUBLIC_IDS` recebem o nível 3 (independentemente das conquistas). A concessão é checada em cada requisição do servidor. Não existe botão de autoelevação ou parâmetro do frontend que conceda Premium.
- Recursos já existentes fora dos novos endpoints não foram removidos, bloqueados nem escondidos; essa primeira separação de plano aplica-se apenas aos recursos One recém-criados.

## Como conceder acesso antecipado
1. No MySQL, consultar o campo `users.public_id` da conta autorizada (valor aleatório de 32 caracteres hexadecimais); **não utilizar user_id, senha nem e-mail**.
2. Alterar somente o arquivo `.env` privado do servidor, fora da pasta pública:
   `PREMIUM_EARLY_ACCESS_PUBLIC_IDS=public_id_1,public_id_2`
   (substituir os placeholders por IDs válidos de 32 caracteres).
3. Não versionar a lista em GitHub. Nunca editar `.env.example` com identificadores reais.
4. Refazer login ou atualizar a central One; o status consulta o servidor. Remover um ID da lista revoga o acesso no próximo request.

## Benefícios implementados
- Explorer: recursos existentes, galáxias, sessão de foco.
- Orbit: relatório por projeto com tarefas concluídas, porcentagem e bloqueios.
- One Premium (acesso antecipado): CSV seguro contra fórmulas, backup criptografado AES-256-GCM com senha escolhida no navegador, leitura de insights sobre conclusão e projetos com bloqueios.
- O preço e indisponibilidade da compra aparecem na landing e na Central One.

## Prévia de aplicativo
- Botão `◈ App` após login abre um protótipo funcional com linguagem visual nativa, contadores de atividades e atalhos para rotas válidas do produto.
- `/manifest.webmanifest`, ícones PNG 192/512, `/service-worker.js` e `/?app=preview` estabelecem uma PWA inicial instalável pelo navegador quando o dispositivo satisfaz os requisitos.
- A PWA **não é um APK/AAB**, não está na Play Store, não tem envio push e **não possui suporte offline aos dados**. Todo workspace/API permanece network-only, sem cópias sensíveis em cache.
- A prévia lê dados do último carregamento e consulta o nível atualizado ao abrir; alterações de projeto exigem recarregar a tela para renovar as contagens.

## Auditoria técnica e limitações
- Backend PHP/MySQL, snapshot/versionamento, fluxo OAuth, CSP e publicação FTPS foram preservados.
- O frontend monolítico e a duplicação `resources/NolvyaOne.server.html` / `source.html` continuam dívida técnica estrutural.
- O Premium não implementa cobrança, histórico financeiro, nota fiscal, trial, upgrade pago nem faturamento recorrente. Futuramente exigir webhooks idempotentes, cobrança pelo provedor, política de reembolso, autoatendimento e política de revogação.
- Não confundir os arquivos de backup criptografados com criptografia de todas as linhas do banco. Não afirmar conformidade LGPD sem auditoria.
- Os ícones são entregues como imagens estáticas no repositório; verificar funcionamento em diferentes dispositivos antes de distribuir fora da web.

## Propostas a decidir (não implementadas)
1. Visão 'Hoje' inteligente que conecta tarefas, compromissos e objetivos em um só lugar.
2. Captura rápida de texto e voz no celular, convertendo entradas em tarefas/ideias.
3. Templates de workspace e projetos, inclusive gerador automático de marcos.
4. Busca universal com documentos, tarefas e relacionamento semânticos.
5. Planejamento semanal com métricas de carga de trabalho e progresso pessoal.
6. Automações 'quando acontecer X, faça Y' com rastreabilidade.
7. IA de apoio somente com permissão do usuário, limites de uso e proteção de dados.
8. Bases relacionais de conhecimento, linkagem reversa, grafo entre páginas.
9. Colaboração em tempo real com controle de conflitos e permissões granulares.
10. Editor móvel de documentos e planilhas, upload privado com cotas e antivírus.
11. Notificações push opt-in e sincronização offline por filas de operações.
12. Aplicativo Android oficial via Trusted Web Activity ou Capacitor, após estabilizar a PWA.
