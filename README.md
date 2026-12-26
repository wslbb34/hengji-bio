# hengji-bio
衡济生物官网（《静默批号》虚构互动作品）。

## 站点内容
- `/`：衡济生物官网首页（含「加入我们」入口与首页招聘横幅）
- `/招聘/`：临床研究协调员（CRC）培训生招聘专页（招募编号 HR-2026-12）
- `/招聘/附件/`：由 `tools/build_attachments.py` 在构建时生成的笔试卷 PDF 与答题卷 DOCX
- `/入职/`：新员工入职自助平台（静态前端；凭录用通知中的姓名与邀请码登录；培训完成后开放交接资料、EDC 培训生只读视图与归档复核任务）
- `/办公区实景/`、`/EDC/`、`/A-07归档终端/`：既有站点与主线线索（未改动）

## 构建
- GitHub Actions（`.github/workflows/sync-site.yml`）在 push `main` 后：
  1. 运行 `tools/build_site.py`，从观察站快照生成站点，并复制 `tools/site_custom/` 下的自定义页面与资源；
  2. 运行 `tools/build_attachments.py`，在 `site/招聘/附件/` 生成笔试卷 PDF 与答题卷 DOCX；
  3. 将结果提交并推送到 `gh-pages` 分支。
- 依赖：`reportlab`、`python-docx`（工作流中自动安装）。

## 自定义页面源码
- `tools/site_custom/招聘/index.html`
- `tools/site_custom/入职/index.html`
- `tools/site_custom/assets/portal/portal.css`
- `tools/site_custom/assets/portal/portal.js`
