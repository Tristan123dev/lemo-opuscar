"""Line timings from the measured voice files -> timeline.json (the one clock the picture, subtitles and score all read).
usage: python3 tools/timeline.py   (from the project folder)"""
import json
d = json.load(open('voice/dur.json'))
lines = {l['id']: l['text'] for l in json.load(open('lines.json'))}
# silence before each line (s): at least 0.6 s so every subtitle holds >= its spoken length + 0.6 s;
# longer before the turn (l6) and the fix (l8)
gap = {'l1': .5, 'l2': .6, 'l3': .6, 'l4': .6, 'l5': .6, 'l6': .9, 'l7': .7, 'l8': .9, 'l9': .6}
t, out = 0, []
for k in ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9']:
    t += gap[k]
    out.append({'id': k, 't0': round(t, 3), 't1': round(t + d[k], 3), 'text': lines[k]})
    t += d[k]
dur = round(t + 2.6, 3)   # the crane up into the sky after the last line
json.dump({'lines': out, 'dur': dur}, open('timeline.json', 'w'), indent=1)
for x in out: print(x['id'], x['t0'], x['t1'])
print('dur', dur)
