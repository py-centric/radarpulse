"""High-quality Blender (bpy) 3D studio scene generator for RadarPulse.

Run headless with:
  blender --background --python visuals/blender_scene.py -- --output visuals/render_1080p.png
"""

from __future__ import annotations

import math
import sys


def build_blender_scene(output_path: str = "visuals/render_1080p.png") -> None:
    import bpy  # ty: ignore[import-not-found]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 128
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.filepath = output_path

    # Central high-poly geometric core
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.2, location=(0, 0, 1.4))
    core = bpy.context.active_object
    core.name = "radarpulse_core"

    # Orbital telemetry ring
    bpy.ops.mesh.primitive_torus_add(
        major_radius=2.1,
        minor_radius=0.07,
        major_segments=96,
        minor_segments=32,
        location=(0, 0, 1.4),
        rotation=(math.radians(60), 0, 0),
    )

    # Studio three-point lighting
    bpy.ops.object.light_add(type="AREA", location=(4.5, -4.0, 5.5))
    key = bpy.context.active_object
    key.data.energy = 600
    key.data.size = 3.0

    bpy.ops.object.light_add(type="AREA", location=(-4.0, 3.0, 3.5))
    rim = bpy.context.active_object
    rim.data.energy = 280
    rim.data.size = 2.0

    # Camera
    bpy.ops.object.camera_add(location=(0, -6.2, 2.4), rotation=(math.radians(78), 0, 0))
    scene.camera = bpy.context.active_object

    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    out = "visuals/render_1080p.png"
    if "--output" in sys.argv:
        out = sys.argv[sys.argv.index("--output") + 1]
    build_blender_scene(out)