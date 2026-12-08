"""blender -b scene.blend -P render_stills.py -- outdir t1 t2 ...  (times in seconds)"""
import bpy, sys, os, time
a = sys.argv[sys.argv.index("--") + 1:]
out = a[0]; os.makedirs(out, exist_ok=True)
sc = bpy.context.scene
sc.render.use_overwrite = True; sc.render.use_placeholder = False
for ts in a[1:]:
    f = int(round(float(ts) * sc.render.fps)) + 1
    sc.frame_set(f)
    sc.render.filepath = os.path.join(out, f"still_{ts}.png")
    t0 = time.time(); bpy.ops.render.render(write_still=True)
    print("STILL", ts, f, round(time.time() - t0, 1), flush=True)
