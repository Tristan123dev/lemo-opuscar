"""Brain Freeze: score, foley and voice -> out/mix.wav (48 kHz stereo). Every time comes from timeline.json.
usage: .venv/bin/python films/brain-freeze/tools/score.py   (from the library root)
Instruments: music box (pluck.py, modelled), glockenspiel (VCSL, CC0), clarinet (VSCO 2 CE, CC0)."""
import sys, os, json
import numpy as np, soundfile as sf, soxr
LIB = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FILM = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add, limit, lp, hp, bp, noise, t_, env_exp, norm, brown, whoosh, thump, ding, pop, heartbeat

TL = json.load(open(os.path.join(FILM, 'timeline.json')))
L = TL['lines']; DUR = TL['dur']; t0 = lambda i: L[i]['t0']
# the same cut points as film.js (clock())
CUT = dict(mouth=t0(1) - .12, roof=t0(1) + 1.45, vessels=t0(2) - .12, squeeze=t0(2) + 1.6, pull=t0(3), swell=t0(3) + 1.75,
           nerve=t0(4) - .12, brain=t0(5) - .1, face=t0(5) + 1.9, calm=t0(6) - .12, title=t0(6) + 1.5, fix=t0(7) - .12,
           press=t0(7) + 1.0, out=t0(8) - .3)
SIL = (CUT['brain'] - 1.0, CUT['brain'])        # one breath of silence before the turn
N = int(DUR * SR) + SR
mus, fx, vo = (np.zeros((N, 2), np.float32) for _ in range(3))
S.seed(3)

# ───────── music: C major, 100 BPM, 4/4 (bar 2.4 s); C | Am | F | G
BEAT = .6; BAR = 4 * BEAT
CH = [('C', ['C', 'E', 'G']), ('A', ['A', 'C', 'E']), ('F', ['F', 'A', 'C']), ('G', ['G', 'B', 'D'])]
def mbox(at, pitch, dur=1.6, vel=.6, pan=0., gain=1.):
    if SIL[0] - .05 < at < SIL[1]: return
    add(mus, PL.pluck('music_box', pitch, dur, vel=vel), at, gain, pan)
end_theme = CUT['fix']                                   # the theme is held back for the ending
bar = 0
while bar * BAR < end_theme - .1:
    T = bar * BAR; root, tri = CH[bar % 4]
    calm = CUT['brain'] <= T < CUT['fix']                 # after the turn: sparse
    if not calm:
        pat = [tri[0] + '5', tri[1] + '5', tri[2] + '5', tri[1] + '5'] if bar % 2 == 0 else [tri[2] + '5', tri[1] + '5', tri[0] + '6', tri[2] + '5']
        for k, p in enumerate(pat): mbox(T + k * BEAT, p, 1.4, .5 + .12 * (k == 0), pan=-.25 + .5 * (k % 2), gain=.8)
        mbox(T, root + '4', 2.2, .55, gain=.7)
        if T >= CUT['vessels'] - .1:                      # the chain: off-beat eighths join, more urgent
            for k in range(4): mbox(T + k * BEAT + BEAT / 2, tri[k % 3] + '6', .8, .35, pan=.35, gain=.5)
    else:
        mbox(T, root + '4', 2.4, .5, gain=.75)
        mbox(T + 2 * BEAT, tri[2] + '5', 1.6, .35, pan=.3, gain=.6)
    # clarinet: long low notes from the vessels to the turn, and once more after it
    if CUT['vessels'] - .1 <= T < SIL[0] - .1 or calm:
        add(mus, S.note('clarinet', root + '3' if root not in 'AG' else root + '3', BAR * .95, vel=.45, attack=.25), T, .22 if not calm else .16, -.2)
    bar += 1
# the theme, once, whole: E G C' B | A F A C' | G E D G | C (end on the tonic), music box doubled by the glockenspiel an octave up
THEME = [('E5', 1), ('G5', 1), ('C6', 1), ('B5', 1), ('A5', 1), ('F5', 1), ('A5', 1), ('C6', 1), ('G5', 1), ('E5', 1), ('D5', 1), ('G5', 1), ('C5', 3)]
tb = CUT['fix'] + .1; T = tb
TONIC = None
for p, b in THEME:
    mbox(T, p, BEAT * b + 1.2, .62, gain=.9)
    add(mus, S.note('glockenspiel', p[:-1] + str(int(p[-1]) + 1), 1.2, vel=.3), T, .13, .3)
    if b == 3: TONIC = T
    T += BEAT * (.5 if b == 1 else b)   # eighths, then the tonic held
for p, at in [('C4', TONIC), ('C3', TONIC)]: add(mus, S.note('clarinet', 'D3' if p == 'C3' else 'C4', 2.6, vel=.4, attack=.2), at, .18, -.2)
add(mus, S.note('glockenspiel', 'G6', 3, vel=.4), CUT['out'] + 2.4, .16, .4)   # the sparkle as the sky takes the frame
add(mus, S.note('glockenspiel', 'C7', 3, vel=.35), CUT['out'] + 2.9, .13, -.3)
# no harshness at the very start: low-pass the first 1.5 s of the music box (alone)
a = int(1.5 * SR); mus[:a] = np.stack([lp(mus[:a, c], 2200) for c in range(2)], 1) * np.linspace(.6, 1, a)[:, None] + mus[:a] * np.linspace(0, .0, a)[:, None]
s0, s1 = int(SIL[0] * SR), int(SIL[1] * SR); fade = int(.25 * SR)
mus[s0:s0 + fade] *= np.linspace(1, 0, fade)[:, None]; mus[s0 + fade:s1] = 0   # the silence

# ───────── foley (follows the world, softly)
def air(d): return lp(brown(d), 500) * .5
def bed(x, a, b, gain, pan=0.):
    seg = x[: int((b - a) * SR)].copy(); f = int(.08 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f); add(fx, seg, a, gain, pan)
def zap(): d = .5; tt = t_(d); f = 300 + 2200 * (1 - tt / d) ** 2; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .12) + bp(noise(d), 2000, 6000) * env_exp(d, .05) * .4)
def crackle(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 40)):
        at = int(np.random.default_rng(k).random() * (len(x) - 900)); x[at:at + 900] += hp(noise(900 / SR), 3500) * env_exp(900 / SR, .002) * np.random.default_rng(k + 99).random()
    return norm(x) * np.linspace(1, .3, len(x))
def sting(): d = .7; tt = t_(d); return norm(np.sin(2 * np.pi * 1760 * tt) * env_exp(d, .15) * (1 + .5 * np.sin(2 * np.pi * 24 * tt)) + np.sin(2 * np.pi * 2349 * tt) * env_exp(d, .1) * .6)
def squish(): d = .45; return norm(lp(noise(d), 700) * np.sin(np.pi * t_(d) / d) ** 2 * (1 + np.sin(2 * np.pi * 9 * t_(d))))
def chirp(f0=3200):
    d = .16; tt = t_(d); f = f0 + 900 * np.sin(np.pi * tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2)
def lick(): d = .25; return norm(bp(noise(d), 900, 3000) * np.sin(np.pi * t_(d) / d) ** 3)

# outside: soft air, a far bird; the mouth opening
for a, b in [(0, CUT['mouth']), (CUT['face'], CUT['calm']), (CUT['out'], DUR)]: bed(air(b - a + .2), a, b, .05)
for at in [.9, 2.6, CUT['out'] + .8, CUT['out'] + 1.1, CUT['out'] + 3.1]: add(fx, chirp(3000 + 600 * (at % 1)), at, .05, .6)
add(fx, pop(), 1.1, .07)
# inside the mouth
bed(lp(brown(CUT['vessels'] - CUT['mouth'] + .2), 220), CUT['mouth'], CUT['vessels'], .08)
bed(lp(brown(CUT['out'] - CUT['fix'] + .2), 220), CUT['fix'], CUT['out'], .08)
add(fx, whoosh(.5), CUT['mouth'] - .15, .18)
add(fx, whoosh(.6), CUT['roof'] - .55, .14, .2)
add(fx, thump(1, 85), CUT['roof'], .3)
add(fx, crackle(1.2), CUT['roof'] + .05, .07, .3)
# the vessels: a heartbeat bed; the squeeze; the whoomp of the swell and the rush
hb = 1.0 / 1.25
at = CUT['vessels'] + .2
while at < CUT['nerve'] - .3: add(fx, heartbeat(), at, .16 if at < CUT['swell'] else .22); at += hb if at < CUT['swell'] else hb * .8
d = 1.6; tt = t_(d); add(fx, norm(np.sin(2 * np.pi * (180 - 60 * tt / d) * tt) * np.sin(np.pi * tt / d) ** 2) * lp(noise(d), 900) * 0 + norm(np.sin(2 * np.pi * np.cumsum(180 - 70 * tt / d) / SR) * np.sin(np.pi * tt / d) ** 2), CUT['squeeze'], .06)
add(fx, thump(1, 48), CUT['swell'], .4); add(fx, whoosh(1.2), CUT['swell'] + .1, .16)
# the nerve: zap, the skim, a hum; the spark reaches the brain
add(fx, zap(), CUT['nerve'] + .12, .14)
add(fx, whoosh(3.2), CUT['nerve'] + .5, .12, -.2)
bed(lp(brown(CUT['face'] - CUT['nerve'] + .2), 160), CUT['nerve'], CUT['face'], .07)
add(fx, ding(), CUT['brain'], .16)
# after the silence: the first sound is the pain sting on the cut to his face
add(fx, sting(), CUT['face'], .2)
# the calm brain: a low hum
bed(lp(brown(CUT['fix'] - CUT['calm'] + .2), 140), CUT['calm'], CUT['fix'], .05)
# the fix: the tongue presses, the frost melts away
add(fx, squish(), CUT['press'] + .2, .2)
bed(lp(hp(noise(2.0), 2500), 7000) * np.linspace(.6, 0, int(2.0 * SR)), CUT['press'] + .6, CUT['press'] + 2.6, .03)
# the slow licks
for k in range(3): add(fx, lick(), CUT['out'] + .35 + k / 2.4 * 6.283 / 2.4 * 1.0, .05)

# ───────── voice
for l in L:
    x, sr = sf.read(os.path.join(FILM, 'voice', l['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    add(vo, x, l['t0'], .9)

# duck the music and the beds under the voice (-7 dB, smoothed)
env = np.abs(vo[:, 0]); from scipy.ndimage import maximum_filter1d, uniform_filter1d
g = 1 - .55 * (uniform_filter1d(maximum_filter1d(env, int(.25 * SR)), int(.2 * SR)) > .01)
g = uniform_filter1d(g, int(.15 * SR))[:, None]
mix = mus * .62 * g + fx * (.6 + .4 * g) + vo
mix = S.room(mix, size=.35, mix=.12)
mix = np.stack([limit(mix[:, c], .9) for c in range(2)], 1)[: int(DUR * SR)]
os.makedirs(os.path.join(FILM, 'out'), exist_ok=True)
sf.write(os.path.join(FILM, 'out', 'mix.wav'), mix, SR)
json.dump({'cut': CUT, 'tonic': TONIC, 'theme_start': tb}, open(os.path.join(FILM, 'out', 'cues.json'), 'w'), indent=1)
open(os.path.join(FILM, 'out', 'credits_instruments.txt'), 'w').write('\n'.join(S.credits(['glockenspiel', 'clarinet'])) + '\n')
print('mix', round(len(mix) / SR, 3), 's; theme', round(tb, 3), '-> tonic', round(TONIC, 3), '; silence', [round(x, 3) for x in SIL])
