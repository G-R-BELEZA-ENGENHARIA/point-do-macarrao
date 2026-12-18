# Cardápio digital do Point do Macarrão

Página única, sem servidor: o cliente monta o pedido e envia pronto pelo WhatsApp da loja.
Tem também um modo balcão (total, troco e vendas do dia, guardadas só no aparelho).

- `index.html`, `estilo.css`, `app.js`: o site.
- `config.js`: id da planilha do Google que alimenta o cardápio (abas `Cardapio`, `Opcoes`, `Config`).
- `dados.js`: cópia embutida do cardápio, usada quando a planilha não responde.
- `ferramentas/gerar.py`: fonte do cardápio inicial; gera `dados.js` e a planilha modelo (`python ferramentas/gerar.py`).
- `ferramentas/recortes.py`: recorta o logo e as fotos a partir das artes originais.

Preço, item esgotado, WhatsApp, taxa de entrega e Pix são trocados pela loja direto na planilha.
