#!/usr/bin/env python3
from pathlib import Path
import hashlib, json, time, urllib.request
ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'tools' / 'update_1227_manifest.json'
def fetch(url):
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request(url, data=b'', headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read()
        except Exception as e:
            last = e; time.sleep(3 + i * 3)
    raise RuntimeError(last)
def main():
    data = json.loads(MANIFEST.read_text(encoding='utf-8'))
    for item in data['files']:
        raw = fetch(item['url'])
        got = hashlib.sha256(raw).hexdigest()
        if got != item['sha256']:
            raise SystemExit(f"sha mismatch {item['path']} {len(raw)} {got}")
        dest = ROOT / item['path']; dest.parent.mkdir(parents=True, exist_ok=True); dest.write_bytes(raw)
        print('OK', item['path'], len(raw), flush=True)
if __name__ == '__main__':
    main()
