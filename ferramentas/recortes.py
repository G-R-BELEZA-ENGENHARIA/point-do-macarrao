# Recorta o logo e as fotos dos pratos a partir das artes originais do cardapio.
# Uso: python ferramentas/recortes.py <pasta das artes> [--folha contato.jpg]
import sys, os
from PIL import Image, ImageDraw, ImageFilter

ARTES = sys.argv[1]
A = {
 "jantinha": "86983890", "acai": "b172c021", "bebidas": "da6625af", "batatas": "4b882ac5",
 "porcoes": "b0caeadc", "burger": "45616c89", "gourmet": "9841f9c1", "sand1": "0ded936b",
 "sand2": "ca0c1238", "sand3": "304cb554", "macarrao": "634d7da9",
}
# nome: (arte, caixa (x0,y0,x1,y1), lado maior final)
RECORTES = {
 "logo":            ("gourmet",  (38, 8, 362, 330), 360),
 "cat-jantinha":    ("jantinha", (352, 70, 862, 326), 900),
 "cat-burger":      ("gourmet",  (372, 30, 778, 338), 900),
 "cat-sanduiches":  ("sand2",    (372, 60, 768, 322), 900),
 "cat-batatas":     ("batatas",  (330, 20, 830, 283), 900),
 "cat-carne":       ("batatas",  (10, 1300, 760, 1585), 900),
 "cat-macarrao":    ("macarrao", (315, 15, 845, 245), 900),
 "cat-bolo":        ("porcoes",  (650, 905, 1010, 1420), 700),
 "caldo-frango":    ("jantinha", (352, 880, 520, 972), 320),
 "caldo-feijao":    ("jantinha", (515, 880, 685, 972), 320),
 "caldo-costela":   ("jantinha", (676, 880, 846, 972), 320),
 "caldo-franjao":   ("jantinha", (840, 880, 1010, 972), 320),
 "batata-especial": ("porcoes",  (545, 340, 895, 500), 480),
 "frango-frito":    ("porcoes",  (560, 525, 1005, 720), 480),
 "b-chicken":       ("burger",   (728, 262, 1005, 448), 420),
 "b-classico":      ("burger",   (728, 462, 1005, 660), 420),
 "b-especial":      ("burger",   (728, 662, 1005, 852), 420),
 "b-duplo":         ("burger",   (728, 858, 1005, 1050), 420),
 "b-smash":         ("burger",   (728, 1065, 1005, 1248), 420),
}
def abre(k):
    return Image.open(os.path.join(ARTES, A[k] + "-image.jpg")).convert("RGB")
cache = {}
saida = {}
for nome, (arte, cx, lado) in RECORTES.items():
    im = cache.setdefault(arte, abre(arte)).crop(cx)
    e = lado / max(im.size)
    if e < 1 or nome == "logo":
        im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    saida[nome] = im
if "--folha" in sys.argv:
    cols, cel = 5, 260
    lin = (len(saida) + cols - 1) // cols
    folha = Image.new("RGB", (cols * cel, lin * cel), (40, 40, 60))
    d = ImageDraw.Draw(folha)
    for i, (nome, im) in enumerate(saida.items()):
        t = im.copy(); t.thumbnail((cel - 8, cel - 28))
        x, y = (i % cols) * cel + 4, (i // cols) * cel + 4
        folha.paste(t, (x, y)); d.text((x, y + cel - 22), nome, fill=(255, 255, 0))
    folha.save(sys.argv[sys.argv.index("--folha") + 1], quality=80)
else:
    os.makedirs("img", exist_ok=True)
    for nome, im in saida.items():
        im.save(f"img/{nome}.webp", "WEBP", quality=82, method=6)
        print(nome, im.size, os.path.getsize(f"img/{nome}.webp") // 1024, "KB")
