"""
Inkscape SVG'sini düzenler:
1. Transform matrix'i kaldırır (zaten viewBox ile halledildi)
2. SVG'nin inline style'larını temizler (fill, stroke vb.)
3. Her path'e tıklanabilir hale getirir
"""
import re

svg_path = r"c:\Users\Baykusbieren\Desktop\Gezi Sitesi\assets\turkiye-bos.svg"

with open(svg_path, 'r', encoding='utf-8') as f:
    content = f.read()

print(f"Orijinal boyut: {len(content)//1024} KB")

# 1) Ana g elementinin transform'unu kaldır
# matrix(1.3333333,0,0,-1.3333333,0,983.01732) — bu Y eksenini ters çeviriyor
# transform'u kaldırıp viewBox'ı düzelteceğiz

# Transform içeren g elementini bul
content = re.sub(r'\s*transform="matrix\([^"]*\)"', '', content)
print("Transform kaldırıldı")

# 2) clip-path referanslarını kaldır (haritayı bloke ediyor)
content = re.sub(r'\s*clip-path="url\([^)]*\)"', '', content)
print("clip-path kaldırıldı")

# 3) defs içindeki clip elementlerini kaldır (gereksiz)
content = re.sub(r'<defs[^>]*>.*?</defs>', '', content, flags=re.DOTALL)
print("defs kaldırıldı")

# 4) metadata kaldır
content = re.sub(r'<metadata[^>]*>.*?</metadata>', '', content, flags=re.DOTALL)
print("metadata kaldırıldı")

# 5) rdf/dc namespace kaldır
content = re.sub(r'\s*xmlns:dc="[^"]*"', '', content)
content = re.sub(r'\s*xmlns:cc="[^"]*"', '', content)
content = re.sub(r'\s*xmlns:rdf="[^"]*"', '', content)
content = re.sub(r'\s*xmlns:svg="[^"]*"', '', content)
content = re.sub(r'\s*xmlns:inkscape="[^"]*"', '', content)
content = re.sub(r'\s*xmlns:sodipodi="[^"]*"', '', content)
print("Namespace'ler temizlendi")

# 6) inkscape ve sodipodi attribute'larını kaldır
content = re.sub(r'\s*inkscape:[a-z-]+="\S*"', '', content)
content = re.sub(r'\s*sodipodi:[a-z-]+="\S*"', '', content)
print("Inkscape attribute'ları kaldırıldı")

# 7) xml:space kaldır
content = re.sub(r'\s*xml:space="[^"]*"', '', content)

# 8) path'lerdeki style attribute'unu temizle (fill/stroke bizden gelecek)
# Sadece clip-rule'u bırak (fill-rule için gerekli)
def temizle_style(m):
    style = m.group(1)
    # sadece fill-rule ve clip-rule'u bırak
    kurallar = []
    for kural in style.split(';'):
        kural = kural.strip()
        if kural.startswith('fill-rule') or kural.startswith('clip-rule'):
            kurallar.append(kural)
    if kurallar:
        return f'style="{";".join(kurallar)}"'
    return ''

content = re.sub(r'style="([^"]*)"', temizle_style, content)
print("Style'lar temizlendi")

# 9) viewBox'ı kontrol et
vb = re.search(r'viewBox="([^"]*)"', content)
if vb:
    print(f"ViewBox: {vb.group(1)}")

# 10) Boyutu düşür: gereksiz whitespace'i temizle
content = re.sub(r'\n\s*\n', '\n', content)
content = re.sub(r'  +', ' ', content)

print(f"Yeni boyut: {len(content)//1024} KB")

with open(svg_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Kaydedildi!")
