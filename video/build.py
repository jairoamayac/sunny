import subprocess, json
off = json.load(open("rec/off.json"))
F = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
def run(args): subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)
ENC = ["-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", "30", "-an"]
parts = []
def scene(name, dur):
    o = f"p_{name}.mp4"; run(["-ss", str(off[name]), "-i", f"rec/s_{name}.webm", "-t", str(dur), "-vf", "fps=30", *ENC, o]); parts.append((o, dur))

# mobile: (src_start, src_end, dst_dur)
SEG = [(7.5, 9.2, 1.7), (9.8, 11.3, 1.5), (11.3, 13.4, 2.1), (22.6, 26.4, 2.5), (26.4, 35.0, 4.4), (35.5, 54.0, 3.7),
       (54.0, 56.3, 2.3), (57.0, 61.5, 4.2), (61.5, 78.8, 2.5), (78.8, 79.6, 0.8)]
def mobile():
    segs = []
    for i, (a, b, d) in enumerate(SEG):
        o = f"m{i}.mp4"; sp = (b - a) / d
        run(["-ss", str(a), "-to", str(b), "-i", "rec/mobile.webm", "-vf", f"setpts=PTS/{sp:.4f},fps=30,crop=390:844:0:0,scale=440:952:flags=lanczos", "-t", str(d), *ENC, o]); segs.append(o)
    open("m.txt", "w").write("".join(f"file {s}\n" for s in segs))
    run(["-f", "concat", "-i", "m.txt", "-c", "copy", "m_all.mp4"])
    caps = [(0, 5.2, "Live app on Stellar testnet"), (5.2, 7.8, "Pick a PIX QR: R$25"), (7.8, 12.2, "Quote: 4.79 USDC, price locked"),
            (12.2, 15.9, "Signed in the user's own wallet"), (15.9, 18.2, "Gaian paid the merchant by PIX"),
            (18.2, 22.4, "VietQR: 250,000 VND"), (22.4, 25.7, "9.88 USDC. Paid.")]
    lst = "".join(f"file rec/bg{i}.png\nduration {b-a:.3f}\n" for i, (a, b, t) in enumerate(caps)) + f"file rec/bg{len(caps)-1}.png\n"
    open("bg.txt", "w").write(lst)
    run(["-f", "concat", "-i", "bg.txt", "-vf", "fps=30", "-t", "25.7", *ENC, "bgv.mp4"])
    run(["-i", "bgv.mp4", "-i", "m_all.mp4", "-filter_complex", "[0:v][1:v]overlay=1195:64:eof_action=repeat,fps=30[v]", "-map", "[v]", "-t", "25.7", *ENC, "p_mobile.mp4"])
    parts.append(("p_mobile.mp4", 25.7))
def docs():
    a, b, d = 1.6, 15.2, 11.4
    run(["-ss", str(a), "-to", str(b), "-i", "rec/docs.webm", "-vf", f"setpts=PTS/{(b-a)/d:.4f},fps=30", "-t", str(d), *ENC, "p_docs.mp4"]); parts.append(("p_docs.mp4", d))

import os
scene("title", 16.1); scene("payers", 13.1); mobile(); scene("agent", 25.2); scene("fystack", 16.7); docs(); scene("close", 13.8)
T = 0.4
TR = ["slideleft"]
moved = []
for i, (p, d) in enumerate(parts):
    o = f"z_{i}.mp4"; D = d + T
    run(["-i", p, "-vf", f"tpad=stop_mode=clone:stop_duration={T+0.2},fps=30", "-t", str(D), *ENC, o])
    moved.append((o, d))
ins = sum([["-i", o] for o, _ in moved], [])
fc, last, acc = [], "[0:v]", 0
for i in range(1, len(moved)):
    acc += moved[i-1][1]
    fc.append(f"{last}[{i}:v]xfade=transition={TR[(i-1)%len(TR)]}:duration={T}:offset={acc - T/2:.3f}[x{i}]"); last = f"[x{i}]"
run([*ins, "-filter_complex", ";".join(fc), "-map", last, "-t", "122", *ENC, "v.mp4"])
run(["-i", "v.mp4", "-i", "vo.mp3", "-filter_complex", "[1:a]apad,afade=t=out:st=121.0:d=1[a];[0:v]fade=t=in:d=0.4,fade=t=out:st=121.5:d=0.5[v]",
     "-map", "[v]", "-map", "[a]", "-t", "122", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "sunny-demo.mp4"])
print(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration,size", "-of", "csv=p=0", "sunny-demo.mp4"]).decode())
