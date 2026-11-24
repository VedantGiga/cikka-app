import urllib.request
import re
import os
import json
from PIL import Image
from io import BytesIO

REMAINING = {
    'akshar-vishwa.png': ['aksharvishwa.com', 'epaper.aksharvishwa.com'],
    'ashok-book.png': ['ashokbookcentre.com'],
    'aurex-fitness.png': ['aurexfitness.com', 'aurexhealth.com'],
    'azman-edu.png': ['azmanedu.com', 'azman.in'],
    'bajaj-health.png': ['bajajfinservhealth.in'],
    'be-strong.png': ['bestrongfitness.in', 'bestrongfitnessclub.com'],
    'black-bulls.png': ['blackbullsgym.com'],
    'bosna-digital.png': ['bosnadigital.com', 'bosna.in'],
    'chana-jor.png': ['chanajor.com', 'chanajor.tv'],
    'boxing-assoc.png': ['boxingfederation.org'],
    'dhenusya.png': ['dhenusya.com', 'dhenusyaorganics.com'],
    'entellus-nupay.png': ['nupay.biz', 'nupay.in', 'entellus.in'],
    'etch-fitness.png': ['etchfitness.in', 'etchfitness.com'],
    'fitness-kingdom.png': ['fitnesskingdom.in', 'fitnesskingdomgym.com'],
    'furlenco.png': ['furlenco.com'],
    'gyan-ved.png': ['gyanved.org', 'gyanvedfoundation.org'],
    'habuild.png': ['habuild.in'],
    'jyoshith.png': ['jyoshithjewellers.com'],
    'kableone.png': ['kableone.com'],
    'lion-gym.png': ['liongym.in', 'liongym.com'],
    'manashakti.png': ['manashakti.org'],
    'manorama-max.png': ['manoramamax.com'],
    'muscle-factory.png': ['musclefactorygym.com', 'musclefactory.in'],
    'myupchar.png': ['myupchar.com'],
    'nirbhik-india.png': ['nirbhik.com', 'nirbhikindia.com'],
    'parentlane.png': ['parentlane.com'],
    'prasann-yog.png': ['prasannyog.com', 'prasannyoga.com'],
    'primeflix.png': ['primeflix.in', 'primeflix.tv', 'primeflix.com'],
    'rebuild-fitness.png': ['rebuildfitness.in', 'rebuildfitness.com'],
    'shredded-society.png': ['shreddedsociety.com', 'shreddedsociety.in'],
    'sree-bharat-labs.png': ['sreebharatlabs.com'],
    'urmi-yoga.png': ['urmiyoga.com', 'urmiyogacademy.com'],
    'vanghee.png': ['vanghee.com', 'vanghee.in'],
    'vzy-watcho.png': ['watcho.com', 'vzy.tv'],
}

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
out_dir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'ott')

for fname, doms in REMAINING.items():
    dest = os.path.join(out_dir, fname)
    found = False
    
    # Try google favicon first (128px)
    for d in doms:
        try:
            fav_url = f'https://www.google.com/s2/favicons?domain={d}&sz=128'
            req = urllib.request.Request(fav_url, headers=headers)
            with urllib.request.urlopen(req, timeout=4) as resp:
                data = resp.read()
                # Check if it is a real icon (not the default globe icon which is 298 or 403 bytes)
                if len(data) > 600:
                    with Image.open(BytesIO(data)) as im:
                        im = im.convert('RGBA')
                        if im.width >= 32 and im.height >= 32:
                            # Resize to 160x160 with clean square / padding
                            square = Image.new('RGBA', (160, 160), (255, 255, 255, 255))
                            im.thumbnail((140, 140), Image.Resampling.LANCZOS)
                            x = (160 - im.width) // 2
                            y = (160 - im.height) // 2
                            square.paste(im, (x, y), im)
                            square.save(dest, 'PNG', optimize=True)
                            print(f"SUCCESS (Google Favicon) {fname} from {d}")
                            found = True
                            break
        except Exception:
            pass

    if found:
        continue

    # Try DuckDuckGo icon
    for d in doms:
        try:
            ddg_url = f'https://icons.duckduckgo.com/ip3/{d}.ico'
            req = urllib.request.Request(ddg_url, headers=headers)
            with urllib.request.urlopen(req, timeout=4) as resp:
                data = resp.read()
                if len(data) > 600:
                    with Image.open(BytesIO(data)) as im:
                        im = im.convert('RGBA')
                        square = Image.new('RGBA', (160, 160), (255, 255, 255, 255))
                        im.thumbnail((140, 140), Image.Resampling.LANCZOS)
                        x = (160 - im.width) // 2
                        y = (160 - im.height) // 2
                        square.paste(im, (x, y), im)
                        square.save(dest, 'PNG', optimize=True)
                        print(f"SUCCESS (DDG Icon) {fname} from {d}")
                        found = True
                        break
        except Exception:
            pass

    if not found:
        print(f"NOT FOUND: {fname} for {doms}")
