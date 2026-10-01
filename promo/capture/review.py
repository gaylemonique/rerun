"""Contact sheets of a capture clip at chosen moments: python3 capture/review.py main out.png 3.2 5.0 ...
Times are seconds from the clip's first frame; 'marks' instead lists each chapter mark + 1.2s."""
import json, subprocess, sys
clip, out, *times = sys.argv[1:]
data = json.load(open(f"build/capture/{clip}/events.json"))
frames = data["frames"]
t0 = frames[0]["t"]
if times == ["marks"]:
    times = [e["t"] - t0 + 1.2 for e in data["events"] if e["type"] == "mark"]
    print(" ".join(f'{e["chapter"]}@{e["t"]-t0:.1f}' for e in data["events"] if e["type"] == "mark"))
times = [float(x) for x in times]
pick = []
for t in times:
    best = max((f for f in frames if f["t"] - t0 <= t), key=lambda f: f["t"], default=frames[0])
    pick.append(f'build/capture/{clip}/f{best["i"]:05d}.jpg')
args = ["ffmpeg", "-loglevel", "error", "-y"]
for p in pick:
    args += ["-i", p]
flt = "".join(f"[{i}]scale=390:-1,pad=390:810[v{i}];" for i in range(len(pick)))
flt += "".join(f"[v{i}]" for i in range(len(pick))) + f"hstack=inputs={len(pick)}"
subprocess.run(args + ["-filter_complex", flt, out], check=True)
