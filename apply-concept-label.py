# Usage:  python apply-concept-label.py work.html [ar/work.html ...]
# Renames the "Unofficial" tag on the five redesign-concept brands to "Redesign concept".
import sys
PAIRS = [
    ("Unofficial, LogoJulio 2026", "Redesign concept, LogoJulio 2026"),
    ("unofficial, LogoJulio 2026", "redesign concept, LogoJulio 2026"),
    ("غير رسمي،", "إعادة تصميم تخيلية،"),
]
for path in sys.argv[1:]:
    s = open(path, encoding="utf-8").read()
    total = 0
    for old, new in PAIRS:
        c = s.count(old); total += c; s = s.replace(old, new)
    if total:
        open(path, "w", encoding="utf-8").write(s)
        print(f"{path}: {total} replacements")
    else:
        print(f"{path}: nothing to replace (no 'Unofficial, LogoJulio 2026' found) - send me this file and I will patch it")
