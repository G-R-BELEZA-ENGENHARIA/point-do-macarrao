# Gera img/capa.jpg (1200x630): a imagem que aparece quando o link e enviado no WhatsApp.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1200, 630
im = Image.new("RGB", (W, H), (12, 12, 12))
def brilho(cor, cx, cy, raio, forca):
    g = Image.radial_gradient("L").resize((raio * 2, raio * 2))
    m = Image.eval(g, lambda v: int(max(0, 255 - v * 1.42) * forca))
    camada = Image.new("RGB", (raio * 2, raio * 2), cor)
    im.paste(camada, (cx - raio, cy - raio), m)
brilho((227, 38, 42), 270, 320, 900, 0.62)
brilho((255, 210, 31), 1180, 20, 560, 0.20)
logo = Image.open(os.path.join(R, "img", "logo.webp")).convert("RGB").resize((400, 398), Image.LANCZOS)
masc = Image.new("L", logo.size, 0)
ImageDraw.Draw(masc).rounded_rectangle((0, 0, logo.width - 1, logo.height - 1), radius=70, fill=255)
sombra = Image.new("L", (W, H), 0)
ImageDraw.Draw(sombra).rounded_rectangle((70, 126, 470, 524), radius=70, fill=170)
im.paste((0, 0, 0), (0, 12), sombra.filter(ImageFilter.GaussianBlur(26)))
im.paste(logo, (70, 116), masc)
d = ImageDraw.Draw(im)
F = lambda nome, t: ImageFont.truetype(os.path.join(r"C:\Windows\Fonts", nome), t)
x = 530
d.text((x, 150), "CARDÁPIO", font=F("seguibl.ttf", 96), fill=(255, 210, 31))
d.text((x, 252), "DIGITAL", font=F("seguibl.ttf", 96), fill=(255, 255, 255))
d.text((x + 4, 378), "Monte seu pedido e envie", font=F("segoeuib.ttf", 38), fill=(232, 228, 220))
d.text((x + 4, 426), "pronto pelo WhatsApp", font=F("segoeuib.ttf", 38), fill=(232, 228, 220))
d.rounded_rectangle((x, 500, x + 330, 566), radius=33, fill=(31, 157, 58))
d.text((x + 165, 533), "PEDIR AGORA", font=F("seguibl.ttf", 30), fill=(255, 255, 255), anchor="mm")
im.save(os.path.join(R, "img", "capa.jpg"), "JPEG", quality=86, optimize=True)
print("capa", os.path.getsize(os.path.join(R, "img", "capa.jpg")) // 1024, "KB")
