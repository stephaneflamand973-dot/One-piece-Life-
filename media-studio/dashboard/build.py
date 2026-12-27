"""Assemble la page privée : build/site/{index.html, studio.json, logo.png, aperçus}.  python3 dashboard/build.py"""
import json, pathlib, shutil, subprocess
R = pathlib.Path(__file__).resolve().parent.parent; S = R/"build/site"; S.mkdir(parents=True, exist_ok=True)
d = json.loads((R/"registry.json").read_text()); jobs = []
for c in d["contenus"]:
    b = R/"build"/f"{c['id']}-tiktok"
    if c["etat"] == "idee": continue
    c["pub"] = json.loads((R/"publications"/f"{c['id']}.json").read_text()); c["video"], c["poster"] = f"{c['id']}.mp4", f"{c['id']}.jpg"
    if (b/"final.mp4").exists():   # sinon l'aperçu déjà en ligne est conservé
        jobs.append(subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-i", b/"final.mp4", "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", S/c["video"]]))
        subprocess.run(["convert", b/"cover.png", "-resize", "540x", "-quality", "82", S/c["poster"]], check=True)
for j in jobs: assert j.wait() == 0
(S/"studio.json").write_text(json.dumps(d, ensure_ascii=False, indent=1)); shutil.copy(R/"dashboard/index.html", S)
subprocess.run(["convert", R/"brand/logo.png", "-resize", "300x", S/"logo.png"], check=True)
print(*sorted(p.name for p in S.iterdir()))
