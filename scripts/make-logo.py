# Usage : python3 scripts/make-logo.py SpaceGrotesk[wght].ttf dossier-de-sortie
# (nécessite fontTools ; police : github.com/google/fonts, ofl/spacegrotesk).
# Génère le X vectoriel et les logos horizontaux (texte vectorisé en Space Grotesk 700).
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

font_path, out_dir = sys.argv[1], sys.argv[2]
font = instantiateVariableFont(TTFont(font_path), {"wght": 700})
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
upm = font["head"].unitsPerEm

def text_path(text, size, x0, baseline, tracking=-0.02):
    scale = size / upm
    pen = SVGPathPen(gs)
    x = 0
    for ch in text:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, x0 + x, baseline)))
        x += hmtx[g][0] * scale + tracking * size
    return pen.getCommands(), x - tracking * size

# X : deux barres croisées ; couches noir -> crème -> vert pour un contour de l'union.
bars = ('<rect x="38" y="2" width="24" height="96" transform="rotate(45 50 50)"/>'
        '<rect x="38" y="2" width="24" height="96" transform="rotate(-45 50 50)"/>')
def mark(transform=""):
    return (f'<g transform="{transform}" stroke-linejoin="miter">'
            f'<g fill="#000" stroke="#000" stroke-width="16">{bars}</g>'
            f'<g fill="#FFF4DC" stroke="#FFF4DC" stroke-width="7">{bars}</g>'
            f'<g fill="#1F8A3C">{bars}</g></g>')

open(f"{out_dir}/mark.svg", "w").write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112">{mark()}</svg>\n')

for name, color in (("logo-horizontal", "#000"), ("logo-horizontal-dark", "#FFF")):
    d, width = text_path("Hackathon Hunter", 64, 136, 86)
    w = 136 + width + 8
    open(f"{out_dir}/{name}.svg", "w").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} 120" '
        f'role="img" aria-label="Hackathon Hunter">'
        f'{mark("translate(10 10)")}<path fill="{color}" d="{d}"/></svg>\n')
