"""The fable Shorts cast (approved 2026-12-14): the blocky hero (black anime layered hair, sunglasses, orange hoodie)
and a small test town. Exports hero.glb and set.glb, plus front/side/back previews of the head in <out_dir>/../../out.
Run: blender -b --factory-startup --python-exit-code 1 --python fable_cast.py -- <out_dir>
Every limb is its own node with its origin at the joint, so Three.js rotates it by name."""
import sys, math, os
import bpy, bmesh

out = sys.argv[sys.argv.index("--") + 1]
os.makedirs(out, exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, rgb, rough=0.6):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    return m


def box(name, size, pivot, offset, material, bevel=0.06, parent=None):
    """A bevelled box of `size`, its origin at `pivot`, its centre at pivot + offset."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    for v in o.data.vertices:
        v.co.x += offset[0]; v.co.y += offset[1]; v.co.z += offset[2]
    o.location = pivot
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 3
        bpy.ops.object.modifier_apply(modifier="bevel")
    bpy.ops.object.shade_smooth_by_angle()
    o.data.materials.append(material)
    if parent:
        o.parent = parent
        o.location = (pivot[0] - parent.location[0], pivot[1] - parent.location[1], pivot[2] - parent.location[2])
    return o


def sculpt_hair(head, material):
    """One smooth hair piece: a subdivided box shaped into a swept-up quiff (tallest just behind the hairline,
    a slight forward roll at the front, lifted to one side), short sides, grooves running front to back."""
    me = bpy.data.meshes.new("Hair")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=12, use_grid_fill=True)
    for v in bm.verts:
        X, Y, zn = v.co.x * 1.36, v.co.y * 1.32, v.co.z + 0.5   # zn: 0 bottom, 1 top
        peak = math.exp(-((Y + 0.28) / 0.38) ** 2)
        side = (X / 0.68) ** 2
        top = 5.22 + 0.1 + 0.56 * peak - 0.1 * max(0, Y) + 0.06 * (X / 0.68) - 0.26 * side
        top += 0.032 * math.sin(X * 13) * zn * (0.3 + peak)   # strand grooves
        front = clamp01((-Y - 0.4) / 0.26)                     # 1 at the hairline
        back = clamp01((Y - 0.1) / 0.5)
        bottom = 4.86 + 0.14 * front - 0.25 * back             # hairline above the glasses; fade lower at the back
        z = bottom + zn * (top - bottom)
        Y += 0.2 * zn ** 1.6 * front - 0.07 * zn ** 6 * peak   # the front slopes back, rolling over at the top
        X *= 1 - 0.1 * zn ** 3                                  # rounder toward the top
        v.co = (X, Y, z - 4)                                    # relative to the head pivot (z 4)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Hair", me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = head
    sub = o.modifiers.new("subsurf", "SUBSURF"); sub.levels = 2; sub.render_levels = 2
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier="subsurf")
    bpy.ops.object.shade_smooth()
    me.materials.append(material)
    return o


def clamp01(x):
    return max(0.0, min(1.0, x))


from mathutils import Vector


def lock(bm, root, d0, length, width, gravity=0.6, flare=0.0, out=None, n=10, thick=0.5):
    """One tapered, pointed lock of hair: a diamond cross-section swept along a path that starts in direction d0
    and bends down (gravity) and outward (flare). Coordinates are head-local (head pivot at z 4)."""
    root, d0 = Vector(root), Vector(d0).normalized()
    out = (Vector(out) if out else Vector((root.x, root.y, 0))).normalized()
    pts, dirs, p = [], [], root.copy()
    for i in range(n + 1):
        t = i / n
        d = (d0 * (1 - t) + Vector((0, 0, -1)) * gravity * t + out * flare * t * t).normalized()
        pts.append(p.copy()); dirs.append(d)
        p += d * (length / n)
    rings = []
    for i, (q, d) in enumerate(zip(pts, dirs)):
        t = i / n
        w = width * (1 - t) ** 0.85 * (0.75 + 0.25 * math.sin(min(1, t * 3) * math.pi / 2))
        side = d.cross(out)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        nrm = side.cross(d).normalized()
        if i == n:
            rings.append([bm.verts.new(q)]); continue
        rings.append([bm.verts.new(q + side * w), bm.verts.new(q + nrm * w * thick),
                      bm.verts.new(q - side * w), bm.verts.new(q - nrm * w * thick * 0.6)])
    bm.faces.new(rings[0][::-1])
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            if len(b) == 1:
                bm.faces.new((a[k], a[(k + 1) % 4], b[0]))
            else:
                bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))


def anime_hair(head, material):
    """Black anime-style layered slicked hair: a smooth scalp, a centre part, face-framing strands,
    long pointed locks down the back and flared, layered locks over the sides."""
    bm = bmesh.new()
    # Scalp: a dome hugging the head (head spans x +-0.625, y +-0.6, z 4.02-5.22; front is -Y).
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=10, use_grid_fill=True)
    for v in bm.verts:
        X, Y, zn = v.co.x * 1.34, v.co.y * 1.3, v.co.z + 0.5
        top = 5.36 - 0.12 * (X / 0.67) ** 2 - 0.05 * (Y / 0.65) ** 2 + 0.035 * math.sin(X * 22) * zn
        front = clamp01((-Y - 0.42) / 0.22); back = clamp01((Y - 0.05) / 0.5)
        bottom = 4.72 + 0.4 * front - 0.3 * back
        v.co = (X * (1 - 0.08 * zn ** 3), Y, bottom + zn * (top - bottom) - 4)
    scalp_verts = set(bm.verts)
    # Back, two layers: long pointed locks hanging from the back of the crown down to the neck.
    for layer, (z, ln, w) in enumerate(((1.28, 1.35, 0.22), (1.05, 1.05, 0.2))):
        for i in range(9):
            u = -1 + 2 * i / 8
            x = 0.6 * u
            lock(bm, (x, 0.6 - 0.12 * u * u, z), (x * 0.15, 0.35, -1), ln * (1 - 0.12 * u * u) + 0.08 * ((i + layer) % 2),
                 w, gravity=0.8, flare=0.18, out=(x, 1, 0), thick=0.55)
    # Sides, two layers each: hanging past the ears, the tips flicking slightly outward.
    for s in (-1, 1):
        for j, (y, z, ln) in enumerate(((-0.3, 1.25, 0.82), (-0.02, 1.28, 0.95), (0.28, 1.26, 1.05),
                                        (-0.15, 1.02, 0.7), (0.15, 1.02, 0.8))):
            lock(bm, (s * 0.67, y, z), (s * 0.12, 0.05, -1), ln, 0.22, gravity=0.8, flare=0.3, out=(s, 0, 0), thick=0.55)
    # Top: slicked layers lying back over the crown.
    for x in (-0.45, -0.22, 0.0, 0.22, 0.45):
        lock(bm, (x, -0.42, 1.38), (x * 0.15, 1, -0.05), 1.05, 0.24, gravity=0.55, out=(0, 0, 1), thick=0.4)
    # Front: a centre part, bangs over the forehead ending above the glasses, two strands framing the face.
    for s in (-1, 1):
        # bangs: pointed locks over the forehead, tips resting on the glasses, parted in the middle
        for x, ln in ((0.12, 0.6), (0.3, 0.62), (0.48, 0.56)):
            lock(bm, (s * x * 0.7, -0.52, 1.4), (s * (0.12 + x * 0.35), -0.3, -1), ln, 0.26, gravity=0.6,
                 out=(s * 0.2, -1, 0.2), thick=0.45)
        lock(bm, (s * 0.55, -0.48, 1.3), (s * 0.35, -0.25, -1), 0.95, 0.17, gravity=0.6, flare=0.15, out=(s, -0.6, 0))
    me = bpy.data.meshes.new("Hair"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Hair", me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = head
    for poly in me.polygons:
        poly.use_smooth = True
    me.materials.append(material)
    return o


def hero():
    clear()
    skin, hoodie, jeans, hair, black, shoe = (
        mat("skin", (0.95, 0.76, 0.55)), mat("hoodie", (0.95, 0.42, 0.12)),
        mat("jeans", (0.16, 0.25, 0.48)), mat("hair", (0.022, 0.022, 0.026), 0.32),
        mat("ink", (0.02, 0.02, 0.02), 0.3), mat("shoe", (0.9, 0.9, 0.88)))
    root = bpy.data.objects.new("Hero", None); bpy.context.scene.collection.objects.link(root)
    # Units: 1 = one stud. Legs 2 tall, torso 2 tall, head about 1.2.
    torso = box("Torso", (2, 1, 2), (0, 0, 3), (0, 0, 0), hoodie, parent=root)
    box("Hood", (1.7, 0.35, 0.5), (0, 0.55, 3.75), (0, 0, 0), hoodie, 0.12, parent=torso)
    head = box("Head", (1.25, 1.2, 1.2), (0, 0, 4), (0, 0, 0.62), skin, 0.25, parent=root)
    anime_hair(head, hair)
    shades = mat("shades", (0.01, 0.01, 0.012), 0.12)
    # Sunglasses (-Y faces the camera in Three.js after export: +Z).
    for s in (-1, 1):
        box(f"Lens{'L' if s < 0 else 'R'}", (0.5, 0.09, 0.32), (s * 0.3, -0.64, 4.7), (0, 0, 0), shades, 0.07, parent=head)
        box(f"Temple{'L' if s < 0 else 'R'}", (0.07, 1.0, 0.08), (s * 0.645, -0.14, 4.8), (0, 0, 0), shades, 0.02, parent=head)
    box("Bridge", (1.32, 0.09, 0.09), (0, -0.645, 4.84), (0, 0, 0), shades, 0.03, parent=head)
    smile = box("Smile", (0.42, 0.05, 0.07), (0, -0.61, 4.3), (0, 0, 0), black, 0.02, parent=head)
    for s in (-1, 1):
        box(f"SmileEnd{'L' if s < 0 else 'R'}", (0.07, 0.05, 0.14), (s * 0.23, -0.61, 4.36), (0, 0, 0), black, 0.02, parent=head)
    for s, n in ((-1, "L"), (1, "R")):
        arm = box(f"Arm{n}", (0.95, 0.95, 2), (s * 1.5, 0, 3.5), (0, 0, -0.5), hoodie, parent=root)
        box(f"Hand{n}", (0.85, 0.85, 0.4), (s * 1.5, 0, 2.1), (0, 0, 0), skin, 0.1, parent=arm)
        leg = box(f"Leg{n}", (0.97, 0.97, 2), (s * 0.5, 0, 2), (0, 0, -1), jeans, parent=root)
        box(f"Shoe{n}", (0.99, 1.1, 0.35), (s * 0.5, -0.05, 0.17), (0, 0, 0), shoe, 0.08, parent=leg)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "hero.glb"), export_apply=True, export_yup=True)
    preview(os.path.join(os.path.dirname(out), "..", "out"))


def preview(out_dir):
    """Front, side and back stills of the head, to check the hair."""
    sc = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "BLENDER_WORKBENCH"):
        try:
            sc.render.engine = eng; break
        except TypeError:
            pass
    sc.render.resolution_x = sc.render.resolution_y = 640
    world = bpy.data.worlds.new("w"); sc.world = world
    world.color = (0.55, 0.75, 0.95)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.5; sun.rotation_euler = (0.9, 0.2, -0.6); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); cam.data.lens = 70
    sc.collection.objects.link(cam); sc.camera = cam
    target = Vector((0, 0, 4.75))
    for name, pos in (("front", (1.6, -6.5, 5.2)), ("side", (6.5, 0.6, 5.2)), ("back", (-1.8, 6.5, 5.4))):
        cam.location = pos
        cam.rotation_euler = (target - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(out_dir, f"preview-{name}.png")
        bpy.ops.render.render(write_still=True)


def town():
    clear()
    grass, path, wall, roof, door, trunk, leaf, glass, fence = (
        mat("grass", (0.36, 0.62, 0.25), 0.9), mat("path", (0.72, 0.66, 0.55), 0.9),
        mat("wall", (0.93, 0.86, 0.72)), mat("roof", (0.72, 0.2, 0.15)), mat("door", (0.4, 0.24, 0.12)),
        mat("trunk", (0.38, 0.24, 0.13), 0.9), mat("leaf", (0.24, 0.52, 0.2), 0.8),
        mat("glass", (0.55, 0.78, 0.95), 0.1), mat("fence", (0.97, 0.97, 0.95)))
    box("Ground", (120, 120, 1), (0, 0, -0.5), (0, 0, 0), grass, 0)
    box("Path", (6, 120, 0.1), (0, 0, 0.02), (0, 0, 0), path, 0)
    for i, (x, y) in enumerate(((-12, 10), (12, 4), (-12, -14), (12, -20))):
        base = box(f"House{i}", (10, 9, 7), (x, y, 0), (0, 0, 3.5), wall, 0.15)
        bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=6.2, depth=9.6)
        r = bpy.context.active_object; r.name = f"Roof{i}"
        r.rotation_euler = (math.pi / 2, 0, math.pi / 2); r.scale = (1, 0.62, 1)
        r.location = (x, y, 9.2); r.data.materials.append(roof)
        side = -1 if x > 0 else 1  # doors face the path
        box(f"Door{i}", (0.2, 2.2, 3.6), (x + side * 5.05, y, 0), (0, 0, 1.8), door, 0.05)
        for dy in (-2.9, 2.9):
            box(f"Win{i}{dy}", (0.2, 1.8, 1.8), (x + side * 5.05, y + dy, 4), (0, 0, 0), glass, 0.04)
    for i in range(10):
        x = (-1) ** i * (22 + (i * 7) % 9); y = -40 + i * 9
        box(f"Trunk{i}", (1.2, 1.2, 4), (x, y, 0), (0, 0, 2), trunk, 0.1)
        box(f"Leaves{i}", (5, 5, 4.5), (x, y, 4), (0, 0, 2.2), leaf, 0.4)
    for y in range(-46, 47, 4):
        for side in (-1, 1):
            box(f"Post{y}{side}", (0.4, 0.4, 1.6), (side * 5, y, 0), (0, 0, 0.8), fence, 0.05)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "set.glb"), export_apply=True, export_yup=True)


hero()
town()
print("BUILT", out)
