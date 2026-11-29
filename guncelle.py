import json
import urllib.request
import urllib.parse
import ssl

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
OVERPASS = "https://overpass.openstreetmap.fr/api/interpreter"

# 1. il.geojson'u yenisiyle degistir
print("il.geojson guncelleniyor...")
with open(r"C:\Users\Baykusbieren\Desktop\yeni_il.geojson", encoding="utf-8") as f:
    yeni_il = json.load(f)

# il.geojson Leaflet'te sadece sinir cizgisi olarak kullaniliyor
# Mevcut kod geoJSON katmani olarak yukluyor, MultiPolygon destekli
with open(r"C:\Users\Baykusbieren\Desktop\Gezi Sitesi\assets\il.geojson", "w", encoding="utf-8") as f:
    json.dump(yeni_il, f, ensure_ascii=False, separators=(",", ":"))
print("il.geojson kaydedildi: %d feature" % len(yeni_il["features"]))

# 2. Derecik'i dogru koordinatlarla bul ve duzenle
# Derecik Hakkari'ye bagli, koordinat: lon~43.3-43.6, lat~37.3-37.5
# OSM'de farkli relation ID'si olabilir, isim + bolge filtrele
print("\nDerecik aranıyor...")
query = '[out:json][timeout:30];relation["name"="Derecik"]["admin_level"="8"]["is_in:province"="Hakkari"];out geom;'
req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": query}).encode())
req.add_header("User-Agent", "GezginBirBaykus/1.0")
try:
    resp = urllib.request.urlopen(req, timeout=35, context=CTX)
    data = json.loads(resp.read())
    elements = data.get("elements", [])
    print("Bulunan element:", len(elements))
    if elements:
        for e in elements:
            print("  id:", e.get("id"), "tags:", {k:v for k,v in e.get("tags",{}).items() if k in ["name","is_in","is_in:province","admin_level"]})
except Exception as e:
    print("Hata:", e)

# 3. Daha genis arama - bbox ile Hakkari bolgesinde admin_level=8
print("\nHakkari bbox araması...")
# Hakkari bbox: 43.0-44.8 lon, 37.1-37.7 lat
query2 = '[out:json][timeout:30];relation["admin_level"="8"](37.1,43.0,37.7,44.8);out tags;'
req2 = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": query2}).encode())
req2.add_header("User-Agent", "GezginBirBaykus/1.0")
try:
    resp2 = urllib.request.urlopen(req2, timeout=35, context=CTX)
    data2 = json.loads(resp2.read())
    for e in data2.get("elements", []):
        tags = e.get("tags", {})
        print("  id:%d name:%s" % (e.get("id",0), tags.get("name","?")))
except Exception as e:
    print("Hata:", e)
