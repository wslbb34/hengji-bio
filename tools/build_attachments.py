#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate public recruitment attachments (exam PDF + answer sheet DOCX) into the built site."""
import sys
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER, TA_LEFT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont

from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL, WD_ROW_HEIGHT_RULE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))
FONT = 'STSong-Light'
INK = colors.HexColor('#151515')
MUTED = colors.HexColor('#4f5a62')
NAVY = colors.HexColor('#173b57')
LINE = colors.HexColor('#858f95')
HEAD_BG = colors.HexColor('#e8ecef')
LOGO_BG = colors.HexColor('#f5f7f8')


def pdf_styles():
    return {
        'org': ParagraphStyle('org', fontName=FONT, fontSize=9, leading=13, textColor=NAVY, spaceAfter=2),
        'title': ParagraphStyle('title', fontName=FONT, fontSize=18, leading=25, alignment=TA_CENTER, textColor=INK, spaceAfter=2),
        'sub': ParagraphStyle('sub', fontName=FONT, fontSize=9.8, leading=14, alignment=TA_CENTER, textColor=MUTED, spaceAfter=8),
        'h2': ParagraphStyle('h2', fontName=FONT, fontSize=12.2, leading=17, textColor=INK, spaceBefore=10, spaceAfter=4, borderPadding=(0, 0, 2, 0)),
        'h3': ParagraphStyle('h3', fontName=FONT, fontSize=10.8, leading=15, textColor=INK, spaceBefore=7, spaceAfter=2),
        'body': ParagraphStyle('body', fontName=FONT, fontSize=10.1, leading=15.5, alignment=TA_JUSTIFY, textColor=INK, spaceAfter=3.5),
        'body0': ParagraphStyle('body0', fontName=FONT, fontSize=10.1, leading=15.5, alignment=TA_LEFT, textColor=INK, spaceAfter=3.5),
        'q': ParagraphStyle('q', fontName=FONT, fontSize=10.1, leading=15.4, alignment=TA_JUSTIFY, textColor=INK, spaceAfter=2.5),
        'opt': ParagraphStyle('opt', fontName=FONT, fontSize=9.7, leading=14.2, alignment=TA_LEFT, textColor=INK, leftIndent=12, spaceAfter=1),
        'small': ParagraphStyle('small', fontName=FONT, fontSize=8.5, leading=12.4, alignment=TA_JUSTIFY, textColor=colors.HexColor('#333333'), spaceAfter=3),
        'tbl': ParagraphStyle('tbl', fontName=FONT, fontSize=8.5, leading=12.1, alignment=TA_LEFT, textColor=INK),
        'tblc': ParagraphStyle('tblc', fontName=FONT, fontSize=8.5, leading=12.1, alignment=TA_CENTER, textColor=INK),
        'th': ParagraphStyle('th', fontName=FONT, fontSize=8.6, leading=12.1, alignment=TA_CENTER, textColor=INK),
        'end': ParagraphStyle('end', fontName=FONT, fontSize=11, leading=16, alignment=TA_CENTER, textColor=INK, spaceBefore=10, spaceAfter=2),
    }


def P(text, style):
    return Paragraph(text, style)


def mk_table(data, widths, styles, header=True, valign='MIDDLE', extra=None):
    rows = []
    for ri, row in enumerate(data):
        out = []
        for ci, cell in enumerate(row):
            if isinstance(cell, tuple) and len(cell) == 2 and cell[1] in ('c', 'l'):
                st = styles['tblc'] if cell[1] == 'c' else styles['tbl']
                out.append(P(cell[0], st))
            else:
                out.append(P(str(cell), styles['th'] if (header and ri == 0) else styles['tblc' if ci == 0 else 'tbl']))
        rows.append(out)
    t = Table(rows, colWidths=widths, repeatRows=1 if header else 0)
    cmds = [
        ('GRID', (0, 0), (-1, -1), 0.45, LINE),
        ('VALIGN', (0, 0), (-1, -1), valign),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 3.2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.2),
    ]
    if header:
        cmds.append(('BACKGROUND', (0, 0), (-1, 0), HEAD_BG))
    if extra:
        cmds.extend(extra)
    t.setStyle(TableStyle(cmds))
    return t


def on_page(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFont(FONT, 8)
    canvas.setFillColor(colors.HexColor('#5b6770'))
    canvas.drawString(18 * mm, h - 12.5 * mm, '贵阳衡济生物科技有限公司 · CRC 培训生招聘专项笔试')
    canvas.drawRightString(w - 18 * mm, h - 12.5 * mm, '招募编号 HR-2026-12')
    canvas.setStrokeColor(colors.HexColor('#b8c2c9'))
    canvas.setLineWidth(0.45)
    canvas.line(18 * mm, h - 14.5 * mm, w - 18 * mm, h - 14.5 * mm)
    canvas.drawCentredString(w / 2, 10.5 * mm, f'第 {doc.page} 页')
    canvas.restoreState()


def build_exam_pdf(out_path: Path):
    styles = pdf_styles()
    doc = SimpleDocTemplate(
        str(out_path), pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=18 * mm, bottomMargin=17 * mm,
        title='衡济生物 CRC 培训生招聘专项笔试', author='贵阳衡济生物科技有限公司 人力资源部',
    )
    W = doc.width
    story = []
    story.append(P('贵阳衡济生物科技有限公司 · 人力资源部', styles['org']))
    story.append(P('临床研究协调员（CRC）培训生招聘专项笔试', styles['title']))
    story.append(P('招募编号：HR-2026-12　｜　试题卷（学生用卷）', styles['sub']))

    meta = [
        [('满分\n100 分', 'c'), ('考试时长\n120 分钟', 'c'), ('考试形式\n开卷 · 独立完成', 'c'), ('应聘岗位\nCRC 培训生（派驻澄明医院）', 'c'), ('招募编号\nHR-2026-12', 'c')]
    ]
    mt = Table([[P(x[0].replace('\n', '<br/>'), styles['tblc']) for x in meta[0]]], colWidths=[W / 5] * 5)
    mt.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.45, LINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('BACKGROUND', (0, 0), (-1, -1), colors.white),
    ]))
    story.append(mt)
    story.append(Spacer(1, 7))

    notice = ('<b>注意事项</b><br/>'
              '1. 本卷共四个部分，满分 100 分，建议用时 120 分钟。请在配套《答题卷》上作答，试题卷上作答无效。<br/>'
              '2. 可查阅教材、法规原文及公开资料，但须独立完成，不得通过即时通讯、论坛等方式与他人交流或代答。<br/>'
              '3. 本卷案例、受试者信息及数据均为模拟培训资料，仅用于本次招聘评估。作答时请写清计算过程、判断依据与处置顺序。<br/>'
              '4. 完成后请将答题卷另存为 PDF，命名为「CRC培训生应聘－姓名－答题卷」，发送至 <b>3421299927@qq.com</b>。')
    nt = Table([[P(notice, styles['small'])]], colWidths=[W])
    nt.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.65, colors.HexColor('#8d999f')),
        ('BACKGROUND', (0, 0), (-1, -1), LOGO_BG),
        ('LEFTPADDING', (0, 0), (-1, -1), 8), ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(nt)
    story.append(Spacer(1, 5))

    story.append(P('第一部分　单项选择题（共 10 题，每题 2 分，共 20 分）', styles['h2']))
    story.append(P('每题只有一个最符合题意的选项，请将选项字母填入答题卷对应表格。', styles['small']))

    mcqs = [
        ('1. 关于腹腔镜手术后中重度疼痛的围手术期管理，下列哪项最符合多模式镇痛原则？',
         ['A. 所有患者术后常规单用高剂量阿片类药物，直至疼痛完全消失',
          'B. 联合不同作用机制的镇痛措施，在有效镇痛的同时尽量减少阿片类药物用量及相关不良反应',
          'C. 仅在患者无法忍受疼痛时才进行首次疼痛评估',
          'D. 为减少呼吸抑制，术后一律不使用阿片类药物']),
        ('2. HJ-017 注射液Ⅱ期研究采用随机、双盲、安慰剂对照设计。该设计最主要的作用是：',
         ['A. 提高受试者入组速度', 'B. 减少选择偏倚和测量偏倚，提高组间可比性',
          'C. 替代样本量估算', 'D. 避免所有不良反应的发生']),
        ('3. 某受试者术后第 3 天 ALT 320 U/L（ULN 40 U/L）、ALP 100 U/L（ULN 120 U/L）。按 R 值分型，该受试者最可能属于：',
         ['A. 肝细胞损伤型', 'B. 胆汁淤积型', 'C. 混合型', 'D. 无法判断']),
        ('4. 下列情形中，最明确符合严重不良事件（SAE）判定标准的是：',
         ['A. 受试者因术后疼痛加重自行加用止痛药，次日缓解', 'B. 受试者因疑似与研究药物相关的不良事件住院治疗',
          'C. 门诊复查发现 ALT 轻度升高，无需治疗', 'D. 受试者因交通不便漏访一次']),
        ('5. 临床试验源数据“可归因（Attributable）”要求的是：',
         ['A. 数据由有资质并经授权的人员记录，可追溯到记录者、记录时间与来源', 'B. 数据一旦记录便不得以任何方式更正',
          'C. 所有源数据只能由 CRC 一人记录', 'D. 数据录入 EDC 后不得再提出数据质疑']),
        ('6. 双盲试验中，受试者发生需要紧急处理的不良事件。下列处理最恰当的是：',
         ['A. 立即对全部在组受试者揭盲，以便统一处理',
          'B. 按方案规定的紧急揭盲程序处理，记录原因、时间、揭盲人及处理经过，并尽量避免影响其他受试者的盲态',
          'C. 由 CRC 自行判断是否揭盲，事后无需记录', 'D. 先修改 EDC 中的分组数据，再向申办方报告']),
        ('7. 接收试验用药品时发现运输温度记录超出规定范围，CRC 首先应当：',
         ['A. 立即丢弃药品，并通知仓库补发',
          'B. 立即隔离该批药品，记录温度偏离情况并向研究者和申办方报告，按方案及 SOP 评估后再决定是否使用',
          'C. 先用于下一位受试者，待监查时再补记录', 'D. 仅在下次监查访视时口头告知监查员']),
        ('8. 下列哪项属于源数据核查（SDV）？',
         ['A. 将 EDC 数据与原始病历、检验报告、护理记录等核对，确认两者一致', 'B. 使用统计软件比较两组主要终点',
          'C. 要求研究者修改统计分析计划', 'D. 由 CRC 代替研究者签署知情同意书']),
        ('9. 关于知情同意过程，下列做法正确的是：',
         ['A. 受试者签署知情同意书前，无需说明研究目的和潜在风险', 'B. CRC 可代替研究者完成全部知情同意过程，并代签研究者姓名',
          'C. 受试者签署前应充分了解研究目的、程序、风险与受益、替代治疗及自愿退出的权利，并签署姓名和日期',
          'D. 只要受试者口头同意，即可免除书面知情同意']),
        ('10. 收到 EDC 系统发出的数据质疑（Query）后，下列处理最恰当的是：',
         ['A. CRC 可直接根据质疑提示修改源数据，以便尽快关闭质疑',
          'B. CRC 核对源记录并与研究者确认后，由授权人员在规定时限内答复质疑，并保留修改痕迹与依据',
          'C. 删除有问题的原始记录后重新录入', 'D. 将质疑转给受试者本人，由其在系统中回复']),
    ]
    for stem, opts in mcqs:
        block = [P(stem, styles['q'])]
        for op in opts:
            block.append(P(op, styles['opt']))
        block.append(Spacer(1, 3))
        story.append(KeepTogether(block))

    story.append(P('第二部分　简答题（共 3 题，每题 8 分，共 24 分）', styles['h2']))
    for i, stem in enumerate([
        '1.（8 分） 简述研究者获知严重不良事件（SAE）后的基本处置与报告流程，并列出 CRC 在该过程中可以协助的环节（不少于 5 个要点）。',
        '2.（8 分） 在类似 HJ-017 Ⅱ期研究的双盲、安慰剂对照试验中，CRC 在试验用药品管理方面应承担哪些主要工作？请写出不少于 5 个要点。',
        '3.（8 分） 以 ALCOA+ 数据完整性原则为框架，说明 CRC 在源数据记录、更正和归档中应做到哪些要求（至少解释 5 个要素）。',
    ], 1):
        story.append(P(stem, styles['body0']))
        story.append(Spacer(1, 2))

    story.append(PageBreak())
    story.append(P('第三部分　案例分析与计算（共 26 分）', styles['h2']))
    story.append(P('以下资料摘自某腹腔镜手术后镇痛Ⅱ期研究（随机、双盲、安慰剂对照、单中心）的归档材料。请阅读表 1 至表 3，并回答问题。检验参考上限（ULN）：ALT 40 U/L，AST 40 U/L，ALP 120 U/L，TBil 21 μmol/L。该中心 SOP 要求：研究者获知 SAE 后 24 小时内提交初始 SAE 报告。', styles['body']))

    story.append(P('表 1　受试者 S039 研究病历关键记录（节选）', styles['h3']))
    t1 = [
        ['时间 / 项目', '研究病历记录'],
        ['受试者信息', 'S039，男，58 岁，BMI 23.4 kg/m²；诊断：直肠癌；拟行腹腔镜直肠癌根治术。'],
        ['2024-08-12', '筛选期。基线 ALT 24 U/L、AST 22 U/L、ALP 88 U/L、TBil 14 μmol/L、INR 1.0。'],
        ['2024-08-20', '08:40 随机（随机号 R039）；09:00 腹腔镜直肠癌根治术开始；09:10 首次给予试验用药品或安慰剂。给药前 VAS 6 分，给药后 2 小时 VAS 3 分。'],
        ['2024-08-21', 'ALT 48 U/L、AST 41 U/L、ALP 96 U/L、TBil 18 μmol/L、INR 1.0。轻度恶心，未予特殊处理。'],
        ['2024-08-22', 'ALT 132 U/L、AST 168 U/L、ALP 108 U/L、TBil 42 μmol/L、INR 1.1。受试者诉乏力、食欲下降。'],
        ['2024-08-23', 'ALT 310 U/L、AST 286 U/L、ALP 110 U/L、TBil 78 μmol/L、INR 1.6。皮肤、巩膜轻度黄染；受试者仍在院，未办理出院。'],
        ['2024-08-24', '14:20 突发意识障碍、血压下降；15:10 抢救无效，宣布死亡。死亡讨论：急性肝衰竭、多器官功能障碍可能，是否与试验用药品相关待研究者判断。'],
        ['SAE 报告', '研究者于 2024-08-24 15:10 获知死亡。2024-08-26 10:00 提交 SAE 初始报告：事件“急性肝衰竭”，严重程度“死亡”，与试验用药品相关性“可能有关”，结局“死亡”。家属拒绝尸检。'],
    ]
    story.append(mk_table(t1, [W * 0.18, W * 0.82], styles))
    story.append(Spacer(1, 4))

    story.append(P('表 2　EDC 受试者 S039 当前访视记录（导出时间：2026-11-30）', styles['h3']))
    t2 = [
        ['访视', '实际日期', '状态', '关键数据', 'AE / SAE'],
        ['筛选期', '2024-08-12', '完成', '基线检查正常', '无'],
        ['给药日', '2024-08-20', '完成', '手术顺利；VAS 6→3', '无'],
        ['V1', '2024-08-21', '完成', 'ALT 48、AST 41、TBil 18', '轻度恶心，已缓解'],
        ['V2', '2024-08-23', '完成', '出院，生命体征平稳', '无'],
        ['V3', '2024-08-27', '完成', 'ALT 32、AST 28、ALP 88、TBil 16', '无'],
        ['V4', '2024-09-03', '完成', 'ALT 30、AST 26、ALP 85、TBil 15', '无'],
        ['V5', '2024-09-17', '完成', '末次随访，完成研究', '无'],
    ]
    story.append(mk_table(t2, [W * .11, W * .15, W * .10, W * .43, W * .21], styles))
    story.append(P('注：EDC 当前 SAE 表单显示“无 SAE 记录”；AE 表单仅记录“轻度恶心”。', styles['small']))

    story.append(P('表 3　EDC 数据修改日志（节选，批次 B-0318）', styles['h3']))
    t3 = [
        ['修改时间', '账号', '对象', '修改前 → 修改后', '修改理由'],
        ['2025-03-18 22:14', 'dm_admin', 'S039（批次共 14 条）', 'V2 出院状态：在院 → 已出院；V3–V5 访视状态：缺失 / 未访视 → 完成；SAE 关联：是 → 否；转归：死亡 → 完成研究', '安全整改数据清理'],
        ['2025-03-18 22:15', 'dm_admin', 'S039', '08-27、09-03、09-17 检验值：原缺失 → 补录为正常范围', '按申办方要求统一口径'],
    ]
    story.append(mk_table(t3, [W * .16, W * .12, W * .18, W * .37, W * .17], styles))
    story.append(P('注：日志显示，2025-03-18 20:00–23:00 期间，账号 dm_admin 对 S039 及另外 3 名受试者共 14 条记录进行了批量修改，均未附源文件依据。', styles['small']))

    for stem in [
        '1.（6 分） 计算 2024-08-23 的 R 值（ULN：ALT 40 U/L，ALP 120 U/L），判断肝损伤分型；结合 TBil 与 INR 判断是否符合 Hy\'s law，并说明其临床意义。',
        '2.（10 分） 对照表 1 与表 2，列出至少 5 处关键不一致或需进一步质询的数据点，并简要说明理由。',
        '3.（6 分） 结合表 3，指出这批数据修改至少存在哪 3 项合规风险，并写出 CRC 应采取的处理措施。',
        '4.（4 分） 针对 S039 的 SAE 与随访记录矛盾，拟写一条发给研究中心的 data query（不超过 120 字）。要求包含受试者编号、涉及字段、主要问题及请求动作。',
    ]:
        story.append(P(stem, styles['body0']))

    story.append(P('第四部分　论述题（共 2 题，共 30 分）', styles['h2']))
    story.append(P('1.（16 分） HJ-017 注射液拟用于腹腔镜手术后中重度疼痛的短期治疗，其Ⅱ期研究采用随机、双盲、安慰剂对照、单中心设计，后于 2024 年 11 月终止。请从 CRC 及临床研究运营角度，列出至少 6 个关键质量控制点，并说明每个控制点主要防范的风险。要求至少包含一条关于盲法或紧急揭盲的措施，以及一条关于安全性信号识别与报告的措施。', styles['body0']))
    story.append(P('2.（14 分） 情景题：你入职衡济生物后参与 HJ-017 项目归档复核，发现前任交接资料提示受试者 S039 的 SAE 记录与当前 EDC 数据不一致。主管对你说：“以当前 EDC 为准，历史数据不用再查了。”请结合 GCP、数据完整性和职业伦理，论述你应如何判断与处理（不少于 5 个要点），并说明为什么不能直接忽略。', styles['body0']))
    story.append(Spacer(1, 10))
    story.append(P('试 题 结 束', styles['end']))
    story.append(P('请按注意事项要求提交答题卷。祝作答顺利。', ParagraphStyle('end2', parent=styles['small'], alignment=TA_CENTER)))

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    print('PDF:', out_path, out_path.stat().st_size, 'bytes')


# ---------------- DOCX answer sheet ----------------
BLACK = RGBColor(0, 0, 0)
CN_BODY = '宋体'
CN_HEAD = '黑体'
EN_FONT = 'Times New Roman'


def set_run(run, east=CN_BODY, size=12, bold=False, color=BLACK):
    run.font.name = EN_FONT; run.font.size = Pt(size); run.bold = bold; run.font.color.rgb = color
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts'); rPr.insert(0, rFonts)
    rFonts.set(qn('w:ascii'), EN_FONT); rFonts.set(qn('w:hAnsi'), EN_FONT); rFonts.set(qn('w:eastAsia'), east)


def style_fonts(style, east, size, bold=False):
    style.font.name = EN_FONT; style.font.size = Pt(size); style.font.bold = bold; style.font.color.rgb = BLACK
    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts'); rPr.insert(0, rFonts)
    rFonts.set(qn('w:ascii'), EN_FONT); rFonts.set(qn('w:hAnsi'), EN_FONT); rFonts.set(qn('w:eastAsia'), east)


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr(); shd = tcPr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd'); tcPr.append(shd)
    shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), fill)


def cell_margins(cell, t=60, b=60, l=100, r=100):
    tcPr = cell._tc.get_or_add_tcPr(); mar = tcPr.find(qn('w:tcMar'))
    if mar is None:
        mar = OxmlElement('w:tcMar'); tcPr.append(mar)
    for tag, val in (('top', t), ('bottom', b), ('left', l), ('right', r)):
        el = mar.find(qn('w:' + tag))
        if el is None:
            el = OxmlElement('w:' + tag); mar.append(el)
        el.set(qn('w:w'), str(val)); el.set(qn('w:type'), 'dxa')


def fixed_table(table, widths):
    tbl = table._tbl; tblPr = tbl.tblPr
    layout = OxmlElement('w:tblLayout'); layout.set(qn('w:type'), 'fixed'); tblPr.append(layout)
    tblW = tblPr.find(qn('w:tblW'))
    if tblW is None:
        tblW = OxmlElement('w:tblW'); tblPr.append(tblW)
    tblW.set(qn('w:w'), str(int(sum(widths) * 567))); tblW.set(qn('w:type'), 'dxa')
    for gc, w in zip(tbl.tblGrid.gridCol_lst, widths):
        gc.set(qn('w:w'), str(int(w * 567)))
    for row in table.rows:
        for i, cell in enumerate(row.cells):
            if i < len(widths):
                cell.width = Cm(widths[i])


def cant_split(row, header=False):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:cantSplit'); el.set(qn('w:val'), 'true'); trPr.append(el)
    if header:
        el2 = OxmlElement('w:tblHeader'); el2.set(qn('w:val'), 'true'); trPr.append(el2)


def cell_text(cell, text, size=10.5, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ''
    p = cell.paragraphs[0]; p.alignment = align
    p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.12
    p.paragraph_format.left_indent = Pt(0); p.paragraph_format.right_indent = Pt(0); p.paragraph_format.first_line_indent = Pt(0)
    r = p.add_run(str(text)); set_run(r, CN_BODY, size, bold)


def add_footer(doc):
    p = doc.sections[0].footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(0)
    r = p.add_run('第 '); set_run(r, CN_BODY, 9, False, RGBColor(0x55, 0x55, 0x55))
    r = p.add_run()
    f1 = OxmlElement('w:fldChar'); f1.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText'); instr.set(qn('xml:space'), 'preserve'); instr.text = ' PAGE '
    f2 = OxmlElement('w:fldChar'); f2.set(qn('w:fldCharType'), 'end')
    r._r.append(f1); r._r.append(instr); r._r.append(f2); set_run(r, CN_BODY, 9, False, RGBColor(0x55, 0x55, 0x55))
    r = p.add_run(' 页'); set_run(r, CN_BODY, 9, False, RGBColor(0x55, 0x55, 0x55))


def build_answer_docx(out_path: Path):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Cm(21); sec.page_height = Cm(29.7)
    sec.top_margin = sec.bottom_margin = sec.left_margin = sec.right_margin = Cm(2.5)
    sec.footer_distance = Cm(1.4)
    normal = doc.styles['Normal']; style_fonts(normal, CN_BODY, 12)
    normal.paragraph_format.line_spacing = 1.5; normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    tstyle = doc.styles['Title']; style_fonts(tstyle, CN_HEAD, 17, True)
    tstyle.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    tstyle.paragraph_format.space_after = Pt(2); tstyle.paragraph_format.line_spacing = 1.25
    h1 = doc.styles['Heading 1']; style_fonts(h1, CN_HEAD, 14, True)
    h1.paragraph_format.space_before = Pt(10); h1.paragraph_format.space_after = Pt(4)
    h1.paragraph_format.keep_with_next = True
    add_footer(doc)

    def para(text='', size=12, bold=False, east=CN_BODY, align=WD_ALIGN_PARAGRAPH.LEFT, before=0, after=3, color=BLACK, style=None, line=1.4):
        p = doc.add_paragraph(style=style) if style else doc.add_paragraph()
        p.alignment = align
        p.paragraph_format.space_before = Pt(before); p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.line_spacing = line
        if text:
            r = p.add_run(text); set_run(r, east, size, bold, color)
        return p

    para('贵阳衡济生物科技有限公司 · 人力资源部', 10, True, CN_HEAD, after=2, color=RGBColor(0x17, 0x3b, 0x57), line=1.2)
    para('临床研究协调员（CRC）培训生招聘专项笔试', 17, True, CN_HEAD, WD_ALIGN_PARAGRAPH.CENTER, 2, 2, style='Title')
    para('答 题 卷', 16, True, CN_HEAD, WD_ALIGN_PARAGRAPH.CENTER, after=3, line=1.2)
    para('招募编号：HR-2026-12　｜　满分 100 分　｜　建议用时 120 分钟', 10.5, False, CN_BODY, WD_ALIGN_PARAGRAPH.CENTER, after=8, line=1.25)

    info = doc.add_table(rows=4, cols=2); info.style = 'Table Grid'; info.alignment = WD_TABLE_ALIGNMENT.CENTER; info.autofit = False
    fixed_table(info, [3.0, 13.0])
    rows = [('姓名', ''), ('QQ', ''), ('邮箱', ''), ('应聘岗位', '临床研究协调员（CRC）培训生（派驻贵阳澄明医院药物临床试验机构）')]
    for i, (a, b) in enumerate(rows):
        tr = info.rows[i]; cant_split(tr)
        for j, val in enumerate((a, b)):
            c = tr.cells[j]; cell_margins(c); c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            shade(c, 'F2F4F6') if j == 0 else None
            cell_text(c, val, 10.5, j == 0, WD_ALIGN_PARAGRAPH.CENTER if j == 0 else WD_ALIGN_PARAGRAPH.LEFT)
        if i < 3:
            tr.height = Cm(0.9); tr.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
    para('', 3, after=0, line=0.8)
    para('作答说明：请将各题答案填入对应题号下方的作答区。选择题只需填写选项字母；简答、案例与论述题请写清要点、计算过程和判断依据。题号与结构请勿删除；作答区不足时可在该题后自行增页并标注题号。完成后另存为 PDF，命名为「CRC培训生应聘－姓名－答题卷」，发送至 3421299927@qq.com，邮件主题与文件名相同。', 10, False, CN_BODY, WD_ALIGN_PARAGRAPH.JUSTIFY, after=5, color=RGBColor(0x33, 0x33, 0x33))

    doc.add_heading('第一部分　单项选择题（共 10 题，每题 2 分，共 20 分）', level=1)
    tbl = doc.add_table(rows=4, cols=6); tbl.style = 'Table Grid'; tbl.alignment = WD_TABLE_ALIGNMENT.CENTER; tbl.autofit = False
    fixed_table(tbl, [2.4, 2.72, 2.72, 2.72, 2.72, 2.72])
    for ri, labels in ((0, ['题号', '1', '2', '3', '4', '5']), (2, ['题号', '6', '7', '8', '9', '10'])):
        tr = tbl.rows[ri]; cant_split(tr)
        for ci, txt in enumerate(labels):
            c = tr.cells[ci]; shade(c, 'E8ECEF'); cell_margins(c, 70, 70, 70, 70); c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            cell_text(c, txt, 10.5, True, WD_ALIGN_PARAGRAPH.CENTER)
    for ri in (1, 3):
        tr = tbl.rows[ri]; cant_split(tr); tr.height = Cm(1.0); tr.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        for ci in range(6):
            c = tr.cells[ci]; cell_margins(c, 80, 80, 80, 80); c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            cell_text(c, '答案' if ci == 0 else '', 10.5, ci == 0, WD_ALIGN_PARAGRAPH.CENTER)

    def answer_box(prompt, height_cm):
        p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(2); p.paragraph_format.space_after = Pt(2); p.paragraph_format.line_spacing = 1.4
        p.paragraph_format.keep_with_next = True
        r = p.add_run(prompt); set_run(r, CN_BODY, 11.5, False, BLACK)
        t = doc.add_table(rows=1, cols=1); t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False
        fixed_table(t, [16.0]); tr = t.rows[0]; cant_split(tr); tr.height = Cm(height_cm); tr.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        c = tr.cells[0]; cell_margins(c, 100, 100, 140, 140); c.vertical_alignment = WD_ALIGN_VERTICAL.TOP; c.text = ''
        sp = doc.add_paragraph(); sp.paragraph_format.space_before = Pt(0); sp.paragraph_format.space_after = Pt(2); sp.paragraph_format.line_spacing = 0.7

    doc.add_heading('第二部分　简答题（共 3 题，每题 8 分，共 24 分）', level=1)
    answer_box('1.（8 分） 简述研究者获知 SAE 后的基本处置与报告流程，以及 CRC 可协助的环节（不少于 5 个要点）。', 6.8)
    answer_box('2.（8 分） 在类似 HJ-017 Ⅱ期研究的双盲、安慰剂对照试验中，CRC 在试验用药品管理方面应承担哪些主要工作？（不少于 5 个要点）', 6.8)
    answer_box('3.（8 分） 以 ALCOA+ 为框架，说明 CRC 在源数据记录、更正和归档中应做到哪些要求（至少解释 5 个要素）。', 6.4)

    doc.add_heading('第三部分　案例分析与计算（共 26 分）', level=1)
    para('涉及资料见表 1 至表 3，见《笔试卷》第三部分。', 10.5, after=4)
    answer_box('1.（6 分） 计算 2024-08-23 的 R 值并判断肝损伤分型；结合 TBil、INR 判断是否符合 Hy\'s law，并说明临床意义。（请写出公式与计算过程）', 5.0)
    answer_box('2.（10 分） 对照表 1 与表 2，列出至少 5 处关键不一致或需进一步质询的数据点，并简要说明理由。', 9.5)
    answer_box('3.（6 分） 结合表 3，指出这批数据修改至少存在哪 3 项合规风险，并写出 CRC 应采取的处理措施。', 6.8)
    answer_box('4.（4 分） 针对 S039 的 SAE 与随访记录矛盾，写一条不超过 120 字的 data query（含受试者编号、字段、问题及请求动作）。', 4.0)

    doc.add_heading('第四部分　论述题（共 2 题，共 30 分）', level=1)
    answer_box('1.（16 分） HJ-017 Ⅱ期研究关键质量控制点及主要防范风险（至少 6 个要点，须包含盲法/紧急揭盲与安全性信号识别/报告各一条）。', 11.0)
    answer_box('2.（14 分） 情景题：S039 的 SAE 记录与当前 EDC 数据不一致，主管要求“以当前 EDC 为准，历史数据不用再查”。结合 GCP、数据完整性与职业伦理，论述你的判断与处理（不少于 5 个要点）。', 11.0)
    para('（答题卷完 · 请检查姓名、QQ、邮箱及文件名）', 9.5, False, CN_BODY, WD_ALIGN_PARAGRAPH.CENTER, before=6, after=0, color=RGBColor(0x66, 0x66, 0x66))
    doc.save(str(out_path))
    print('DOCX:', out_path, out_path.stat().st_size, 'bytes')


def main():
    if len(sys.argv) < 2:
        raise SystemExit('usage: build_attachments.py <site_dir>')
    site = Path(sys.argv[1]).resolve()
    outdir = site / '招聘' / '附件'
    outdir.mkdir(parents=True, exist_ok=True)
    build_exam_pdf(outdir / '衡济生物_CRC培训生_笔试卷.pdf')
    build_answer_docx(outdir / '衡济生物_CRC培训生_答题卷.docx')


if __name__ == '__main__':
    main()
