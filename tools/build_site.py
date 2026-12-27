#!/usr/bin/env python3
"""Build 衡济生物独立站点 from the original observer repository snapshot."""
from pathlib import Path
import sys, shutil, urllib.request, urllib.parse

RAW = 'https://raw.githubusercontent.com/wslbb34/gybiomed-observer/source-20261227/'

def fetch_bytes(rel: str) -> bytes:
    url = RAW + urllib.parse.quote(rel, safe='/')
    req = urllib.request.Request(url, headers={'User-Agent': 'hengji-site-builder'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

def fetch_text(rel: str) -> str:
    return fetch_bytes(rel).decode('utf-8')

def transform_company_home(html: str) -> str:
    html = html.replace('\r\n', '\n')
    html = html.replace('../assets/company/', 'assets/company/')
    html = html.replace('../assets/promo/', 'assets/promo/')
    html = html.replace('href="../" target="_blank"', 'href="https://gbio.duckdns.org/" target="_blank"')
    html = html.replace('href="../澄明医院药物临床试验机构/" target="_blank"', 'href="https://chengming.gbio.duckdns.org/" target="_blank"')

    # 人才招募：顶部导航、首页横幅、页脚统一指向独立的「加入我们」专页
    old = '<a data-go="contact" href="#">联系我们</a>\n    </nav>'
    new = '<a data-go="contact" href="#">联系我们</a>\n      <a href="招聘/">加入我们</a>\n    </nav>'
    if old not in html:
        raise SystemExit('top nav anchor not found')
    html = html.replace(old, new, 1)

    old = '<a class="open-news" data-id="n0" href="#">加入我们</a>'
    if old not in html:
        raise SystemExit('footer join link not found')
    html = html.replace(old, '<a href="招聘/">加入我们</a>', 1)

    old = '<a class="intern-ad open-news" data-id="n0" href="#" aria-label="查看衡济生物 2026 年实习生招募详情">'
    new = '<a class="intern-ad" href="招聘/" aria-label="查看衡济生物临床研究协调员培训生招聘详情">'
    if old not in html:
        raise SystemExit('intern banner anchor not found')
    html = html.replace(old, new, 1)
    for a, b in [
        ('<h3>衡济生物 2026 年实习生招募</h3>', '<h3>临床研究协调员（CRC）培训生招聘</h3>'),
        ('<p>药学、临床医学、生物技术、数据管理等相关专业在读 · 贵阳 · B3 栋</p>', '<p>派驻澄明医院 · 药学 / 医学 / 护理相关专业 · 招募编号 HR-2026-12</p>'),
        ('<div class="intern-roles"><span>质量研究</span><span>临床运营</span><span>药物警戒</span><span>数据管理</span></div>', '<div class="intern-roles"><span>CRC 培训生</span><span>临床运营</span><span>澄明医院驻点</span><span>首轮截止 2027-01</span></div>'),
        ('<span class="intern-go">查看岗位 <i>→</i></span>', '<span class="intern-go">查看详情 <i>→</i></span>'),
    ]:
        if a not in html:
            raise SystemExit(f'banner text not found: {a[:40]}')
        html = html.replace(a, b, 1)

    # 统一招聘咨询/投递邮箱
    html = html.replace('hr@235.com', '3421299927@qq.com')
    old = '<p>请将个人简历（PDF）发送至 <b>3421299927@qq.com</b>，邮件主题及简历文件请命名为「实习生应聘－岗位－姓名－学校」。本轮招募自即日起长期有效，首批面试于 2027 年 1 月滚动安排。</p>'
    new = old + '\n      <p>临床研究协调员（CRC）培训生专项招聘（招募编号：HR-2026-12，派驻澄明医院）另行组织笔试，请见官网 <a href="招聘/" style="color:#2859a6;text-decoration:underline">「加入我们」专页</a> 下载笔试卷及答题卷。</p>'
    if old not in html:
        raise SystemExit('n0 apply paragraph not found')
    html = html.replace(old, new, 1)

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

    # 旧版事后文书不属于当前故事时间线，构建时清理 gh-pages 中残留目录
    for stale in ['补充核查报告', '内部听证会会议纪要', 'HJ-017-B暂停使用与召回通知', '结案告知书', '公开听证会实录']:
        stale_path = site / stale
        if stale_path.is_dir():
            shutil.rmtree(stale_path)
        elif stale_path.exists():
            stale_path.unlink()

    write(site / 'index.html', transform_company_home(fetch_text('衡济生物官网/index.html')))
    write(site / '办公区实景/index.html', transform_company_office(fetch_text('衡济生物官网/办公区实景/index.html')))
    write(site / 'EDC/index.html', transform_edc(fetch_text('EDC/index.html')))
    write(site / 'A-07归档终端/index.html', transform_a07(fetch_text('A-07归档终端/index.html')))
    write(site / 'EDC协作门户/index.html', fetch_text('EDC协作门户/index.html'))
    write(site / '办公区实景/nvr_index.html', fetch_text('衡济生物官网/办公区实景/nvr_index.html'))
    write(site / '办公区实景/归档环境/index.html', fetch_text('衡济生物官网/办公区实景/归档环境/index.html'))
    write(site / '办公区实景/归档环境/B0_配制与发放台账_202408.html', fetch_text('衡济生物官网/办公区实景/归档环境/B0_配制与发放台账_202408.html'))
    write(site / '质量档案检索/index.html', fetch_text('衡济生物官网/质量档案检索/index.html'))
    write(site / 'A-07归档终端/lt_followup_export.html', fetch_text('A-07归档终端/lt_followup_export.html'))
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

    custom = Path(__file__).resolve().parent / 'site_custom'
    if custom.is_dir():
        for src in sorted(custom.rglob('*')):
            if src.is_file():
                relp = src.relative_to(custom)
                dest = site / relp
                dest.parent.mkdir(parents=True, exist_ok=True)
                cached = dest.exists() and dest.stat().st_size == src.stat().st_size and dest.read_bytes() == src.read_bytes()
                if not cached:
                    shutil.copy2(src, dest)
                print('custom:', relp.as_posix(), src.stat().st_size, 'bytes')

    print('Build complete:', site)

if __name__ == '__main__':
    main()
