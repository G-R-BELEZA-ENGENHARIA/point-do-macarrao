# Fonte unica do cardapio: gera dados.js (copia embutida no site) e a planilha modelo (.xlsx).
# Uso: python ferramentas/gerar.py            -> grava dados.js e ferramentas/saida/planilha.xlsx
import json, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = []   # linhas da aba Cardapio
def item(cat, nome, desc, preco, grupos="", foto="", opcao=""):
    C.append(dict(categoria=cat, item=nome, descricao=desc, opcao=opcao, preco=preco,
                  disponivel="SIM", grupos=grupos, foto=foto))
def tamanhos(cat, nome, desc, pares, grupos="", foto=""):
    for i, (op, pr) in enumerate(pares):
        item(cat, nome, desc if i == 0 else "", pr, grupos if i == 0 else "", foto if i == 0 else "", op)

# ---------- Monte seu macarrao
tamanhos("Monte seu Macarrão", "Monte seu macarrão",
         "Escolha a massa, os acompanhamentos e o molho. Do seu jeito.",
         [("Pequeno", 28), ("Grande", 35)],
         "Massa; Acompanhamentos; Molho do macarrão; Opcionais do macarrão; Adicionais")

# ---------- Sanduiches
BASE = "tomate, alface, abacaxi, milho, batata palha e cheddar"
AD = "Adicionais"
S = "Sanduíches"
item(S, "Bauru", "Pão, presunto e mussarela.", 18, AD)
item(S, "Misto", f"Pão, presunto, mussarela, {BASE}.", 22, AD)
item(S, "X-Simples", f"Pão, hambúrguer bovino, presunto, mussarela, salsicha, {BASE}.", 29, AD)
item(S, "X-Especial", f"Pão, hambúrguer bovino, presunto, mussarela, salsicha, ovo, {BASE}.", 32, AD)
item(S, "X-Frango Simples", f"Pão, filé de frango, presunto, mussarela, salsicha, {BASE}.", 32, AD)
item(S, "X-Frango Especial", f"Pão, filé de frango, presunto, mussarela, salsicha, ovo, {BASE}.", 34, AD)
item(S, "X-Lombo Simples", f"Pão, lombo, presunto, mussarela, salsicha, {BASE}.", 32, AD)
item(S, "X-Lombo Especial", f"Pão, lombo, presunto, mussarela, salsicha, ovo, {BASE}.", 34, AD)
item(S, "X-Bacon Simples", f"Pão, hambúrguer bovino, presunto, mussarela, salsicha, bacon, {BASE}.", 37, AD)
item(S, "X-Bacon Especial", f"Pão, hambúrguer bovino, presunto, mussarela, salsicha, bacon, ovo, {BASE}.", 40, AD)
item(S, "X-Frango Bacon Simples", f"Pão, filé de frango, bacon, presunto, mussarela, salsicha, {BASE}.", 39, AD)
item(S, "X-Frango Bacon Especial", f"Pão, filé de frango, bacon, presunto, mussarela, salsicha, ovo, {BASE}.", 42, AD)
item(S, "X-Lombo Bacon Simples", f"Pão, lombo, bacon, presunto, mussarela, salsicha, {BASE}.", 39, AD)
item(S, "X-Lombo Bacon Especial", f"Pão, lombo, bacon, presunto, mussarela, salsicha, ovo, {BASE}.", 42, AD)
item(S, "X-Calabresa Simples", f"Pão, hambúrguer bovino, presunto, mussarela, calabresa, salsicha, {BASE}.", 39, AD)
item(S, "X-Calabresa Especial", f"Pão, hambúrguer bovino, presunto, mussarela, calabresa, salsicha, ovo, {BASE}.", 42, AD)
item(S, "X-Rango", f"Pão, 2 hambúrgueres bovinos, calabresa, bacon, ovo, presunto, mussarela, salsicha, {BASE}.", 50, AD)
item(S, "X-Rango Frango", f"Pão, hambúrguer bovino, filé de frango, calabresa, bacon, ovo, presunto, mussarela, salsicha, {BASE}.", 50, AD)
item(S, "X-Rango Lombo", f"Pão, hambúrguer bovino, lombo, calabresa, bacon, ovo, presunto, mussarela, salsicha, {BASE}.", 50, AD)
item(S, "X-Tudo", f"Pão, hambúrguer bovino, lombo, filé de frango, calabresa, bacon, ovo, presunto, mussarela, salsicha, {BASE}.", 55, AD)

# ---------- Hamburguer gourmet (pao e molho a escolha)
G = "Hambúrguer Gourmet"; GG = "Pão; Molho; Adicionais"
item(G, "Burguer Tradicional", "Hambúrguer, cheddar, alface, tomate, cebola e molho à escolha.", 24, GG)
item(G, "Burguer Picanha", "Hambúrguer de picanha, cheddar, alface, tomate, cebola e molho à escolha.", 37, GG)
item(G, "Burguer Picanha Mix", "Hambúrguer de picanha, ovo, bacon, cheddar, alface, tomate, cebola e molho à escolha.", 50, GG)
item(G, "Burguer Costela", "Hambúrguer de costela, cheddar, alface, tomate, cebola e molho à escolha.", 37, GG)
item(G, "Burguer Costela Mix", "Hambúrguer de costela, bacon, ovo, cheddar, alface, tomate, cebola e molho à escolha.", 50, GG)
item(G, "Burguer Duplo Mix", "Hambúrguer de costela, hambúrguer de picanha, bacon, ovo, cheddar, alface, tomate, cebola e molho à escolha.", 60, GG)

# ---------- Hamburguer (pao brioche)
H = "Hambúrguer"
item(H, "Chicken Burguer", "Pão brioche, frango frito especialidade da casa, bacon, cheddar cremoso, alface, tomate e molho verde.", 40, AD, "b-chicken")
item(H, "Clássico da Casa", "Pão brioche, hambúrguer bovino 180g, ovo, catupiry, abacaxi grelhado, bacon, alface e tomate.", 45, AD, "b-classico")
item(H, "Especial da Casa", "Pão brioche, hambúrguer bovino 180g, bacon, mussarela, cebola, alface e tomate.", 45, AD, "b-especial")
item(H, "Duplo", "Pão brioche, 2 hambúrgueres bovinos 180g, cheddar cremoso, bacon, alface e tomate.", 57, AD, "b-duplo")
item(H, "Smash", "Pão brioche, 1 smash 100g, bacon, alface e tomate.", 25, AD, "b-smash")

# ---------- Jantinha e caldos
J = "Jantinha Gourmet"
item(J, "Strogonoff", "Arroz, strogonoff, salada e batata palha.", 30, "Adicionais da jantinha")
item(J, "Bife Acebolado", "Arroz, bife acebolado, feijão tropeiro ou feijão de caldo, salada e mandioca. Filé de frango, suíno ou bovino.", 25,
     "Filé; Feijão; Adicionais da jantinha")
for nome, foto in [("Frango", "caldo-frango"), ("Feijão", "caldo-feijao"), ("Costela", "caldo-costela"), ("Franjão", "caldo-franjao")]:
    item("Caldos", f"Caldo de {nome}", "", 20, "", foto)

# ---------- Batatas e porcoes
B = "Batatas"
tamanhos(B, "Batata Simples", "Batata frita crocante.", [("250g", 15), ("500g", 25)])
tamanhos(B, "Batata com Cheddar", "Batata frita com cheddar.", [("250g", 22), ("500g", 30)])
tamanhos(B, "Batata Especial Calabresa", "Batata, calabresa, mussarela e cheddar.", [("250g", 32), ("500g", 55)])
tamanhos(B, "Batata Especial Bacon", "Batata, bacon, mussarela e cheddar.", [("250g", 32), ("500g", 55)])
tamanhos(B, "Batata Completa", "Batata, bacon, calabresa, mussarela e cheddar.", [("250g", 38), ("500g", 60)])
item(B, "Super Batata 750g", "Batata, bacon, calabresa, mussarela, cheddar e catupiry.", 80)
P = "Porções"
tamanhos(P, "Porção de Carne", "Hambúrguer, frango, lombo, bacon, calabresa, salsicha e salada.", [("Pequena", 45), ("Grande", 60)])
item(P, "Batata Frita Especial", "500g de batata com cheddar e bacon.", 40, "", "batata-especial")
item(P, "Frango Frito", "500g de filé de frango e molho da casa.", 35, "", "frango-frito")

# ---------- Acai
A = "Açaí"; T5 = ["300ml", "400ml", "500ml", "700ml", "1L"]; AA = "Adicionais do açaí"
tamanhos(A, "Tropical", "Açaí, morango, banana, uvas, kiwi e leite condensado.", list(zip(T5, [18, 22, 25, 36, 48])), AA)
tamanhos(A, "Tentação", "Açaí, leite condensado, leite ninho, Nutella, morango e chantilly.", list(zip(T5, [22, 25, 30, 40, 52])), AA)
tamanhos(A, "Colegial", "Açaí, leite condensado, leite ninho, banana, morango, chantilly e kiwi.", list(zip(T5, [18, 22, 25, 36, 48])), AA)
tamanhos(A, "Casais", "Açaí, leite condensado, chocolate, granola, canudinho wafer, kiwi, leite ninho, chantilly, morango, paçoca, banana, Nesquik, amendoim e Ovomaltine.",
         [("700ml", 45), ("1L", 55)], AA)
tamanhos(A, "Barca", "Açaí, leite condensado, chocolate, granola, canudinho wafer, banana, leite ninho, chantilly, morango, Nesquik, amendoim, paçoca e Ovomaltine.",
         [("Pequena", 45), ("Grande", 80)], AA)

# ---------- Bolo no pote e bebidas
tamanhos("Bolo no Pote", "Bolo no pote", "Escolha o sabor.",
         [(s, 18) for s in ["Danete", "Ninho com morango", "Prestígio", "Ninho com abacaxi", "Brigadeiro com maracujá", "Ninho com limão", "Leite ninho"]])
D = "Bebidas"
tamanhos(D, "Suco natural 500 ml", "Feito na hora. Escolha o sabor.",
         [("Laranja", 14)] + [(s, 12) for s in ["Morango", "Maracujá", "Acerola", "Abacaxi", "Tamarindo", "Graviola", "Abacaxi com hortelã", "Cupuaçu"]])
tamanhos(D, "Creme 500 ml", "Cremoso, batido na hora. Escolha o sabor.",
         [(s, 20) for s in ["Morango", "Maracujá", "Acerola", "Abacaxi", "Goiaba", "Tamarindo", "Graviola", "Cupuaçu", "Abacaxi com hortelã"]])
for nome, pr in [("Água mineral 500ml", 4), ("Água mineral com gás 500ml", 5), ("Suco de caixinha 1L", 12), ("Fanta lata", 6),
                 ("Coca-Cola lata", 6), ("Guaraná Antarctica 1L", 10), ("Coca-Cola 600ml", 10), ("Sukita 1L", 10), ("Coca-Cola 1L", 12),
                 ("Guaraná 1L", 10), ("Mineiro 2L", 13), ("Coca-Cola 2L", 16), ("Fanta 2L", 13), ("Guaraná 2L", 13), ("Cerveja 269ml", 5)]:
    item(D, nome, "", pr)

# ---------- Opcoes (escolhas e adicionais)
O = []
def grupo(nome, escolha, obrig, ops):
    for op, pr in ops:
        O.append(dict(grupo=nome, escolha=escolha, obrigatorio=obrig, opcao=op, preco=pr, disponivel="SIM"))
z = lambda nomes: [(n, 0) for n in nomes]
grupo("Massa", "UMA", "SIM", z(["Parafuso", "Penne", "Espaguete"]))
grupo("Acompanhamentos", "VARIAS", "NÃO", z(["Bacon", "Calabresa", "Presunto", "Mussarela", "Milho", "Ervilha", "Azeitonas", "Cenoura", "Palmito", "Uva passa", "Catupiry"]))
grupo("Molho do macarrão", "UMA", "SIM", z(["Molho branco", "Molho vermelho"]))
grupo("Opcionais do macarrão", "VARIAS", "NÃO", [("Cebola", 0), ("Cheiro verde", 0), ("Molho bolonhesa", 7), ("Dividir o macarrão (somente na loja)", 3)])
grupo("Adicionais", "VARIAS", "NÃO", [("Bacon", 12), ("Cebola", 3), ("Calabresa", 12), ("Filé de frango", 12), ("Lombo", 12), ("Hambúrguer", 10),
      ("Cheddar", 3), ("Azeitona", 3), ("Ervilha", 3), ("Catupiry", 3), ("Mussarela", 5), ("Presunto", 5), ("Ovo", 3), ("Salsicha", 3),
      ("Salada", 3), ("Uva passa", 3), ("Palmito", 3), ("Milho", 3)])
grupo("Pão", "UMA", "SIM", z(["Brioche", "Gergelim"]))
grupo("Molho", "UMA", "SIM", z(["Molho de alho", "Molho agridoce", "Molho de pimenta", "Molho da casa", "Molho barbecue"]))
grupo("Filé", "UMA", "SIM", z(["Frango", "Suíno", "Bovino"]))
grupo("Feijão", "UMA", "SIM", z(["Feijão tropeiro", "Feijão de caldo"]))
grupo("Adicionais da jantinha", "VARIAS", "NÃO", [("Arroz", 12), ("Feijão tropeiro", 15), ("Feijão de caldo", 12), ("Salada", 5), ("Mandioca", 8), ("Ovo", 3), ("Cebola", 3)])
grupo("Adicionais do açaí", "VARIAS", "NÃO", [(n, 5) for n in ["Leite condensado", "Granola", "Banana", "Paçoca", "Leite ninho"]] +
      [(n, 8) for n in ["Morango", "Chantilly", "Kiwi", "Chocolate", "Nutella"]])

# ---------- Config
CFG = [
 ("nome", "Point do Macarrão", "Nome que aparece no topo do site."),
 ("slogan", "Sanduicheria e Açaiteria", "Linha abaixo do nome."),
 ("whatsapp", os.environ.get("PDM_WHATS", ""), "WhatsApp que recebe os pedidos, com DDD, só números. Ex.: 62999998888"),
 ("aceitando_pedidos", "SIM", "NÃO fecha os pedidos (o cardápio continua aparecendo)."),
 ("aviso", "", "Recado no topo do site. Ex.: Hoje fechamos às 22h. Deixe vazio para não mostrar."),
 ("horario", "", "Texto do horário de funcionamento. Ex.: Terça a domingo, 18h às 23h30"),
 ("endereco", "", "Endereço da loja (aparece no rodapé e na retirada)."),
 ("tempo_estimado", "", "Ex.: 30 a 50 min. Deixe vazio para não mostrar."),
 ("entrega", "SIM", "SIM mostra a opção Entrega."),
 ("retirada", "SIM", "SIM mostra a opção Retirar na loja."),
 ("mesa", "SIM", "SIM mostra a opção Comer na loja (pede o número da mesa)."),
 ("taxa_entrega", "", "Valor fixo da entrega. Ex.: 5. Vazio = a combinar no WhatsApp."),
 ("pedido_minimo", "", "Valor mínimo para entrega. Ex.: 20. Vazio = sem mínimo."),
 ("pagamentos", "Pix; Dinheiro; Cartão", "Formas de pagamento, separadas por ponto e vírgula."),
 ("pix_chave", "", "Chave Pix da loja. Se preenchida, vai junto no pedido."),
 ("instagram", "", "Usuário do Instagram, sem @."),
]

def grava_dados_js():
    dados = dict(cardapio=C, opcoes=O, config={k: v for k, v, _ in CFG})
    with open(os.path.join(RAIZ, "dados.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("// Copia embutida do cardapio (gerada por ferramentas/gerar.py). O site usa a planilha;\n"
                "// esta copia so aparece se a planilha nao responder.\n")
        f.write("window.PDM_PADRAO = " + json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + ";\n")

def grava_planilha():
    wb = Workbook()
    cab = Font(bold=True, color="FFFFFF"); fundo = PatternFill("solid", fgColor="C8161D")
    def aba(ws, titulos, linhas, larguras, texto_cols, preco_col=None):
        ws.append(titulos)
        for l in linhas: ws.append(l)
        for i, w in enumerate(larguras, 1):
            col = ws.cell(1, i).column_letter; ws.column_dimensions[col].width = w
            c = ws.cell(1, i); c.font = cab; c.fill = fundo; c.alignment = Alignment(vertical="center")
        ws.freeze_panes = "A2"; fim = max(ws.max_row, 2) + 300
        for r in range(2, fim + 1):
            for ci in texto_cols: ws.cell(r, ci).number_format = "@"
            if preco_col: ws.cell(r, preco_col).number_format = '"R$" #,##0.00'
        return fim
    def lista(ws, col, fim, valores):
        dv = DataValidation(type="list", formula1='"%s"' % ",".join(valores), allow_blank=True)
        ws.add_data_validation(dv); dv.add(f"{col}2:{col}{fim}")
    ws = wb.active; ws.title = "Cardapio"
    fim = aba(ws, ["categoria", "item", "descricao", "opcao", "preco", "disponivel", "grupos", "foto"],
              [[r["categoria"], r["item"], r["descricao"], r["opcao"], r["preco"], r["disponivel"], r["grupos"], r["foto"]] for r in C],
              [22, 30, 70, 24, 12, 12, 44, 16], [1, 2, 3, 4, 6, 7, 8], 5)
    lista(ws, "F", fim, ["SIM", "NÃO"])
    ws = wb.create_sheet("Opcoes")
    fim = aba(ws, ["grupo", "escolha", "obrigatorio", "opcao", "preco", "disponivel"],
              [[r["grupo"], r["escolha"], r["obrigatorio"], r["opcao"], r["preco"], r["disponivel"]] for r in O],
              [26, 12, 13, 38, 12, 12], [1, 2, 3, 4, 6], 5)
    lista(ws, "B", fim, ["UMA", "VARIAS"]); lista(ws, "C", fim, ["SIM", "NÃO"]); lista(ws, "F", fim, ["SIM", "NÃO"])
    ws = wb.create_sheet("Config")
    aba(ws, ["chave", "valor", "o que é"], [[k, v, d] for k, v, d in CFG], [22, 36, 90], [1, 2, 3])
    ws = wb.create_sheet("Como usar")
    ws.column_dimensions["A"].width = 120
    for t in [
        "COMO USAR ESTA PLANILHA (o site lê daqui e atualiza sozinho em poucos minutos)",
        "",
        "1. TROCAR PREÇO: aba Cardapio, coluna preco. Digite só o número novo (ex.: 32 ou 32,50).",
        "2. ITEM ACABOU: coluna disponivel = NÃO. Ele some do site. Voltou: SIM.",
        "3. ITEM NOVO: escreva numa linha nova a categoria (igual às outras), o nome, a descrição e o preço.",
        "4. ITEM COM TAMANHOS OU SABORES (açaí, batata, suco): uma linha para cada tamanho, com o MESMO nome de item, e o tamanho na coluna opcao.",
        "5. ADICIONAIS E ESCOLHAS (pão, molho, massa, adicionais): ficam na aba Opcoes. Na aba Cardapio, a coluna grupos diz quais valem para o item, separados por ponto e vírgula.",
        "6. DADOS DA LOJA (WhatsApp, taxa de entrega, Pix, horário, fechar os pedidos): aba Config, coluna valor.",
        "7. A ordem das categorias no site é a ordem em que elas aparecem na aba Cardapio.",
        "",
        "NÃO MEXER: a primeira linha de cada aba (os títulos) e o nome das abas. Se algo sumir do site, confira se a linha tem categoria, item e preço.",
    ]:
        ws.append([t])
    ws["A1"].font = Font(bold=True, size=13)
    os.makedirs(os.path.join(RAIZ, "ferramentas", "saida"), exist_ok=True)
    wb.save(os.path.join(RAIZ, "ferramentas", "saida", "planilha.xlsx"))

if __name__ == "__main__":
    grava_dados_js(); grava_planilha()
    itens = {(r["categoria"], r["item"]) for r in C}
    print(f"{len(C)} linhas no cardapio, {len(itens)} itens, {len({r['categoria'] for r in C})} categorias, {len(O)} opcoes, {len(CFG)} configuracoes")
