import urllib.request
import re

url = 'https://docs.setu.co/payments/bbps/biller-fetch'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        html = resp.read().decode('utf-8')
    print('Fetched length:', len(html))
    logos = re.findall(r'https?://[^\s\"\'<>]+\.(?:png|jpg|jpeg|svg|webp)', html)
    print('Found image URLs:', set(logos))
    sample_json = re.findall(r'\{[^{}]*"logo"[^{}]*\}', html)
    for s in sample_json:
        print('Sample:', s)
except Exception as e:
    print('Error:', e)
