from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

site = Path(__file__).resolve().parents[1]
fonts = site / "src/styles/fonts"
roadster = site / "public/roadster-racing/assets"
modules = site / "node_modules"
fonts.mkdir(exist_ok=True)

for name, src in {
    "InterTight": roadster / "InterTight.woff2",
    "JetBrainsMono": roadster / "JetBrainsMono.woff2",
    "Nunito": modules / "@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
    "Kalam": modules / "@fontsource/kalam/files/kalam-latin-700-normal.woff2",
}.items():
    font = TTFont(src, recalcTimestamp=False, recalcBBoxes=False)
    options = subset.Options()
    options.name_IDs += [13, 14]
    sub = subset.Subsetter(options)
    sub.populate(unicodes=range(32, 127), text=" °·–‘’“”•…−←→")
    sub.subset(font)
    font.save(fonts / f"{name}.woff2")
