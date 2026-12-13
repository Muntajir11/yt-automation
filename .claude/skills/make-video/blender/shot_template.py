"""Shot template for /make-video set pieces. Copy it to studio/episode-N/film/blender/<shot>.py and fill in build().

Run headless:
  "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b --factory-startup --python-exit-code 1 ^
      --python shot.py -- --out <dir> --start 1 --end 240 [--engine EEVEE|CYCLES] [--samples 16] [--opaque] [--still 1]

Output: <out>/frame_0001.png ... (RGBA, Standard view transform, so colours match the HyperFrames layers),
and one line per frame "FRAME <n> <seconds>" plus "ESTIMATE <minutes>" after the first two frames.
"""
import argparse
import math
import os
import sys
import time

import bpy
from mathutils import Vector

FPS = 30


def args():
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True)
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=FPS * 8)
    p.add_argument("--engine", default="EEVEE", choices=["EEVEE", "CYCLES"])
    p.add_argument("--samples", type=int, default=16, help="EEVEE TAA samples or Cycles samples")
    p.add_argument("--opaque", action="store_true", help="render the world background instead of transparency")
    p.add_argument("--still", type=int, default=0, help="render only this frame (a look check)")
    p.add_argument("--res", type=int, default=100, help="resolution percentage (50 for a quick look)")
    a = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    a.out = os.path.abspath(a.out)  # Blender does not resolve a relative render path against the working directory
    return a


def setup(a):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, a.res
    r.fps = FPS
    r.film_transparent = not a.opaque
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"
    r.use_motion_blur = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.frame_start, scene.frame_end = a.start, a.end

    if a.engine == "CYCLES":
        r.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        scene.cycles.device = "GPU"
        scene.cycles.samples = a.samples
        scene.cycles.use_denoising = True
    else:
        r.engine = "BLENDER_EEVEE"
        scene.eevee.taa_render_samples = a.samples

    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.006, 0.015, 1)
    return scene


def material(name, color, roughness=0.5, emission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    return m


def camera(scene, path, focus, lens=35, fstop=4.0):
    """A camera that moves along `path` [(frame, (x, y, z)), ...] and always looks at `focus` (an object)."""
    cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    scene.collection.objects.link(cam)
    cam.data.lens = lens
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = fstop
    track = cam.constraints.new("TRACK_TO")
    track.target = focus
    track.track_axis, track.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
    for frame, loc in path:
        cam.location = loc
        cam.keyframe_insert("location", frame=frame)
    for fc in cam.animation_data.action.fcurves if cam.animation_data and hasattr(cam.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points:
            k.interpolation = "BEZIER"
    scene.camera = cam
    return cam


def sun(scene, energy=5.0, color=(1.0, 0.93, 0.82), angle_deg=(55, 0, -60)):
    light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    scene.collection.objects.link(light)
    light.data.energy = energy
    light.data.color = color
    light.rotation_euler = tuple(math.radians(v) for v in angle_deg)
    return light


def build(scene):
    """Replace this with the shot. Keep it to the data API (bpy.data...) where possible.
    The example: a lit sphere, a moon passing in front, and a slow camera push - the smallest shot that exercises
    depth, motion, light and depth of field."""
    planet_mesh = bpy.data.meshes.new("planet")
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=1.6)
    bm.to_mesh(planet_mesh)
    bm.free()
    for poly in planet_mesh.polygons:
        poly.use_smooth = True
    planet = bpy.data.objects.new("planet", planet_mesh)
    scene.collection.objects.link(planet)
    planet.data.materials.append(material("planet", (0.12, 0.35, 0.55), roughness=0.6))

    moon_mesh = planet_mesh.copy()
    moon = bpy.data.objects.new("moon", moon_mesh)
    scene.collection.objects.link(moon)
    moon.scale = (0.25, 0.25, 0.25)
    moon.data.materials.clear()
    moon.data.materials.append(material("moon", (0.6, 0.58, 0.55), roughness=0.9))
    for frame, x in ((scene.frame_start, -4.0), (scene.frame_end, 4.0)):
        moon.location = (x, -2.5, 0.6)
        moon.keyframe_insert("location", frame=frame)

    sun(scene)
    camera(scene, [(scene.frame_start, (0, -9, 1.0)), (scene.frame_end, (0.6, -7.5, 0.8))], focus=planet)


def render(scene, a):
    os.makedirs(a.out, exist_ok=True)
    scene.render.filepath = os.path.join(a.out, "frame_")
    times = []
    state = {"t": time.time()}

    def pre(_scene, *_):
        state["t"] = time.time()

    def post(s, *_):
        dt = time.time() - state["t"]
        times.append(dt)
        print(f"FRAME {s.frame_current} {dt:.2f}", flush=True)
        if len(times) == 2:
            remaining = (s.frame_end - s.frame_current) * dt
            print(f"ESTIMATE {remaining / 60:.1f}", flush=True)

    bpy.app.handlers.render_pre.append(pre)
    bpy.app.handlers.render_post.append(post)
    if a.still:
        scene.frame_set(a.still)
        scene.render.filepath = os.path.join(a.out, f"still_{a.still:04d}.png")
        bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)
    print(f"DONE {len(times)} frames, {sum(times):.1f} s", flush=True)


if __name__ == "__main__":
    a = args()
    scene = setup(a)
    build(scene)
    render(scene, a)
