"""生成 app/favicon.ico 与 app/apple-icon.png（靛蓝底 + 三条白色横杠）"""
import struct, zlib, os

def png_bytes(size):
    W = H = size
    rows = bytearray()
    r, g, b = 0x4f, 0x46, 0xe5
    bars = [(size*0.31, size*0.44), (size*0.44, size*0.56), (size*0.56, size*0.69)]
    bar_w = size * 0.38
    x0 = size * 0.28
    for y in range(H):
        rows.append(0)  # filter type 0
        for x in range(W):
            # 圆角
            rad = size * 0.22
            cx = min(max(x, rad), W - rad)
            cy = min(max(y, rad), H - rad)
            if (x - cx) ** 2 + (y - cy) ** 2 > rad * rad:
                rows += bytes((0, 0, 0, 0))
                continue
            px = (x0 <= x <= x0 + bar_w) and any(y0 <= y <= y1 for y0, y1 in bars)
            if px:
                rows += bytes((255, 255, 255, 255))
            else:
                # 从靛蓝到青色的纵向渐变
                t = y / H
                rr = int(r + (6 - r) * t)
                gg = int(g + (182 - g) * t)
                bb = int(b + (212 - b) * t)
                rows += bytes((rr, gg, bb, 255))

    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    ihdr = struct.pack('>IIBBBBB', W, H, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(rows), 9)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')

base = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app')
fav = png_bytes(32)
with open(os.path.join(base, 'favicon.ico'), 'wb') as f:
    # ICONDIR
    f.write(struct.pack('<HHH', 0, 1, 1))
    # ICONDIRENTRY
    f.write(struct.pack('<BBBBHHII', 32, 32, 0, 0, 1, 32, len(fav), 22))
    f.write(fav)
with open(os.path.join(base, 'apple-icon.png'), 'wb') as f:
    f.write(png_bytes(180))
print('ok', os.path.getsize(os.path.join(base, 'favicon.ico')), os.path.getsize(os.path.join(base, 'apple-icon.png')))
