# Nolvya One — Premium reservado e prévia do aplicativo

## Regras lançadas
- Nível 1 Explorer: padrão; nível 2 Orbit: a partir de 3 conquistas; nível 3 One Premium: **somente convite do servidor**, não por pontuação.
- R$ 25/mês exibidos na landing e na central. Compras, cartão, checkout e cobrança **não existem e estão desabilitados**. O texto informa: "O Premium foi liberado apenas para alguns usuários do sistema, porém ainda não está disponível para compra".
- Servidor: variável opcional `PREMIUM_ALLOWED_USER_IDS` no `.env`, lista CSV de IDs internos de usuários. Default vazio. Não utilizar IDs públicos, e-mails ou configurações do navegador como concessão.
- O nível e todas as funcionalidades Premium são recalculados no servidor a cada requisição; exportação CSV, backups criptografados e One Insights são negados com HTTP 403 sem convite.
- One Insights: porcentagem concluída, tarefas pendentes, bloqueadas, até cinco projetos em risco e sugestão baseada em indicadores, sem serviço externo.
- Prévia visual pública em `/app-preview.html`: demonstrativo com dados fictícios, sem autenticação e sem persistência. Não representa app Android distribuível.
- Dados existentes, integrações, login, snapshots e banco não são migrados; o deploy atual não altera o `.env`. Para conceder acesso a algum usuário, é necessário atualizar a variável manualmente no servidor e validar primeiro em ambiente seguro.

## Futuro app
A base adequada é um PWA com manifesto, ícones, comportamento standalone, estratégia segura de cache **que não armazene documentos autenticados**, deep links e navegação específica para toque. Em seguida, considerar Capacitor + Android App Bundle, validação de login, política de privacidade, notificações, tratamento offline e qualidade da Play Store. Não incluir cobrança sem provedor com webhooks verificados, gestão de assinatura e regras da Play Billing aplicáveis.

## Próximos incrementos estratégicos
1. Orbit: dashboard de rotina, hábitos e desafios semanais, modelos de fluxos com checklist.
2. Premium: One Automations (gatilho/condição/ação), cenário com histórico auditável e limites.
3. Premium: painéis visuais configuráveis, relatórios semanais, exportação PDF e visões cruzadas projeto-planilha.
4. Premium: organização e busca inteligente de documentação, vínculos bidirecionais e versionamento.
5. Aplicativo: instalação PWA e depois empacotamento nativo para Android.
6. Segurança: assinatura persistida, gestão de permissões por plano, rate limits, MFA, criptografia de dados em repouso com rotação de chaves e backup restaurável.

Os marcos de conquistas continuam derivados do workspace compartilhado e não são prova de pagamento.
