import urllib.request
import re
import json

url = 'https://billpay.setu.co/2093826229948908827/biller-form/SUNN00028NAT8X'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        html = resp.read().decode('utf-8')
    print('HTML length:', len(html))
    with open('setu_sample.html', 'w', encoding='utf-8') as f:
        f.write(html)
    
    # Extract all script src
    scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)
    print('Scripts count:', len(scripts))
    for s in scripts:
        print('Script:', s)
except Exception as e:
    print('Error:', e)
