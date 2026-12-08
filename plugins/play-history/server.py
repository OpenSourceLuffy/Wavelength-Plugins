"""Play history - a Wavelength server plugin: every song played to a listener, kept in plugin-data/play-history."""
import json
import os
import threading
import time


def setup(radio):
    path = os.path.join(radio.data_dir, "history.jsonl")
    lock = threading.Lock()

    def read():
        try:
            with open(path, encoding="utf-8") as f:
                return [json.loads(line) for line in f if line.strip()]
        except (OSError, ValueError):
            return []

    @radio.on("song")
    def song(d):
        if radio.settings().get("songs_only", True) and not d.get("is_song"):
            return
        rec = {"time": round(time.time()), "station": d.get("station"), "station_id": d.get("station_id"),
               "title": d.get("title"), "artist": d.get("artist"), "art": d.get("art")}
        keep = max(10, int(radio.settings().get("keep") or 1000))
        with lock:
            with open(path, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec) + "\n")
            rows = read()
            if len(rows) > keep * 1.2:   # (trimmed now and then, not on every song)
                with open(path + ".tmp", "w", encoding="utf-8") as f:
                    f.writelines(json.dumps(r) + "\n" for r in rows[-keep:])
                os.replace(path + ".tmp", path)

    @radio.route("/recent")
    def recent(req):
        n = max(1, min(500, int(req["query"].get("n", 100))))
        with lock:
            rows = read()
        return {"songs": rows[-n:][::-1]}

    @radio.route("/clear", methods=("POST",))
    def clear(req):
        with lock:
            if os.path.exists(path):
                os.remove(path)
        radio.log("history cleared")
        return {"ok": True}

    radio.log(f"noting songs in {path}")
