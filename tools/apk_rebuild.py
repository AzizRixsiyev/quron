#!/usr/bin/env python3
"""Mavjud quron.apk asosida yangi APK yig'ish (Java manbasiz): www fayllarini almashtirish,
versionCode/versionName ni oshirish, so'ng zipalign + apksigner (tashqarida).
Ishlatish: python3 tools/apk_rebuild.py <asos.apk> <www papka> <chiqish.apk> <eski_kod> <yangi_kod> <eski_nom> <yangi_nom>"""
import sys, zipfile, struct, pathlib

base, www, out, old_code, new_code, old_name, new_name = sys.argv[1:8]
old_code, new_code = int(old_code), int(new_code)
assert len(old_name) == len(new_name), "versionName uzunligi bir xil bo'lishi kerak"
www = pathlib.Path(www)

def patch_manifest(b):
    # android:versionCode — TYPE_INT_DEC (0x10) qiymati, rawValue = -1
    pat = b"\xff\xff\xff\xff\x08\x00\x00\x10" + struct.pack("<I", old_code)
    assert b.count(pat) == 1, "versionCode yozuvi bitta emas: %d" % b.count(pat)
    b = b.replace(pat, b"\xff\xff\xff\xff\x08\x00\x00\x10" + struct.pack("<I", new_code))
    # versionName — string pool'da UTF-16LE (uzunlik + belgilar)
    o16 = struct.pack("<H", len(old_name)) + old_name.encode("utf-16-le") + b"\x00\x00"
    n16 = struct.pack("<H", len(new_name)) + new_name.encode("utf-16-le") + b"\x00\x00"
    o8 = bytes([len(old_name), len(old_name)]) + old_name.encode() + b"\x00"
    n8 = bytes([len(new_name), len(new_name)]) + new_name.encode() + b"\x00"
    if b.count(o16) == 1: b = b.replace(o16, n16)
    elif b.count(o8) == 1: b = b.replace(o8, n8)
    else: raise SystemExit("versionName topilmadi")
    return b

zin = zipfile.ZipFile(base)
names = set()
with zipfile.ZipFile(out, "w") as zo:
    for info in zin.infolist():
        n = info.filename
        if n.startswith("META-INF/"):
            continue
        data = zin.read(n)
        if n == "AndroidManifest.xml":
            data = patch_manifest(data)
        elif n.startswith("assets/www/") and (www / n[len("assets/www/"):]).is_file():
            data = (www / n[len("assets/www/"):]).read_bytes()
        zi = zipfile.ZipInfo(n, date_time=info.date_time); zi.compress_type = info.compress_type; zi.external_attr = info.external_attr
        zo.writestr(zi, data); names.add(n)
    for f in sorted(www.rglob("*")):
        n = "assets/www/" + f.relative_to(www).as_posix()
        if f.is_file() and n not in names:
            zi = zipfile.ZipInfo(n, date_time=(2026, 12, 8, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED
            zo.writestr(zi, f.read_bytes()); print("qo'shildi:", n)
print("ok", out)
