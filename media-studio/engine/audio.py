"""Musique, bruitages et mixage, tous synthétisés ici (aucun échantillon externe).
python3 audio.py <episode> <variante>  ->  build/…/final.mp4"""
import sys, json, pathlib, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000; R = np.random.default_rng(7)
T = lambda d: np.arange(int(d*SR))/SR
sin = lambda f, t: np.sin(2*np.pi*f*t)
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "high", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(o, hi, "low", fs=SR, output="sos"), x)
    return x
noise = lambda d: R.standard_normal(int(d*SR))
def sweep(f0, f1, d, c=1): t = T(d); f = f0+(f1-f0)*(t/d)**c; return np.sin(2*np.pi*np.cumsum(f)/SR)
dec = lambda d, k: np.exp(-T(d)*k)
def seq(ev, d):
    o = np.zeros(int(d*SR))
    for at, x in ev: i = int(at*SR); n = min(len(x), len(o)-i); o[i:i+n] += x[:n]
    return o
bell = lambda f, d=1.2, k=4: (sin(f, T(d))+.45*sin(f*2.01, T(d))+.2*sin(f*3.02, T(d)))*dec(d, k)*.5
thud = lambda f=70, d=.35: (sweep(f*2.4, f, d, .3)*dec(d, 11)+filt(noise(d), 80, 900)*dec(d, 40)*.6)
FX = dict(
 whoosh=lambda: filt(noise(.32), 500, 5000)*np.sin(np.pi*np.linspace(0, 1, int(.32*SR)))**2*.35,
 boom=lambda: sweep(140, 34, 1.3, .25)*dec(1.3, 3.4)+filt(noise(1.3), 40, 500)*dec(1.3, 8)*.5,
 hit=lambda: thud(85, .4), stamp=lambda: thud(60, .4)*1.2+seq([(0, filt(noise(.06), 1500)*dec(.06, 70)*.5)], .4),
 pop=lambda: sweep(420, 980, .09)*dec(.09, 30)*.8, send=lambda: seq([(0, sweep(500, 1300, .12)*dec(.12, 20)*.7), (.07, sweep(900, 1700, .1)*dec(.1, 28)*.5)], .25),
 ding=lambda: seq([(0, bell(1318)), (.1, bell(1760))], 1.4)*.8, chime=lambda: seq([(0, bell(784, 1, 5)), (.16, bell(1046, 1.1, 4))], 1.4)*.8,
 blip=lambda: seq([(0, np.sign(sin(880, T(.09)))*.25), (.14, np.sign(sin(660, T(.12)))*.25)], .3),
 buzz=lambda: seq([(k, np.tanh(3*sin(155, T(.28)))*(.6+.4*sin(38, T(.28)))*.35) for k in (0, .4)], .8),
 knock=lambda: seq([(k, thud(150, .22)*1.3) for k in (0, .42, .84)], 1.3),
 alarm=lambda: np.concatenate([np.tanh(2*sweep(520, 920, .55))*.4, np.tanh(2*sweep(920, 520, .55))*.4]*2)*np.linspace(1, .15, int(.55*SR)*4),
 ring=lambda: seq([(0, (sin(880, T(.8))+sin(1108, T(.8)))*(np.sin(2*np.pi*22*T(.8)) > 0)*.4)], .9),
 phonering=lambda: seq([(i*.13, bell(f, .35, 9)) for i, f in enumerate([988, 1319, 1568, 1319]*3)], 2.0)*.8,
 riser_stop=lambda: filt(noise(.12), 800, 6000)*dec(.12, 25)*.6, type=lambda: seq([(i*.075+R.random()*.025, filt(noise(.03), 1800, 7000)*dec(.03, 120)*1.2) for i in range(15)], 1.3),
 ping=lambda: bell(1200, 1.6, 2.5)*.7, tick=lambda: seq([(i*.5, filt(noise(.03), 2500)*dec(.03, 150)*(1.2 if i % 2 else .8)) for i in range(6)], 3.2),
 rumble=lambda: filt(noise(2), 30, 160, 3)*np.sin(np.pi*np.linspace(0, 1, int(2*SR)))*2.2, bird=lambda: seq([(k, sweep(a, b, .11)*np.hanning(int(.11*SR))*.35) for k, a, b in ((.2, 2600, 3600), (.36, 3500, 2700), (.52, 2800, 3900), (1.1, 2600, 3500))], 1.5),
 shine=lambda: seq([(i*.055, bell(f, .8, 6)*.4) for i, f in enumerate([1046, 1318, 1568, 2093, 2637])], 1.2),
 powerdown=lambda: np.concatenate([thud(110, .12), sweep(360, 28, .9, .5)*dec(.9, 2)*.7]), click=lambda: seq([(0, filt(noise(.04), 700, 6000)*dec(.04, 90)*1.3), (.09, thud(180, .1)*.6)], .25),
 sting=lambda: sum(sin(f*(1+.004*np.sin(2*np.pi*7*T(1.6))), T(1.6)) for f in (622, 659, 932, 988))*np.linspace(0, 1, int(1.6*SR))**.4*dec(1.6, 1.8)*.17,
 heart=lambda: seq([(k, thud(48, .3)*1.4) for k in (0, .24, 1.0, 1.24)], 1.7), step=lambda: seq([(k, thud(95, .15)*.8) for k in (0, .42, .84)], 1.1),
 runstep=lambda: seq([(i*.2, thud(110, .13)*.9) for i in range(8)], 1.8), rain=lambda: filt(noise(2.2), 1200, 8000)*np.sin(np.pi*np.linspace(0, 1, int(2.2*SR)))**.6*.16,
 brake=lambda: filt(noise(1.0), 900, 4500)*dec(1.0, 3.5)*.45+filt(noise(1.0), 40, 160)*.8*dec(1.0, 1.5))
hz = lambda n: 440*2**((n-69)/12)

def music(mood, D):
    n = int(D*SR)+SR; o = np.zeros(n)
    def add(at, x):
        i = int(at*SR)
        if i < n: m = min(len(x), n-i); o[i:i+m] += x[:m]
    def pad(notes, d, a=.05, br=900):
        t = T(d+.8); e = np.clip(t/.7, 0, 1)*np.clip((d+.8-t)/.8, 0, 1)
        return filt(sum(((t*hz(k)*q) % 1-.5) for k in notes for q in (.997, 1.004)), 90, br)*e*a
    piano = lambda k, d=1.8, v=1: filt((sin(hz(k), T(d))+.35*sin(2*hz(k), T(d))+.12*sin(3*hz(k), T(d)))*dec(d, 2.6)*np.clip(T(d)/.006, 0, 1), None, 2600)*.16*v
    if mood == "tension":
        b = 60/126
        for i, bar in enumerate(np.arange(0, D, b*4)):
            r = [38, 38, 34, 36][i//2 % 4]; add(bar, pad([r+12, r+19, r+24], b*4, .045, 700+300*(i % 4)))
            for s in range(8):
                x = T(b*.45); add(bar+s*b/2, filt(np.tanh(2*(((x*hz(r+(12 if s in (3, 6) else 0))) % 1)-.5)), None, 420+bar/D*500)*np.exp(-x*9)*.34)
                add(bar+s*b/2, filt(noise(.03), 6000)*dec(.03, 130)*(.10 if s % 2 else .05))
            for s in (0, 2): add(bar+s*b, thud(52, .3)*.38)
    elif mood == "mystery":
        b = 60/92; mel = [81, 80, 76, 72, 81, 84, 80, 76]
        for i, bar in enumerate(np.arange(0, D, b*4)):
            r = [45, 45, 41, 44][i % 4]; add(bar, pad([r, r+7, r+12, r+15 if r != 41 else r+16], b*4, .04, 600))
            for s in range(4): add(bar+s*b, bell(hz(mel[(i*3+s*(1+i % 2)) % 8]), 1.8, 2.6)*.075)
            add(bar, thud(45, .4)*.45); add(bar+b*.38, thud(45, .3)*.3)
            for s in range(8): add(bar+s*b/2, filt(noise(.025), 5000)*dec(.025, 160)*.05)
    else:
        b = 60/76; ch = [[53, 57, 60, 64], [52, 55, 60, 64], [50, 53, 57, 60], [48, 52, 55, 59], [46, 50, 53, 57], [48, 53, 55, 60]]
        for i, bar in enumerate(np.arange(0, D, b*4)):
            c = ch[i % 6]; add(bar, pad([c[0]-12, *c], b*4, .022, 1100)); add(bar, piano(c[0]-12, 3, 1.1))
            for s, k in enumerate([0, 1, 2, 3, 2, 1, 2, 3]): add(bar+s*b/2+R.random()*.012, piano(c[k]+12, 1.9, .75+.25*(s % 4 == 0)))
            if i % 2: add(bar+b*2, piano(c[3]+19, 2.6, .8)); add(bar+b*3, piano(c[2]+24, 2.6, .7))
    ir = noise(1.6)*dec(1.6, 4.2); ir /= np.sqrt((ir**2).sum())
    w = fftconvolve(o, ir)[:n]; o = o*.8+w*.35
    return o/np.sqrt(np.mean(o**2))*.05

def vfx(x, kind):
    if kind == "phone": x = np.tanh(filt(x, 420, 3200, 4)*2.6)/1.7
    if kind == "tape":
        t = np.arange(len(x)); x = np.interp(t+50*np.sin(2*np.pi*.9*t/SR)+6*np.sin(2*np.pi*7*t/SR), t, x)
        x = np.tanh(filt(x, 280, 4200, 3)*2)/1.4 + filt(noise(len(x)/SR+.01)[:len(x)], 1500, 7000)*.006
    if kind == "robot": x = filt(x*(.45+.55*np.sign(sin(62, np.arange(len(x))/SR))), 220, 5200)*1.1
    return x

def main(ep, var):
    B = ROOT/"build"/f"{ep}-{var}"; e = json.loads((ROOT/"episodes"/ep/"episode.json").read_text()); tl = json.loads((B/"timeline.json").read_text())
    L = {l["id"]: l for l in tl["lines"]}
    def at(c):
        if c == "0": return 0.0
        i, _, k = c.partition(":"); return L[i]["end"] if k == "end" else L[i]["words"][int(k or 0)]["t"]
    v, _ = sf.read(B/"voice.wav"); n = len(v); D = n/SR
    for l in tl["lines"]:
        if l["fx"]: a, b = int(l["start"]*SR), int(l["end"]*SR); v[a:b] = vfx(v[a:b], l["fx"])
    if isinstance(e["mood"], str): m = music(e["mood"], D)[:n]
    else:   # [[repère, ambiance], …] : fondu d'environ une seconde entre deux ambiances
        m = np.zeros(n); q = [int(at(c)*SR) for c, _ in e["mood"]]+[n]; f = 24000; h = np.hanning(2*f+1); h /= h.sum()
        for (_, mo), a, b in zip(e["mood"], q, q[1:]):
            w = np.zeros(n); w[a:b] = 1; m += music(mo, D)[:n]*fftconvolve(np.pad(w, f, "edge"), h, "valid")[:n]
    env = np.convolve(np.abs(v), np.ones(4800)/4800, "same"); duck = 1-.5*np.clip(env/.03, 0, 1)
    g = np.ones(n)
    for a, b in e.get("silence", []): g[int(at(a)*SR):int(at(b)*SR)] = .04
    k = int(.09*SR); g = np.convolve(np.pad(g, k, "edge"), np.hanning(2*k+1)/np.hanning(2*k+1).sum(), "valid")[:n]
    m = m*duck*g*np.clip((D-np.arange(n)/SR)/.5, 0, 1)
    s = np.zeros(n+SR*4)
    def put(t, x, gain): i = int(max(0, t)*SR); s[i:i+len(x)] += x[:len(s)-i]*gain
    src = (ROOT/"episodes"/ep/"scenes.js").read_text(); cuts = re.findall(r"\['\w+','([\w:]+)'", src[src.index("const EPISODE"):src.index("hud:")])
    for i, c in enumerate(cuts[1:]): put(at(c)-.14, FX["whoosh"](), .55 if i % 2 else .4)
    for c, name, gain in e["sfx"]: put(at(c)-(.02 if c != "0" else 0), FX[name](), gain*.26)
    mix = v+m+s[:n]; mix /= max(1, np.abs(mix).max()/.95); sf.write(B/"mix.wav", mix, SR)
    flt = "loudnorm=I=-14:TP=-1.5:LRA=9"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", B/"mix.wav", "-af", flt+":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}")+1])
    flt += f":measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", B/"video.mp4", "-i", B/"mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", flt+",aresample=192000,alimiter=limit=0.78:attack=2:release=60:level=false", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", B/"final.mp4"], check=True)
    print(B/"final.mp4")
main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "tiktok")
