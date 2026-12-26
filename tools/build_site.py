#!/usr/bin/env python3
"""Build 衡济生物独立站点 from the original observer repository snapshot."""
from pathlib import Path
import sys, urllib.request, urllib.parse

RAW = 'https://raw.githubusercontent.com/wslbb34/gybiomed-observer/c321dc5009d82e18558fceab8d63f7d50211d518/'

def fetch_bytes(rel: str) -> bytes:
    url = RAW + urllib.parse.quote(rel, safe='/')
    req = urllib.request.Request(url, headers={'User-Agent': 'hengji-site-builder'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

def fetch_text(rel: str) -> str:
    return fetch_bytes(rel).decode('utf-8')

def transform_company_home(html: str) -> str:
    html = html.replace('../assets/company/', 'assets/company/')
    html = html.replace('../assets/promo/', 'assets/promo/')
    html = html.replace('href="../" target="_blank"', 'href="https://gbio.duckdns.org/" target="_blank"')
    html = html.replace('href="../澄明医院药物临床试验机构/" target="_blank"', 'href="https://chengming.gbio.duckdns.org/" target="_blank"')
    if '../assets/' in html or '../澄明医院' in html:
        raise SystemExit('company home leftover parent refs')
    return html

def transform_company_office(html: str) -> str:
    html = html.replace('../../assets/office3d/', '../assets/office3d/')
    if '../../assets/' in html:
        raise SystemExit('office leftover parent asset refs')
    return html

def transform_edc(html: str) -> str:
    html = html.replace('href="../衡济生物官网/#contact"', 'href="/#contact"')
    if 'href="../衡济生物官网' in html:
        raise SystemExit('EDC leftover old href')
    return html

def transform_a07(html: str) -> str:
    html = html.replace('href="../衡济生物官网/"', 'href="../"')
    if 'href="../衡济生物官网' in html:
        raise SystemExit('A07 leftover old href')
    return html

def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8')

def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit('usage: build_site.py <site_dir>')
    site = Path(sys.argv[1]).resolve()
    site.mkdir(parents=True, exist_ok=True)

    write(site / 'index.html', transform_company_home(fetch_text('衡济生物官网/index.html')))
    write(site / '办公区实景/index.html', transform_company_office(fetch_text('衡济生物官网/办公区实景/index.html')))
    write(site / 'EDC/index.html', transform_edc(fetch_text('EDC/index.html')))
    write(site / 'A-07归档终端/index.html', transform_a07(fetch_text('A-07归档终端/index.html')))
    write(site / 'EDC协作门户/index.html', fetch_text('EDC协作门户/index.html'))
    write(site / 'CNAME', 'hj.gbio.duckdns.org\n')
    write(site / '.nojekyll', '')
    write(site / 'robots.txt', 'User-agent: *\nDisallow: /\n')

    assets = [
        'assets/company/conference.jpg', 'assets/company/hero.jpg', 'assets/company/hq.jpg',
        'assets/company/lab.jpg', 'assets/company/molecule.jpg', 'assets/company/operating.jpg',
        'assets/company/production.jpg', 'assets/company/review.jpg',
        'assets/office3d/cctv_6k.jpg', 'assets/office3d/cctv_wide.jpg',
        'assets/promo/hj017_poster.jpg', 'assets/promo/hj017_promo.mp4',
    ]
    for rel in assets:
        dest = site / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = fetch_bytes(rel)
        if len(data) < 256:
            raise SystemExit(f'asset too small: {rel}')
        if not dest.exists() or dest.read_bytes() != data:
            dest.write_bytes(data)
        print(f'{rel}: {len(data)} bytes')

    print('Build complete:', site)

if __name__ == '__main__':
    main()
