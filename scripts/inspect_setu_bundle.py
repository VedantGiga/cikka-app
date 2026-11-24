import urllib.request
import re

url = 'https://billpay.setu.co'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        html = resp.read().decode('utf-8')
    scripts = re.findall(r'src="([^"]+\.js)"', html)
    print('Scripts count:', len(scripts))
    for s in scripts:
        s_url = ('https://billpay.setu.co' + s) if s.startswith('/') else s
        print('Checking script:', s_url)
        try:
            s_code = urllib.request.urlopen(urllib.request.Request(s_url, headers={'User-Agent': 'Mozilla/5.0'})).read().decode('utf-8', errors='ignore')
            endpoints = re.findall(r'"(/api/[^"]+)"', s_code)
            if endpoints:
                print('Endpoints:', set(endpoints[:10]))
            cdns = re.findall(r'https://[^"]*(?:setu|bbps|biller|logo)[^"]*', s_code)
            if cdns:
                print('CDNs:', set(cdns[:5]))
        except Exception as err:
            print('Err loading script:', err)
except Exception as e:
    print('Error:', e)
