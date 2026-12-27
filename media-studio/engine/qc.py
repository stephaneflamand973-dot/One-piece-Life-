"""Contrôle qualité automatique + sous-titres.  python3 qc.py <episode> <variante>  (code 1 si un point bloquant échoue)"""
import sys, json, subprocess, pathlib, re, difflib, os
import numpy as np, sherpa_onnx
ROOT = pathlib.Path(__file__).resolve().parent.parent
ep, var = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "tiktok"
B = ROOT/"build"/f"{ep}-{var}"; F = str(B/"final.mp4"); tl = json.loads((B/"timeline.json").read_text())
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
p = json.loads(run("ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", F).stdout)
v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = next(s for s in p["streams"] if s["codec_type"] == "audio"); d = float(p["format"]["duration"])
r = run("ffmpeg", "-hide_banner", "-i", F, "-vf", "scale=270:-2,blackdetect=d=0.4:pix_th=0.03,freezedetect=n=0.0005:d=1.5", "-af", "ebur128=peak=true,silencedetect=n=-45dB:d=1.2", "-f", "null", "-").stderr
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]); peak = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
# Relecture : la voix finale, musique comprise, est réécoutée par la reconnaissance vocale
z = os.environ.get("STUDIO_MODELS", os.path.expanduser("~/models"))+"/sherpa-onnx-zipformer-gigaspeech-2023-12-12/"
asr = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=z+"encoder-epoch-30-avg-1.int8.onnx", decoder=z+"decoder-epoch-30-avg-1.onnx", joiner=z+"joiner-epoch-30-avg-1.int8.onnx", tokens=z+"tokens.txt", num_threads=3)
pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", F, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
heard = []
for l in tl["lines"]:
    s = asr.create_stream(); s.accept_waveform(16000, pcm[int(max(0, l["start"]-.1)*16000):int((l["end"]+.15)*16000)]); asr.decode_stream(s); heard += s.result.text.lower().split()
n = lambda w: re.sub(r"[^a-z]", "", w.lower()); want = [n(w["w"]) for l in tl["lines"] for w in l["words"] if n(w["w"])]
ok = sum(m.size for m in difflib.SequenceMatcher(None, want, [n(h) for h in heard], autojunk=False).get_matching_blocks())/len(want)
C = [("1080x1920", (v["width"], v["height"]) == (1080, 1920), f"{v['width']}x{v['height']}"), ("30 images/s", v["r_frame_rate"] == "30/1", v["r_frame_rate"]), ("H.264 + AAC", (v["codec_name"], a["codec_name"]) == ("h264", "aac"), ""),
     ("durée 61 à 180 s", 61 <= d <= 180, f"{d:.1f} s"), ("volume -14 LUFS (±1)", abs(lufs+14) <= 1, f"{lufs}"), ("pas de saturation", peak <= -.9, f"{peak} dBTP"),
     ("aucun écran noir", "black_start" not in r, ""), ("aucune image figée", "freeze_start" not in r, ""), ("aucun trou sonore", "silence_start" not in r, ""), ("voix comprise à 88 % ou plus", ok >= .88, f"{ok:.0%}")]
ts = lambda x: f"{int(x//3600):02}:{int(x//60%60):02}:{int(x%60):02},{int(x%1*1000):03}"
(B/"captions.srt").write_text("\n".join(f"{i+1}\n{ts(l['start'])} --> {ts(l['end'])}\n{' '.join(w['w'] for w in l['words'])}\n" for i, l in enumerate(tl["lines"])))
(B/"qc.json").write_text(json.dumps([{"point": q, "ok": bool(o), "valeur": x} for q, o, x in C], ensure_ascii=False, indent=1))
print(f"--- {ep}-{var}"); [print("OK " if o else "KO ", q, x) for q, o, x in C]; sys.exit(not all(o for _, o, _ in C))
