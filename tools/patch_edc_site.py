#!/usr/bin/env python3
"""Patch built EDC page: personal memo list + recycle-bin backup draft."""
import sys, re, base64, sqlite3, tempfile
from pathlib import Path

NEW_RENDER = r'''let personalShowBin = false;
function personalBodyHtml(body){
  const safe = esc(body ?? '—');
  return '<span class="narrative">' + safe.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, (mm,url,text)=>{
    if(!/^https?:\/\//i.test(url)) return esc(text);
    const href = url.replace(/"/g,'&quot;');
    return '<a href="' + href + '" target="_blank" rel="noopener" style="color:#2f6f8f;text-decoration:underline">' + esc(text) + '</a>';
  }) + '</span>';
}
function renderPersonal(){
  if(!db || !user) return;
  const uq = user.username.replace(/'/g,"''");
  const notice = document.getElementById('personalNotice');
  const foot = document.getElementById('personalFoot');
  if(personalShowBin){
    const rows = objRows(db.exec("SELECT note_id, owner, created_at, title, body, deleted_at FROM personal_notes WHERE owner = '" + uq + "' AND deleted = 1 ORDER BY deleted_at DESC"));
    const heads = ['编号','记录人','时间','标题','内容','删除时间'];
    document.getElementById('personalTable').innerHTML = tableHtml(heads, rows, (r,j)=>{
      if(j===0) return esc(r.note_id);
      if(j===2) return '<span class="mono">' + esc(r.created_at) + '</span>';
      if(j===4) return personalBodyHtml(r.body);
      if(j===5) return '<span class="mono">' + esc(r.deleted_at || '—') + '</span>';
      const map = ['note_id','owner','created_at','title','body','deleted_at'];
      return esc(r[map[j]] ?? '—');
    });
    notice.textContent = '当前账号删除过的个人草稿。';
    foot.innerHTML = '<a href="#" id="personalBinToggle" style="color:#2f6f8f;text-decoration:underline">返回个人备忘</a>';
  } else {
    const rows = objRows(db.exec("SELECT note_id, owner, created_at, title, body, visibility FROM personal_notes WHERE owner = '" + uq + "' AND deleted = 0 ORDER BY created_at DESC"));
    const heads = ['编号','记录人','时间','标题','内容','可见范围'];
    document.getElementById('personalTable').innerHTML = tableHtml(heads, rows, (r,j)=>{
      if(j===0) return esc(r.note_id);
      if(j===2) return '<span class="mono">' + esc(r.created_at) + '</span>';
      if(j===4) return personalBodyHtml(r.body);
      const map = ['note_id','owner','created_at','title','body','visibility'];
      return esc(r[map[j]] ?? '—');
    });
    notice.textContent = '此区域为当前账号在本机保留的私人草稿与备忘，不属于项目归档数据，未向其他成员共享。';
    const bin = objRows(db.exec("SELECT note_id FROM personal_notes WHERE owner = '" + uq + "' AND deleted = 1"));
    if(rows.length === 0 && bin.length === 0){
      foot.innerHTML = '<span style="color:#8a98a6">该账号没有个人备忘。</span>';
    } else if(bin.length){
      foot.innerHTML = '回收站：<a href="#" id="personalBinToggle" style="color:#2f6f8f;text-decoration:underline">' + bin.length + ' 条已删除草稿</a>';
    } else {
      foot.innerHTML = '';
    }
  }
  const toggle = document.getElementById('personalBinToggle');
  if(toggle){ toggle.onclick = (e)=>{ e.preventDefault(); personalShowBin = !personalShowBin; renderPersonal(); }; }
}'''

OLD_PERSONAL = '''<div class="notice-box">此区域为当前账号在本机保留的私人草稿与备忘，不属于项目归档数据，未向其他成员共享。</div>
            <div class="table-wrap"><table class="data-table" id="personalTable"></table></div>'''
NEW_PERSONAL = '''<div class="notice-box" id="personalNotice">此区域为当前账号在本机保留的私人草稿与备忘，不属于项目归档数据，未向其他成员共享。</div>
            <div class="table-wrap"><table class="data-table" id="personalTable"></table></div>
            <div class="msg-line" id="personalFoot" style="margin-top:10px"></div>'''

OLD_NAV = '''  if(u.username === 'zhou.xiaoman'){
    const pn = document.createElement('button');
    pn.dataset.view = 'personal'; pn.textContent = '个人备忘';
    nav.appendChild(pn);
  }'''
NEW_NAV = '''  const pn = document.createElement('button');
  pn.dataset.view = 'personal'; pn.textContent = '个人备忘';
  nav.appendChild(pn);'''

ROWS = [
    (1, 'zhou.xiaoman', '2024-09-12 21:08:40', 'S039 随访安排', 'V4 10/21，V5 11/18，V6 12/16；提前一天和病区确认床位，随访前核对合并用药。', '私密', 0, None),
    (2, 'zhou.xiaoman', '2024-09-26 18:32:10', '药房领用记录', 'K-2408-012 还剩 3 支，10/8 前联系贺老师确认温控记录归档。', '私密', 0, None),
    (3, 'zhou.xiaoman', '2024-10-09 20:15:33', 'CRC 文档交接', '筛选期文件夹、知情同意书原件、中心伦理批件扫描件，目录在共享盘 CRC-2024 下。', '私密', 0, None),
    (4, 'zhou.xiaoman', '2024-10-15 22:47:05', '下周待办', '10/21 S039 V4 随访；10/23 数据核对会；10/25 把个人物品和纸质材料装箱。', '私密', 0, None),
    (5, 'zhou.xiaoman', '2024-10-17 23:51:20', '交接草稿', '旧空间：[[https://gbio.duckdns.org/未寄出的信/|随访资料页]]。别留在项目电脑。', '私密', 1, '2024-10-18 00:06:44'),
]

def patch_html(html: str) -> str:
    if OLD_PERSONAL in html:
        html = html.replace(OLD_PERSONAL, NEW_PERSONAL, 1)
    elif 'id="personalFoot"' not in html:
        raise SystemExit('EDC personal section pattern missing')

    old_set = "  if(name === 'personal') renderPersonal();\n  window.scrollTo(0,0);"
    new_set = "  if(name === 'personal'){ personalShowBin = false; renderPersonal(); }\n  window.scrollTo(0,0);"
    if old_set in html:
        html = html.replace(old_set, new_set, 1)
    elif new_set not in html:
        raise SystemExit('EDC setView personal pattern missing')

    if 'function personalBodyHtml(body){' not in html:
        pat = re.compile(r'function renderPersonal\(\)\{.*?\n\}\n(?=function renderNotes\(\))', re.S)
        html, n = pat.subn(lambda m: NEW_RENDER + '\n', html, count=1)
        if n != 1:
            raise SystemExit('EDC renderPersonal pattern missing')

    if OLD_NAV in html:
        html = html.replace(OLD_NAV, NEW_NAV, 1)
    elif NEW_NAV not in html:
        raise SystemExit('EDC personal nav pattern missing')
    return html

def patch_db(html: str) -> str:
    m = re.search(r'const DB_B64 = "([^"]+)";', html)
    if not m:
        raise SystemExit('EDC DB_B64 missing')
    with tempfile.TemporaryDirectory() as td:
        dbp = Path(td) / 'edc.db'
        dbp.write_bytes(base64.b64decode(m.group(1)))
        con = sqlite3.connect(dbp)
        cur = con.cursor()
        cols = [r[1] for r in cur.execute('PRAGMA table_info(personal_notes)')]
        current = []
        if 'deleted' in cols and 'deleted_at' in cols:
            current = list(cur.execute('SELECT note_id,owner,created_at,title,body,visibility,deleted,deleted_at FROM personal_notes ORDER BY note_id'))
        if current == ROWS:
            con.close()
            return html
        if 'deleted' not in cols:
            cur.execute('ALTER TABLE personal_notes ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0')
        if 'deleted_at' not in cols:
            cur.execute('ALTER TABLE personal_notes ADD COLUMN deleted_at TEXT')
        cur.execute('DELETE FROM personal_notes')
        cur.executemany('INSERT INTO personal_notes(note_id,owner,created_at,title,body,visibility,deleted,deleted_at) VALUES(?,?,?,?,?,?,?,?)', ROWS)
        con.commit()
        con.execute('VACUUM')
        con.close()
        b64 = base64.b64encode(dbp.read_bytes()).decode('ascii')
    return re.sub(r'const DB_B64 = "[^"]+";', lambda mm: 'const DB_B64 = "' + b64 + '";', html, count=1)

def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit('usage: patch_edc_site.py <site_dir>')
    path = Path(sys.argv[1]).resolve() / 'EDC/index.html'
    html = path.read_text(encoding='utf-8')
    html = patch_html(html)
    html = patch_db(html)
    path.write_text(html, encoding='utf-8')
    print('EDC patched:', path, len(html))

if __name__ == '__main__':
    main()
