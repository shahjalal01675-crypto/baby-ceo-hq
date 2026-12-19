import os
from PIL import Image

def find_file(candidates):
    for c in candidates:
        if os.path.exists(c):
            return c
    return None

src_icon = find_file(["www/icon-512.png", "icon-512.png"])
src_fg = find_file(["www/adaptive-fg.png", "adaptive-fg.png"])
src_bg = find_file(["www/adaptive-bg.png", "adaptive-bg.png"])

if not src_icon:
    print("Icon source missing, skipping.")
    raise SystemExit(0)

icon_im = Image.open(src_icon).convert("RGBA")
fg_im = Image.open(src_fg).convert("RGBA") if src_fg else icon_im
bg_im = Image.open(src_bg).convert("RGBA") if src_bg else None

sizes = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}

for folder, (legacy_px, adaptive_px) in sizes.items():
    out_dir = os.path.join("android", "app", "src", "main", "res", folder)
    os.makedirs(out_dir, exist_ok=True)
    ic = icon_im.resize((legacy_px, legacy_px), Image.Resampling.LANCZOS)
    ic.save(os.path.join(out_dir, "ic_launcher.png"))
    ic.save(os.path.join(out_dir, "ic_launcher_round.png"))
    fg = fg_im.resize((adaptive_px, adaptive_px), Image.Resampling.LANCZOS)
    fg.save(os.path.join(out_dir, "ic_launcher_foreground.png"))
    if bg_im is not None:
        bg = bg_im.resize((adaptive_px, adaptive_px), Image.Resampling.LANCZOS)
        bg.save(os.path.join(out_dir, "ic_launcher_background.png"))

print("Applied glossy Pixar Baby CEO Android launcher icons.")
