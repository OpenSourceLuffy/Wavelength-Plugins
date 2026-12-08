#!/usr/bin/env python3
"""Zips every plugin in plugins/ into dist/ and writes index.json - the source Wavelength reads.
Run it after changing a plugin (and bump its version), then commit dist/ and index.json."""
import hashlib, json, os, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(ROOT, "dist"), exist_ok=True)
plugins = []
for pid in sorted(os.listdir(os.path.join(ROOT, "plugins"))):
    base = os.path.join(ROOT, "plugins", pid)
    if pid.startswith((".", "_")) or not os.path.isfile(os.path.join(base, "plugin.json")):
        continue
    with open(os.path.join(base, "plugin.json"), encoding="utf-8") as f:
        m = json.load(f)
    assert m["id"] == pid, f"{pid}: plugin.json says id {m['id']}"
    name = f"{pid}-{m['version']}.zip"
    out = os.path.join(ROOT, "dist", name)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
        for folder, dirs, files in os.walk(base):
            dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d != "__pycache__")
            for fn in sorted(files):
                if fn.startswith("."):
                    continue
                full = os.path.join(folder, fn)
                info = zipfile.ZipInfo(os.path.relpath(full, base).replace(os.sep, "/"), (2026, 1, 1, 0, 0, 0))   # (same zip every time)
                info.compress_type = zipfile.ZIP_STORED   # (stored: the same bytes with any zlib)
                with open(full, "rb") as fh:
                    z.writestr(info, fh.read())
    with open(out, "rb") as fh:
        sha = hashlib.sha256(fh.read()).hexdigest()
    plugins.append({k: m[k] for k in ("id", "name", "version", "description", "author", "url", "min_wavelength") if m.get(k)}
                   | {"page": bool((m.get("page") or {}).get("js") or (m.get("page") or {}).get("css")), "server": bool(m.get("server")),
                      "download": f"dist/{name}", "sha256": sha})
    print(f"{pid} {m['version']}")
keep = {p["download"].split("/")[1] for p in plugins}
for fn in os.listdir(os.path.join(ROOT, "dist")):
    if fn.endswith(".zip") and fn not in keep:
        os.remove(os.path.join(ROOT, "dist", fn))
with open(os.path.join(ROOT, "index.json"), "w", encoding="utf-8") as f:
    json.dump({"name": "Wavelength plugins", "plugins": plugins}, f, indent=2)
    f.write("\n")
