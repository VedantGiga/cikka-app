import urllib.request

patterns = [
    'https://cdn.setu.co/assets/billers/{id}.png',
    'https://cdn.setu.co/assets/billers/{id_lower}.png',
    'https://docs-assets.setu.co/billers/{id}.png',
    'https://assets.setu.co/billers/{id}.png',
    'https://bbps.setu.co/assets/billers/{id}.png',
]

test_ids = ['SUNN00028NAT8X', 'AMAZ00000NAT4C', 'ZEEE00000NATIS', 'AIRT00000NATSN', 'THEI00000NAT17']

for p in patterns:
    for tid in test_ids:
        url = p.format(id=tid, id_lower=tid.lower())
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            res = urllib.request.urlopen(req, timeout=3)
            print(f"FOUND! {url} -> status {res.status}")
        except Exception as e:
            pass
print("Done testing patterns.")
