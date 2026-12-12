"""Turn the PixelLab paperdoll export (Hodočasnik + Hodočasnica) into the game's wardrobe folder.

usage: python3 -I izvoz_ormara.py <pixellab_export_root> <out_dir>
  pixellab_export_root holds hodocasnik/ and hodocasnica/ unpacked from
  https://api.pixellab.ai/mcp/characters/<id>/outfit (outfit.json + bare/ + items/)
  out_dir becomes likovi/ormar-ghibli/ in the repo.

Writes <lik>/baza/... and <lik>/predmeti/<predmet>/... (south + east rotations, east animation frames;
west is the east picture mirrored) and ormar.json describing items, outfit sets and the layering rules.
"""
import hashlib, json, os, re, shutil, sys, unicodedata

SRC, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from kompleti_anim_helpers import OCISTI_TIRKIZ
KOMPLETI = json.load(open(os.path.join(HERE, "kompleti_mapa.json")))
KOZA = json.load(open(os.path.join(HERE, "koza.json")))

LIKOVI = {
    "hodocasnik": {"ime": "Hodočasnik", "pixellab_id": "c11b55fe-a604-47b4-8f1a-637641bff688"},
    "hodocasnica": {"ime": "Hodočasnica", "pixellab_id": "1118dd99-8db9-4801-aebe-bdcc01a80d0a"},
}
# failed or superseded PixelLab items that are not part of the wardrobe
IZOSTAVI = {"eb05266f", "e92a0bac", "81a7c371", "41d8cf9a", "08c2b4dd:hair", "854265f9", "91bde245",
            "a93fdc88", "7058113a", "75a55a87", "7b5ca34b", "b170bb1f", "466111f1"}
BRADE = {"ddbc0dcd", "ab7a7e74", "4af71f13", "15e03901"}
AUREOLE = {"a285b2af", "7c31de45"}
SKRIVA_KOSU = {"155ebf11", "d5185843", "1ba786a0", "6dfa8f34", "adebc448"}
STAP_IZA = {"fae78d02", "f7da4d56", "d76cbe10", "83570103", "d85a22fb", "401d355b", "6a50cec6",
            "ca036a52:held", "08c2b4dd:held"}
STAP_SPRIJEDA = {"5d0f0ee3", "8e9f8ad4"}
UTOR = {"hair": "kosa", "head": "pokrivalo", "top": "gornji", "bottoms": "donji", "shoes": "obuca",
        "shoulders": "ogrtac", "back": "ruksak", "waist": "pojas", "hands": "u_ruci", "held": "u_ruci"}
REDOSLIJED = ["stap_iza", "baza", "donji", "obuca", "gornji", "pojas", "ruksak", "u_ruci", "ogrtac",
              "kosa", "brada", "pokrivalo", "aureola"]

def slug(s):
    s = s.replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def key_of(item_id):
    return item_id[:8] + (":" + item_id.split(":")[1] if ":" in item_id else "")

def copy(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)

manifest = {
    "verzija": 1,
    "stil": "Ghibli chibi, PixelLab",
    "platno": {"sirina": 256, "visina": 256},
    "smjerovi": {"south": "sprijeda (ormar)", "east": "bočno, lik ide udesno", "west": "east zrcaljeno vodoravno"},
    "redoslijed_crtanja": REDOSLIJED,
    "pravila": {
        "brada": "brade i brkovi su vlastiti utor (brada), crtaju se odmah iza kose",
        "skriva_kosu": "pokrivala s skriva_kosu=true (veo, marame, kukuljice) potpuno skrivaju kosu",
        "kosa_pod_kapom": "uz ostala pokrivala režu se pikseli kose iznad obrisa pokrivala u svakom stupcu",
        "stapovi": "dugi štapovi (stap=iza) crtaju se iza tijela, kratki štapovi za hodanje (stap=sprijeda) ispred; "
                   "PixelLab ih u pokretu crta u komadima, pa se crta cijeli štap s bočne slike pomaknut za pokretom ruke",
        "vožnja": "u vožnji se predmeti iz ruku ne crtaju; dijelovi ruksaka ispred tijela se brišu; petlja vožnje počinje od okvira 2 (0-1 je sjedanje)",
        "rublje": "gdje se kroz odjeću u pokretu vidi bijelo donje rublje baze, popuni se bojom okolne odjeće",
        "zalutali_pikseli": "dijelovi predmeta koji ne dodiruju tijelo brišu se (osim predmeta u rukama)",
        "tjeme": "kad kosa pokriva tjeme, brišu se pikseli baze koji vire iznad gornjeg ruba kose (do 6 redova od vrha glave); "
                 "brade i tonzura ne pokrivaju tjeme pa se baza ne dira",
        "tirkizni_pikseli": "na predmetima s ocisti_tirkiz=true nekoliko zalutalih tirkiznih piksela na rubu boja se u tamni ton predmeta; "
                            "isto vrijedi za svu kosu",
    },
    "koza": KOZA,
    "oci": {"pravilo": "na bazi su zelenkasti samo pikseli šarenice; mijenja im se nijansa, svjetlina ostaje",
            "boje": {"plave": "hue 216°", "smeđe": "hue 30°", "sive": "hue 216°, niska zasićenost", "zelene": "izvorne"}},
    "likovi": {},
    "kompleti": [],
}

for lik, info in LIKOVI.items():
    o = json.load(open(f"{SRC}/{lik}/outfit.json"))
    anims = {}
    for a in o["animations"]:
        s = slug(a["name"])
        frames = a["directions"].get("east", {}).get("frames", 0)
        anims[a["folder"]] = (s, a["name"], frames, set(a["directions"].get("east", {}).get("items_on", [])))
    base_out = f"{OUT}/{lik}/baza"
    for v in ("south", "east"):
        copy(f"{SRC}/{lik}/bare/rotations/{v}.png", f"{base_out}/{v}.png")
    for folder, (s, name, n, _) in anims.items():
        for i in range(n):
            copy(f"{SRC}/{lik}/bare/animations/{folder}/east/frame_{i:03d}.png", f"{base_out}/{s}/{i:02d}.png")
    entry = {"ime": info["ime"], "pixellab_id": info["pixellab_id"],
             "baza": {"mapa": f"{lik}/baza",
                      "animacije": {s: {"ime": name, "okviri": n,
                                        "petlja_od": 0 if s.startswith("hod") else 2}
                                    for s, name, n, _ in anims.values()}},
             "predmeti": []}
    for it in o["items"]:
        key = key_of(it["item_id"])
        if key in IZOSTAVI or key[:8] in IZOSTAVI:
            continue
        utor = "brada" if key[:8] in BRADE else "aureola" if key[:8] in AUREOLE else UTOR.get(it["slot"], it["slot"])
        mapa = f"{lik}/predmeti/{utor}-{slug(it['name'])}-{key[:8]}"
        src_dir = f"{SRC}/{lik}/{it['folder']}"
        for v in ("south", "east"):
            p = f"{src_dir}/rotations/{v}.png"
            if os.path.exists(p):
                copy(p, f"{OUT}/{mapa}/{v}.png")
        on = []
        for folder, (s, name, n, items_on) in anims.items():
            if it["item_id"] not in items_on:
                continue
            for i in range(n):
                p = f"{src_dir}/animations/{folder}/east/frame_{i:03d}.png"
                if os.path.exists(p):
                    copy(p, f"{OUT}/{mapa}/{s}/{i:02d}.png")
            on.append(s)
        p = {"id": key, "utor": utor, "ime": it["name"], "opis": it["description"], "mapa": mapa,
             "animacije": sorted(on)}
        if key[:8] in SKRIVA_KOSU:
            p["skriva_kosu"] = True
        elif it.get("covers_hair"):
            p["reze_kosu"] = True
        if key[:8] in OCISTI_TIRKIZ:
            p["ocisti_tirkiz"] = True
        if key in STAP_IZA or key[:8] in STAP_IZA:
            p["stap"] = "iza"
        if key[:8] in STAP_SPRIJEDA:
            p["stap"] = "sprijeda"
        entry["predmeti"].append(p)
    manifest["likovi"][lik] = entry

for k in KOMPLETI:
    out = {"lik": k["lik"], "ime": k["ime"], "predmeti": k["sloj"]}
    if k.get("oci"):
        out["oci"] = k["oci"]
    if k.get("ime_iz_koda"):
        out["ime_iz_koda"] = True  # shown under the name the player typed, so the public files never name it
    if k.get("kod_sha256"):
        out["kod_sha256"] = k["kod_sha256"]
    elif k.get("kod"):
        # the repo is public: keep only the hash; the game hashes what the player types and compares
        out["kod_sha256"] = hashlib.sha256(k["kod"].strip().lower().encode()).hexdigest()
    manifest["kompleti"].append(out)

json.dump(manifest, open(f"{OUT}/ormar.json", "w"), ensure_ascii=False, indent=1)
n_items = sum(len(v["predmeti"]) for v in manifest["likovi"].values())
print("predmeta:", n_items, "kompleta:", len(manifest["kompleti"]))
