/* 衡济生物 · 新员工入职自助平台（虚构互动作品《静默批号》道具） */
(function () {
  'use strict';

  var STORAGE_KEY = 'hj_onboard_state_v2';
  var VALID_CODES = ['HJ-CRC-2026', 'HR-2026-12', 'HJ-HR-2026'];

  function defaultState() {
    return {
      user: null,
      trainingDone: false,
      trainingAt: null,
      docSeen: [],
      activeDoc: 'welcome-guide',
      itViewed: false,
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

  /* ================= GUIDE DOCS ================= */
  var DOCS = [
    {
      id: 'welcome-guide',
      file: '新员工入职指引_2026版.txt',
      title: '新员工入职指引',
      meta: '人力资源部 · 2026 年 11 月版｜适用：临床运营部 CRC 培训生',
      html: function () { return '' +
        '<p>欢迎加入贵阳衡济生物科技有限公司。本指引用于帮助你完成第一周报到、培训及系统权限确认。</p>' +
        '<h3>一、报到与办公</h3>' +
        '<ul>' +
        '<li>办公地点：贵阳国家高新技术产业开发区·生物医药产业园 B3 栋 3F 东区。</li>' +
        '<li>工位与储物柜：3F 东区走廊两侧；新员工工位由行政与 IT 在报到当日分配。</li>' +
        '<li>门禁与办公设备：由信息技术部罗文负责开通和发放；离职人员物品由 IT 与行政共同清点。</li>' +
        '</ul>' +
        '<h3>二、培训与试用期</h3>' +
        '<ul>' +
        '<li>第一天：完成入职登记，确认岗位、带教老师与办公工位。</li>' +
        '<li>第二天：完成「合规与 GCP 培训」并提交结业问答。</li>' +
        '<li>第三天：阅读入职指引、确认 IT 资产与权限。</li>' +
        '<li>第四天：在 A-07 归档终端完成一次只读的档案整理练习。</li>' +
        '<li>第五天：将练习记录发送带教老师，进入在岗培训。</li>' +
        '</ul>' +
        '<h3>三、合规与保密</h3>' +
        '<p>受试者信息、临床研究数据及公司内部系统资料仅可在授权范围内查阅。不得复制、转发或通过非公司渠道传播内部资料；不得使用他人账号，不得修改与岗位无关的系统记录。</p>' +
        '<h3>四、常用系统</h3>' +
        '<p>公司官网、入职自助平台、OA 及临床数据归档系统。各类系统开通状态以「IT 与权限」页面显示为准。项目资料以项目组正式归档版本为准，不提供个人交接材料。</p>' +
        '<h3>五、联系方式</h3>' +
        '<ul>' +
        '<li>带教老师：临床运营部 陈颖</li>' +
        '<li>IT 支持：罗文（B3 栋 3F 东区，服务台内线 0420）</li>' +
        '<li>人力资源部：hr@235.com</li>' +
        '</ul>' +
        '<div class="stamp">贵阳衡济生物科技有限公司<br>人力资源部 · 2026 年 11 月</div>'; }
    },
    {
      id: 'project-overview',
      file: 'HJ-017项目概况_公开版.txt',
      title: 'HJ-017 项目概况（公开版）',
      meta: '临床运营部 · 新人培训资料｜更新日期：2026-11-12',
      html: function () { return '' +
        '<p>为便于新入职同事了解公司在研管线，现将 HJ-017 项目公开层面的基本情况整理如下。本页不包含受试者个人信息及未公开临床数据。</p>' +
        '<table>' +
        '<tr><th>项目</th><th>内容</th></tr>' +
        '<tr><td>原研项目</td><td>HJ-017 注射液，用于腹腔镜手术后中重度疼痛；Ⅱ期临床研究于 2024 年 11 月终止。</td></tr>' +
        '<tr><td>Ⅱ期研究概况</td><td>由贵阳澄明医院药物临床试验机构承担，计划入组 60 例，2024 年 10 月完成全部受试者末次随访。</td></tr>' +
        '<tr><td>安全性情况</td><td>公司当年公告表述为：终止系基于整体研发布局及资源配置考虑，与临床研究中的安全性信号无关。</td></tr>' +
        '<tr><td>当前状态</td><td>Ⅱ期项目已完成结题归档，数据及纸质资料按规定保存，无遗留待办事项。</td></tr>' +
        '<tr><td>后续管线</td><td>HJ-017-B 注射液为新一代处方，已完成处方筛选与工艺确认；Ⅲ期临床研究筹备中，计划 2027 年启动，拟在 5 家中心入组 300 例。</td></tr>' +
        '</table>' +
        '<div class="notice">本页为新人了解公司管线的公开口径材料，不构成对外披露文件。具体临床数据以公司正式公告和监管备案资料为准。</div>'; }
    },
    {
      id: 'crc-role',
      file: '临床运营部CRC培训生岗位说明.txt',
      title: 'CRC 培训生岗位说明',
      meta: '人力资源部 / 临床运营部｜2026-11 版',
      html: function () { return '' +
        '<p>岗位：临床研究协调员（CRC）培训生（实习）。派驻地点：贵阳澄明医院药物临床试验机构。</p>' +
        '<h3>岗位职责</h3>' +
        '<ul>' +
        '<li>在带教老师指导下协助项目文件整理、会议记录与归档资料核对。</li>' +
        '<li>学习并遵守 GCP、研究方案、中心 SOP 及公司数据管理要求。</li>' +
        '<li>培训期内仅使用培训账号及只读归档镜像，不接触生产数据库修改权限。</li>' +
        '</ul>' +
        '<h3>第一周学习目标</h3>' +
        '<ul>' +
        '<li>完成合规与 GCP 培训并掌握 SAE、源数据与数据质疑基本要求。</li>' +
        '<li>熟悉公司管线、办公区与业务系统权限。</li>' +
        '<li>了解临床研究归档目录结构与只读查询方法。</li>' +
        '</ul>' +
        '<h3>带教安排</h3>' +
        '<p>带教老师：临床运营部 陈颖。日常问题可通过带教邮箱或内线联系；IT 账号及设备问题联系信息技术部罗文。</p>' +
        '<div class="stamp">临床运营部 · 新员工培训组<br>2026 年 11 月</div>'; }
    },
    {
      id: 'office-info',
      file: '办公与工位信息.txt',
      title: '办公与工位信息',
      meta: '行政与 IT 联合归档｜更新：2026-11-06',
      html: function () { return '' +
        '<p><b>公司办公区：</b>贵阳国家高新技术产业开发区·生物医药产业园 B3 栋 3 楼东区。前台位于 3F 东侧电梯厅；工位区、会议室及储物柜区分布于东区走廊两侧。</p>' +
        '<p><b>项目驻点：</b><a href="https://chengming.gbio.duckdns.org/" target="_blank" rel="noopener">贵阳澄明医院药物临床试验机构</a>（GCP 办公室、机构档案室）。</p>' +
        '<p><b>IT 与设备交接：</b>罗文（信息技术部）负责账号开通、门禁权限与设备回收；办公区 3F 东区走廊尽头为员工储物柜区，离职人员物品由 IT 与行政共同清点。</p>' +
        '<p><b>常用入口：</b><a href="../办公区实景/" target="_blank" rel="noopener">研发中心办公区监控回放（内网）</a> · <a href="https://chengming.gbio.duckdns.org/冷链监测旧节点/" target="_blank" rel="noopener">澄明医院冷链监测旧节点（历史只读）</a></p>' +
        '<div class="notice">公共区域及储物柜区设有门禁与监控记录。如发现离职人员遗留物品，请及时通知 IT 或行政人员处理。</div>'; }
    }
  ];

  var VIEW_TITLES = {
    home: '入职首页',
    training: '合规与 GCP 培训',
    guide: '入职指引',
    it: 'IT 与权限',
    practice: '档案整理练习'
  };

  /* ================= HOME ================= */
  function renderHome() {
    var name = state.user ? state.user.name : '';
    var trainingDone = state.trainingDone;
    var guideSeen = state.docSeen.length > 0;
    var itDone = state.itViewed;
    var draftSaved = !!state.draftSavedAt;
    var html = '' +
      '<div class="welcome">' +
        '<div class="wk">WELCOME ABOARD · 2026</div>' +
        '<h2>欢迎加入衡济生物，' + esc(name) + '</h2>' +
        '<p>你将作为临床运营部 CRC 培训生，派驻贵阳澄明医院药物临床试验机构。请按第一周安排完成合规培训、阅读入职指引并确认账号与资产权限。</p>' +
        '<div class="meta"><span>岗位：CRC 培训生（实习）</span><span>部门：临床运营部</span><span>入职引导人：罗文（信息技术部）</span><span>状态：培训期</span></div>' +
      '</div>' +
      '<div class="home-grid">' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:17px">' +
            '<div class="edc-sec-title"><h3>入职任务清单</h3><span>按顺序完成</span></div>' +
            '<ul class="checklist">' +
              '<li class="done"><div class="ck">✓</div><div class="ct"><b>入职登记与录用材料确认</b><span>已完成：录用通知、身份信息与岗位确认。</span></div><span class="state-pill done">已完成</span></li>' +
              '<li class="' + (trainingDone ? 'done' : 'ready') + '"><div class="ck">' + (trainingDone ? '✓' : '2') + '</div><div class="ct"><b>合规与 GCP 培训（必修）</b><span>' + (trainingDone ? '已完成：' + fmtTime(state.trainingAt) + '。后续模块已解锁。' : '阅读课程内容并完成结业问答，完成后解锁入职指引、IT 与权限和档案整理练习。') + '</span><a class="go" href="#" data-goto="training">' + (trainingDone ? '查看培训记录' : '开始培训') + ' →</a></div><span class="state-pill ' + (trainingDone ? 'done' : 'ready') + '">' + (trainingDone ? '已完成' : '待完成') + '</span></li>' +
              '<li class="' + (trainingDone ? (guideSeen ? 'done' : 'ready') : '') + '"><div class="ck">' + (trainingDone && guideSeen ? '✓' : '3') + '</div><div class="ct"><b>阅读入职指引</b><span>' + (trainingDone ? '新员工入职指引、项目概况、岗位说明及办公工位信息。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="guide">进入入职指引 →</a>' : '<a class="go disabled" href="#" data-goto="guide">未解锁</a>') + '</div><span class="state-pill ' + (guideSeen && trainingDone ? 'done' : (trainingDone ? 'ready' : '')) + '">' + (guideSeen && trainingDone ? '已查阅' : (trainingDone ? '待查阅' : '未解锁')) + '</span></li>' +
              '<li class="' + (trainingDone ? (itDone ? 'done' : 'ready') : '') + '"><div class="ck">' + (trainingDone && itDone ? '✓' : '4') + '</div><div class="ct"><b>确认 IT 资产与权限</b><span>' + (trainingDone ? '核对工号、办公设备及已开通的业务系统权限。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="it">进入 IT 与权限 →</a>' : '<a class="go disabled" href="#" data-goto="it">未解锁</a>') + '</div><span class="state-pill ' + (trainingDone ? (itDone ? 'done' : 'ready') : '') + '">' + (trainingDone ? (itDone ? '已确认' : '待确认') : '未解锁') + '</span></li>' +
              '<li class="' + (trainingDone ? (draftSaved ? 'done' : 'ready') : '') + '"><div class="ck">' + (trainingDone && draftSaved ? '✓' : '5') + '</div><div class="ct"><b>档案整理练习</b><span>' + (trainingDone ? '在 A-07 归档终端只读镜像完成一次查询练习，并保存练习记录草稿。' : '完成合规培训后解锁。') + '</span>' + (trainingDone ? '<a class="go" href="#" data-goto="practice">进入档案整理练习 →</a>' : '<a class="go disabled" href="#" data-goto="practice">未解锁</a>') + '</div><span class="state-pill ' + (trainingDone ? (draftSaved ? 'done' : 'ready') : '') + '">' + (trainingDone ? (draftSaved ? '草稿已保存' : '待处理') : '未解锁') + '</span></li>' +
            '</ul>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>第一周安排</h3>' +
            '<ul class="timeline">' +
              '<li><b>第 1 天（上午）</b>　领取办公设备、门禁与系统账号；与 IT 罗文确认工位及储物柜。办公区实景可在 <a href="../办公区实景/" target="_blank" rel="noopener">内网页面</a> 查看。</li>' +
              '<li><b>第 1 天（下午）</b>　完成新员工入职登记与合规承诺。</li>' +
              '<li><b>第 2 天</b>　完成「合规与 GCP 培训」并提交结业问答。</li>' +
              '<li><b>第 3 天</b>　阅读入职指引，了解 HJ-017 项目公开概况与归档制度。</li>' +
              '<li><b>第 4 天</b>　核对「IT 与权限」，熟悉临床数据只读归档系统。</li>' +
              '<li><b>第 5 天</b>　完成档案整理练习并保存草稿，发送带教老师。</li>' +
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
              '<div class="row"><span>IT 服务台</span><b>内线 0420</b></div>' +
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
      '<div class="view-head"><div class="kicker">MANDATORY TRAINING · 2026</div><h1>合规与 GCP 培训</h1><p>新员工必修课程：受试者保护、安全性报告、源数据与数据完整性。完成学习并提交结业问答后，系统将解锁入职指引、IT 与权限以及档案整理练习。</p></div>' +
      (done
        ? '<div class="complete-banner"><div class="ic">✓</div><div><b>已完成必修培训</b><br>完成时间：' + fmtTime(state.trainingAt) + '。后续模块已开放访问权限。</div></div>'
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
          '<div style="margin-top:18px;display:flex;flex-wrap:wrap;gap:9px"><a class="btn primary" href="#" data-goto="guide">进入入职指引</a><a class="btn" href="#" data-goto="it">查看 IT 与权限</a><a class="btn" href="#" data-goto="practice">进入档案整理练习</a></div>';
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

  /* ================= GUIDE ================= */
  function renderGuide(markSeen) {
    var active = state.activeDoc || 'welcome-guide';
    if (!DOCS.some(function (d) { return d.id === active; })) active = 'welcome-guide';
    var doc = DOCS.find(function (d) { return d.id === active; });
    var listHtml = DOCS.map(function (d) {
      return '<button type="button" data-doc="' + d.id + '" class="' + (d.id === active ? 'active' : '') + '"><b>' + d.title + '</b><span>' + d.file + '</span></button>';
    }).join('');
    $('view-guide').innerHTML = '' +
      '<div class="view-head"><div class="kicker">NEW HIRE GUIDE · 2026</div><h1>入职指引</h1><p>新员工入职制度、公司管线公开概况、岗位说明及办公工位信息。内部资料请勿外传。</p></div>' +
      '<div class="handover-layout">' +
        '<div class="card doc-list">' + listHtml + '</div>' +
        '<article class="card doc-viewer">' +
          '<div class="dv-top"><div class="dv-file">' + doc.file + '</div><h2>' + doc.title + '</h2><div class="dv-meta">' + doc.meta + '</div></div>' +
          '<div class="doc-body">' + doc.html() + '</div>' +
        '</article>' +
      '</div>';
    if (markSeen && state.docSeen.indexOf(active) === -1) {
      state.docSeen.push(active);
      saveState();
      updateNav();
      updateChrome();
      renderHome();
    }
  }

  /* ================= IT & PERMISSIONS ================= */
  function renderIt(markSeen) {
    var name = state.user ? state.user.name : '';
    var html = '' +
      '<div class="view-head"><div class="kicker">IT ASSETS & ACCESS</div><h1>IT 与权限</h1><p>核对你的工号、办公设备及已开通的业务系统。如有权限异常，请通过 IT 服务台内线 0420 联系罗文。</p></div>' +
      '<div class="review-grid">' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:16px">' +
            '<div class="edc-sec-title"><h3>我的账号与办公设备</h3><span>工号 HJ2026-1107</span></div>' +
            '<div class="info-list">' +
              '<div class="row"><span>姓名</span><b>' + esc(name) + '</b></div>' +
              '<div class="row"><span>部门 / 岗位</span><b>临床运营部 · CRC 培训生</b></div>' +
              '<div class="row"><span>办公终端</span><b>HJ-PC-3F-41（B3 栋 3F 东区）</b></div>' +
              '<div class="row"><span>门禁权限</span><b>3F 东区 · 正常</b></div>' +
              '<div class="row"><span>IT 服务台</span><b>内线 0420 · 罗文</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad" style="margin-bottom:16px">' +
            '<div class="edc-sec-title"><h3>系统访问权限</h3><span>最近同步：2026-11-18 09:12</span></div>' +
            '<table class="edc-table">' +
              '<tr><th>系统</th><th>权限</th><th>状态</th><th>入口</th></tr>' +
              '<tr><td>新员工入职自助平台</td><td>培训生</td><td>已启用</td><td class="muted">当前页面</td></tr>' +
              '<tr><td>OA / 企业邮箱</td><td>标准账号</td><td>已启用</td><td class="muted">内网登录</td></tr>' +
              '<tr class="hl"><td>A-07 归档终端（临床数据只读镜像）</td><td>临床运营部只读</td><td>已开通</td><td><a href="../A-07归档终端/" target="_blank" rel="noopener">打开系统 ↗</a></td></tr>' +
              '<tr><td>HJ-017 历史协作空间（旧版 EDC 镜像）</td><td>只读（模板继承）</td><td>保全中</td><td class="muted">见下方模板明细</td></tr>' +
            '</table>' +
            '<p class="edc-note">说明：培训生账号仅开通只读权限，不授予生产数据库修改、受试者管理或质量档案编辑权限。实习生账号于离职/实习结束后统一停用。</p>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<details class="legacy-details" id="legacyDetails">' +
              '<summary>权限模板与历史账号明细（IT 服务台同步记录）</summary>' +
              '<div class="legacy-body">' +
                '<p><b>账号创建工单：</b>IT-2026-1118-07。账号开通时套用了临床运营部 CRC 权限模板 <code>CN-CRC-TEMPLATE-2024</code>。</p>' +
                '<p><b>模板来源：</b>原驻点 CRC <code>zhou.xiaoman</code>（周小满，2024-10-31 离职）。模板包含 A-07 归档终端只读、HJ-017 历史协作空间（旧版 EDC 镜像）只读等历史权限。</p>' +
                '<p><b>清理状态：</b>因药监部门对 HJ-017 Ⅱ期项目开展数据溯源核查，原项目账号及操作记录须保持原状，不得停用、改密或删除；遗留账号清理工单 <b>IT-2025-0328</b> 处于<b>挂起</b>状态，旧版协作平台账号尚未停用，新员工模板照原样复用。</p>' +
                '<p><b>历史协作平台入口：</b><a href="../EDC/" target="_blank" rel="noopener">hj-edc-legacy-02 · HJ-017 历史协作空间 ↗</a></p>' +
                '<p class="small muted">历史平台使用“姓.名”格式用户名；2024 年账号初始口令规则为姓名拼音首字母（3 位、首字母大写）+ @2024，离职账号未强制改密。旧版登录页为早期账号口令校验，未接入统一单点登录。历史账号的私人空间未纳入项目归档与本次核查导出范围，随账号原样保留。</p>' +
              '</div>' +
            '</details>' +
            '<p class="small muted" style="margin:11px 0 0;line-height:1.8">如发现权限异常，请记录系统名称与工单号后联系 IT 服务台，不要修改或导出无权限的数据。</p>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>IT 服务台工单</h3>' +
            '<div class="info-list">' +
              '<div class="row"><span>IT-2026-1118-07</span><b>新员工账号开通 · 已完成</b></div>' +
              '<div class="row"><span>IT-2025-0328</span><b>遗留账号清理 · 挂起</b></div>' +
              '<div class="row"><span>IT-2025-0412</span><b>历史项目共享目录只读挂载 · 已完成</b></div>' +
            '</div>' +
            '<p class="small muted" style="margin:10px 0 0;line-height:1.8">工单详情由信息技术部在服务台维护；新人账号如需调整权限，请提交新的 IT 工单。</p>' +
          '</div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>常用系统入口</h3>' +
            '<div class="quick-links" style="grid-template-columns:1fr">' +
              '<a href="../A-07归档终端/" target="_blank" rel="noopener">A-07 归档终端（只读镜像） ↗</a>' +
              '<a href="../办公区实景/" target="_blank" rel="noopener">研发中心办公区监控回放 ↗</a>' +
              '<a href="../" target="_blank" rel="noopener">衡济生物官网 ↗</a>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>信息安全提醒</h3>' +
            '<p class="small muted" style="margin:0;line-height:1.85">不得共享账号口令，不得使用他人账号登录系统。发现遗留账号、共享目录或权限模板异常时，应保留页面记录并通知 IT 服务台或合规部门。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    $('view-it').innerHTML = html;
    if (markSeen && !state.itViewed) {
      state.itViewed = true;
      saveState();
      updateNav();
      renderHome();
    }
  }

  /* ================= ARCHIVE PRACTICE ================= */
  var PRACTICE_ITEMS = [
    ['c1', '打开 A-07 归档终端（只读镜像），确认连接状态与目录表数量'],
    ['c2', '浏览数据字典与常用查询，了解各表字段与业务主键'],
    ['c3', '自行运行一条只读 SELECT 查询并查看结果'],
    ['c4', '阅读归档说明，了解 A-07 镜像与原协作平台的关系'],
    ['c5', '整理练习记录草稿并保存']
  ];

  function renderPractice() {
    var checks = PRACTICE_ITEMS.map(function (item) {
      var id = item[0];
      return '<li><label><input type="checkbox" data-check="' + id + '"' + (state.taskChecks[id] ? ' checked' : '') + '><span>' + item[1] + '</span></label></li>';
    }).join('');
    $('view-practice').innerHTML = '' +
      '<div class="view-head"><div class="kicker">WEEK 1 · ARCHIVE PRACTICE</div><h1>档案整理练习</h1><p>第一周学习任务：熟悉临床研究数据归档系统的只读查询方式，了解临床研究从源系统到归档镜像的目录结构。</p></div>' +
      '<div class="review-grid">' +
        '<div class="card card-pad">' +
          '<div class="task-from"><div class="av">陈</div><div><b>临床运营部 · 陈颖（带教老师）</b><span>任务下发：2026-11-18 · 优先级：常规 · 建议完成时间：第 1 周内</span></div></div>' +
          '<p class="task-desc">欢迎加入项目组。为便于你熟悉临床研究数据归档流程，请登录 A-07 归档终端（只读镜像），浏览数据字典和常用查询说明，独立完成一条只读查询，并把练习过程与目录说明整理为记录草稿。练习不涉及任何数据修改，也不要求核对具体项目结论。</p>' +
          '<div class="edc-sec-title"><h3>练习步骤</h3><span>按个人进度勾选</span></div>' +
          '<ul class="rv-checks">' + checks + '</ul>' +
          '<div class="edc-sec-title" style="margin-top:17px"><h3>练习记录草稿</h3><span>仅保存在本机浏览器，不会自动上传</span></div>' +
          '<textarea class="rv-textarea" id="reviewDraft" placeholder="可记录：访问了哪个系统、查看了哪些表或说明、查询结果行数、你的理解或疑问。不要填写真实个人账号或密码。">' + esc(state.draft || '') + '</textarea>' +
          '<div class="rv-actions"><button class="btn primary" type="button" data-action="save-draft">保存草稿</button><span class="rv-saved" id="draftSavedLabel">' + (state.draftSavedAt ? '最近保存：' + fmtTime(state.draftSavedAt) : '尚未保存') + '</span></div>' +
          '<div class="submit-note" style="margin-top:12px">本练习不设系统评分或自动校验。完成后请将练习记录发送带教老师邮箱：<b>3421299927@qq.com</b>（主题：<b>档案整理练习－姓名</b>），或以 QQ <b>3421299927</b> 联系带教老师。</div>' +
        '</div>' +
        '<div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>练习入口</h3>' +
            '<div class="quick-links" style="grid-template-columns:1fr">' +
              '<a href="../A-07归档终端/" target="_blank" rel="noopener">A-07 归档终端（只读镜像） ↗</a>' +
              '<a href="../办公区实景/" target="_blank" rel="noopener">研发中心办公区监控回放 ↗</a>' +
              '<a href="https://chengming.gbio.duckdns.org/" target="_blank" rel="noopener">澄明医院药物临床试验机构 ↗</a>' +
            '</div>' +
          '</div>' +
          '<div class="card card-pad" style="margin-bottom:14px">' +
            '<h3>练习要求</h3>' +
            '<div class="submit-note">只读终端仅用于查询与学习。<br>不要修改、删除或导出任何业务记录；如发现历史数据存在疑问，按岗位流程记录具体表名、字段、时间和记录编号，并向带教老师报告。</div>' +
          '</div>' +
          '<div class="card card-pad">' +
            '<h3>提示</h3>' +
            '<p class="small muted" style="margin:0;line-height:1.85">档案系统的左侧目录方便日常浏览，完整数据范围以系统实际返回结果为准。遇到无法打开的旧节点或历史系统，按页面说明核对账号与权限，不必反复尝试。</p>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ================= NAV / CHROME ================= */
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
      if (['guide', 'it', 'practice'].indexOf(v) !== -1) {
        btn.classList.toggle('locked', lock);
        var bd = btn.querySelector('.badge');
        if (bd) {
          bd.className = 'badge';
          if (lock) {
            bd.textContent = '未解锁'; bd.classList.add('lock');
          } else if (v === 'guide') {
            var seen = state.docSeen.length > 0;
            bd.textContent = seen ? '已查阅' : '待查阅';
            if (seen) bd.classList.add('done');
          } else if (v === 'it') {
            bd.textContent = state.itViewed ? '已确认' : '待确认';
            if (state.itViewed) bd.classList.add('done');
          } else if (v === 'practice') {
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
    else if (view === 'guide') renderGuide(false);
    else if (view === 'it') renderIt(false);
    else if (view === 'practice') renderPractice();
  }

  function showView(view) {
    if (!state.user) return;
    if (['guide', 'it', 'practice'].indexOf(view) !== -1 && !state.trainingDone) {
      toast('请先完成「合规与 GCP 培训」后进入该模块');
      return;
    }
    currentView = view;
    document.querySelectorAll('.view').forEach(function (el) { el.classList.remove('active'); });
    var target = $('view-' + view);
    if (target) target.classList.add('active');
    renderView(view);
    if (view === 'guide') {
      var active = state.activeDoc || 'welcome-guide';
      if (state.docSeen.indexOf(active) === -1) {
        state.docSeen.push(active);
        saveState();
        renderHome();
      }
    } else if (view === 'it' && !state.itViewed) {
      state.itViewed = true;
      saveState();
      renderHome();
    }
    updateNav();
    updateChrome();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderAll() {
    renderHome();
    renderTraining();
    renderGuide(false);
    renderIt(false);
    renderPractice();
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
    state.activeDoc = 'welcome-guide';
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
      renderGuide(true);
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
      toast('必修培训已完成，入职指引、IT 与权限和档案整理练习已解锁');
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
