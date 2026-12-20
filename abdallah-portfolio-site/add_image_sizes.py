"""Adds width/height to <img> tags that lack them, so the page does not jump while images load.
Run from the site's root folder (the one that has assets/):  python add_image_sizes.py
Needs Pillow:  pip install pillow
A copy of every changed page is saved next to it as <name>.bak"""
import re, glob, os, shutil
from PIL import Image

IMG = re.compile(r'<img\b[^>]*>', re.I)

for page in glob.glob('*.html') + glob.glob('ar/*.html'):
    base = os.path.dirname(page)
    s = open(page, encoding='utf-8', newline='').read()
    count = 0

    def fix(m):
        global count
        t = m.group(0)
        if re.search(r'\bwidth=', t) and re.search(r'\bheight=', t):
            return t
        src = re.search(r'\bsrc="([^"]+)"', t)
        if not src or re.match(r'(https?:|data:|//)', src.group(1)):
            return t
        if re.search(r'style="[^"]*(height|width)\s*:', t):
            return t
        path = os.path.normpath(os.path.join(base, src.group(1).split('?')[0]))
        if not os.path.exists(path):
            return t
        try:
            w, h = Image.open(path).size
        except Exception:
            return t
        count += 1
        return t[:-1].rstrip('/').rstrip() + f' width="{w}" height="{h}">'

    s2 = IMG.sub(fix, s)
    if count:
        shutil.copy(page, page + '.bak')
        open(page, 'w', encoding='utf-8', newline='').write(s2)
        print(page, '->', count, 'images updated')

print('done')
