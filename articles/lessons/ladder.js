import {playLesson} from './player.js';
import scenes from './ladder-cues.js';
import {
  c,
  beat,
  t,
  pulse,
  mobile,
  at,
  clamp,
  range,
  group,
  ice,
  pale,
  line,
  dark,
  blue,
  aqua,
  amber,
  purple,
  text,
  stroke,
  rect,
  dot,
  arrow,
  packet,
  tag,
  grid,
  bar,
  stack,
  flow,
  icon,
} from './stage.js';

// Share the report's simulated runs, including missing checkpoints.
const report = JSON.parse(document.getElementById('report-data').textContent);
const {rungs, runs, design} = report;
const run = (n, rung = '5.2B') => runs.find((r) => r.id === 'exp' + n + '.' + rung);
const score = (n, rung) => run(n, rung).final.icl.score;
const signed = (n, digits = 2) => (n > 0 ? '+' : '') + n.toFixed(digits);
const recipes = [blue, aqua, amber];
const designs = {
  scale: 'scale',
  sparse: 'sparsity',
  grain: 'granularity',
  data: 'data',
  tune: 'optimization',
};
function showDesign(key) {
  const goal = designs[key];
  if (goal) document.querySelector('[name="guide-goal"][value="' + goal + '"]')?.click();
  if (key === 'forecast') document.querySelector('#guide-run details').open = true;
}

function steps() {
  const focus = 4 * at(1.58, 1.5);
  // Isometric ground plane and projected tower shadows.
  group(0.5, () => {
    for (let i = -8; i <= 8; i++) {
      const x = 400 + 90 * i;
      stroke(
        [
          [x - 166, 151],
          [x + 166, 287],
        ],
        '#456f9d6b',
        1.1,
      );
      stroke(
        [
          [x + 166, 151],
          [x - 166, 287],
        ],
        '#456f9d6b',
        1.1,
      );
    }
  });
  const centers = [];
  rungs.forEach((r, i) => {
    const x = 96 + i * 152,
      y = 236 - i * 9;
    const act = clamp(1 - Math.abs(focus - i));
    const count = 2 + [0, 1, 3, 4, 6][i] + at(0.03 + i * 0.13, 0.6);
    const top = y - (count - 1) * 17 * (mobile ? 0.85 : 1);
    centers.push([x, top - 49]);
    const color = i === 4 ? '#63e9df' : ['#69a1ff', '#6bb3ff', '#60caff', '#61d8f9'][i];
    const light = c.createRadialGradient(x, y, 0, x, y, 110);
    light.addColorStop(0, color + (act > 0.3 ? '77' : '44'));
    light.addColorStop(1, color + '00');
    rect(x - 110, y - 110, 220, 220, light);
    stack(x, y, 133, count, color, 17, 0.18 + act * 0.82);
    dot(x, top, 4 + act * 4, ice, 18);
    group(0.6 + act * 0.4, () => text(r, x, 301, 24, act > 0.35 ? aqua : ice, 650, 135));
    group(act, () => {
      c.beginPath();
      c.ellipse(x, top, 25 + 12 * Math.sin(pulse * 2), 11 + 5 * Math.sin(pulse * 2), 0, 0, Math.PI * 2);
      c.strokeStyle = '#b9fff4';
      c.lineWidth = 1.6;
      c.stroke();
    });
  });
  const [first, last] = [centers[0], centers.at(-1)];
  const pos = (f) => [
    first[0] + (last[0] - first[0]) * f,
    first[1] + (last[1] - first[1]) * f - 14 * Math.sin(Math.PI * f),
  ];
  stroke(
    Array.from({length: 61}, (_, j) => pos(j / 60)),
    '#91dcfc99',
    1.8,
    [5, 7],
  );
  range(5, (i) => dot(...pos(i / 4), 4, aqua, 11));
  const r = (pulse * 0.18) % 1;
  range(18, (i) => group(1 - i / 18, () => dot(...pos(Math.max(0, r - i * 0.004)), 5 - i * 0.24, aqua)));
  dot(...pos(r), 5.5, ice, 17);
  text(['小档筛选', '小档筛选', '跨档验证', '评估投入'][beat], 95, 41, 24, aqua, 600, 176);
  text('模拟档位', 95, 72, 18, pale, 500, 150);
}

function matrix(kind) {
  const scale = kind === 'scale',
    tune = kind === 'tune';
  const cols = scale ? ['10B', '20B', '40B'] : tune ? ['低', '基线', '高'] : ['基准', '替换', '重配'];
  const rows = scale ? ['0.2B', '0.4B', '0.8B'] : tune ? ['低', '基线', '高'] : ['小档', '中档', '大档'];
  text(
    scale ? '激活参数 × 训练 token' : tune ? '学习率 × 全局 batch' : '模型档位 × 数据配方',
    400,
    24,
    23,
    ice,
  );
  range(3, (i) => {
    const x = 296 + i * 147,
      y = 121 + i * 57;
    text(cols[i], x, 75, 22, pale);
    text(rows[i], 170, y, 22, pale);
    range(3, (j) => {
      const X = 296 + j * 147;
      const baseline = i === 1 && j === 1;
      const f = scale
        ? i === j
          ? at(i * 0.3 - 0.1, 0.34)
          : at((i === 1 ? 1 : 2) + j * 0.12, 0.44)
        : tune
          ? baseline
            ? 1
            : at(0.12 * (i + j), 0.4)
          : at((j === 0 ? 0 : 1) + (i + j) * 0.12, 0.35);
      const hold = scale && i === 2 && j === 2 && beat === 3;
      const color = hold
        ? amber
        : scale
          ? (i === 1 && beat === 1) || (j === 1 && beat === 2)
            ? aqua
            : blue
          : tune
            ? baseline
              ? amber
              : aqua
            : recipes[j];
      rect(X - 57, y - 21, 114, 42, '#172f51', line, 6);
      group(f, () => {
        rect(X - 57, y - 21, 114 * f, 42, color + '34', color, 6);
        text(hold ? '留出' : tune ? (baseline ? '基线' : '候选') : '训练', X, y, 20, color, 600, 98);
      });
    });
  });
  if (scale && beat === 0) {
    range(2, (i) => {
      const x = 350 + i * 147, y = 143 + i * 57;
      arrow(x, y, x + 39, y + 13, aqua, at(0.12 + i * 0.3, 0.23));
    });
  }
  if (scale && beat === 1) arrow(240, 204, 560, 204, aqua, at(1));
  if (scale && beat === 2) arrow(514, 100, 514, 250, aqua, at(2));
  text(
    (scale
      ? ['三点路径', '同模型，变 token', '同 token，变规模', '先拟合，再验证']
      : tune
        ? ['围绕基线扫描', 'batch × 2      步数 ÷ 2', 'Loss  ·  梯度  ·  吞吐']
        : ['锁定同档设置', '并排比较', '跨档复用'])[beat],
    400,
    293,
    22,
    aqua,
  );
}

function experts(kind) {
  const fine = kind === 'grain',
    params = kind === 'params';
  const [double, quadruple] = fine ? [0.4, 1.4] : [1.17, 1.74];
  const mult = params || t < double ? 1 : t < quadruple ? 2 : 4;
  const k = fine ? 3 * mult : 3;
  const highlight = (i) => (params && !beat) || [2, 9, 19].includes(fine ? Math.floor(i / mult) : i);
  tag('token', 99, 150, 118, aqua, 58, 24);
  arrow(160, 150, 234, 150, blue);
  packet(160, 150, 234, 150);
  dot(267, 150, 33, '#1f577e');
  text('路由', 267, 150, 21);
  text('专家总数  ' + 24 * mult + '     /     Top-K  ' + k, 546, 25, 23, ice);
  range(24 * mult, (i) => {
    const unit = fine ? Math.floor(i / mult) : i;
    const col = unit % 6,
      row = Math.floor((unit % 24) / 6);
    const size = fine || params ? 68 : 34;
    const width = fine ? 61 / mult : size - 4;
    const x = 351 + col * size + (fine ? (i % mult) * width : (Math.floor(i / 24) % 2) * 208);
    const y = 55 + row * size * 0.735 + (fine || params ? 0 : Math.floor(i / 48) * 101);
    const height = size * 0.62;
    const active = highlight(i);
    if (active && !(params && !beat)) {
      stroke(
        [
          [298, 150],
          [x + width / 2, y + height / 2],
        ],
        aqua + '6b',
        2,
      );
      packet(298, 150, x + width / 2, y + height / 2, aqua, (i % 3) / 3);
    }
    rect(x, y, width - 3, height, active ? aqua : '#3b6796', active ? '#a1fcfd' : blue + '88', 4);
    if (mult === 1 && size === 68) text(i + 1, x + 29, y + 21, 17, active ? dark : ice);
  });
  text(
    params
      ? ['24 × 单专家参数', '3 × 单专家参数     激活率 12.5%', '逐层求和  +  主干  +  共享组件'][beat]
      : fine
        ? '单专家 × ' + ['1', '½', '¼'][Math.log2(mult)] + '     相对参数量  24 总计 / 3 激活'
        : '同样激活 3 个     总数 / Top-K  =  ' + 8 * mult,
    400,
    292,
    23,
    aqua,
  );
}

function forecast() {
  text('L  ≈  L∞  +  A · N⁻ᵅ  +  B · D⁻ᵝ', 400, 32, 27, ice);
  const y = (x) => 246 - 170 / (1 + x * 0.012);
  stroke(
    [
      [90, 69],
      [90, 262],
      [733, 262],
    ],
    line,
  );
  text('Loss', 53, 72, 20, pale);
  text('固定 D，改变激活参数 N（示意）', 511, 292, 20, pale);
  group(at(1.9), () => {
    range(60, (i) => rect(515 + i * 3, y(425 + i * 3) - i * 0.45, 4, i * 0.9, aqua + '26', null, 0));
  });
  const points = [];
  range(101, (i) => {
    if (i <= 100 * at(-0.1, 1.5)) points.push([90 + i * 6, y(i * 6)]);
  });
  stroke(points, blue, 3);
  range(5, (i) => dot(100 + i * 78, y(10 + i * 78) + [5, -9, 6, 4, -5][i], 6, ice));
  group(at(1), () => {
    stroke(
      [
        [512, y(422)],
        [512, 166],
      ],
      amber,
      3,
      [4, 4],
    );
    dot(512, 166, 7, amber, 10);
    text('留出偏差', 512, 134, 21, amber);
  });
  text(beat === 2 ? '外推范围' : '拟合', beat === 2 ? 649 : 278, 95, 21, aqua);
}

function mix() {
  const p = at(1),
    q = at(2);
  const languages = [0, 1, 2].map((i) => run(i).language);
  const en =
    languages[0].en + (languages[1].en - languages[0].en) * p + (languages[2].en - languages[1].en) * q;
  const share = design.experimental_share;
  text('背景语料 84%', 310, 36, 24, pale);
  text('实验 16%', 678, 36, 22, ice);
  bar(65, 66, 670, 46, [
    [1 - share, '#48698e'],
    [en, aqua],
    [share - en, amber],
  ]);
  stroke(
    [
      [627, 116],
      [65, 182],
    ],
    line,
    1.8,
    [6, 5],
  );
  stroke(
    [
      [735, 116],
      [735, 182],
    ],
    line,
    1.8,
    [6, 5],
  );
  bar(65, 188, 670, 45, [
    [en / share, aqua],
    [1 - en / share, amber],
  ]);
  text('英文 ' + +(100 * en).toFixed(1) + '%', 215, 269, 24, aqua);
  text('中文 ' + +(100 * (share - en)).toFixed(1) + '%', 575, 269, 24, amber);
  tag(['exp0  基准', 'exp1  替换', 'exp2  移除 C 后重配'][beat], 400, 148, 242, ice, 44, 21);
}

function deltas() {
  const n = beat === 3 ? 2 : 1;
  text('模拟 ICL     exp' + n + ' − exp' + (n - 1), 400, 29, 23, pale);
  stroke(
    [
      [40, 160],
      [760, 160],
    ],
    line,
    2,
  );
  rungs.forEach((r, i) => {
    const delta = score(n, r) - score(n - 1, r);
    const h = delta * 153 * at((n === 1 ? 0 : 3) + i * 0.115, 0.48);
    const color = delta > 0 ? aqua : amber;
    const x = 106 + i * 147;
    group(beat === 2 && i !== 3 ? 0.36 : 1, () => {
      rect(x - 34, Math.min(160, 160 - h), 68, Math.abs(h), color, null, 5);
      text(signed(delta), x, 160 - h - 22 * Math.sign(delta), 23, color, 650, 115);
      text(r, x, 289, 22);
    });
  });
}
function history() {
  const ood = beat >= 2;
  const groupRuns = [0, 1, 2].map((n) => run(n, '2.8B'));
  const p = ood ? at(2, 0.8) : at(0, 1.5);
  const left = 103,
    right = 718;
  text('2.8B   /   ' + (ood ? '叙述文本 BPC ↓' : 'ICL ↑') + '   ·   模拟', 400, 25, 22, ice);
  const [min, max] = ood ? [1.1, 1.6] : [44, 55];
  range(3, (i) => {
    const y = 237 - i * 85;
    stroke(
      [
        [left, y],
        [right, y],
      ],
      line,
      1,
      [4, 6],
    );
    text(+(min + ((max - min) * i) / 2).toFixed(2), 59, y, 19, pale);
  });
  const x = (f) => left + (right - left) * f;
  groupRuns.forEach(({points}, i) => {
    const color = recipes[i];
    let prev;
    for (const pt of points) {
      if (pt.kind !== (ood ? 'ood' : 'icl') || pt.fraction > p) continue;
      const val = ood ? pt.ood.narrative.bpc : pt.score;
      const here = [x(pt.fraction), 237 - ((val - min) * 170) / (max - min)];
      if (prev && pt.fraction - prev.fraction <= 1 / design.checkpoints_per_run) {
        stroke([prev.here, here], color, 3);
      } else if (prev) {
        const gap = x((pt.fraction + prev.fraction) / 2);
        stroke([[gap, 88], [gap, 234]], color + '88', 2, [4, 6]);
        text('exp' + i + ' 缺测', gap, 67, 18, color);
      }
      dot(...here, 4, color);
      prev = {fraction: pt.fraction, here};
    }
    text('exp' + i, 195 + i * 128, 286, 20, color);
  });
  stroke(
    [
      [x(p), 57],
      [x(p), 245],
    ],
    ice + 'aa',
    1.6,
    [4, 4],
  );
  text((p * groupRuns[0].params.tokens_b).toFixed(2) + 'B token', 628, 286, 21);
}

function sources() {
  const sources = run(1).experimental_weights;
  const [label, formula] = [
    ['语料池与训练权重', 'T = D × w'],
    ['行抽样概率', 'p ≈ 目标量 / 估计库存'],
    ['暴露比', 'E ≈ T / 独立可用量'],
    ['配方设计', '库存 → 能力目标 → 扫描验证'],
  ][beat];
  text(label + '    /    11.2B 模拟档', 400, 24, 24, pale);
  sources.forEach(({source, weight}, i) => {
    const x = 96 + i * 121,
      color = i < 3 ? aqua : amber;
    const stock = report.sources[source].pool_tokens_b;
    const used = run(1, '11.2B').params.tokens_b * weight;
    const target = used * design.buffer;
    const height = stock * 1.9;
    const amount = beat === 1 ? target : used;
    const fill = amount * 1.9 * at(beat + i * 0.05, 0.5);
    rect(x - 34, 201 - height, 68, height, color + '33', color);
    rect(x - 33, 201 - fill, 66, fill, color);
    text(stock + 'B', x, 179 - height, 18, pale);
    const ratio = beat === 1 || beat === 2 ? amount / stock : weight;
    text(+(ratio * 100).toFixed(2) + '%', x, 222, 20, color);
    text(source, x, 247, 19, ice);
  });
  text(formula, 400, 292, 24, aqua);
}
function budget() {
  const p = run(0, '11.2B').params,
    used = p.tokens_b * design.experimental_share,
    prep = used * design.buffer;
  text('11.2B     ' + p.batch + ' × ' + p.seq_len + ' × ' + p.iters, 400, 34, 24, pale);
  const lines = [
    ['训练总量', p.tokens_b, blue],
    ['实验 16%', used, aqua],
    ['备数 × 1.35', prep, amber],
  ];
  lines.forEach(([label, n, color], i) => {
    const q = at(i - 0.08, 0.75),
      y = 86 + i * 85;
    group(0.22 + 0.78 * q, () => {
      text(label, 163, y + 14, 22, ice, 500, 150, 'right');
      bar(188, y, 414, 28, [[(q * n) / p.tokens_b, color]]);
      text((n * q).toFixed(3) + 'B', 620, y + 14, 23, color, 650, 160, 'left');
    });
  });
}
function cause() {
  text(beat === 0 ? '原实验   /   移除中文 C，再按比例重配' : '补充对照   /   等量替换中文 C', 400, 36, 23);
  const original = run(1).experimental_weights;
  const removed = run(2).experimental_weights;
  const frac = at(1, 0.86);
  range(2, (i) => {
    const y = 93 + i * 101;
    text(i ? (beat === 0 ? 'exp2' : 'B') : (beat === 0 ? 'exp1' : 'A'), 43, y + 23, 21, pale);
    let x = 86;
    original.forEach(({source, weight}, j) => {
      const old = removed.find((w) => w.source === source)?.weight ?? 0;
      const w = (665 * (i ? old + (weight - old) * frac : weight)) / design.experimental_share;
      const color = j < 3 ? blue : j === 5 ? (i ? aqua : amber) : purple;
      rect(x, y, w - 2, 52, color + '38', color, 5);
      if (w > 32)
        text(
          i && j === 5 ? '中·替' : (j < 3 ? '英·' : '中·') + source.slice(-1).toUpperCase(),
          x + w / 2,
          y + 27,
          21,
          color,
          600,
          w - 6,
        );
      x += w;
    });
  });
  const share = lang => {
    const before = run(2).language[lang], base = run(1).language[lang];
    const current = before + (base - before) * frac;
    return +(base * 100).toFixed(1) + '%  /  ' + +(current * 100).toFixed(1) + '%';
  };
  text('中文  ' + share('zh') + '        英文  ' + share('en'), 400, 289, 22, aqua);
}
function evidence() {
  const n = beat ? 3 : 1;
  range(n, (i) => {
    const y = 81 + 70 * i;
    text('种子 ' + (i + 1), 103, y, 21, pale);
    group(at(i === 0 ? -0.2 : 1 + i * 0.12), () => {
      stroke(
        [
          [174, y],
          [691, y],
        ],
        recipes[i],
        3,
      );
      range(8, (j) => dot(174 + 74 * j, y, 9 * at(i ? 1 + j * 0.055 : j * 0.08, 0.26), recipes[i], 7));
    });
  });
  if (!beat) text('8 个 checkpoint    /    1 次训练', 400, 194, 27, aqua);
  text(
    ['同一条轨迹', '独立复跑 → 训练波动', '同题配对抽样 → 测量误差', '选型集  ≠  验收集'][beat],
    400,
    286,
    23,
    ice,
  );
}

playLesson(
  scenes,
  {
    steps,
    scale: () => matrix('scale'),
    forecast,
    sparse: () => experts('sparse'),
    grain: () => experts('grain'),
    params: () => experts('params'),
    budgets: () =>
      flow([
        ['data', '同 token', '含重复暴露'],
        ['×', '同 FLOPs', 'D × 单位计算量'],
        ['model', '同硬件预算', 'GPU 小时'],
      ]),
    data: () => matrix('data'),
    tune: () => matrix('tune'),
    run: () =>
      flow([
        ['check', '验收线', '目标与退步'],
        ['file', '版本记录', '数据去重'],
        ['chart', '小档试跑', 'Loss 与负载'],
        ['tune', '同步评测', '对齐预算'],
      ]),
    case() {
      text('模拟实验    /    5 × 3', 400, 24, 24, pale);
      rungs.forEach((r, i) => {
        const x = 190 + 125 * i;
        text(r, x, 77, 21, ice);
        recipes.forEach((color, j) => {
          const y = 113 + 53 * j;
          if (i === 0) text('exp' + j, 74, y + 14, 21, color);
          grid(x - 48, y, 8, 2, 12, 16, (k) => {
            const pts = run(j, r).points;
            const exists = pts.some(
              (pt) => pt.kind === (k < 8 ? 'icl' : 'ood') && pt.fraction === ((k % 8) + 1) / 8,
            );
            return t < 0.13 * i + 0.11 * j ? line : !beat ? color + '88' : exists ? color : '#0b1929';
          });
        });
      });
      text(
        [
          '同档比较三套配方',
          runs.length + ' 次训练     ' + runs.reduce((n, r) => n + r.points.length, 0) + ' 个评测点',
          '每种条件只有 1 个训练种子',
        ][beat],
        400,
        291,
        22,
        aqua,
      );
    },
    mix,
    weights: sources,
    buffer: budget,
    pipeline: () =>
      flow([
        ['file', '统一字段', 'text / source / id'],
        ['lens', '审计与抽样', '去重 · 切分'],
        ['data', '转换校验', 'bin + idx'],
        ['check', '训练挂载', '验收 token'],
      ]),
    delta: deltas,
    ability() {
      if (beat === 0) {
        tag('指令 / 示例', 132, 104, 181, blue);
        tag('待答问题', 132, 199, 181, blue);
        [104, 199].forEach((y, i) => {
          arrow(226, y, 328, 152, blue, at(i * 0.14, 0.27));
          group(at(0.24, 0.24), () => packet(226, y, 328, 152, blue, i * 0.5));
        });
        icon('model', 400, 152, aqua);
        text('权重不变', 400, 233, 22, aqua);
        arrow(470, 152, 586, 152, aqua, at(0.45, 0.24));
        group(at(0.6, 0.24), () => {
          packet(470, 152, 586, 152);
          tag('模型作答', 677, 152, 166, aqua);
        });
        return;
      }
      const a = run(0).final.icl.categories,
        b = run(1).final.icl.categories;
      text('5.2B    /    ICL 分差    exp1 − exp0（模拟）', 400, 22, 23, pale);
      stroke(
        [
          [37, 169],
          [760, 169],
        ],
        line,
      );
      design.icl_categories.forEach((name, i) => {
        const diff = b[name] - a[name],
          color = diff > 0 ? aqua : amber;
        const x = 96 + 121 * i;
        const q = at(1 + i * 0.1, 0.45);
        const h = diff * 67 * q;
        const focus = name === '知识问答' || name === '数值推理';
        group(focus ? 1 : 1 - 0.67 * (at(2, 0.25) - at(3, 0.25)), () => {
          rect(x - 23, Math.min(169, 169 - h), 46, Math.abs(h), color);
          group(q, () => text(signed(diff * q), x, 169 - h - 20 * Math.sign(diff), 21, color));
          text(name, x, 248, 19, ice, 500, 118);
        });
      });
      text(
        beat === 3
          ? 'Σ 分差 ÷ 6 = ' + signed(score(1) - score(0), 3)
          : beat === 2 ? '知识问答 ↑      数值推理 ↓' : '每类权重    1 / 6',
        400,
        295,
        22,
        aqua,
      );
    },
    ood() {
      if (beat === 1) {
        // The three normalizations use different units. Keep them off a shared axis.
        tag('累计负对数似然', 400, 40, 230, blue);
        ['val_loss', 'BPC', 'BPB'].forEach((name, i) => {
          const x = 146 + i * 254, color = [blue, aqua, amber][i];
          const q = at(1 + 0.25 * i, 0.36);
          arrow(400, 70, x, 140, color, q);
          group(q, () => {
            text(['按 token', '按字符', '按字节'][i], x, 172, 23, pale);
            text(name, x, 221, 28, color);
          });
        });
        text('BPC 与 BPB 先将总损失换算为比特', 400, 287, 21, ice);
        return;
      }
      text('5.2B    /    模拟 BPC   ↓', 400, 24, 22, pale);
      design.ood_domains.forEach((d, i) => {
        const x = 126 + i * 180;
        const {name} = run(0).final.ood.ood[d];
        text(name, x, 249, 21, ice);
        const emphasis = beat === 2 && (i === 0 || i === 3);
        if (emphasis) {
          const delta = run(1).final.ood.ood[d].bpc - run(0).final.ood.ood[d].bpc;
          group(at(2 + (i === 3 ? .38 : .05)), () =>
            text(signed(delta, 4), x, 56, 21, delta > 0 ? amber : aqua));
        }
        range(2, (j) => {
          const v = run(j).final.ood.ood[d].bpc;
          const height = v * 62 * at(-0.1 + j * 0.32 + i * 0.08, .48);
          rect(x - 58 + 63 * j, 207 - height, 52, height, recipes[j]);
          text(v.toFixed(4), x - 32 + 63 * j, 188 - height, 17, recipes[j], 600, 62);
        });
      });
      text('exp0 基准', 293, 294, 20, blue);
      text('exp1 替换', 505, 294, 20, aqua);
    },
    history,
    cause,
    evidence,
    handoff,
    map,
    limits,
    resume,
    decision: () =>
      flow([
        ['file', '训练记录', '版本与预算'],
        ['chart', '评估结果', '分差与波动'],
        ['tune', '对照标准', '放大 / 补测 / 停止'],
        ['data', '补充对照', '同语言替换'],
      ]),
  },
  showDesign,
);

// The three possible decisions branch off the same evidence.
function handoff() {
  icon('file', 99, 156, blue);
  text('复跑记录', 99, 244, 21, pale);
  arrow(158, 156, 252, 156, aqua, at(0.85));
  group(0.35 + 0.65 * at(1), () => {
    icon('chart', 325, 155, aqua);
    text('基线分差', 325, 244, 21, pale);
  });
  ['停止', '补测', '放大验证'].forEach((label, i) => {
    const y = 67 + 91 * i,
      color = [amber, blue, aqua][i],
      q = at(2 + 0.26 * i, 0.38);
    group(0.22 + 0.78 * q, () => {
      arrow(396, 156, 549, y, color, q);
      tag(label, 658, y, 181, color, 54);
    });
  });
}
function map() {
  const items = [
    '假设与对照',
    '数据审计',
    '预算与配比',
    '抽样转 bin',
    '配置差异',
    '训练轨迹',
    '同步评测',
    '实验卡',
  ];
  const symbols = ['≠', 'lens', '%', 'data', 'tune', 'model', 'chart', 'file'];
  items.forEach((title, i) => {
    const x = 120 + (i < 4 ? i : 7 - i) * 186,
      y = i < 4 ? 68 : 217;
    const q = at(i * 0.5 - 0.08, 0.48),
      color = [blue, aqua, amber, purple][Math.floor(i / 2)];
    group(0.24 + 0.76 * q, () => {
      if (i === 4) arrow(x, y - 65, x, y - 36, color, q);
      else if (i > 0) {
        const d = i < 4 ? 1 : -1;
        arrow(x - 127 * d, y, x - 59 * d, y, color, q);
      }
      group(1, () => {
        c.translate(x, y);
        c.scale(0.72, 0.72);
        icon(symbols[i], 0, 0, color);
      });
      text(title, x, y + 58, 21, ice, 550, 179);
    });
  });
}
function limits() {
  if (beat === 0) {
    rungs.forEach((r, i) => {
      const x = 93 + i * 151,
        h = run(0, r).params.tokens_b * 1.42;
      const color = i === 4 ? aqua : blue;
      rect(x - 35, 231 - h * at(i * 0.14, 0.38), 70, h * at(i * 0.14, 0.38), color);
      text(r, x, 267, 22);
      text(run(0, r).params.tokens_b.toFixed(1) + 'B', x, 210 - h, 20, pale);
    });
    text('训练 token   /   模拟五档', 400, 25, 22, pale);
  } else if (beat === 1) {
    const f = 0.2 + 0.46 * at(1, 0.85);
    text('同一份训练预算', 400, 50, 25, pale);
    bar(71, 118, 658, 80, [
      [f, amber],
      [1 - f, blue],
    ]);
    text('来源一 ↑', 71 + 329 * f, 238, 24, amber);
    text('其余来源 ↓', 400 + 329 * f, 238, 24, blue);
  } else if (beat === 2) {
    const f = at(2, 0.7);
    text('短序列 → 长序列', 400, 42, 23, ice);
    [0, 1, 2].forEach((j) =>
      grid(72, 83 + j * 54, 16, 1, 41, 43, (i) => (i < 6 + Math.floor(10 * f) ? blue : line), 4),
    );
    text('截断率    /    packing    /    实测吞吐', 400, 286, 23, aqua);
  } else
    flow([
      ['chart', '训练 Loss', '更易拟合'],
      ['file', '统一留出集', '比较泛化'],
      ['check', '目标任务', '检查退步'],
    ]);
}
function resume() {
  const x = [88, 282, 496, 700];
  const labels = ['已创建', '资源就绪', '训练完成', '评测完成'];
  const pos = [0.04, 0.6, 1.85, 3.15];
  stroke(
    [
      [88, 125],
      [700, 125],
    ],
    line,
    4,
  );
  x.forEach((a, i) => {
    const q = at(pos[i], 0.45);
    if (i)
      stroke(
        [
          [x[i - 1], 125],
          [x[i - 1] + (a - x[i - 1]) * q, 125],
        ],
        aqua,
        4,
      );
    dot(a, 125, 24, q === 1 ? aqua : line);
    text(q === 1 ? '✓' : i + 1, a, 125, 24, q === 1 ? dark : ice);
    text(labels[i], a, 65, 23, q === 1 ? ice : pale);
  });
  if (beat === 1 || beat === 2) {
    group(at(1), () => {
      arrow(383, 125, 383, 192, amber);
      tag('checkpoint', 382, 226, 174, amber);
      text(beat === 1 ? '恢复本次训练' : '不自动跨档加载', 382, 285, 21, amber);
    });
  } else if (beat === 3) {
    ['OOD', 'ICL'].forEach((s, i) => {
      const a = 420 + 207 * i;
      arrow(700, 154, a, 225, aqua, at(3.1 + i * 0.2, 0.36));
      tag(s, a, 265, 151, aqua);
    });
  }
}
