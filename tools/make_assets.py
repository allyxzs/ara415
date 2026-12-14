#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 415 com PIL.
Cena: quadro elétrico industrial — chapa parafusada, disjuntores de
alavanca com etiquetas Dymo, lâmpadas piloto, medidor e fios coloridos.
No GIF as alavancas alternam uma a uma e o ponteiro sobe."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
W, H = 820, 460
FONTES = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
          "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

def fonte(tam, mono=False):
    caminho = MONO if mono else FONTES[0]
    try:
        return ImageFont.truetype(caminho, tam)
    except OSError:
        return ImageFont.load_default()

# (chave, ligada, cor da lâmpada, etiqueta)
MODULOS = [
    ("novo-checkout", True, (255, 176, 46), "ANTIGA"),
    ("busca-v2", False, (58, 61, 64), "EM ORDEM"),
    ("relatorio-legado", False, (229, 72, 77), "MORTA"),
    ("pagamento-pix", True, (87, 217, 94), "EM ORDEM"),
    ("cupom-relampago", True, (255, 176, 46), "CONFLITO"),
    ("chat-ao-vivo", True, (229, 72, 77), "FANTASMA"),
]
FIOS = [(229, 72, 77), (242, 179, 61), (87, 217, 94), (77, 163, 255),
        (199, 146, 234), (255, 138, 92)]

def parafuso(d, cx, cy, ang):
    d.ellipse([cx-13, cy-13, cx+13, cy+13], fill=(125, 131, 138), outline=(44, 48, 52), width=2)
    d.ellipse([cx-9, cy-10, cx+3, cy-2], fill=(190, 196, 202))
    dx, dy = 9*math.cos(math.radians(ang)), 9*math.sin(math.radians(ang))
    d.line([cx-dx, cy-dy, cx+dx, cy+dy], fill=(44, 48, 52), width=4)

def lampada(d, cx, cy, cor, acesa=True):
    if acesa and cor != (58, 61, 64):
        for r in (20, 16):
            d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=cor + (46,))
    d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=cor, outline=(23, 25, 28), width=3)
    d.ellipse([cx-7, cy-8, cx-1, cy-3], fill=(255, 255, 255))

def cena(passo=99, saude=34):
    """passo: quantos módulos já alternaram no GIF (99 = print final)."""
    img = Image.new("RGB", (W, H), (36, 38, 40))
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(0, H, 7):
        d.line([0, y, W, y], fill=(255, 255, 255, 6))
    # chapa
    d.rounded_rectangle([14, 14, W-14, H-14], 14, fill=(76, 80, 84), outline=(34, 37, 42), width=2)
    for x in range(20, W-20, 4):
        d.line([x, 18, x, H-18], fill=(255, 255, 255, 7))
    d.rounded_rectangle([14, 14, W-14, 60], 14, fill=(255, 255, 255, 22))
    for cx, cy, ang in [(40, 40, 38), (W-40, 40, 108), (40, H-40, 158), (W-40, H-40, 53)]:
        parafuso(d, cx, cy, ang)
    # placa de identificação
    d.rounded_rectangle([64, 40, 556, 108], 6, fill=(30, 32, 35), outline=(16, 18, 20))
    d.text((84, 50), "⚡ ARA 415 · INTERRUPTOR", font=fonte(25), fill=(242, 193, 78))
    d.text((84, 82), "NENHUMA CHAVE ESQUECIDA NO QUADRO", font=fonte(13), fill=(216, 210, 194))
    # etiqueta Dymo vermelha
    d.rounded_rectangle([572, 52, 756, 84], 3, fill=(93, 19, 12))
    d.text((664, 60), "100% LOCAL", font=fonte(15, mono=True), fill=(245, 242, 232), anchor="ma")

    # trilho com módulos
    d.rounded_rectangle([52, 126, 580, 392], 8, fill=(0, 0, 0, 90))
    for i, (chave, ligada0, cor, tag) in enumerate(MODULOS):
        col, lin = i % 3, i // 3
        x, y = 68 + col*172, 142 + lin*128
        alternou = passo != 99 and i < passo
        ligada = (not ligada0) if alternou else ligada0
        d.rounded_rectangle([x, y, x+156, y+112], 7, fill=(60, 64, 69), outline=(28, 31, 35))
        d.line([x+4, y+2, x+152, y+2], fill=(255, 255, 255, 70), width=2)
        # Dymo
        d.rounded_rectangle([x+8, y+9, x+148, y+30], 3, fill=(5, 6, 6))
        d.text((x+78, y+12), chave.upper(), font=fonte(11, mono=True), fill=(245, 242, 232), anchor="ma")
        d.text((x+14, y+36), "I", font=fonte(11), fill=(207, 201, 184))
        d.text((x+140, y+36), "O", font=fonte(11), fill=(207, 201, 184))
        # soquete + alavanca
        d.rounded_rectangle([x+52, y+38, x+104, y+92], 9, fill=(23, 25, 28), outline=(13, 14, 16), width=2)
        ang = -24 if ligada else 24
        dy = -6 if ligada else 6
        cx, cy = x+78, y+65+dy
        rad = math.radians(ang)
        # alavanca como polígono rotacionado
        pts = []
        for px, py in [(-11, -24), (11, -24), (11, 24), (-11, 24)]:
            pts.append((cx + px*math.cos(rad) - py*math.sin(rad),
                        cy + px*math.sin(rad) + py*math.cos(rad)))
        d.polygon(pts, fill=(215, 220, 224), outline=(109, 115, 121))
        lampada(d, x+132, y+66, cor if (ligada or tag in ("MORTA", "FANTASMA")) else (58, 61, 64))
        # etiqueta de papel
        cor_tag = (229, 72, 77) if tag in ("MORTA", "FANTASMA") else (87, 217, 94) if tag == "EM ORDEM" else (242, 193, 78)
        d.rounded_rectangle([x+34, y+94, x+122, y+108], 2, fill=cor_tag)
        d.text((x+78, y+95), tag, font=fonte(10), fill=(30, 25, 10), anchor="ma")
        # fio até a canaleta
        fx = x + 78
        pts = [(fx + 26*math.sin(t/16.0 + i), y+112 + t) for t in range(0, 22, 4)]
        d.line(pts, fill=FIOS[i], width=4)

    # medidor analógico
    d.rounded_rectangle([600, 126, 768, 300], 8, fill=(0, 0, 0, 90))
    d.text((684, 136), "SAÚDE", font=fonte(13), fill=(230, 223, 202), anchor="ma")
    d.pieslice([614, 156, 754, 296], 180, 360, fill=(239, 230, 207), outline=(23, 25, 28), width=3)
    for v in range(0, 101, 10):
        a = math.radians(180 + v*1.8)
        x1, y1 = 684+58*math.cos(a), 226+58*math.sin(a)
        x2, y2 = 684+66*math.cos(a), 226+66*math.sin(a)
        d.line([x1, y1, x2, y2], fill=(74, 59, 20), width=2)
    for v, cor in [(0, (229, 72, 77)), (45, (242, 179, 61)), (80, (87, 217, 94))]:
        a0 = math.radians(180 + v*1.8); a1 = math.radians(180 + min(v+35, 100)*1.8)
        pts = [(684+66*math.cos(a0+(a1-a0)*t/12), 226+66*math.sin(a0+(a1-a0)*t/12)) for t in range(13)]
        d.line(pts, fill=cor, width=7)
    a = math.radians(180 + saude*1.8)
    d.line([684, 226, 684+54*math.cos(a), 226+54*math.sin(a)], fill=(163, 22, 27), width=4)
    d.ellipse([675, 217, 693, 235], fill=(43, 46, 49), outline=(239, 230, 207), width=2)
    d.text((684, 252), f"{saude} / 100", font=fonte(19), fill=(255, 233, 173), anchor="ma")

    # sinaleira resumida
    d.rounded_rectangle([600, 314, 768, 392], 8, fill=(0, 0, 0, 90))
    for i, (nome, valor, cor) in enumerate([("MORTAS", "2", (229, 72, 77)),
                                            ("FANTASMAS", "2", (229, 72, 77)),
                                            ("SEM DONO", "3", (255, 176, 46)),
                                            ("COMBINAÇÕES", "3", (255, 176, 46))]):
        x, y = 626 + (i % 2)*82, 328 + (i // 2)*36
        lampada(d, x, y+9, cor)
        d.text((x+17, y-3), valor, font=fonte(16), fill=(255, 255, 255))
        d.text((x+17, y+15), nome, font=fonte(8), fill=(221, 214, 196))

    d.text((W//2, 414), "10 definidas · 8 usadas · 2 mortas · 2 fantasmas · 12 usos",
           font=fonte(15), fill=(232, 228, 216), anchor="ma")
    return img

def main():
    print_img = cena()
    print_img.save(RAIZ / "assets" / "print.png")
    quadros = []
    # alavancas alternam uma a uma; ponteiro acompanha a "limpeza"
    for passo in range(0, 7):
        quadros.append(cena(passo=passo, saude=34 + passo*7))
    quadros += [cena(passo=6, saude=76)] * 2
    quadros.append(cena())
    quadros[0].save(RAIZ / "assets" / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=650, loop=0)
    print("assets/print.png e assets/demo.gif gerados (820x460)")

if __name__ == "__main__":
    main()
