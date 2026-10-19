import os
import math
from PIL import Image

def generate_app_icons():
    src_path = r"d:\cikka-app\cikka-fe\public\logo.png"
    assets_dir = r"d:\cikka-app\assets\images"
    os.makedirs(assets_dir, exist_ok=True)

    src = Image.open(src_path).convert("RGBA")

    # Measure max distance of non-transparent pixel in src
    pixels = src.load()
    cx_src, cy_src = src.width / 2.0, src.height / 2.0
    max_d = 0
    for y in range(src.height):
        for x in range(src.width):
            if pixels[x, y][3] > 0:
                d = math.hypot(x - cx_src, y - cy_src)
                if d > max_d:
                    max_d = d

    # Android safe circle is 337.9px in a 1024x1024 canvas
    target_max_d = 312.0
    scale = target_max_d / max_d
    new_w = int(round(src.width * scale))
    new_h = int(round(src.height * scale))

    scaled_logo = src.resize((new_w, new_h), Image.Resampling.LANCZOS)
    paste_x = (1024 - new_w) // 2
    paste_y = (1024 - new_h) // 2

    # 1. Foreground: 1024x1024 transparent with centered official logo
    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    fg.paste(scaled_logo, (paste_x, paste_y), scaled_logo)
    fg.save(os.path.join(assets_dir, "android-icon-foreground.png"), "PNG")

    # 2. Background: 1024x1024 solid pure white
    bg = Image.new("RGBA", (1024, 1024), (255, 255, 255, 255))
    bg.save(os.path.join(assets_dir, "android-icon-background.png"), "PNG")

    # 3. Universal icon.png (Solid RGB 24-bit with pure white background)
    icon_rgba = Image.new("RGBA", (1024, 1024), (255, 255, 255, 255))
    icon_rgba = Image.alpha_composite(icon_rgba, fg)
    icon_rgb = icon_rgba.convert("RGB")
    icon_rgb.save(os.path.join(assets_dir, "icon.png"), "PNG")

    # 4. Monochrome image (for Android 13+ Material You themed icons)
    mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    alpha = scaled_logo.split()[3]
    white_logo = Image.new("RGBA", scaled_logo.size, (255, 255, 255, 255))
    white_logo.putalpha(alpha)
    mono.paste(white_logo, (paste_x, paste_y), white_logo)
    mono.save(os.path.join(assets_dir, "android-icon-monochrome.png"), "PNG")

    # 5. Favicon: 512x512 solid RGB pure white background
    fav_rgba = Image.new("RGBA", (512, 512), (255, 255, 255, 255))
    fav_logo = fg.resize((512, 512), Image.Resampling.LANCZOS)
    fav_rgba = Image.alpha_composite(fav_rgba, fav_logo)
    fav_rgb = fav_rgba.convert("RGB")
    fav_rgb.save(os.path.join(assets_dir, "favicon.png"), "PNG")

    # 6. Splash icon
    icon_rgb.save(os.path.join(assets_dir, "splash-icon.png"), "PNG")
    print("All icons successfully generated using cikka-fe/public/logo.png on pure white background!")

if __name__ == "__main__":
    generate_app_icons()
