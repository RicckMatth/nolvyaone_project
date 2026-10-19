# Ajuste adicional — exportacao de calendario ICS

O exportador de contas foi endurecido:
- Escapa barra invertida, virgula, ponto e virgula e quebras de linha em campos de texto ICS.
- Restringe UID a caracteres seguros e limita seu tamanho.
- Valida datas ISO YYYY-MM-DD e descarta registros com datas invalidas.
- Limita lembretes a 0–365 dias e preserva o formato de calendario.
- Evita baixar um calendario vazio quando nenhum registro e valido.

## Verificacoes pendentes
- Importar o ICS gerado no Google Calendar, Outlook e Apple Calendar.
- Testar titulo com CRLF, virgulas, ponto e virgula e barras invertidas.
- Testar data inexistente (2026-02-30), UID malicioso e conta recorrente.
- Confirmar que contas invalidas sao ignoradas sem afetar as validas.
- Rodar CI do PR integrado. **Sem deploy em producao.**
