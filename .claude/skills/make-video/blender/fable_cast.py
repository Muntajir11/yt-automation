"""Builds the blocky hero and a small town set, exports hero.glb and set.glb.
Run: blender -b --factory-startup --python-exit-code 1 --python build_cast.py -- <out_dir>
Every limb is its own node with its origin at the joint, so Three.js rotates it by name."""
import sys, math, os
import bpy, bmesh
from mathutils import Vector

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
        bpy.context.view_layer.update()
        o.parent = parent
        o.matrix_parent_inverse.identity()
        o.location = parent.matrix_world.inverted() @ Vector(pivot)  # the pivot is in world space at any depth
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



def eyes_mouth(name, head, ink, glasses):
    if glasses:
        shades = mat("shades", (0.01, 0.01, 0.012), 0.12)
        for s in (-1, 1):  # -Y faces the camera in Three.js after export (+Z)
            box(f"{name}_Lens{'L' if s < 0 else 'R'}", (0.5, 0.09, 0.32), (s * 0.3, -0.64, 4.7), (0, 0, 0), shades, 0.07, parent=head)
            box(f"{name}_Temple{'L' if s < 0 else 'R'}", (0.07, 1.0, 0.08), (s * 0.645, -0.14, 4.8), (0, 0, 0), shades, 0.02, parent=head)
        box(f"{name}_Bridge", (1.32, 0.09, 0.09), (0, -0.645, 4.84), (0, 0, 0), shades, 0.03, parent=head)
    else:
        for s in (-1, 1):
            box(f"{name}_Eye{'L' if s < 0 else 'R'}", (0.15, 0.06, 0.25), (s * 0.26, -0.61, 4.7), (0, 0, 0), ink, 0.03, parent=head)
    smile = box(f"{name}_Smile", (0.42, 0.05, 0.07), (0, -0.61, 4.3), (0, 0, 0), ink, 0.02, parent=head)
    for s in (-1, 1):
        box(f"{name}_SmileEnd{'L' if s < 0 else 'R'}", (0.07, 0.05, 0.14), (s * 0.23, -0.61, 4.36), (0, 0, 0), ink, 0.02, parent=smile)
    box(f"{name}_MouthO", (0.24, 0.05, 0.28), (0, -0.61, 4.3), (0, 0, 0), ink, 0.1, parent=head)  # shown when shocked


def simple_hair(name, head, kind, m):
    if kind == "short":
        box(f"{name}_HairCap", (1.33, 1.28, 0.32), (0, 0.02, 5.15), (0, 0, 0), m, 0.12, parent=head)
        box(f"{name}_Fringe", (1.3, 0.32, 0.26), (0, -0.52, 4.98), (0, 0, 0), m, 0.1, parent=head)
    elif kind == "bob":
        box(f"{name}_HairCap", (1.38, 1.32, 0.36), (0, 0.03, 5.15), (0, 0, 0), m, 0.15, parent=head)
        for s in (-1, 1):
            box(f"{name}_Side{s}", (0.2, 1.2, 0.9), (s * 0.72, 0.05, 4.62), (0, 0, 0), m, 0.08, parent=head)
        box(f"{name}_Back", (1.36, 0.22, 0.95), (0, 0.66, 4.62), (0, 0, 0), m, 0.08, parent=head)
        box(f"{name}_Fringe", (1.32, 0.3, 0.22), (0, -0.55, 5.0), (0, 0, 0), m, 0.08, parent=head)
    elif kind == "bun":
        box(f"{name}_HairCap", (1.33, 1.28, 0.3), (0, 0.02, 5.14), (0, 0, 0), m, 0.12, parent=head)
        box(f"{name}_Bun", (0.62, 0.62, 0.55), (0, 0.45, 5.45), (0, 0, 0), m, 0.24, parent=head)
    elif kind == "bald":
        for s in (-1, 1):
            box(f"{name}_SideHair{s}", (0.14, 1.0, 0.36), (s * 0.67, 0.1, 4.75), (0, 0, 0), m, 0.06, parent=head)
        box(f"{name}_BackHair", (1.2, 0.14, 0.36), (0, 0.64, 4.75), (0, 0, 0), m, 0.06, parent=head)
        box(f"{name}_Moustache", (0.6, 0.1, 0.12), (0, -0.64, 4.45), (0, 0, 0), m, 0.05, parent=head)


def character(name, shirt, pants, skin_rgb, hair_kind, hair_rgb, glasses=False, shoe_rgb=(0.9, 0.9, 0.88)):
    skin = mat(f"skin_{name}", skin_rgb)
    top, legs, hair = mat(f"shirt_{name}", shirt), mat(f"pants_{name}", pants), mat(f"hair_{name}", hair_rgb, 0.35)
    ink, shoe = mat("ink", (0.02, 0.02, 0.02), 0.3), mat(f"shoe_{name}", shoe_rgb)
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    # Units: 1 = one stud. Legs 2 tall, torso 2 tall, head about 1.2. Every limb pivots at its joint.
    torso = box(f"{name}_Torso", (2, 1, 2), (0, 0, 3), (0, 0, 0), top, parent=root)
    head = box(f"{name}_Head", (1.25, 1.2, 1.2), (0, 0, 4), (0, 0, 0.62), skin, 0.25, parent=root)
    if hair_kind == "anime":
        box(f"{name}_Hood", (1.7, 0.35, 0.5), (0, 0.55, 3.75), (0, 0, 0), top, 0.12, parent=torso)
        anime_hair(head, hair)
    else:
        simple_hair(name, head, hair_kind, hair)
    eyes_mouth(name, head, ink, glasses)
    for s, n in ((-1, "L"), (1, "R")):
        arm = box(f"{name}_Arm{n}", (0.95, 0.95, 2), (s * 1.5, 0, 3.5), (0, 0, -0.5), top, parent=root)
        box(f"{name}_Hand{n}", (0.85, 0.85, 0.4), (s * 1.5, 0, 2.1), (0, 0, 0), skin, 0.1, parent=arm)
        leg = box(f"{name}_Leg{n}", (0.97, 0.97, 2), (s * 0.5, 0, 2), (0, 0, -1), legs, parent=root)
        box(f"{name}_Shoe{n}", (0.99, 1.1, 0.35), (s * 0.5, -0.05, 0.17), (0, 0, 0), shoe, 0.08, parent=leg)
    return root


def cast():
    clear()
    character("Hero", (0.95, 0.42, 0.12), (0.16, 0.25, 0.48), (0.95, 0.76, 0.55), "anime", (0.022, 0.022, 0.026), glasses=True)
    character("Kid1", (0.85, 0.15, 0.2), (0.2, 0.2, 0.22), (0.62, 0.42, 0.28), "short", (0.08, 0.05, 0.03))
    character("Kid2", (0.35, 0.75, 0.95), (0.95, 0.85, 0.3), (0.98, 0.82, 0.68), "bob", (0.85, 0.6, 0.2))
    character("Mom", (0.55, 0.3, 0.7), (0.25, 0.22, 0.35), (0.88, 0.66, 0.48), "bun", (0.28, 0.14, 0.06))
    character("Gramps", (0.35, 0.5, 0.35), (0.45, 0.4, 0.32), (0.92, 0.74, 0.6), "bald", (0.85, 0.85, 0.85), shoe_rgb=(0.3, 0.2, 0.12))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cast.glb"), export_apply=True, export_yup=True)


def prism_roof(name, x, y, z, w, d, h, m, axis_x=True):
    """A gabled roof over a w x d footprint (ridge along Y), with overhang."""
    bm = bmesh.new()
    hw, hd = w / 2 + 0.6, d / 2 + 0.5
    v = [bm.verts.new(c) for c in ((-hw, -hd, 0), (hw, -hd, 0), (0, -hd, h), (-hw, hd, 0), (hw, hd, 0), (0, hd, h))]
    for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)):
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = (x, y, z); me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    sol = o.modifiers.new("solid", "SOLIDIFY"); sol.thickness = 0.35
    bpy.ops.object.modifier_apply(modifier="solid")
    return o


def town():
    clear()
    M = {k: mat(k, c, r) for k, c, r in (
        ("grass", (0.36, 0.62, 0.25), 0.95), ("path", (0.72, 0.66, 0.55), 0.9), ("curb", (0.8, 0.79, 0.76), 0.8),
        ("frame", (0.97, 0.97, 0.95), 0.5), ("door", (0.42, 0.24, 0.12), 0.6), ("trunk", (0.38, 0.24, 0.13), 0.9),
        ("leaf", (0.27, 0.56, 0.22), 0.8), ("leafdark", (0.18, 0.42, 0.17), 0.8), ("window", (0.55, 0.75, 0.9), 0.15),
        ("lampglow", (1.0, 0.85, 0.55), 0.3), ("iron", (0.12, 0.2, 0.17), 0.5), ("stone", (0.72, 0.68, 0.6), 0.85),
        ("clockface", (0.97, 0.94, 0.85), 0.5), ("hill", (0.33, 0.58, 0.26), 0.95), ("wood", (0.55, 0.35, 0.18), 0.7),
        ("chimney", (0.62, 0.32, 0.25), 0.85), ("teal", (0.15, 0.42, 0.45), 0.6))}
    walls = [mat(f"wall{i}", c, 0.85) for i, c in enumerate(((0.96, 0.88, 0.72), (0.98, 0.76, 0.62), (0.7, 0.88, 0.76),
                                                             (0.68, 0.82, 0.95), (0.86, 0.78, 0.92)))]
    roofs = [mat(f"roof{i}", c, 0.7) for i, c in enumerate(((0.75, 0.22, 0.16), (0.2, 0.42, 0.48), (0.42, 0.26, 0.16), (0.36, 0.38, 0.46)))]
    flowers = [mat(f"flower{i}", c, 0.6) for i, c in enumerate(((0.95, 0.3, 0.4), (1.0, 0.85, 0.2), (0.6, 0.4, 0.95)))]
    box("Ground", (240, 240, 1), (0, 0, -0.5), (0, 0, 0), M["grass"], 0)
    box("Path", (7, 140, 0.12), (0, 0, 0.06), (0, 0, 0), M["path"], 0)
    for s in (-1, 1):
        box(f"Curb{s}", (1.8, 140, 0.3), (s * 4.4, 0, 0.15), (0, 0, 0), M["curb"], 0.05)
    n = 0
    for s in (-1, 1):
        for j, y in enumerate((-30, -14, 2, 18)):
            n += 1; w, d, h = 9 + (n % 3), 9 + (n * 7) % 3, 6.5 + (n % 2) * 3.2
            x = s * (11 + w / 2 - 4.5)
            wall, roofm = walls[n % 5], roofs[n % 4]
            box(f"House{n}", (w, d, h), (x, y, 0), (0, 0, h / 2), wall, 0.12)
            box(f"Base{n}", (w + 0.3, d + 0.3, 0.6), (x, y, 0), (0, 0, 0.3), M["stone"], 0.08)
            prism_roof(f"Roof{n}", x, y, h, w, d, 3.6 + (n % 2), roofm)
            box(f"Chimney{n}", (1.2, 1.2, 3), (x + s * 2, y + 2, h + 1.5), (0, 0, 0), M["chimney"], 0.08)
            fx = x - s * (w / 2 + 0.06)                     # the facade facing the path
            box(f"DoorFrame{n}", (0.25, 2.4, 3.9), (fx, y, 0.6), (0, 0, 1.95), M["frame"], 0.05)
            box(f"Door{n}", (0.3, 1.9, 3.5), (fx, y, 0.6), (0, 0, 1.75), M["door"], 0.05)
            box(f"Knob{n}", (0.4, 0.18, 0.18), (fx, y + 0.6, 2.4), (0, 0, 0), M["lampglow"], 0.05)
            box(f"Step{n}", (1.4, 2.8, 0.3), (fx - s * 0.6, y, 0.15), (0, 0, 0), M["stone"], 0.05)
            box(f"Awning{n}", (1.4, 3.0, 0.25), (fx - s * 0.6, y, 4.75), (0, 0, 0), roofm, 0.06)
            floors = (2.9, 6.6) if h > 8 else (3.0,)
            for k, wz in enumerate(floors):
                for dy in (-3.0, 3.0):
                    if k == 0 and abs(dy) < 1: continue
                    box(f"WinFrame{n}{k}{dy}", (0.25, 2.1, 2.1), (fx, y + dy, wz + 0.4), (0, 0, 0), M["frame"], 0.04)
                    box(f"Win{n}{k}{dy}", (0.3, 1.7, 1.7), (fx, y + dy, wz + 0.4), (0, 0, 0), M["window"], 0.03)
                    box(f"Mull{n}{k}{dy}", (0.34, 0.12, 1.7), (fx, y + dy, wz + 0.4), (0, 0, 0), M["frame"], 0.0)
                    box(f"MullH{n}{k}{dy}", (0.34, 1.7, 0.12), (fx, y + dy, wz + 0.4), (0, 0, 0), M["frame"], 0.0)
                    box(f"FBox{n}{k}{dy}", (0.6, 2.0, 0.45), (fx - s * 0.3, y + dy, wz - 0.75), (0, 0, 0), M["wood"], 0.05)
                    for q in range(4):
                        box(f"Fl{n}{k}{dy}{q}", (0.3, 0.3, 0.3), (fx - s * 0.32, y + dy - 0.75 + q * 0.5, wz - 0.42), (0, 0, 0), flowers[(n + q) % 3], 0.1)
            # bushes beside the door
            for dy in (-2.2, 2.2):
                box(f"Bush{n}{dy}", (1.6, 1.6, 1.3), (fx - s * 1.2, y + dy, 0), (0, 0, 0.65), M["leafdark"], 0.4)
    # Lamp posts along the curbs.
    for y in range(-36, 37, 12):
        for s in (-1, 1):
            lx = s * 4.4
            box(f"LampPole{y}{s}", (0.3, 0.3, 6.5), (lx, y, 0), (0, 0, 3.25), M["iron"], 0.05)
            box(f"LampCap{y}{s}", (0.9, 0.9, 0.25), (lx, y, 6.9), (0, 0, 0), M["iron"], 0.05)
            box(f"Lamp{y}{s}", (0.7, 0.7, 0.75), (lx, y, 6.45), (0, 0, 0), M["lampglow"], 0.08)
    # Trees: layered canopies, between and behind the houses.
    for i in range(18):
        s = -1 if i % 2 else 1
        y = -44 + i * 5.3
        x = s * (21 + (i * 5) % 7)
        hgt = 4 + (i % 3)
        box(f"Trunk{i}", (1.0, 1.0, hgt), (x, y, 0), (0, 0, hgt / 2), M["trunk"], 0.1)
        for k, sz in enumerate((5.0, 3.8, 2.4)):
            box(f"Canopy{i}{k}", (sz, sz, 2.0), (x, y, hgt + k * 1.6), (0, 0, 0.9), M["leaf" if k % 2 == 0 else "leafdark"], 0.35)
    # Benches.
    for y, s in ((-6, 1), (10, -1)):
        bx = s * 6.2
        box(f"BenchSeat{y}", (1.2, 3.6, 0.25), (bx, y, 1.2), (0, 0, 0), M["wood"], 0.04)
        box(f"BenchBack{y}", (0.25, 3.6, 1.0), (bx + s * 0.5, y, 1.9), (0, 0, 0), M["wood"], 0.04)
        for dy in (-1.5, 1.5):
            box(f"BenchLeg{y}{dy}", (1.0, 0.2, 1.1), (bx, y + dy, 0.55), (0, 0, 0), M["iron"], 0.02)
    # The clock tower at the end of the street, its face toward the street (-Y).
    ty = 44
    box("PlazaDisc", (20, 20, 0.14), (0, ty, 0.07), (0, 0, 0), M["stone"], 0.0)
    box("TowerBase", (8, 8, 4), (0, ty, 0), (0, 0, 2), M["stone"], 0.15)
    box("Tower", (6.5, 6.5, 20), (0, ty, 4), (0, 0, 10), walls[0], 0.15)
    box("TowerBand", (7.2, 7.2, 0.8), (0, ty, 14.4), (0, 0, 0), M["stone"], 0.1)
    box("TowerTop", (7.4, 7.4, 1.0), (0, ty, 24), (0, 0, 0.5), M["stone"], 0.1)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=5.6, depth=7)
    cone = bpy.context.active_object; cone.name = "TowerRoof"; cone.location = (0, ty, 28.5)
    cone.rotation_euler = (0, 0, math.pi / 4); cone.data.materials.append(M["teal"])
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=2.5, depth=0.4)
    face = bpy.context.active_object; face.name = "ClockFace"; face.rotation_euler = (math.pi / 2, 0, 0)
    face.location = (0, ty - 3.35, 19); face.data.materials.append(M["clockface"])
    bpy.ops.mesh.primitive_torus_add(major_radius=2.55, minor_radius=0.18, major_segments=48)
    rim = bpy.context.active_object; rim.name = "ClockRim"; rim.rotation_euler = (math.pi / 2, 0, 0)
    rim.location = (0, ty - 3.55, 19); rim.data.materials.append(M["iron"])
    for k in range(12):
        a = k * math.pi / 6
        box(f"Tick{k}", (0.18 if k % 3 else 0.28, 0.12, 0.5 if k % 3 else 0.7),
            (2.0 * math.sin(a), ty - 3.6, 19 + 2.0 * math.cos(a)), (0, 0, 0), M["iron"], 0.0).rotation_euler = (0, a, 0)
    box("ClockHour", (0.3, 0.14, 1.4), (0, ty - 3.68, 19), (0, 0, 0.6), M["iron"], 0.04)
    box("ClockMinute", (0.2, 0.14, 2.0), (0, ty - 3.78, 19), (0, 0, 0.9), M["iron"], 0.04)
    for s in (-1, 1):  # belfry openings
        box(f"Belfry{s}", (1.4, 0.3, 3.0), (s * 1.5, ty - 3.3, 9.5), (0, 0, 0), M["iron"], 0.1)
    # Distant hills and trees beyond the town.
    for i in range(9):
        hx = -100 + i * 25; hy = 95 + (i % 3) * 18; hs = 40 + (i * 13) % 25
        box(f"Hill{i}", (hs, 30, 14 + (i % 4) * 5), (hx, hy, -3), (0, 0, 0), M["hill"], 4.0)
    for i in range(30):
        x = -90 + i * 6.2; y = 70 + (i * 17) % 20
        box(f"FarTree{i}", (4.5, 4.5, 6), (x, y, 0), (0, 0, 3), M["leafdark" if i % 2 else "leaf"], 1.2)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "set.glb"), export_apply=True, export_yup=True)


cast()
town()
print("BUILT", out)
