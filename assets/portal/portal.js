/* 衡济生物 · 新员工入职自助平台（虚构互动作品《静默批号》道具） */
(function () {
  'use strict';

  var STORAGE_KEY = 'hj_onboard_state_v1';
  var VALID_CODES = ['HJ-CRC-2026', 'HR-2026-12', 'HJ-HR-2026'];

  function defaultState() {
    return {
      user: null,
      trainingDone: false,
      trainingAt: null,
      docSeen: [],
      activeDoc: 'handover-note',
      edcViewed: false,
      taskChecks: {},
      draft: '',
      draftSavedAt: null
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var d = defaultState();
      for (var k in d) if (!(k in s)) s[k] = d[k];
      return s;
    } catch (e) { return defaultState(); }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = loadState();
  var currentView = 'home';
  var toastTimer = null;

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtTime(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      var p = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ================= DATA ================= */
  var DOCS = [
    {
      id: 'handover-note',
      file: '交接说明_周小满_20241011.txt',
      title: '交接说明',
      meta: '交接人：周小满（原驻点 CRC）｜交接日期：2024-10-11｜抄送：临床运营部、数据管理部、机构办公室',
      html: function () { return '' +
        '<p>致 项目组 / 新任驻点 CRC：</p>' +
        '<p>本人周小满，自 2023 年 6 月起担任衡济生物派驻澄明医院药物临床试验机构 CRC，负责 HJ-017 注射液Ⅱ期临床研究（方案编号 HJ-017-CR-201）现场协调工作。现因个人原因于 2024 年 10 月离职，特将未完成及需持续关注事项交接如下：</p>' +
        '<h3>一、受试者随访与源资料</h3>' +
        '<p>HJ-017 项目计划入组 60 例，2024-10-09 完成全部随访。原始病历、检验报告及 SAE 报告复印件已移交机构档案室，部分资料存放于公司办公区 B3 栋 3F 东区工位储物柜。受试者 <b>S039</b> 于 2024-08-19 因急性肝衰竭抢救无效死亡，源病历在住院病历第 2 册；相关 SAE 初始报告已于 2024-08-19 21:58 提交，但随访记录完整性、死亡日期与 EDC 记录仍需复核。</p>' +
        '<h3>二、EDC 数据与未完成事项</h3>' +
        '<p>S039 在 2024-08-19 死亡后的 V4—V6 访视记录在 EDC 中存在异常补录痕迹。据数据管理部 2024-10-09 邮件，拟于 2025 年 3 月以“安全整改数据清理”名义处理相关记录，计划批次号为 <b>B-0318</b>，但截至交接日未附源文件依据或研究者确认记录。请后续核对系统修改日志与审批授权。</p>' +
        '<h3>三、试验用药品与冷链</h3>' +
        '<p>冷链旧节点（澄明医院）保存有 2024-08 两条偏差记录：<b>DEV-2024-018</b>（冷链温控）与 <b>DEV-2024-021</b>（药品管理），已按流程向申办方报告。后续处置记录未归档至中心文件，请向机构办公室确认。</p>' +
        '<h3>四、办公与账号</h3>' +
        '<ul>' +
        '<li>办公区：贵阳国家高新技术产业开发区·生物医药产业园 B3 栋 3F 东区；工位储物柜区位于 3F 东区走廊尽头。</li>' +
        '<li>IT 支持：罗文（信息技术部），负责账号开通、设备交接与办公区门禁记录。</li>' +
        '<li>项目交接联系人：临床运营部 陈颖；机构办公室 顾明远（PI）。</li>' +
        '</ul>' +
        '<div class="stamp">交接人签名：周小满<br>日期：2024-10-11<br>接收确认：衡济生物临床运营部（电子归档）</div>'; }
    },
    {
      id: 's039-source',
      file: 'S039_源病历摘要_20240902.txt',
      title: 'S039 源病历摘要',
      meta: '受试者 S039｜来源：澄明医院住院病历第 2 册｜誊录：周小满 2024-09-02｜复核：机构办公室 2024-09-05',
      html: function () { return '' +
        '<p>以下内容摘自受试者 S039 的住院病历、护理记录及检验报告，作为项目源数据核查依据。</p>' +
        '<table>' +
        '<tr><th>项目</th><th>记录</th></tr>' +
        '<tr><td>受试者信息</td><td>S039，男，58 岁，BMI 23.4 kg/m²；诊断：直肠癌；拟行腹腔镜直肠癌根治术。</td></tr>' +
        '<tr><td>2024-08-08</td><td>筛选期。基线 ALT 22 U/L、AST 19 U/L、TBIL 11.4 μmol/L、INR 0.99。</td></tr>' +
        '<tr><td>2024-08-15</td><td>08:40 随机（随机号 R0039）；09:00 腹腔镜直肠癌根治术开始；09:20 首次给予试验用药品 K-2407-039。给药前 VAS 6 分，给药后 2 小时 VAS 3 分。</td></tr>' +
        '<tr><td>2024-08-16</td><td>收入住院部；ALT 48 U/L、AST 41 U/L、TBIL 18 μmol/L、INR 1.0。轻度恶心，未予特殊处理。</td></tr>' +
        '<tr><td>2024-08-18</td><td>V3 第 3 天：ALT <b>1862</b> U/L、AST <b>2410</b> U/L、TBIL <b>158.6</b> μmol/L、INR <b>2.34</b>。皮肤、巩膜黄染；<b>受试者仍在院</b>。</td></tr>' +
        '<tr><td>2024-08-19</td><td>14:20 突发意识障碍、血压下降；<b>15:10 抢救无效，宣布死亡</b>。住院登记死亡日期：2024-08-19。死亡讨论：急性肝衰竭、多器官功能障碍；是否与试验用药品相关待研究者判断。</td></tr>' +
        '<tr><td>SAE 报告</td><td>研究者于 <b>2024-08-19 15:10</b> 获知死亡。2024-08-19 21:58 提交 SAE 初始报告：事件“急性肝衰竭”，严重程度“死亡”，与试验用药品相关性“可能有关”，结局“死亡”。家属拒绝尸检。</td></tr>' +
        '</table>' +
        '<div class="notice">誊录说明：本摘要与住院病历第 2 册原件核对一致。若 EDC 记录与上述内容不一致，应以源病历为准，并按数据质疑流程核实，不得直接修改源记录。</div>'; }
    },
    {
      id: 'b0318-log',
      file: 'EDC修改日志_B-0318_摘录.txt',
      title: 'EDC 数据修改日志（批次 B-0318）',
      meta: '导出时间：2026-11-30｜数据管理部系统日志｜关联项目：HJ-017-CR-201',
      html: function () { return '' +
        '<p>2025-03-18 晚间，数据管理部系统账号 <code>dm_admin</code> 执行了批次 <b>B-0318</b> 的批量数据清理，涉及 S039 及另外 3 名受试者（S012、S027、S054），共 14 条记录。以下为与 S039 相关的修改摘录：</p>' +
        '<table>' +
        '<tr><th>修改时间</th><th>账号</th><th>对象</th><th>修改前 → 修改后</th><th>修改理由</th></tr>' +
        '<tr><td>2025-03-18 22:14</td><td>dm_admin</td><td>S039（批次共 14 条）</td><td>AE 记录：重度/SAE/死亡/可能有关 → 中度/非严重/好转/可能无关；V4–V6 访视状态：缺失 / 未访视 → 完成</td><td>安全整改数据清理</td></tr>' +
        '<tr><td>2025-03-18 22:15</td><td>dm_admin</td><td>S039</td><td>08-22、08-29、09-12 检验值：原缺失 → 补录为正常范围（来源 S054；ALT 34/27/25、AST 31/26/23）</td><td>按申办方要求统一口径</td></tr>' +
        '</table>' +
        '<p>批次摘要：操作时间 2025-03-18 22:14–22:15；操作账号 <code>dm_admin</code>；涉及 4 名受试者共 14 条记录；系统备注“安全整改数据清理”。</p>' +
        '<div class="notice">核查提示：截至 2025-03-19，质量部王岚在系统内备注“未收到批次变更申请单及源文件依据”；原驻点 CRC 周小满已于 2024-10 离职。日志显示上述修改未附研究者签字确认的源文件。</div>' +
        '<p>补充说明：同一时段，S039 的数据质疑 Q-039-021（“V3 检验值缺失，请补录”）被标记为“已关闭”，关闭人为 dm_admin，关闭理由为“按申办方要求统一口径”。</p>'; }
    },
    {
      id: 'open-items',
      file: '未完成事项清单_20241011.txt',
      title: '未完成事项清单',
      meta: '原驻点 CRC 周小满 移交｜更新日期：2024-10-11',
      html: function () { return '' +
        '<table>' +
        '<tr><th>序号</th><th>事项</th><th>交接状态</th><th>备注</th></tr>' +
        '<tr><td>1</td><td>核对 S039 源病历与 EDC 的死亡日期、访视状态及 SAE 记录</td><td>未完成</td><td>源病历 2024-08-19 死亡；EDC 显示 V4–V6 已随访、转归完成、无 SAE。</td></tr>' +
        '<tr><td>2</td><td>复核 S039 的 SAE 初始报告与源病历一致性</td><td>未完成</td><td>2024-08-19 15:10 死亡，21:58 提交初始报告；源病历与 EDC 现记录需逐项核对。</td></tr>' +
        '<tr><td>3</td><td>核对 2025-03 计划批次 B-0318 的授权依据与源文件</td><td>待核对</td><td>数据管理部邮件提及“安全整改”，尚无源文件依据。</td></tr>' +
        '<tr><td>4</td><td>归档冷链/药品管理偏差 DEV-2024-018、DEV-2024-021 后续处置</td><td>已报告，待归档</td><td>详见澄明医院冷链监测旧节点。</td></tr>' +
        '<tr><td>5</td><td>核对 LT-01 长期随访名单（S061）与本院就诊记录</td><td>待核对</td><td>S061 在受试者表登记为筛选失败，但随访表显示已完成 24 个月；6 个月电话备注称家属告知患者已死亡。</td></tr>' +
        '<tr><td>6</td><td>退还门禁卡、储物柜钥匙及公司设备</td><td>已完成</td><td>IT 罗文确认；办公区门禁记录已更新。</td></tr>' +
        '</table>' +
        '<p>以上第 1—4 项请新任驻点 CRC 到岗后优先核对，并将结果反馈临床运营部。</p>'; }
    },
    {
      id: 'lt01-list',
      file: 'LT-01_长期随访名单_核对摘要_20260819.txt',
      title: 'LT-01 长期随访名单（核对摘要）',
      meta: '导出：2026-08-19 18:19｜数据源：A-07 / lt_followup｜关联受试者：S061 → S039',
      html: function () { return '' +
        '<p>LT-01 长期随访表（A-07 只读镜像）中，受试者 <b>S061</b> 共 4 条记录，均标记“已完成”。S061 在受试者表 subjects 中登记为“筛选失败”，无知情同意书、无随机记录、无给药记录。</p>' +
        '<table>' +
        '<tr><th>随访编号</th><th>时点</th><th>计划日期</th><th>实际日期</th><th>状态</th><th>数据来源</th><th>电话备注</th><th>录入人</th></tr>' +
        '<tr><td>LT-01-S061-06M</td><td>6 个月</td><td>2025-02-18</td><td>2025-03-20</td><td>已完成</td><td>门诊检验导入（S054）</td><td><b>2025-03-20 电话：家属称患者已死亡，别再打了。</b></td><td>shen.che</td></tr>' +
        '<tr><td>LT-01-S061-12M</td><td>12 个月</td><td>2025-08-18</td><td>2025-08-18</td><td>已完成</td><td>门诊检验导入（S054）</td><td>—</td><td>shen.che</td></tr>' +
        '<tr><td>LT-01-S061-18M</td><td>18 个月</td><td>2026-02-18</td><td>2026-02-18</td><td>已完成</td><td>门诊检验导入（S054）</td><td>—</td><td>shen.che</td></tr>' +
        '<tr><td>LT-01-S061-24M</td><td>24 个月</td><td>2026-08-18</td><td>2026-08-18</td><td>已完成</td><td>门诊检验导入（S054）；ALT 34、AST 31、TBIL 14.8、INR 1.06</td><td>无肝损伤</td><td>shen.che</td></tr>' +
        '</table>' +
        '<p>核对线索：S061 在备用随机号池 reserve_slots 中对应 S039；在 EDC 生产库中无 S061 的受试者主页。完整导出见 <a href="https://hj.gbio.duckdns.org/A-07归档终端/lt_followup_export.html" target="_blank" rel="noopener">A-07 LT-01 长期随访导出</a>。</p>' +
        '<div class="notice">归档复核提示：若 S039 已于 2024-08-19 死亡，则 S061 在 2025—2026 年“完成 24 个月随访”的记录需与源病历、检验系统及电话记录逐条核对。</div>'; }
    },
    {
      id: 'office-info',
      file: '办公与工位信息.txt',
      title: '办公与工位信息',
      meta: '内部资料｜行政与 IT 联合归档',
      html: function () { return '' +
        '<p><b>公司办公区：</b>贵阳国家高新技术产业开发区·生物医药产业园 B3 栋 3 楼东区。前台位于 3F 东侧电梯厅；工位区、会议室及储物柜区分布于东区走廊两侧。</p>' +
        '<p><b>项目驻点：</b><a href="https://chengming.gbio.duckdns.org/" target="_blank" rel="noopener">贵阳澄明医院药物临床试验机构</a>（GCP 办公室、机构档案室）。</p>' +
        '<p><b>IT 与设备交接：</b>罗文（信息技术部）负责账号开通、门禁权限与设备回收；办公区 3F 东区走廊尽头为员工储物柜区，离职人员物品由 IT 与行政共同清点。</p>' +
        '<p><b>相关入口：</b><a href="../办公区实景/" target="_blank" rel="noopener">衡济生物办公区实景（内网）</a> · <a href="https://chengming.gbio.duckdns.org/冷链监测旧节点/" target="_blank" rel="noopener">澄明医院冷链监测旧节点（历史数据）</a></p>' +
        '<div class="notice">提示：办公区公共区域及储物柜区设有门禁与监控记录。如发现离职交接遗留物品，请及时通知 IT 或行政人员处理。</div>'; }
    }
  ];

  var VIEW_TITLES = {
    home: '入职首页',
    training: '合规与 GCP 培训',
    handover: '交接资料',
    edc: 'EDC 培训视图',
    review: '归档复核任务'
  };

  /* ================= HOME ================= */
  function renderHome() {
    var name = state.user ? state.user.name : '';
    var trainingDone = state.trainingDone;
    var docsSeen = state.docSeen.length > 0;
    var draftSaved = !!state.draftSavedAt;
    var html = '' +
      '<div class="welcome">' +
        '<div class="wk">WELCOME ABOARD · 2026</div>' +
        '<h2>欢迎加入衡济生物，' + esc(name) + '</h2>' +
        '<p>你将作为临床运营部 CRC 培训生，派驻贵阳澄明医院药物临床试验机构。请按第一周安排完成合规培训、查阅交接资料并访问 EDC 培训视图。</p>' +
        '<div class="meta"><span>岗位：CRC 培训生（实习）</span><span>部门：临床运营部</span><span>入职引导人：罗文（信息技术部）</span><span>状态：培训期</span></div>' +
      '</div>' +
      '<div class="home-grid">' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:17px">' +
            '<div class="edc-sec-title"><h3>入职任务清单</h3><span>按顺序完成</span></div>' +
            '<ul class="checklist">' +
              '<li class="done"><div class="ck">✓</div><div class="ct"><b>入职登记与录用材料确认</b><span>已完成：录用通知、身份信息与岗位确认。</span></div><span class="state-pill done">已完成</span></li>' +
              '<li class="' + (trainingDone ? 'done' : 'ready') + '"><div class="ck">' + (trainingDone ? '✓' : '2') + '</div><div class="ct"><b>合规与 GCP 培训（必修）</b><span>' + (trainingDone ? '已完成：' + fmtTime(state.trainingAt) + '。后续模块已解锁。' : '阅读课程内容并完成结业问答，完成后解锁交接资料与 EDC 培训视图。') + '</span><a class="go" href="#" data-goto="training">' + (trainingDone ? '查看培训记录' : '开始培训') + ' →</a></div><span class="state-pill ' + (trainingDone ? 'done' : 'ready') + '">' + (trainingDone ? '已完成' : '待完成') + '</span></li>' +
              '<li class="' + (trainingDone ? (docsSeen ? 'done' : 'ready') : '') + '"><div class="ck">' + (docsSeen && trainingDone ? '✓' : '3') + '</div><div class="ct"><b>查阅周小满交接资料</b><span>' + (trainingDone ? '原驻点 CRC 周小满（2024-10 离职）移交的说明、源病历摘要、修改日志与未完成事项。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="handover">进入交接资料 →</a>' : '<a class="go disabled" href="#" data-goto="handover">未解锁</a>') + '</div><span class="state-pill ' + (docsSeen && trainingDone ? 'done' : (trainingDone ? 'ready' : '')) + '">' + (docsSeen && trainingDone ? '已查阅' : (trainingDone ? '待查阅' : '未解锁')) + '</span></li>' +
              '<li class="' + (trainingDone ? 'ready' : '') + '"><div class="ck">4</div><div class="ct"><b>登录 EDC 培训生视图</b><span>' + (trainingDone ? '只读查看 HJ-017 项目 S039 的当前访视记录、数据质疑与修改日志。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="edc">打开 EDC 培训视图 →</a>' : '<a class="go disabled" href="#" data-goto="edc">未解锁</a>') + '</div><span class="state-pill ' + (trainingDone ? 'ready' : '') + '">' + (trainingDone ? (state.edcViewed ? '已查看' : '已开放') : '未解锁') + '</span></li>' +
              '<li class="' + (trainingDone ? 'ready' : '') + '"><div class="ck">5</div><div class="ct"><b>第一周归档复核任务</b><span>' + (trainingDone ? '核对 S039 源数据与 EDC 差异，复核批次 B-0318，并保存复核意见草稿。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="review">进入复核任务 →</a>' : '<a class="go disabled" href="#" data-goto="review">未解锁</a>') + '</div><span class="state-pill ' + (trainingDone ? (draftSaved ? 'done' : 'ready') : '') + '">' + (trainingDone ? (draftSaved ? '草稿已保存' : '待处理') : '未解锁') + '</span></li>' +
            '</ul>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>第一周安排</h3>' +
            '<ul class="timeline">' +
              '<li><b>第 1 天（上午）</b>　领取办公设备、门禁与系统账号；与 IT 罗文确认工位及储物柜。办公区实景可在 <a href="../办公区实景/" target="_blank" rel="noopener">内网页面</a> 查看。</li>' +
              '<li><b>第 1 天（下午）</b>　完成新员工入职登记与合规承诺。</li>' +
              '<li><b>第 2 天</b>　完成「合规与 GCP 培训」并提交结业问答。</li>' +
              '<li><b>第 3 天</b>　查阅周小满交接资料，重点关注 S039 未完成事项。</li>' +
              '<li><b>第 4 天</b>　登录 EDC 培训生视图，了解 HJ-017 项目与 S039 数据状态。</li>' +
              '<li><b>第 5 天</b>　完成归档一致性复核草稿，发送带教老师。</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:17px">' +
            '<h3>我的入职信息</h3>' +
            '<div class="info-list">' +
              '<div class="row"><span>姓名</span><b>' + esc(name) + '</b></div>' +
              '<div class="row"><span>岗位</span><b>CRC 培训生（实习）</b></div>' +
              '<div class="row"><span>部门</span><b>临床运营部</b></div>' +
              '<div class="row"><span>驻点</span><b>贵阳澄明医院药物临床试验机构</b></div>' +
              '<div class="row"><span>入职引导人</span><b>罗文（信息技术部）</b></div>' +
              '<div class="row"><span>工位</span><b>B3 栋 3F 东区</b></div>' +
              '<div class="row"><span>系统权限</span><b>培训生 · 只读</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad" style="margin-bottom:17px">' +
            '<h3>常用入口</h3>' +
            '<div class="quick-links">' +
              '<a href="../" target="_blank" rel="noopener">衡济生物官网 ↗</a>' +
              '<a href="https://chengming.gbio.duckdns.org/" target="_blank" rel="noopener">澄明医院 ↗</a>' +
              '<a href="../办公区实景/" target="_blank" rel="noopener">办公区实景 ↗</a>' +
              '<a href="https://chengming.gbio.duckdns.org/冷链监测旧节点/" target="_blank" rel="noopener">冷链监测旧节点 ↗</a>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>内部支持</h3>' +
            '<div class="info-list">' +
              '<div class="row"><span>带教老师</span><b>临床运营部 陈颖</b></div>' +
              '<div class="row"><span>IT 支持</span><b>罗文（B3 栋 3F 东区）</b></div>' +
              '<div class="row"><span>带教邮箱</span><b><a href="mailto:3421299927@qq.com">3421299927@qq.com</a></b></div>' +
              '<div class="row"><span>内部支持 QQ</span><b>3421299927</b></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    $('view-home').innerHTML = html;
  }

  /* ================= TRAINING ================= */
  function renderTraining() {
    var done = state.trainingDone;
    var html = '' +
      '<div class="view-head"><div class="kicker">MANDATORY TRAINING · 2026</div><h1>合规与 GCP 培训</h1><p>新员工必修课程：受试者保护、安全性报告、源数据与数据完整性。完成学习并提交结业问答后，系统将解锁交接资料与 EDC 培训视图。</p></div>' +
      (done
        ? '<div class="complete-banner"><div class="ic">✓</div><div><b>已完成必修培训</b><br>完成时间：' + fmtTime(state.trainingAt) + '。你已获得后续模块访问权限。</div></div>'
        : '');
    html += '' +
      '<div class="training-layout">' +
        '<div class="card card-pad">' +
          '<div class="edc-sec-title"><h3>课程内容</h3><span>必修 · 约 10 分钟</span></div>' +
          '<div class="lesson"><div class="ln">LESSON 01</div><h4>知情同意与受试者保护</h4><p>知情同意应由研究者或其授权人员向受试者充分说明研究目的、程序、预期风险与受益、替代治疗及自愿退出的权利，受试者签署姓名和日期。CRC 可协助预约、准备材料与记录过程，但不得代替研究者作出医学判断或代签研究者姓名。</p></div>' +
          '<div class="lesson"><div class="ln">LESSON 02</div><h4>安全性信号与 SAE 报告</h4><p>获知严重不良事件（SAE）后，首先应确保受试者得到及时医疗处置，并立即通知研究者、记录事件经过。按方案及中心 SOP 要求，研究者在规定时限内（本中心 SOP：获知后 24 小时内）提交初始 SAE 报告，并按要求完成随访及结局更新。临床研究终止后，安全性信息的报告、归档与核查义务并不自动消失。</p></div>' +
          '<div class="lesson"><div class="ln">LESSON 03</div><h4>源数据、ALCOA+ 与数据质疑</h4><p>源数据应可归因、清晰、同步、原始、准确、完整、一致、持久并可获取。数据更正应保留原记录、修改痕迹、修改理由、修改人及日期，不得覆盖或删除原始数据。源数据与 EDC 不一致时，应核对原始记录、提出数据质疑并由授权人员答复，不得直接修改源记录或删除系统数据。</p></div>' +
          '<div class="lesson"><div class="ln">LESSON 04</div><h4>盲法、试验用药品与冷链</h4><p>双盲试验中应保持盲态，紧急揭盲须按方案规定程序执行并完整记录原因、时间、揭盲人及处理经过。试验用药品接收、储存、发放和回收应全程记录；发现运输或储存温度偏离，应立即隔离相关药品、记录偏离情况并报告研究者与申办方，按评估结论决定是否使用。</p></div>';

    if (!done) {
      html += '' +
          '<div class="edc-sec-title" style="margin-top:20px"><h3>结业问答</h3><span>3 题 · 全部答对后完成培训</span></div>' +
          '<form id="trainingQuiz" novalidate>' +
            '<div class="quiz-q"><div class="qt">1. 受试者发生严重不良事件（SAE）后，下列哪种处理最符合 GCP 与中心 SOP 要求？</div>' +
              '<label><input type="radio" name="tq1" value="a"> A. 等待所有受试者随访结束后，统一评估并处理。</label>' +
              '<label><input type="radio" name="tq1" value="b"> B. 立即评估并救治受试者，及时记录、通知研究者，并按规定时限提交报告。</label>' +
              '<label><input type="radio" name="tq1" value="c"> C. 先把 EDC 里的访视状态改完整，再决定是否报告。</label>' +
              '<label><input type="radio" name="tq1" value="d"> D. 只需口头告知申办方，不需要书面记录。</label>' +
            '</div>' +
            '<div class="quiz-q"><div class="qt">2. 发现源病历记录与 EDC 数据不一致时，CRC 应当：</div>' +
              '<label><input type="radio" name="tq2" value="a"> A. 直接修改源病历，使其与 EDC 保持一致。</label>' +
              '<label><input type="radio" name="tq2" value="b"> B. 核对原始记录、提出数据质疑，由授权人员答复并保留修改痕迹与依据。</label>' +
              '<label><input type="radio" name="tq2" value="c"> C. 删除 EDC 中不一致的数据后重新录入。</label>' +
              '<label><input type="radio" name="tq2" value="d"> D. 忽略差异，等监查员发现后再处理。</label>' +
            '</div>' +
            '<div class="quiz-q"><div class="qt">3. 关于临床研究终止后的原始资料和安全性记录，下列说法正确的是：</div>' +
              '<label><input type="radio" name="tq3" value="a"> A. 仍应按法规与 SOP 归档保存，安全性报告与数据核查义务不因项目终止自动消失。</label>' +
              '<label><input type="radio" name="tq3" value="b"> B. 项目终止后即可立即销毁，无需保存。</label>' +
              '<label><input type="radio" name="tq3" value="c"> C. 可由原驻点人员个人保管，无需移交机构。</label>' +
              '<label><input type="radio" name="tq3" value="d"> D. 已终止项目的 SAE 记录无需再核查。</label>' +
            '</div>' +
            '<div class="quiz-feedback" id="quizFeedback"></div>' +
            '<div style="margin-top:13px"><button class="btn primary" type="submit">提交结业问答</button><span class="small muted" style="margin-left:10px">可重答，全部答对后记录完成时间</span></div>' +
          '</form>';
    } else {
      html += '' +
          '<div style="margin-top:18px;display:flex;flex-wrap:wrap;gap:9px"><a class="btn primary" href="#" data-goto="handover">进入交接资料</a><a class="btn" href="#" data-goto="edc">打开 EDC 培训视图</a><a class="btn" href="#" data-goto="review">进入归档复核任务</a></div>';
    }
    html += '' +
        '</div>' +
        '<div class="training-side">' +
          '<div class="card card-pad">' +
            '<h3>培训信息</h3>' +
            '<div class="meta-line"><span>课程编号</span><b>HJ-TRN-2026-03</b></div>' +
            '<div class="meta-line"><span>适用对象</span><b>CRC 培训生</b></div>' +
            '<div class="meta-line"><span>培训形式</span><b>线上自学</b></div>' +
            '<div class="meta-line"><span>考核方式</span><b>3 题问答</b></div>' +
            '<div class="meta-line"><span>当前状态</span><b style="color:' + (done ? 'var(--ok)' : 'var(--warn)') + '">' + (done ? '已完成' : '待完成') + '</b></div>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>学习提示</h3>' +
            '<p class="small muted" style="margin:0;line-height:1.85">本课程内容为新员工基础培训材料，不替代项目方案、中心 SOP 及岗位授权培训。如对具体项目操作有疑问，请向带教老师或机构办公室确认。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    $('view-training').innerHTML = html;
  }

  /* ================= HANDOVER ================= */
  function renderHandover() {
    var active = state.activeDoc || 'handover-note';
    if (!DOCS.some(function (d) { return d.id === active; })) active = 'handover-note';
    var doc = DOCS.find(function (d) { return d.id === active; });
    var listHtml = DOCS.map(function (d) {
      return '<button type="button" data-doc="' + d.id + '" class="' + (d.id === active ? 'active' : '') + '"><b>' + d.title + '</b><span>' + d.file + '</span></button>';
    }).join('');
    $('view-handover').innerHTML = '' +
      '<div class="view-head"><div class="kicker">HANDOVER ARCHIVE · ZHOU XIAOMAN</div><h1>交接资料</h1><p>以下资料由原驻点 CRC 周小满（2024 年 10 月离职）整理并移交项目组。请逐项查阅，重点关注未完成事项与数据差异。</p></div>' +
      '<div class="handover-layout">' +
        '<div class="card doc-list">' + listHtml + '</div>' +
        '<article class="card doc-viewer">' +
          '<div class="dv-top"><div class="dv-file">' + doc.file + '</div><h2>' + doc.title + '</h2><div class="dv-meta">' + doc.meta + '</div></div>' +
          '<div class="doc-body">' + doc.html() + '</div>' +
        '</article>' +
      '</div>';
    if (state.docSeen.indexOf(active) === -1) {
      state.docSeen.push(active);
      saveState();
      updateNav();
      updateChrome();
      renderHome();
    }
  }

  /* ================= EDC ================= */
  function renderEdc() {
    state.edcViewed = true;
    saveState();
    updateNav();
    var html = '' +
      '<div class="view-head"><div class="kicker">CLINICAL DATA · TRAINING VIEW</div><h1>EDC 培训生视图</h1><p>培训生只读视图，仅开放 HJ-017 项目 S039 演示病例。本视图用于入职培训与归档复核练习，不提供数据修改功能。</p></div>' +
      '<div class="edc-shell">' +
        '<div class="edc-head">' +
          '<div class="eh-l"><b>临床研究数据协作平台</b><span>HJ-017-CR-201 · 培训生只读</span></div>' +
          '<div class="eh-r"><span class="edc-tag">只读视图</span><span class="edc-tag warn">演示病例 S039</span><span class="edc-tag">数据截止 2025-04-02</span></div>' +
        '</div>' +
        '<div class="edc-bar">' +
          '<div class="kv"><span>项目</span><b>HJ-017 注射液Ⅱ期临床研究</b></div>' +
          '<div class="kv"><span>适应症</span><b>腹腔镜手术后中重度疼痛</b></div>' +
          '<div class="kv"><span>设计</span><b>随机、双盲、安慰剂对照、单中心</b></div>' +
          '<div class="kv"><span>随机 / 完成</span><b>60 例随机（58 完成 / 2 退出）</b></div>' +
          '<div class="kv"><span>项目状态</span><b>已终止（2024-11-20）</b></div>' +
        '</div>' +
        '<div class="edc-body">' +
          '<div class="edc-section">' +
            '<div class="edc-sec-title"><h3>受试者 S039 · 当前 EDC 记录</h3><span>权限范围：S039（其余受试者不在培训生视图开放范围）</span></div>' +
            '<table class="edc-table">' +
              '<tr><th>访视</th><th>实际日期</th><th>状态</th><th>关键数据</th><th>AE / SAE</th></tr>' +
              '<tr><td>筛选期</td><td class="num">2024-08-08</td><td class="num">完成</td><td>基线 ALT 22、AST 19、TBIL 11.4、INR 0.99</td><td>无</td></tr>' +
              '<tr><td>V2 基线/给药</td><td class="num">2024-08-15</td><td class="num">完成</td><td>手术顺利；VAS 6→3；药盒 K-2407-039</td><td>无</td></tr>' +
              '<tr class="hl"><td>V3 第3天</td><td class="num">2024-08-18</td><td class="num">完成</td><td>ALT 1862、AST 2410、TBIL 158.6、INR 2.34</td><td>肝酶升高（中度、非严重、好转、可能无关）</td></tr>' +
              '<tr><td>V4 第7天</td><td class="num">2024-08-22</td><td class="num">完成</td><td>ALT 34、AST 31、TBIL 14.8、INR 1.06</td><td>无</td></tr>' +
              '<tr><td>V5 第14天</td><td class="num">2024-08-29</td><td class="num">完成</td><td>ALT 27、AST 26、TBIL 12.9、INR 1.02</td><td>无</td></tr>' +
              '<tr><td>V6 第28天</td><td class="num">2024-09-12</td><td class="num">完成</td><td>末次随访，完成研究；ALT 25、AST 23、TBIL 12.4</td><td>无</td></tr>' +
            '</table>' +
            '<p class="edc-note">当前 EDC 安全性摘要：无 SAE 记录；AE 表单记录“肝酶升高（中度、非严重、好转、可能无关）”。当前受试者状态：完成研究（末次随访 2024-09-12）。</p>' +
          '</div>' +
          '<div class="edc-section">' +
            '<div class="edc-sec-title"><h3>数据质疑（Data Queries）</h3><span>与 S039 相关 · 共 2 条</span></div>' +
            '<ul class="query-list">' +
              '<li><span class="qid">Q-039-017</span><b>源数据一致性核对</b><span class="qstatus open">待处理</span>' +
                '<div class="qbody">源病历记录受试者于 2024-08-19 死亡；系统显示 V4–V6 已随访、转归完成、无 SAE 记录，请核对原始记录并答复。</div>' +
                '<div class="qmeta">发起人：周小满（原驻点 CRC，已离职） · 2024-10-08 16:40 · 当前处理人：待分配</div></li>' +
              '<li><span class="qid">Q-039-021</span><b>V4–V6 检验值缺失</b><span class="qstatus closed">已关闭</span>' +
                '<div class="qbody">S039 V4–V6 访视 ALT、AST 等检验值缺失，请补录。</div>' +
                '<div class="qmeta">发起人：数据管理部 · 2024-10-10 · 关闭：2025-03-18 22:15，dm_admin（理由：“按申办方要求统一口径”）</div></li>' +
            '</ul>' +
          '</div>' +
          '<div class="edc-section">' +
            '<div class="edc-sec-title"><h3>数据修改记录 · 批次 B-0318（节选）</h3><span>共 14 条，涉及 4 名受试者</span></div>' +
            '<table class="edc-table">' +
              '<tr><th>修改时间</th><th>账号</th><th>对象</th><th>修改前 → 修改后</th><th>理由</th></tr>' +
              '<tr><td class="num">2025-03-18 22:14</td><td>dm_admin</td><td>S039 等 14 条</td><td>V3 检验值、AE 严重程度及转归：重度/SAE/死亡/可能有关 → 中度/非严重/好转/可能无关；V4–V6：缺失/未访视 → 完成</td><td>安全整改数据清理</td></tr>' +
              '<tr><td class="num">2025-03-18 22:15</td><td>dm_admin</td><td>S039</td><td>08-27、09-03、09-17 检验值：原缺失 → 正常范围</td><td>按申办方要求统一口径</td></tr>' +
            '</table>' +
            '<p class="edc-note">日志备注：截至 2025-03-19，质量部未收到该批次变更申请单及源文件依据。完整摘录见交接资料《EDC修改日志_B-0318_摘录.txt》。</p>' +
          '</div>' +
          '<div class="edc-actions">' +
            '<a class="btn primary" href="#" data-goto="review">进入归档复核任务</a>' +
            '<a class="btn" href="#" data-goto="handover">对照交接资料</a>' +
            '<a class="btn" href="https://chengming.gbio.duckdns.org/冷链监测旧节点/" target="_blank" rel="noopener">冷链监测旧节点 ↗</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    $('view-edc').innerHTML = html;
  }

  /* ================= REVIEW ================= */
  var REVIEW_ITEMS = [
    ['c1', '核对 S039 源病历死亡日期与 EDC V3–V6 访视、转归及 AE 记录是否一致'],
    ['c2', '核对 S039 的 SAE 记录与报告时限（中心 SOP：获知后 24 小时内）'],
    ['c3', '核对 2025-03-18 批次 B-0318 涉及的受试者数、记录数、操作账号及授权依据'],
    ['c4', '判断上述数据修改是否具有源文件依据，是否存在系统性改写风险'],
    ['c5', '核对 LT-01 长期随访名单中 S061 的随访状态、检验来源与电话备注'],
    ['c6', '整理复核意见草稿并保存，按流程发送带教老师']
  ];

  function renderReview() {
    var checks = REVIEW_ITEMS.map(function (item) {
      var id = item[0];
      return '<li><label><input type="checkbox" data-check="' + id + '"' + (state.taskChecks[id] ? ' checked' : '') + '><span>' + item[1] + '</span></label></li>';
    }).join('');
    $('view-review').innerHTML = '' +
      '<div class="view-head"><div class="kicker">WEEK 1 · ARCHIVE REVIEW</div><h1>归档复核任务</h1><p>第一周培训任务：对 HJ-017 项目 S039 的源数据与 EDC 数据进行一致性复核，核查批次 B-0318 的修改依据，并核对 LT-01 名单中 S061 的随访记录。</p></div>' +
      '<div class="review-grid">' +
        '<div class="card card-pad">' +
          '<div class="task-from"><div class="av">陈</div><div><b>临床运营部 · 陈颖（带教老师）</b><span>任务下发：2026-12-27 · 优先级：常规 · 建议完成时间：第 1 周内</span></div></div>' +
          '<p class="task-desc">请结合周小满交接资料与 EDC 培训生视图，核对受试者 S039 的源病历、EDC 访视记录、2025-03-18 数据修改批次 B-0318，以及 LT-01 长期随访名单中 S061 的记录。将你发现的差异、判断依据和后续处理建议整理为复核意见草稿。</p>' +
          '<div class="edc-sec-title"><h3>复核要点</h3><span>按个人进度勾选</span></div>' +
          '<ul class="rv-checks">' + checks + '</ul>' +
          '<div class="edc-sec-title" style="margin-top:17px"><h3>复核意见草稿</h3><span>仅保存在本机浏览器，不会自动上传</span></div>' +
          '<textarea class="rv-textarea" id="reviewDraft" placeholder="请写明：核对对象、关键差异（如日期 / 访视 / SAE）、批次修改情况、初步判断与建议后续处理。">' + esc(state.draft || '') + '</textarea>' +
          '<div class="rv-actions"><button class="btn primary" type="button" data-action="save-draft">保存草稿</button><span class="rv-saved" id="draftSavedLabel">' + (state.draftSavedAt ? '最近保存：' + fmtTime(state.draftSavedAt) : '尚未保存') + '</span></div>' +
          (state.draftSavedAt ? '<div class="submit-note" style="margin-top:12px">草稿已生成。转办提示：完整复核意见经带教老师转交后，内部听证会（案号 HJ-GCP-2026-041）材料归档于 <a href="../内部听证会会议纪要/" target="_blank" rel="noopener">内部听证会会议纪要</a>。</div>' : '') +
        '</div>' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>可供核对资料</h3>' +
            '<div class="quick-links" style="grid-template-columns:1fr">' +
              '<a href="#" data-goto="handover">交接资料（周小满）</a>' +
              '<a href="#" data-goto="edc">EDC 培训生视图</a>' +
              '<a href="https://chengming.gbio.duckdns.org/冷链监测旧节点/" target="_blank" rel="noopener">冷链监测旧节点 ↗</a>' +
              '<a href="../办公区实景/" target="_blank" rel="noopener">办公区实景 ↗</a>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>提交方式</h3>' +
            '<div class="submit-note">本任务不设系统评分或自动校验。<br>完成后请将复核意见发送至带教老师邮箱：<b>3421299927@qq.com</b>（主题：<b>S039归档复核－姓名</b>），或通过 QQ <b>3421299927</b> 联系带教老师。必要时可申请与质量部进行线上复核沟通。</div>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>提示</h3>' +
            '<p class="small muted" style="margin:0;line-height:1.85">如对资料真实性或操作权限有疑问，请先记录具体文件、字段与时间，再向带教老师确认；不要自行修改源文件或 EDC 记录。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ================= CHROME / NAV ================= */
  function updateChrome() {
    var name = state.user ? state.user.name : '';
    $('sideName').textContent = name || '—';
    $('sideAvatar').textContent = name ? name.slice(0, 1) : '—';
    $('crumbTitle').textContent = VIEW_TITLES[currentView] || '入职首页';
  }

  function updateNav() {
    var lock = !state.trainingDone;
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      var v = btn.getAttribute('data-view');
      btn.classList.toggle('active', v === currentView);
      if (['handover', 'edc', 'review'].indexOf(v) !== -1) {
        btn.classList.toggle('locked', lock);
        var bd = btn.querySelector('.badge');
        if (bd) {
          bd.className = 'badge';
          if (lock) {
            bd.textContent = '未解锁'; bd.classList.add('lock');
          } else if (v === 'handover') {
            var seen = state.docSeen.length > 0;
            bd.textContent = seen ? '已查阅' : '待查阅';
            if (seen) bd.classList.add('done');
          } else if (v === 'edc') {
            bd.textContent = state.edcViewed ? '已查看' : '已开放';
            if (state.edcViewed) bd.classList.add('done');
          } else if (v === 'review') {
            bd.textContent = state.draftSavedAt ? '草稿已保存' : '待处理';
            if (state.draftSavedAt) bd.classList.add('done');
          }
        }
      }
    });
    var tb = $('navBadgeTraining');
    if (tb) {
      tb.className = 'badge' + (state.trainingDone ? ' done' : '');
      tb.textContent = state.trainingDone ? '已完成' : '待完成';
    }
  }

  function renderView(view) {
    if (view === 'home') renderHome();
    else if (view === 'training') renderTraining();
    else if (view === 'handover') renderHandover();
    else if (view === 'edc') renderEdc();
    else if (view === 'review') renderReview();
  }

  function showView(view) {
    if (!state.user) return;
    if (['handover', 'edc', 'review'].indexOf(view) !== -1 && !state.trainingDone) {
      toast('请先完成「合规与 GCP 培训」后进入该模块');
      return;
    }
    currentView = view;
    document.querySelectorAll('.view').forEach(function (el) { el.classList.remove('active'); });
    var target = $('view-' + view);
    if (target) target.classList.add('active');
    renderView(view);
    updateNav();
    updateChrome();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderAll() {
    renderHome();
    renderTraining();
    renderHandover();
    renderEdc();
    renderReview();
    updateNav();
    updateChrome();
    document.querySelectorAll('.view').forEach(function (el) { el.classList.remove('active'); });
    var target = $('view-' + currentView);
    if (target) target.classList.add('active');
  }

  /* ================= AUTH ================= */
  function showLogin() {
    $('app').classList.add('hidden');
    $('loginScreen').classList.remove('hidden');
  }
  function enterApp() {
    $('loginScreen').classList.add('hidden');
    $('app').classList.remove('hidden');
    currentView = 'home';
    renderAll();
    window.scrollTo(0, 0);
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('loginError');
    var name = $('loginName').value.trim();
    var code = $('loginCode').value.trim().toUpperCase().replace(/\s+/g, '');
    err.classList.remove('show');
    if (name.length < 2) {
      err.textContent = '请输入完整姓名（至少 2 个字符）。';
      err.classList.add('show');
      $('loginName').focus();
      return;
    }
    if (VALID_CODES.indexOf(code) === -1) {
      err.textContent = '邀请码无效。请核对录用通知邮件中的入职指引；如仍有问题，请联系人力资源部。';
      err.classList.add('show');
      $('loginCode').focus();
      return;
    }
    state.user = { name: name, loginAt: new Date().toISOString() };
    state.activeDoc = 'handover-note';
    saveState();
    enterApp();
    toast('登录成功，欢迎加入衡济生物');
  });

  $('logoutBtn').addEventListener('click', function () {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    state = defaultState();
    currentView = 'home';
    $('loginForm').reset();
    $('loginError').classList.remove('show');
    showLogin();
    toast('已退出登录');
  });

  /* ================= GLOBAL EVENTS ================= */
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-goto]');
    if (nav) {
      e.preventDefault();
      showView(nav.getAttribute('data-goto'));
      return;
    }
    var navBtn = e.target.closest('.nav-item');
    if (navBtn) {
      e.preventDefault();
      showView(navBtn.getAttribute('data-view'));
      return;
    }
    var docBtn = e.target.closest('[data-doc]');
    if (docBtn) {
      e.preventDefault();
      state.activeDoc = docBtn.getAttribute('data-doc');
      saveState();
      renderHandover();
      return;
    }
    var act = e.target.closest('[data-action="save-draft"]');
    if (act) {
      e.preventDefault();
      var ta = $('reviewDraft');
      if (ta) state.draft = ta.value;
      state.draftSavedAt = new Date().toISOString();
      saveState();
      var lab = $('draftSavedLabel');
      if (lab) lab.textContent = '最近保存：' + fmtTime(state.draftSavedAt);
      updateNav();
      renderHome();
      toast('草稿已保存到本机浏览器（未提交至服务器）');
    }
  });

  document.addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-check]');
    if (cb) {
      state.taskChecks[cb.getAttribute('data-check')] = cb.checked;
      saveState();
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'reviewDraft') {
      state.draft = e.target.value;
      saveState();
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'trainingQuiz') {
      e.preventDefault();
      var fd = new FormData(e.target);
      var correct = { tq1: 'b', tq2: 'b', tq3: 'a' };
      var wrong = [];
      Object.keys(correct).forEach(function (k, i) {
        if (fd.get(k) !== correct[k]) wrong.push(i + 1);
      });
      var fb = $('quizFeedback');
      if (!fb) return;
      if (wrong.length) {
        fb.className = 'quiz-feedback err show';
        fb.textContent = '第 ' + wrong.join('、') + ' 题回答有误。请重新阅读对应章节后再提交。';
        return;
      }
      state.trainingDone = true;
      state.trainingAt = new Date().toISOString();
      saveState();
      currentView = 'training';
      renderAll();
      updateNav();
      updateChrome();
      toast('必修培训已完成，交接资料与 EDC 培训视图已解锁');
      var banner = document.querySelector('#view-training .complete-banner');
      if (banner) banner.scrollIntoView({ block: 'center' });
    }
  });

  /* ================= LEGAL MODAL ================= */
  function openLegal(e) {
    if (e) e.preventDefault();
    $('legalModal').classList.add('show');
  }
  function closeLegal() { $('legalModal').classList.remove('show'); }
  var lo = $('legalOpen');
  if (lo) lo.addEventListener('click', openLegal);
  var lc = $('legalClose');
  if (lc) lc.addEventListener('click', closeLegal);
  var lm = $('legalModal');
  if (lm) lm.addEventListener('click', function (e) { if (e.target === lm) closeLegal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLegal(); });

  /* ================= INIT ================= */
  try {
    var params = new URLSearchParams(window.location.search);
    var inv = params.get('invite');
    if (inv) {
      var c = inv.trim().toUpperCase().replace(/\s+/g, '');
      if (VALID_CODES.indexOf(c) !== -1) $('loginCode').value = c;
    }
  } catch (e) {}

  if (state.user && state.user.name) {
    enterApp();
  } else {
    showLogin();
  }
})();