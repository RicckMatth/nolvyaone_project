# Etapa 4 — endurecimento da autenticação

## Implementado
- Login: até 5 falhas por combinação de e-mail e IP, 12 por e-mail (IPs distintos) e 30 por IP (e-mails distintos), dentro de 15 minutos.
- Cadastro: até 5 requisições por IP em 60 minutos, registradas na tabela auth_attempts existente.
- Limites de tamanho nos campos de autenticação para evitar entradas excessivas.
- Consultas parametrizadas e armazenamento somente de hashes SHA-256 para e-mail/IP na tabela de tentativas.

## Limitações e próximos itens
- O limite por e-mail pode ser usado por terceiros para provocar bloqueio temporário de uma conta; monitorar e avaliar CAPTCHA/adaptação de risco.
- A aplicação usa REMOTE_ADDR, não cabeçalhos X-Forwarded-For não confiáveis. Em infraestrutura com proxy reverso, configurar endereços confiáveis antes de adaptar a identificação do cliente.
- O limite de cadastro é por requisição POST válida com CSRF, não por conta criada; isso evita tentativas automatizadas repetidas com dados inválidos.
- Não foram implementados recuperação de senha nem verificação de e-mail. Ambos dependem de SMTP ou provedor transacional confiável, credenciais exclusivas, tokens aleatórios com hash e expiração, consumo único, limitação por IP/conta, URLs fixas e resposta anti-enumeração.
- Não foi instalado CAPTCHA. O limite por IP é uma proteção inicial e pode afetar usuários que compartilham a mesma rede.
- O armazenamento de tentativas requer limpeza periódica em instalações de alto tráfego.
- Nenhuma alteração de banco ou publicação em produção foi realizada.

## Testes obrigatórios antes do merge
1. Cinco falhas na mesma conta/IP; a sexta tentativa deve ser bloqueada.
2. Doze falhas na mesma conta de diferentes IPs; a próxima deve ser bloqueada.
3. Trinta falhas no mesmo IP em contas diferentes; a próxima deve ser bloqueada.
4. Cinco POSTs de cadastro no mesmo IP em uma hora; o sexto deve ser bloqueado.
5. Confirmar login correto, cadastro válido, logout e sessão após autenticação.
6. Confirmar que usuários em redes compartilhadas não são bloqueados indevidamente.
7. Confirmar que o limite expira após a janela de tempo.
8. Testar formulários com dados muito longos e entradas inválidas.
