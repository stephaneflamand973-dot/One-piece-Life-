"""Voix off + minutage mot à mot.  python3 voice.py <episode> <variante>
"show" remplace le texte affiché (même nombre de mots ; "~" = mot dit mais non affiché).
Écrit build/<episode>-<variante>/{voice.wav,timeline.json}."""
import sys, os, json, re, difflib, pathlib
import numpy as np, soundfile as sf, sherpa_onnx, onnxruntime as ort, espeakng_loader
from scipy.signal import resample_poly
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

ROOT = pathlib.Path(__file__).resolve().parent.parent
M = pathlib.Path(os.environ.get("STUDIO_MODELS", pathlib.Path.home() / "models"))
SR = 48000
VOICES = "af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis".split()

# Phonèmes espeak -> alphabet d'entraînement de Kokoro v1 (anglais américain)
PH = [("n̩","ᵊn"),("l̩","ᵊl"),("ɚ","əɹ"),("ɝ","ɜɹ"),("oʊ","O"),("eɪ","A"),("aɪ","I"),("aʊ","W"),("ɔɪ","Y"),("dʒ","ʤ"),("tʃ","ʧ"),("ɾ","T"),
      ("ᵻ","ɪ"),("ɐ","ə"),("ː",""),("r","ɹ"),("x","k"),("ɬ","l"),("-"," ")]

class Kokoro:
    """Kokoro appelé directement : aucun mot n'est sauté, contrairement au lexique de sherpa-onnx."""
    def __init__(self, d):
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        self.ph = EspeakBackend("en-us", preserve_punctuation=True, with_stress=True)
        self.tok = {l[0]: int(l[1:]) for l in (d/"tokens.txt").read_text().splitlines() if len(l) > 1}
        self.voices = np.fromfile(d/"voices.bin", dtype=np.float32).reshape(-1, 510, 256)
        o = ort.SessionOptions(); o.intra_op_num_threads = 2
        self.s = ort.InferenceSession(str(d/"model.onnx"), o)
    def __call__(self, text, voice, speed):
        p = self.ph.phonemize([text])[0].strip()
        for x, y in PH: p = p.replace(x, y)
        bad = {c for c in p if c not in self.tok}
        if bad: raise SystemExit(f"Phonèmes inconnus {bad} dans : {text}")
        ids = [self.tok[c] for c in p]
        return self.s.run(["audio"], {"tokens": np.array([[0, *ids, 0]], dtype=np.int64),
            "style": self.voices[VOICES.index(voice), len(ids)][None], "speed": np.array([speed], dtype=np.float32)})[0].squeeze()

def models():
    z = str(M / "sherpa-onnx-zipformer-gigaspeech-2023-12-12") + "/"
    asr = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=z+"encoder-epoch-30-avg-1.int8.onnx",
        decoder=z+"decoder-epoch-30-avg-1.onnx", joiner=z+"joiner-epoch-30-avg-1.int8.onnx", tokens=z+"tokens.txt", num_threads=2)
    return Kokoro(M/"kokoro-multi-lang-v1_0"), asr

def trim(a, sr):
    on = np.where(np.abs(a) > 0.012)[0]
    return a if not len(on) else a[max(0, on[0]-int(.03*sr)): on[-1]+int(.09*sr)]

norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

def align(asr, a, sr, words):
    """Début de chaque mot : reconnaissance vocale, puis interpolation pour les mots non reconnus."""
    s = asr.create_stream(); s.accept_waveform(sr, a); asr.decode_stream(s)
    heard = []
    for tok, t in zip(s.result.tokens, s.result.timestamps):
        if tok[0] in " ▁" or not heard: heard.append([tok.strip(" ▁"), t])
        else: heard[-1][0] += tok
    st = [None]*len(words)
    sm = difflib.SequenceMatcher(None, [norm(w) for w in words], [norm(h[0]) for h in heard], autojunk=False)
    for i, j, n in sm.get_matching_blocks():
        for k in range(n): st[i+k] = heard[j+k][1]
    matched = sum(x is not None for x in st)
    miss = [w for w, x in zip(words, st) if x is None]
    if miss: print('  à écouter :', ' '.join(miss), '| entendu :', s.result.text)
    dur = len(a)/sr
    st[0] = 0.0
    known = [(i, x) for i, x in enumerate(st) if x is not None] + [(len(words), dur)]
    for (i, x), (j, y) in zip(known, known[1:]):
        w = [len(norm(q))+1 for q in words[i:j]]; tot = sum(w); acc = 0
        for k in range(i, j): st[k] = x + (y-x)*acc/tot; acc += w[k-i]
    return st, matched/len(words)

def main(ep, var):
    e = json.loads((ROOT/"episodes"/ep/"episode.json").read_text())
    out = ROOT/"build"/f"{ep}-{var}"; out.mkdir(parents=True, exist_ok=True)
    tts, asr = models()
    audio, lines, t, hit = [], [], 0.0, []
    def push(x):
        nonlocal t; audio.append(x); t += len(x)/SR
    push(np.zeros(int(.12*SR)))
    for ln in e["lines"]:
        ln = {**ln, **ln.get("variants", {}).get(var, {})}
        v = e["voices"][ln.get("voice", "narrator")]
        p = v.get("pitch", 1)   # > 1 : voix plus aiguë, même durée
        a = trim(tts(ln["say"], v["id"], v.get("speed", 1.1)*ln.get("speed", 1)/p), 24000)
        if p != 1: a = resample_poly(a, 100, round(100*p))
        a = resample_poly(a, 2, 1)
        words = ln["say"].split()
        st, r = align(asr, resample_poly(a, 1, 3).astype(np.float32), 16000, words); hit.append(r)
        a = a/ (np.sqrt(np.mean(a**2))+1e-9) * .09
        shown = ln.get("show", ln["say"]).split()
        if len(shown) != len(words): raise SystemExit(f"{ln['id']}: 'show' et 'say' doivent avoir le même nombre de mots")
        lines.append({"id": ln["id"], "start": t, "end": t+len(a)/SR, "voice": ln.get("voice", "narrator"),
                      "fx": v.get("fx"), "words": [{"w": w, "t": t+x} for w, x in zip(shown, st) if w != "~"]})
        push(a); push(np.zeros(int(ln.get("gap", .16)*SR)))
    push(np.zeros(int(e.get("tail", .5)*SR)))
    a = np.concatenate(audio); sf.write(out/"voice.wav", np.clip(a, -1, 1), SR)
    (out/"timeline.json").write_text(json.dumps({"duration": t, "variant": var, "lines": lines}, ensure_ascii=False))
    n = sum(len(l["words"]) for l in lines)
    print(f"{ep}-{var}: {t:.1f}s, {n} mots, {n/t*60:.0f} mots/min, alignement {np.mean(hit):.0%} (min {min(hit):.0%})")

main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "tiktok")
