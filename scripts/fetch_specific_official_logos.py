import urllib.request
import re
import os
from PIL import Image
from io import BytesIO

out_dir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'ott')
headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

# 1. Play store apps
PLAY_APPS = {
    'chana-jor.png': 'com.chanajor.ott',
    'vanghee.png': 'com.vanghee.app',
    'parentlane.png': 'com.parentlane.android',
    'oneassist.png': 'com.acrossassist.customer',
}

for fname, pkg in PLAY_APPS.items():
    url = f"https://play.google.com/store/apps/details?id={pkg}&hl=en"
    try:
        req = urllib.request.Request(url, headers=headers)
        html = urllib.request.urlopen(req, timeout=8).read().decode('utf-8', errors='ignore')
        m = re.findall(r'https://play-lh\.googleusercontent\.com/[A-Za-z0-9_-]+', html)
        if m:
            img_url = m[0] + "=s256-rw"
            data = urllib.request.urlopen(urllib.request.Request(img_url, headers=headers), timeout=8).read()
            dest = os.path.join(out_dir, fname)
            with Image.open(BytesIO(data)) as im:
                im = im.convert('RGBA')
                im = im.resize((160, 160), Image.Resampling.LANCZOS)
                im.save(dest, 'PNG', optimize=True)
            print(f"SUCCESS PLAY STORE: {fname}")
    except Exception as e:
        print(f"FAILED PLAY STORE {fname}: {e}")

# 2. Urmi Yoga Academy direct official logo
try:
    urmi_url = 'https://urmipandya.com/wp-content/uploads/2022/04/Urmi-yoga-academy-logo-with-tm-02-1.png'
    data = urllib.request.urlopen(urllib.request.Request(urmi_url, headers=headers), timeout=8).read()
    dest = os.path.join(out_dir, 'urmi-yoga.png')
    with Image.open(BytesIO(data)) as im:
        im = im.convert('RGBA')
        square = Image.new('RGBA', (160, 160), (255, 255, 255, 255))
        im.thumbnail((145, 145), Image.Resampling.LANCZOS)
        x = (160 - im.width) // 2
        y = (160 - im.height) // 2
        square.paste(im, (x, y), im)
        square.save(dest, 'PNG', optimize=True)
    print("SUCCESS URMI YOGA OFFICIAL LOGO!")
except Exception as e:
    print(f"FAILED URMI YOGA: {e}")

# 3. Manashakti official logo
try:
    mana_url = 'https://www.manashakti.org/favicon.ico'
    data = urllib.request.urlopen(urllib.request.Request(mana_url, headers=headers), timeout=8).read()
    dest = os.path.join(out_dir, 'manashakti.png')
    with Image.open(BytesIO(data)) as im:
        im = im.convert('RGBA')
        square = Image.new('RGBA', (160, 160), (255, 255, 255, 255))
        im.thumbnail((130, 130), Image.Resampling.LANCZOS)
        x = (160 - im.width) // 2
        y = (160 - im.height) // 2
        square.paste(im, (x, y), im)
        square.save(dest, 'PNG', optimize=True)
    print("SUCCESS MANASHAKTI OFFICIAL LOGO!")
except Exception as e:
    print(f"FAILED MANASHAKTI: {e}")
