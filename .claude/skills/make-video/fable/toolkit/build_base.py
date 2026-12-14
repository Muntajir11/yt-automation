"""Builds the blocky hero and a small town set, exports hero.glb and set.glb.
Run: blender -b --factory-startup --python-exit-code 1 --python build_cast.py -- <out_dir>
Every limb is its own node with its origin at the joint, so Three.js rotates it by name."""
import sys, math, os
import bpy, bmesh, random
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


def metal(m, v):
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); p.inputs["Metallic"].default_value = v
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



def eyes_mouth(name, head, ink, glasses, brows=None):
    if glasses:
        shades = mat("shades", (0.01, 0.01, 0.012), 0.12)
        for s in (-1, 1):  # -Y faces the camera in Three.js after export (+Z)
            box(f"{name}_Lens{'L' if s < 0 else 'R'}", (0.5, 0.09, 0.32), (s * 0.3, -0.64, 4.7), (0, 0, 0), shades, 0.07, parent=head)
            box(f"{name}_Temple{'L' if s < 0 else 'R'}", (0.07, 1.0, 0.08), (s * 0.645, -0.14, 4.8), (0, 0, 0), shades, 0.02, parent=head)
        box(f"{name}_Bridge", (1.32, 0.09, 0.09), (0, -0.645, 4.84), (0, 0, 0), shades, 0.03, parent=head)
    if True:  # eyes always; under sunglasses they show when the glasses come off
        for s in (-1, 1):
            box(f"{name}_Eye{'L' if s < 0 else 'R'}", (0.15, 0.06, 0.25), (s * 0.26, -0.61, 4.7), (0, 0, 0), ink, 0.03, parent=head)
    if brows:
        bm_ = mat(f"brow_{name}", brows[0], 0.8); bw, bt = brows[1]
        for s_ in (-1, 1):
            box(f"{name}_Brow{'L' if s_ < 0 else 'R'}", (bw, 0.09, bt), (s_ * 0.27, -0.64, 5.0), (0, 0, 0), bm_, 0.04, parent=head)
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
    elif kind == "tophat":
        box(f"{name}_HairCap", (1.33, 1.28, 0.24), (0, 0.02, 5.12), (0, 0, 0), m, 0.1, parent=head)
        hat = mat("tophat", (0.06, 0.05, 0.08), 0.4)
        box(f"{name}_HatBrim", (1.8, 1.7, 0.12), (0, 0, 5.28), (0, 0, 0), hat, 0.05, parent=head)
        box(f"{name}_HatTop", (1.2, 1.15, 1.1), (0, 0, 5.34), (0, 0, 0.55), hat, 0.08, parent=head)
        box(f"{name}_HatBand", (1.24, 1.19, 0.18), (0, 0, 5.45), (0, 0, 0), mat("hatband", (0.75, 0.15, 0.55), 0.5), 0.03, parent=head)
        box(f"{name}_Moustache", (0.7, 0.12, 0.16), (0, -0.65, 4.47), (0, 0, 0), m, 0.06, parent=head)
    elif kind == "helmet":
        hel = mat("helmet", (0.98, 0.78, 0.1), 0.35)
        box(f"{name}_Helmet", (1.45, 1.4, 0.5), (0, 0.03, 5.2), (0, 0, 0), hel, 0.18, parent=head)
        box(f"{name}_HelmetBrim", (1.6, 1.9, 0.1), (0, 0.15, 5.0), (0, 0, 0), hel, 0.05, parent=head)
        box(f"{name}_HelmetBadge", (0.36, 0.06, 0.3), (0, -0.73, 5.2), (0, 0, 0), mat("badge", (0.8, 0.1, 0.1), 0.4), 0.03, parent=head)
    elif kind == "bald":
        for s in (-1, 1):
            box(f"{name}_SideHair{s}", (0.14, 1.0, 0.36), (s * 0.67, 0.1, 4.75), (0, 0, 0), m, 0.06, parent=head)
        box(f"{name}_BackHair", (1.2, 0.14, 0.36), (0, 0.64, 4.75), (0, 0, 0), m, 0.06, parent=head)
        box(f"{name}_Moustache", (0.6, 0.1, 0.12), (0, -0.64, 4.45), (0, 0, 0), m, 0.05, parent=head)


def character(name, shirt, pants, skin_rgb, hair_kind, hair_rgb, glasses=False, shoe_rgb=(0.9, 0.9, 0.88), boots=False, brows=None):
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
    eyes_mouth(name, head, ink, glasses, brows)
    for s, n in ((-1, "L"), (1, "R")):
        arm = box(f"{name}_Arm{n}", (0.95, 0.95, 2), (s * 1.5, 0, 3.5), (0, 0, -0.5), top, parent=root)
        box(f"{name}_Hand{n}", (0.85, 0.85, 0.4), (s * 1.5, 0, 2.1), (0, 0, 0), skin, 0.1, parent=arm)
        leg = box(f"{name}_Leg{n}", (0.97, 0.97, 2), (s * 0.5, 0, 2), (0, 0, -1), legs, parent=root)
        if boots:   # heavy boots: gunmetal with a brass band and a rubber sole (everyone in this town wears them)
            boot, brass = metal(mat("boot", (0.2, 0.22, 0.27), 0.38), 0.7), metal(mat("bootband", (0.85, 0.62, 0.2), 0.3), 0.9)
            box(f"{name}_Boot{n}", (1.16, 1.6, 1.05), (s * 0.5, -0.22, 0), (0, 0, 0.52), boot, 0.14, parent=leg)
            box(f"{name}_BootBand{n}", (1.2, 1.64, 0.16), (s * 0.5, -0.22, 0.95), (0, 0, 0), brass, 0.05, parent=leg)
            box(f"{name}_Sole{n}", (1.2, 1.64, 0.14), (s * 0.5, -0.22, 0), (0, 0, 0.07), mat("sole", (0.05, 0.05, 0.06), 0.9), 0.03, parent=leg)
        else:
            box(f"{name}_Shoe{n}", (0.99, 1.1, 0.35), (s * 0.5, -0.05, 0.17), (0, 0, 0), shoe, 0.08, parent=leg)
    return root




def cast():
    clear()
    character("Hero", (0.95, 0.42, 0.12), (0.16, 0.25, 0.48), (0.95, 0.76, 0.55), "anime", (0.022, 0.022, 0.026), glasses=True, boots=True)
    character("Pip", (0.25, 0.55, 0.9), (0.9, 0.78, 0.25), (0.98, 0.82, 0.68), "bob", (0.85, 0.6, 0.2), boots=True, brows=((0.35, 0.22, 0.1), (0.3, 0.07)))
    character("Rae", (0.98, 0.8, 0.12), (0.2, 0.22, 0.3), (0.62, 0.42, 0.28), "bun", (0.08, 0.05, 0.03), boots=True, brows=((0.06, 0.04, 0.03), (0.32, 0.07)))
    character("Mom", (0.55, 0.3, 0.7), (0.25, 0.22, 0.35), (0.88, 0.66, 0.48), "bun", (0.28, 0.14, 0.06), boots=True, brows=((0.2, 0.1, 0.05), (0.34, 0.07)))
    character("Grandpa", (0.3, 0.5, 0.36), (0.45, 0.4, 0.32), (0.92, 0.74, 0.6), "bald", (0.92, 0.92, 0.92), boots=True, brows=((0.95, 0.95, 0.95), (0.46, 0.14)))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cast.glb"), export_apply=True, export_yup=True)


# ---------- the lane (three.js coordinates in the helpers: x across, z along the lane, y up; Blender y = -z) ----------
def B(name, x, z3, y0, sx, sz, sh, material, bevel=0.06, parent=None):
    """A bevelled box with its base at height y0, centred on (x, z3), sx wide, sz long along the lane, sh tall."""
    return box(name, (sx, sz, sh), (x, -z3, y0), (0, 0, sh / 2), material, bevel, parent)


def gable_roof(name, cx, z3, wx, dz, base, rh, m, ov=0.7):
    """A gabled roof, ridge along x (the gable ends face the lane), as a closed prism with eave overhang."""
    xa, xb, zh = cx - wx / 2 - ov, cx + wx / 2 + ov, dz / 2 + ov
    bm = bmesh.new()
    v = lambda x, z, y: bm.verts.new((x, -z, y))
    a1, a2, ar = v(xa, z3 - zh, base), v(xa, z3 + zh, base), v(xa, z3, base + rh)
    b1, b2, br = v(xb, z3 - zh, base), v(xb, z3 + zh, base), v(xb, z3, base + rh)
    for f in ((a1, a2, ar), (b2, b1, br), (a1, ar, br, b1), (a2, b2, br, ar), (a1, b1, b2, a2)):
        bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = False
    return o


def lane():
    clear()
    rnd = random.Random(11)
    M = {k: mat(k, c, r) for k, c, r in (
        ("grass", (0.42, 0.55, 0.22), 0.95), ("road", (0.66, 0.6, 0.52), 0.9), ("stone", (0.78, 0.75, 0.68), 0.85),
        ("timber", (0.27, 0.17, 0.1), 0.7), ("frame", (0.96, 0.94, 0.88), 0.5), ("window", (0.5, 0.68, 0.82), 0.15),
        ("door", (0.5, 0.2, 0.12), 0.6), ("iron", (0.13, 0.15, 0.15), 0.45), ("lantern", (1.0, 0.82, 0.5), 0.3),
        ("trunk", (0.34, 0.22, 0.12), 0.9), ("wood", (0.6, 0.4, 0.22), 0.7), ("deck", (0.55, 0.38, 0.22), 0.8),
        ("chimney", (0.58, 0.3, 0.24), 0.85), ("puddle", (0.5, 0.7, 0.9), 0.05), ("hill", (0.5, 0.58, 0.28), 0.95),
        ("canvas", (0.95, 0.9, 0.78), 0.8), ("fence", (0.97, 0.95, 0.9), 0.55))}
    plaster = [mat(f"plaster{i}", c, 0.85) for i, c in enumerate(((0.96, 0.86, 0.68), (0.93, 0.62, 0.5), (0.9, 0.75, 0.3), (0.55, 0.75, 0.7), (0.85, 0.72, 0.8)))]
    roofs = [mat(f"roof{i}", c, 0.7) for i, c in enumerate(((0.7, 0.28, 0.18), (0.26, 0.36, 0.46), (0.46, 0.3, 0.2)))]
    shutters = [mat(f"shutter{i}", c, 0.6) for i, c in enumerate(((0.15, 0.45, 0.42), (0.75, 0.25, 0.2), (0.2, 0.3, 0.5)))]
    leaf = [mat(f"leaf{i}", c, 0.8) for i, c in enumerate(((0.9, 0.5, 0.12), (0.85, 0.7, 0.15), (0.7, 0.3, 0.1)))]
    B("Ground", 0, 0, -1, 300, 300, 1, M["grass"], 0)
    B("Road", 0, 0, 0, 7, 120, 0.04, M["road"], 0)
    for s in (-1, 1):
        B(f"Walk{s}", s * 4.4, 0, 0, 1.8, 120, 0.16, M["stone"], 0.03)
        B(f"Curb{s}", s * 3.55, 0, 0, 0.3, 120, 0.18, M["stone"], 0.04)

    def house(i, side, z3, dz, h, pl, rf, w=9.0, doors=(0.0,), wins=(-2.8, 2.8), floors=(2.9,), sh=0, chimney=1):
        cx, fx, n = side * (6.5 + w / 2), side * 6.5, -side           # n: the facade's outward direction (toward the lane)
        B(f"H{i}_Plinth", cx, z3, 0, w + 0.3, dz + 0.3, 0.7, M["stone"], 0.06)
        B(f"H{i}_Walls", cx, z3, 0.7, w, dz, h, plaster[pl], 0.08)
        for k in range(1, len(floors) + 1):                              # timber bands between floors
            if k < len(floors) + 0:
                B(f"H{i}_Band{k}", fx + n * 0.05, z3, 0.7 + k * h / (len(floors)) - 0.12, 0.3, dz + 0.3, 0.25, M["timber"], 0.03)
        for zz in (-dz / 2 + 0.15, dz / 2 - 0.15):                      # corner posts
            B(f"H{i}_Post{zz:+.0f}", fx + n * 0.08, z3 + zz, 0.7, 0.34, 0.3, h, M["timber"], 0.03)
        top = 0.7 + h
        gable_roof(f"H{i}_Roof", cx, z3, w, dz, top, dz * 0.42, roofs[rf])
        B(f"H{i}_TieBeam", fx + n * 0.1, z3, top - 0.05, 0.3, dz + 1.0, 0.3, M["timber"], 0.03)
        B(f"H{i}_KingPost", fx + n * 0.1, z3, top, 0.3, 0.3, dz * 0.42 - 0.2, M["timber"], 0.03)
        B(f"H{i}_Chimney", cx + side * (w / 2 - 1.8), z3 + dz * 0.22 * chimney, top + 1.0, 1.3, 1.3, dz * 0.42 + 1.4, M["chimney"], 0.06)
        for k, dzz in enumerate(doors):                                   # doors
            B(f"H{i}_DoorFrame{k}", fx + n * 0.1, z3 + dzz, 0.7, 0.3, 2.4, 3.9, M["frame"], 0.05)
            B(f"H{i}_Door{k}", fx + n * 0.2, z3 + dzz, 0.7, 0.3, 1.9, 3.5, M["door"], 0.05)
            B(f"H{i}_Knob{k}", fx + n * 0.42, z3 + dzz + 0.55, 2.4, 0.2, 0.2, 0.2, M["lantern"], 0.08)
        for fl, wy in enumerate(floors):                                    # windows with shutters and flower boxes
            for dzz in wins:
                if fl == 0 and any(abs(dzz - d) < 1.6 for d in doors): continue
                wzz = z3 + dzz
                B(f"H{i}_WinFrame{fl}_{dzz}", fx + n * 0.1, wzz, wy, 0.28, 2.2, 2.4, M["frame"], 0.04)
                B(f"H{i}_Win{fl}_{dzz}", fx + n * 0.16, wzz, wy + 0.1, 0.28, 1.8, 2.0, M["window"], 0.03)
                B(f"H{i}_MullV{fl}_{dzz}", fx + n * 0.24, wzz, wy + 0.1, 0.12, 0.12, 2.0, M["frame"], 0.0)
                B(f"H{i}_MullH{fl}_{dzz}", fx + n * 0.24, wzz, wy + 1.05, 0.12, 1.8, 0.12, M["frame"], 0.0)
                for sd in (-1, 1):
                    B(f"H{i}_Shut{fl}_{dzz}_{sd}", fx + n * 0.18, wzz + sd * 1.35, wy, 0.14, 0.75, 2.4, shutters[(i + fl) % 3], 0.03)
                B(f"H{i}_FBox{fl}_{dzz}", fx + n * 0.5, wzz, wy - 0.45, 0.6, 2.2, 0.5, M["wood"], 0.05)
                for q in range(5):
                    B(f"H{i}_Bloom{fl}_{dzz}_{q}", fx + n * 0.5, wzz - 0.8 + q * 0.4, wy + 0.0, 0.34, 0.34, 0.36, leaf[(q + i) % 3], 0.14)

    house(1, -1, -12, 9, 6.6, 1, 1)
    house(2, -1, 6, 10, 8.8, 3, 2, floors=(2.9, 6.1), doors=(-3.0,), wins=(0.0, 3.2, -3.0))
    house(3, 1, -3, 10, 6.6, 2, 0, doors=(-3.2,), wins=(0.6, 3.2))        # Grandpa's: the porch covers the door side
    house(4, 1, 14, 9, 7.6, 0, 2, floors=(2.9, 5.6), doors=(0.0,), wins=(-3.0, 3.0))
    house(5, 1, -17, 8, 6.2, 4, 1, doors=(-2.0,), wins=(2.0,))
    house(6, -1, -24, 8, 6.0, 3, 0, doors=(0.0,), wins=(-2.6, 2.6))
    house(7, -1, 22, 9, 7.2, 4, 1, floors=(2.9, 5.4), doors=(0.0,), wins=(-3.0, 3.0))
    # Grandpa's porch (z -3), steps to the lane, front rail, and the rocking chair (a rocker pivoting at the deck)
    B("Porch_Deck", 5.3, -3, 0, 2.4, 7.6, 0.7, M["deck"], 0.04)
    B("Porch_Step1", 3.85, -3, 0, 0.5, 2.6, 0.47, M["stone"], 0.04)
    B("Porch_Step2", 3.35, -3, 0, 0.5, 2.6, 0.23, M["stone"], 0.04)
    for zz in (-6.5, 0.5):
        B(f"Porch_Post{zz}", 4.3, -3 + (zz + 3), 0.7, 0.28, 0.28, 3.6, M["timber"], 0.03)
        B(f"Porch_Rail{zz}", 4.5, -3 + (zz + 3) * 0.5 - 1.5 * 0, 1.7, 0.18, 2.0, 0.16, M["timber"], 0.02) if False else None
    for sd, (a, b) in enumerate(((-6.4, -4.4), (-1.6, 0.4))):            # rail sections either side of the steps
        zc = (a + b) / 2
        B(f"Porch_Rail{sd}", 4.3, zc, 1.75, 0.16, b - a, 0.16, M["timber"], 0.02)
        for q in range(4):
            B(f"Porch_Bal{sd}_{q}", 4.3, a + 0.3 + q * (b - a - 0.6) / 3, 0.7, 0.16, 0.16, 1.05, M["timber"], 0.02)
    chair = bpy.data.objects.new("Chair", None); bpy.context.scene.collection.objects.link(chair); chair.location = (5.2, 3, 0.7)
    B("Chair_Seat", 5.2, -3, 2.1, 2.1, 3.0, 0.22, M["wood"], 0.05, chair)               # seat top 2.32
    B("Chair_Back", 6.05, -3, 2.1, 0.2, 3.0, 2.5, M["wood"], 0.05, chair)
    for sd in (-1, 1):
        B(f"Chair_Arm{sd}", 4.7, -3 + sd * 1.62, 2.45, 1.8, 0.4, 0.2, M["wood"], 0.04, chair)   # armrest top 2.65, x 3.8-5.6
        B(f"Chair_ArmPost{sd}", 4.0, -3 + sd * 1.62, 2.1, 0.2, 0.3, 0.4, M["wood"], 0.03, chair)
        B(f"Chair_Leg{sd}F", 4.3, -3 + sd * 1.35, 0.95, 0.2, 0.2, 1.2, M["wood"], 0.02, chair)
        B(f"Chair_Leg{sd}B", 6.0, -3 + sd * 1.35, 0.95, 0.2, 0.2, 1.2, M["wood"], 0.02, chair)
        B(f"Chair_Rocker{sd}", 5.2, -3 + sd * 1.35, 0.7, 2.4, 0.2, 0.28, M["wood"], 0.1, chair)
    # fences, lamp posts, trees, puddles, windmill, hills
    for (x, z0, z1) in ((-5.6, -24, -16.5), (-5.6, 1, 11), (5.6, 9, 19.5), (5.6, -22, -12.5), (-5.6, 17, 27)):
        n = int((z1 - z0) / 0.7)
        B(f"Fence_Rail{x}{z0}", x, (z0 + z1) / 2, 0.55, 0.1, z1 - z0, 0.12, M["fence"], 0.02)
        B(f"Fence_Rail2{x}{z0}", x, (z0 + z1) / 2, 1.0, 0.1, z1 - z0, 0.12, M["fence"], 0.02)
        for q in range(n + 1):
            B(f"Picket{x}{z0}_{q}", x, z0 + q * (z1 - z0) / n, 0.0, 0.14, 0.34, 1.35, M["fence"], 0.04)
    for (x, z) in ((-3.9, 12), (3.9, -10), (-3.9, -20), (3.9, 18), (-3.9, -5.5)):
        B(f"LampPole{x}{z}", x, z, 0.16, 0.3, 0.3, 6.4, M["iron"], 0.05)
        B(f"LampArm{x}{z}", x * 0.93, z, 6.2, 0.9, 0.2, 0.2, M["iron"], 0.04)
        B(f"LampCap{x}{z}", x * 0.86, z, 6.95, 1.0, 1.0, 0.25, M["iron"], 0.06)
        B(f"Lamp{x}{z}", x * 0.86, z, 6.15, 0.7, 0.7, 0.8, M["lantern"], 0.1)
    for k, (x, z, hgt) in enumerate(((-8.5, -4.5, 5), (-8.2, 14.5, 4.6), (9.5, 4.5, 5.4), (9.0, -10.5, 4.8), (-9.5, -18.5, 5.2))):   # autumn trees in the gaps
        B(f"Trunk{k}", x, z, 0, 1.2, 1.2, hgt, M["trunk"], 0.1)
        for q, (sz, dy) in enumerate(((6.2, 0), (4.8, 1.6), (3.2, 3.0))):
            B(f"Canopy{k}_{q}", x, z, hgt - 0.6 + dy, sz, sz, 2.3, leaf[(k + q) % 3], 0.8)
    for k, (x, z, r) in enumerate(((0.8, 3.0, 1.3), (-1.6, -2.4, 1.0), (1.4, -9.0, 1.5), (-1.2, 10.5, 1.15), (0.4, 16.0, 0.9), (-0.6, -15.0, 1.2))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=r, depth=0.012)
        p = bpy.context.active_object; p.name = f"Puddle{k}"; p.location = (x, -z, 0.05); p.data.materials.append(M["puddle"])
    # windmill far down the lane
    wx, wz = 13.0, -50.0
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=3.0, radius2=1.8, depth=11)
    t = bpy.context.active_object; t.name = "MillTower"; t.location = (wx, -wz, 5.5); t.data.materials.append(plaster[0])
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=2.3, radius2=0.0, depth=3.2)
    c = bpy.context.active_object; c.name = "MillCap"; c.location = (wx, -wz, 12.6); c.data.materials.append(roofs[0])
    hub = bpy.data.objects.new("MillBlades", None); bpy.context.scene.collection.objects.link(hub); hub.location = (wx, -wz + 2.2, 11.0)
    for k in range(4):
        bl = box(f"MillBlade{k}", (0.7, 0.15, 7.6), (wx, -wz + 2.2, 11.0), (0, 0, 3.8), M["canvas"], 0.04, parent=hub)
        bl.rotation_euler = (0, k * math.pi / 2, 0)
        bl.location = (0, 0, 0)
    for k in range(9):
        hx = -110 + k * 28; hz = -90 - (k % 3) * 14
        B(f"Hill{k}", hx, hz, -2, 60 + (k * 13) % 25, 34, 16 + (k % 4) * 6, M["hill"], 6.0)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "lane.glb"), export_apply=True, export_yup=True)


cast()
lane()
print("BUILT", out)
