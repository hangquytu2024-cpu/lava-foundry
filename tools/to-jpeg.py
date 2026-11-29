# Converts a PNG render to a JPEG under 256 KiB, lowering quality until it fits.
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
for q in (90, 85, 80, 75, 70, 60):
    im.save(dst, 'JPEG', quality=q, optimize=True)
    import os
    if os.path.getsize(dst) <= 250 * 1024:
        break
print(dst, im.size, q)
