"""Builds build.py for pilot 3 ("Your Echo Is Alive"): the approved character code from build_base.py (winter boots, scarves, beanies)
plus a snowy alpine village. Run: python compose_build.py, then blender -b --factory-startup --python-exit-code 1 --python build.py -- ../assets/models"""
s = open("build_base.py", encoding="utf-8").read()
s = s[: s.index("def cast():")]
# winter boots: brown leather with a cream fur cuff
a = 'metal(mat("boot", (0.2, 0.22, 0.27), 0.38), 0.7), metal(mat("bootband", (0.85, 0.62, 0.2), 0.3), 0.9)'
assert a in s; s = s.replace(a, 'mat("boot", (0.3, 0.18, 0.1), 0.7), mat("bootband", (0.93, 0.9, 0.84), 0.95)', 1)
# a beanie kind
a = '    elif kind == "bald":'
b = '''    elif kind == "beanie":
        cuff = mat(f"cuff_{name}", (0.95, 0.93, 0.88), 0.9)
        box(f"{name}_Beanie", (1.42, 1.36, 0.62), (0, 0.02, 5.2), (0, 0, 0), m, 0.2, parent=head)
        box(f"{name}_BeanieCuff", (1.5, 1.44, 0.22), (0, 0.02, 4.98), (0, 0, 0), cuff, 0.06, parent=head)
        box(f"{name}_Pom", (0.44, 0.44, 0.44), (0, 0.05, 5.86), (0, 0, 0), cuff, 0.2, parent=head)
    elif kind == "bald":'''
assert a in s; s = s.replace(a, b, 1)
# a scarf
a = "def character(name, shirt, pants, skin_rgb, hair_kind, hair_rgb, glasses=False, shoe_rgb=(0.9, 0.9, 0.88), boots=False, brows=None):"
assert a in s; s = s.replace(a, "def character(name, shirt, pants, skin_rgb, hair_kind, hair_rgb, glasses=False, shoe_rgb=(0.9, 0.9, 0.88), boots=False, brows=None, scarf=None):", 1)
a = "    return root\n"
b = '''    if scarf:
        sm = mat(f"scarf_{name}", scarf, 0.95)
        box(f"{name}_Scarf", (2.15, 1.2, 0.5), (0, 0, 3.78), (0, 0, 0), sm, 0.18, parent=torso)
        box(f"{name}_ScarfTail", (0.5, 0.26, 1.3), (0.55, -0.6, 3.5), (0, 0, 0), sm, 0.08, parent=torso)
    return root
'''
assert s.count(a) == 1; s = s.replace(a, b, 1)
s += r'''

def cast():
    clear()
    character("Hero", (0.95, 0.42, 0.12), (0.16, 0.25, 0.48), (0.95, 0.76, 0.55), "anime", (0.022, 0.022, 0.026), glasses=True, boots=True)
    character("Pip", (0.16, 0.55, 0.62), (0.15, 0.2, 0.4), (0.98, 0.82, 0.68), "beanie", (0.92, 0.35, 0.3), boots=True, scarf=(0.9, 0.2, 0.2))
    character("Rae", (0.98, 0.8, 0.12), (0.2, 0.22, 0.3), (0.62, 0.42, 0.28), "beanie", (0.45, 0.25, 0.62), boots=True, scarf=(0.95, 0.95, 0.95))
    character("Brock", (0.78, 0.1, 0.1), (0.18, 0.18, 0.22), (0.9, 0.7, 0.52), "short", (0.14, 0.08, 0.04), boots=True, brows=((0.08, 0.05, 0.03), (0.42, 0.1)), scarf=(0.1, 0.1, 0.12))
    character("Grandpa", (0.26, 0.45, 0.34), (0.42, 0.34, 0.26), (0.92, 0.74, 0.6), "bald", (0.93, 0.93, 0.93), boots=True, brows=((0.95, 0.95, 0.95), (0.5, 0.15)), scarf=(0.85, 0.7, 0.25))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cast.glb"), export_apply=True, export_yup=True)


# ---------- the village (three.js coordinates in the helpers: x across, z along the lane, y up; Blender y = -z) ----------
def B(name, x, z3, y0, sx, sz, sh, material, bevel=0.06, parent=None):
    return box(name, (sx, sz, sh), (x, -z3, y0), (0, 0, sh / 2), material, bevel, parent)


def slopes(name, cx, z3, wx, dz, base, rh, m, ov=0.7, closed=False):
    """A gabled roof's two slopes (ridge along x). closed=True adds the two gable-end triangles and the underside."""
    xa, xb, zh = cx - wx / 2 - ov, cx + wx / 2 + ov, dz / 2 + ov
    bm = bmesh.new()
    v = lambda x, z, y: bm.verts.new((x, -z, y))
    a1, a2, ar = v(xa, z3 - zh, base), v(xa, z3 + zh, base), v(xa, z3, base + rh)
    b1, b2, br = v(xb, z3 - zh, base), v(xb, z3 + zh, base), v(xb, z3, base + rh)
    faces = [(a1, ar, br, b1), (a2, b2, br, ar)]
    if closed: faces += [(a1, a2, ar), (b2, b1, br), (a1, b1, b2, a2)]
    for f in faces: bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = False
    return o


def mound(name, x, z3, r, h, m, sq=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1)
    o = bpy.context.active_object; o.name = name; o.scale = (r, r * sq, h); o.location = (x, -z3, 0); bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o


def lane():
    clear()
    M = {k: mat(k, c, r) for k, c, r in (
        ("snow", (0.93, 0.95, 1.0), 0.92), ("road", (0.72, 0.77, 0.86), 0.95), ("timber", (0.24, 0.15, 0.09), 0.7), ("frame", (0.96, 0.94, 0.88), 0.5),
        ("window", (1.0, 0.8, 0.45), 0.15), ("door", (0.45, 0.17, 0.1), 0.6), ("iron", (0.13, 0.15, 0.15), 0.45), ("lantern", (1.0, 0.82, 0.5), 0.3),
        ("trunk", (0.34, 0.22, 0.12), 0.9), ("wood", (0.6, 0.4, 0.22), 0.7), ("chimney", (0.5, 0.26, 0.22), 0.85), ("stone", (0.62, 0.62, 0.66), 0.9),
        ("fence", (0.9, 0.88, 0.82), 0.6), ("carrot", (0.95, 0.45, 0.1), 0.6), ("coal", (0.05, 0.05, 0.06), 0.5), ("signback", (0.42, 0.27, 0.15), 0.8),
        ("tophat", (0.08, 0.07, 0.1), 0.5))}
    plaster = [mat(f"plaster{i}", c, 0.85) for i, c in enumerate(((0.85, 0.55, 0.4), (0.82, 0.7, 0.48), (0.42, 0.6, 0.62), (0.92, 0.82, 0.7), (0.6, 0.33, 0.3), (0.72, 0.12, 0.1)))]
    roofs = [mat(f"roof{i}", c, 0.7) for i, c in enumerate(((0.24, 0.19, 0.2), (0.28, 0.26, 0.32), (0.34, 0.22, 0.17)))]
    shutters = [mat(f"shutter{i}", c, 0.6) for i, c in enumerate(((0.12, 0.38, 0.36), (0.65, 0.2, 0.16), (0.18, 0.26, 0.45)))]
    B("Ground", 0, -100, -1, 700, 700, 1.0, M["snow"], 0)
    B("Road", 0, 0, 0, 7, 400, 0.05, M["road"], 0)
    for s_ in (-1, 1):                                              # snow banks plowed along both sides of the lane
        B(f"Bank{s_}", s_ * 4.1, 0, 0, 1.6, 400, 0.55, M["snow"], 0.5)

    def house(i, side, z3, dz, h, pl, rf, w=9.0, doors=(0.0,), wins=(-2.8, 2.8), floors=(2.9,)):
        cx, fx, n = side * (6.5 + w / 2), side * 6.5, -side
        B(f"H{i}_Plinth", cx, z3, 0, w + 0.3, dz + 0.3, 0.7, M["stone"], 0.06)
        B(f"H{i}_Walls", cx, z3, 0.7, w, dz, h, plaster[pl], 0.08)
        for k in range(1, len(floors)):
            B(f"H{i}_Band{k}", fx + n * 0.05, z3, 0.7 + k * h / len(floors) - 0.12, 0.3, dz + 0.3, 0.25, M["timber"], 0.03)
        for zz in (-dz / 2 + 0.15, dz / 2 - 0.15):
            B(f"H{i}_Post{zz:+.0f}", fx + n * 0.08, z3 + zz, 0.7, 0.34, 0.3, h, M["timber"], 0.03)
        top = 0.7 + h
        slopes(f"H{i}_Roof", cx, z3, w, dz, top, dz * 0.42, roofs[rf], closed=True)
        slopes(f"H{i}_SnowRoof", cx, z3, w, dz, top + 0.2, dz * 0.42, M["snow"], ov=0.5)
        B(f"H{i}_KingPost", fx + n * 0.1, z3, top, 0.3, 0.3, dz * 0.42 - 0.2, M["timber"], 0.03)
        chx, chz = cx + side * (w / 2 - 1.8), z3 + dz * 0.22
        B(f"H{i}_Chimney", chx, chz, top + 1.0, 1.3, 1.3, dz * 0.42 + 1.4, M["chimney"], 0.06)
        B(f"H{i}_ChimneySnow", chx, chz, top + 1.0 + dz * 0.42 + 1.4, 1.5, 1.5, 0.28, M["snow"], 0.12)
        for k, dzz in enumerate(doors):
            B(f"H{i}_DoorFrame{k}", fx + n * 0.1, z3 + dzz, 0.7, 0.3, 2.4, 3.9, M["frame"], 0.05)
            B(f"H{i}_Door{k}", fx + n * 0.2, z3 + dzz, 0.7, 0.3, 1.9, 3.5, M["door"], 0.05)
            B(f"H{i}_Knob{k}", fx + n * 0.42, z3 + dzz + 0.55, 2.4, 0.2, 0.2, 0.2, M["lantern"], 0.08)
            B(f"H{i}_Step{k}", fx + n * 0.9, z3 + dzz, 0.0, 1.4, 3.0, 0.35, M["stone"], 0.05)
            B(f"H{i}_DoorSnow{k}", fx + n * 0.9, z3 + dzz, 0.35, 1.4, 3.0, 0.16, M["snow"], 0.07)
        for fl, wy in enumerate(floors):
            for dzz in wins:
                if fl == 0 and any(abs(dzz - d) < 1.6 for d in doors): continue
                wzz = z3 + dzz
                B(f"H{i}_WinFrame{fl}_{dzz}", fx + n * 0.1, wzz, wy, 0.28, 2.2, 2.4, M["frame"], 0.04)
                B(f"H{i}_Win{fl}_{dzz}", fx + n * 0.16, wzz, wy + 0.1, 0.28, 1.8, 2.0, M["window"], 0.03)
                B(f"H{i}_MullV{fl}_{dzz}", fx + n * 0.24, wzz, wy + 0.1, 0.12, 0.12, 2.0, M["frame"], 0.0)
                B(f"H{i}_MullH{fl}_{dzz}", fx + n * 0.24, wzz, wy + 1.05, 0.12, 1.8, 0.12, M["frame"], 0.0)
                for sd in (-1, 1):
                    B(f"H{i}_Shut{fl}_{dzz}_{sd}", fx + n * 0.18, wzz + sd * 1.35, wy, 0.14, 0.75, 2.4, shutters[(i + fl) % 3], 0.03)
                B(f"H{i}_Sill{fl}_{dzz}", fx + n * 0.4, wzz, wy - 0.12, 0.6, 2.5, 0.16, M["snow"], 0.07)

    house(1, -1, -6, 9, 6.6, 1, 1, doors=(0.0,), wins=(-2.8, 2.8))
    house(2, -1, 11, 10, 8.8, 3, 2, floors=(2.9, 6.1), doors=(-3.0,), wins=(0.0, 3.2, -3.0))
    house(3, 1, -3, 10, 6.6, 2, 0, doors=(-3.2,), wins=(0.6, 3.2))
    house(4, 1, 14, 9, 7.6, 0, 2, floors=(2.9, 5.6), doors=(0.0,), wins=(-3.0, 3.0))
    house(5, -1, -21, 8, 6.2, 4, 1, doors=(-2.0,), wins=(2.0,))
    house(6, 1, -17, 8, 6.0, 3, 0, doors=(0.0,), wins=(-2.6, 2.6))
    house(7, -1, 28, 9, 7.2, 4, 1, floors=(2.9, 5.4), doors=(0.0,), wins=(-3.0, 3.0))
    house(8, 1, 30, 9, 7.0, 1, 2, doors=(0.0,), wins=(-2.8, 2.8))
    # the schoolhouse at the end of the lane: red, with a bell tower
    cx, z3 = 6.5 + 8.5, -34
    B("School_Plinth", cx, z3, 0, 17.3, 14.3, 0.8, M["stone"], 0.06)
    B("School_Walls", cx, z3, 0.8, 17, 14, 8, plaster[5], 0.1)
    for zz in (-6.8, 6.8): B(f"School_Post{zz}", 6.55, z3 + zz, 0.8, 0.4, 0.4, 8, M["frame"], 0.04)
    slopes("School_Roof", cx, z3, 17, 14, 8.8, 5.6, roofs[0], ov=0.9, closed=True)
    slopes("School_SnowRoof", cx, z3, 17, 14, 9.0, 5.6, M["snow"], ov=0.75)
    B("School_Tower", cx - 3, z3, 13.6, 3.6, 3.6, 4.2, plaster[5], 0.1)
    slopes("School_TowerRoof", cx - 3, z3, 3.6, 3.6, 17.8, 3.0, roofs[0], ov=0.5, closed=True)
    slopes("School_TowerSnow", cx - 3, z3, 3.6, 3.6, 17.95, 3.0, M["snow"], ov=0.4)
    B("School_BellWin", 6.7, z3, 15.0, 0.3, 1.2, 1.8, M["window"], 0.04)
    for k, dzz in enumerate((-1.2, 1.2)):
        B(f"School_Door{k}", 6.62, z3 + dzz, 0.8, 0.3, 1.9, 4.2, M["door"], 0.05)
    B("School_DoorFrame", 6.55, z3, 0.8, 0.3, 5.0, 4.8, M["frame"], 0.05)
    B("School_Step", 5.8, z3, 0, 1.6, 5.4, 0.4, M["stone"], 0.05)
    for zz in (-5.0, 5.0):
        for fl in (3.2, 6.4 - 0.2):
            B(f"School_Win{zz}_{fl}", 6.6, z3 + zz, fl if fl < 5 else 4.7, 0.3, 2.0, 2.4, M["window"], 0.04)
    # fences with snow caps
    for (x, z0, z1) in ((-5.6, -17, -10), (-5.6, 18, 25), (5.6, 5, 10), (5.6, -26, -21), (-5.6, -34, -26)):
        n = int((z1 - z0) / 0.8); zc = (z0 + z1) / 2
        B(f"Fence_Rail{x}{z0}", x, zc, 0.55, 0.1, z1 - z0, 0.12, M["fence"], 0.02)
        B(f"Fence_Rail2{x}{z0}", x, zc, 1.0, 0.1, z1 - z0, 0.12, M["fence"], 0.02)
        B(f"Fence_Snow{x}{z0}", x, zc, 1.5, 0.34, z1 - z0, 0.12, M["snow"], 0.05)
        for q in range(n + 1):
            B(f"Picket{x}{z0}_{q}", x, z0 + q * (z1 - z0) / n, 0.0, 0.14, 0.34, 1.4, M["fence"], 0.04)
            B(f"PicketSnow{x}{z0}_{q}", x, z0 + q * (z1 - z0) / n, 1.4, 0.2, 0.4, 0.1, M["snow"], 0.04)
    # lamp posts: warm lanterns with snow on their caps
    for (x, z) in ((-3.7, 12), (3.7, -10), (-3.7, -16), (3.7, 21), (-3.7, 0), (3.7, 6)):
        B(f"LampPole{x}{z}", x, z, 0.4, 0.3, 0.3, 6.2, M["iron"], 0.05)
        B(f"LampArm{x}{z}", x * 0.93, z, 6.2, 0.9, 0.2, 0.2, M["iron"], 0.04)
        B(f"LampCap{x}{z}", x * 0.86, z, 6.95, 1.0, 1.0, 0.25, M["iron"], 0.06)
        B(f"LampSnow{x}{z}", x * 0.86, z, 7.18, 0.9, 0.9, 0.18, M["snow"], 0.08)
        B(f"Lamp{x}{z}", x * 0.86, z, 6.15, 0.7, 0.7, 0.8, M["lantern"], 0.1)
    # the lane sign: a post and a board (its painted face is a plane added in the scene)
    B("Sign_Post", -4.3, -6, 0.4, 0.34, 0.34, 4.6, M["timber"], 0.05)
    B("Sign_Board", -4.3, -6, 2.5, 3.6, 0.22, 2.6, M["signback"], 0.1)
    B("Sign_Cap", -4.3, -6, 5.1, 3.9, 0.4, 0.16, M["snow"], 0.07)
    # a snowman, drifts, a sled, a woodpile
    mound("Snowman_Base", 5.2, 7.5, 1.35, 1.2, M["snow"]); mound("Snowman_Mid", 5.2, 7.5, 0.95, 0.95, M["snow"]).location.z = 1.7
    h = mound("Snowman_Head", 5.2, 7.5, 0.7, 0.7, M["snow"]); h.location.z = 3.0
    B("Snowman_Nose", 5.2, 8.35, 2.88, 0.18, 0.7, 0.18, M["carrot"], 0.05)
    for sx_ in (-0.25, 0.25): B(f"Snowman_Eye{sx_}", 5.2 + sx_, 8.15, 3.3, 0.12, 0.12, 0.12, M["coal"], 0.05)
    B("Snowman_HatBrim", 5.2, 7.5, 3.55, 1.1, 1.1, 0.08, M["tophat"], 0.03); B("Snowman_HatTop", 5.2, 7.5, 3.6, 0.7, 0.7, 0.8, M["tophat"], 0.05)
    for k, (x, z, r, hh) in enumerate(((-5.2, 5.0, 2.0, 0.9), (6.0, -9.0, 2.4, 1.1), (-5.0, -12.0, 1.8, 0.8), (5.6, 20.0, 2.6, 1.0), (-5.4, 20, 2.1, 0.9), (4.8, -25, 2.2, 1.0))):
        mound(f"Drift{k}", x, z, r, hh, M["snow"], 1.4)
    B("Woodpile", -5.2, -2.0, 0.0, 1.6, 3.2, 1.4, M["wood"], 0.12); B("WoodpileSnow", -5.2, -2.0, 1.4, 1.8, 3.4, 0.18, M["snow"], 0.08)
    # Grandpa's bench, under the window of the house on the right (x 4.8-6.2, seat top 1.6)
    B("Bench_Seat", 5.55, -1.0, 1.2, 1.3, 5.0, 0.4, M["wood"], 0.05); B("Bench_Back", 6.1, -1.0, 1.6, 0.3, 5.0, 1.1, M["wood"], 0.05)
    for z_ in (-3.0, 1.0): B(f"Bench_Leg{z_}", 5.55, z_, 0, 1.0, 0.4, 1.2, M["timber"], 0.03)
    B("Bench_Snow", 5.55, -1.0, 1.6, 1.4, 5.1, 0.1, M["snow"], 0.04)
    # the hill Brock climbs, out on the snowfield at the foot of the mountain
    mound("FieldHill", 6.0, -72.0, 7.5, 3.6, M["snow"], 1.0)
    # a bedroom, far from the lane (centre 300, 300): a night-time room with a bed, a nightstand and a lamp
    W = {k: mat(k, c, r) for k, c, r in (("wallpaper", (0.78, 0.68, 0.55), 0.9), ("floorwood", (0.5, 0.34, 0.2), 0.7), ("bedwood", (0.45, 0.28, 0.15), 0.7), ("blanket", (0.18, 0.38, 0.62), 0.95), ("pillow", (0.95, 0.94, 0.9), 0.95), ("rug", (0.7, 0.25, 0.22), 1.0), ("lampshade", (1.0, 0.85, 0.55), 0.5))}
    ox, oz = 300, 300
    B("Room_Floor", ox, oz, -0.4, 16, 18, 0.4, W["floorwood"], 0)
    B("Room_WallN", ox, oz - 9, 0, 16, 0.6, 11, W["wallpaper"], 0); B("Room_WallS", ox, oz + 9, 0, 16, 0.6, 11, W["wallpaper"], 0)
    B("Room_WallW", ox - 8, oz, 0, 0.6, 18, 11, W["wallpaper"], 0); B("Room_WallE", ox + 8, oz, 0, 0.6, 18, 11, W["wallpaper"], 0)
    B("Room_Ceiling", ox, oz, 11, 16, 18, 0.4, W["wallpaper"], 0)
    B("Room_BedFrame", ox, oz - 4.6, 0, 4.8, 7.4, 1.2, W["bedwood"], 0.1); B("Room_Mattress", ox, oz - 4.6, 1.2, 4.6, 7.2, 1.2, W["pillow"], 0.2)
    B("Room_Headboard", ox, oz - 8.35, 0, 5.0, 0.4, 4.4, W["bedwood"], 0.1)
    B("Room_Pillow", ox, oz - 7.3, 2.4, 2.6, 1.6, 0.7, W["pillow"], 0.3)
    B("Room_Blanket", ox, oz - 1.75, 2.4, 4.7, 3.9, 2.1, W["blanket"], 0.3)
    B("Room_Stand", ox + 3.9, oz - 7.4, 0, 2.2, 2.2, 2.6, W["bedwood"], 0.08)
    B("Room_LampBase", ox + 3.9, oz - 7.4, 2.6, 0.5, 0.5, 1.0, W["bedwood"], 0.05); B("Room_LampShade", ox + 3.9, oz - 7.4, 3.5, 1.3, 1.3, 1.1, W["lampshade"], 0.15)
    B("Room_Rug", ox, oz + 1.5, 0, 9, 6, 0.06, W["rug"], 0.02)
    for nm, x_, y_, sx, sh in (("T", 0, 8.2, 4.8, 0.35), ("B", 0, 4.2, 4.8, 0.35), ("L", -2.25, 4.2, 0.35, 4.3), ("R", 2.25, 4.2, 0.35, 4.3)):
        B(f"Room_WinFrame{nm}", ox + x_, oz - 8.55, y_ if nm in "TB" else 4.2, sx, 0.3, sh, W["bedwood"], 0.03)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "lane.glb"), export_apply=True, export_yup=True)


cast()
lane()
print("BUILT", out)
'''
open("build.py", "w", encoding="utf-8").write(s)
print("build.py written", len(s))
