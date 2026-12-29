"""Load the base exercise library into AHT Fitness (owner/agent tool, never part of the app).

  python tools/load_exercises.py --base URL --csv ejercicios.csv [--dataset base] [--apply]

CSV columns: name, muscle_group, pattern, video_url (muscle_group: a key such as "deltoides_medio" or its label "Deltoides medio").
Needs an admin session token in the environment variable PB_SUPERUSER_TOKEN (never on the command line).
Default is a DRY RUN: it checks the file and prints a summary; nothing is saved without --apply.
--apply updates the base library of that dataset: same name = updated, new names = added, names no longer in the file = ARCHIVED
(never deleted, so routines that use them keep working). Base exercises have no nutritionist: every nutritionist sees them, read-only.
The client's own list stays outside this public repository.
"""
import argparse, csv, json, os, sys, unicodedata, urllib.error, urllib.parse, urllib.request

ap = argparse.ArgumentParser()
ap.add_argument("--base", required=True)
ap.add_argument("--csv", required=True)
ap.add_argument("--dataset", default="base")
ap.add_argument("--apply", action="store_true")
args = ap.parse_args()
TOKEN = os.environ.get("PB_SUPERUSER_TOKEN", "")
if not TOKEN:
    sys.exit("Set PB_SUPERUSER_TOKEN (an admin session token) first.")

GROUPS = ["pectoral", "espalda", "biceps", "triceps", "deltoides_anterior", "deltoides_medio", "deltoides_posterior",
          "cuadriceps", "isquiosurales", "gluteo", "abdomen", "pantorrilla", "trapecio", "aductor", "otro"]


def key(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower().strip()
    return "_".join(s.replace("-", " ").replace("_", " ").split())


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(args.base + path, data=data, method=method, headers={"Authorization": TOKEN, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} {path.split('?')[0]} -> {e.code} {e.read().decode()[:300]}")


rows, errors, seen = [], [], set()
with open(args.csv, encoding="utf-8-sig", newline="") as f:
    for i, r in enumerate(csv.DictReader(f), start=2):
        name = " ".join(unicodedata.normalize("NFC", r.get("name") or "").split())   # one way to write accents
        group = key(r.get("muscle_group"))
        video = (r.get("video_url") or "").strip()
        if not name:
            errors.append(f"Line {i}: no name."); continue
        if len(name) > 120:
            errors.append(f"Line {i}: name longer than 120 characters."); continue
        if group not in GROUPS:
            errors.append(f"Line {i}: unknown muscle group {r.get('muscle_group')!r}."); continue
        if video and not (video.startswith("https://") or video.startswith("http://")):
            errors.append(f"Line {i}: the video must start with https:// (got {video[:40]!r})."); continue
        if name.lower() in seen:
            errors.append(f"Line {i}: {name!r} is repeated."); continue
        seen.add(name.lower())
        rows.append({"name": name, "muscle_group": group, "pattern": " ".join(unicodedata.normalize("NFC", r.get("pattern") or "").split())[:80], "video_url": video})
if errors:
    print("\n".join(errors)); sys.exit(f"{len(errors)} problem(s); nothing saved.")

flt = f'nutritionist = "" && dataset = "{args.dataset}"'
have, page = {}, 1
while True:
    r = call("GET", f"/api/collections/exercises/records?perPage=200&page={page}&filter={urllib.parse.quote(flt)}")
    for x in r["items"]:
        have[unicodedata.normalize("NFC", x["name"]).lower()] = x   # older loads may hold decomposed accents
    if page >= r["totalPages"]:
        break
    page += 1
new = [x for x in rows if x["name"].lower() not in have]
upd = [x for x in rows if x["name"].lower() in have]
gone = [x for k, x in have.items() if k not in seen and not x.get("archived_at")]
print(f"{len(rows)} exercises in the file: {len(new)} new, {len(upd)} updated, {len(gone)} archived (no longer in the file). "
      f"{sum(1 for x in rows if x['video_url'])} with a video.")
if not args.apply:
    sys.exit("Dry run: nothing saved. Add --apply to save.")
for x in new:
    call("POST", "/api/collections/exercises/records", {**x, "dataset": args.dataset})
for x in upd:
    call("PATCH", f"/api/collections/exercises/records/{have[x['name'].lower()]['id']}", {**x, "archived_at": ""})
for x in gone:
    call("PATCH", f"/api/collections/exercises/records/{x['id']}", {"archived_at": "2000-01-01 00:00:00.000Z"})
print("Saved.")
