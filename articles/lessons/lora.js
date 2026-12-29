import {playLesson} from './player.js';
import scenes from './lora-cues.js';
import {
  c,
  beat,
  t,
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
  plot,
  stack,
  flow,
  icon,
} from './stage.js';

function ticket(boundary = false) {
  const example = boundary ? Math.min(beat, 2) : +(beat >= 2);
  const upgrade = example !== 0,
    color = upgrade ? amber : aqua;
  const close = boundary ? at(example + 0.38, 0.46) : at(example * 2 + 0.6, 0.56);
  const evidence = [
    ['收到异常登录提醒', '本人在新设备登录', '账单无变化'],
    ['收到异常登录提醒', '非本人操作', '两笔扣费仍在发生'],
    ['没有收到提醒', '最近一分钟', '连续出现未授权扣费'],
  ][example];
  // Keep the routing network in place as the decisive evidence changes.
  range(3, (i) => rect(44 - i * 8, 48 + i * 7, 269, 190, '#142f54', i === 2 ? blue : line, 14));
  dot(58, 91, 9, blue, 13);
  text('客服工单', 78, 92, 20, pale, 550, 156, 'left');
  stroke(
    [
      [48, 113],
      [274, 113],
    ],
    line,
    1.4,
  );
  evidence.forEach((s, i) => {
    const y = 141 + i * 40;
    if (i > 0)
      rect(
        45,
        y - 17,
        233 * at((boundary ? example : example * 2) + 0.18 * i, 0.38),
        35,
        color + '24',
        null,
        5,
      );
    text(s, 55, y, 22, i ? color : ice, 550, 211, 'left');
  });
  stroke(
    [
      [298, 158],
      [357, 158],
    ],
    blue,
    2,
  );
  packet(298, 158, 357, 158);
  const nodes = [
    [365, 3],
    [422, 5],
    [479, 4],
    [536, 2],
  ].map(([x, n]) => Array.from({length: n}, (_, j) => [x, 158 + (j - (n - 1) / 2) * 45]));
  nodes.forEach((layer, i) => {
    if (i) for (const a of nodes[i - 1]) for (const b of layer) stroke([a, b], '#5186b6aa', 1.45);
  });
  const path = [nodes[0][1], nodes[1][upgrade ? 3 : 1], nodes[2][upgrade ? 3 : 0], nodes[3][+upgrade]];
  stroke(path, color, 3);
  nodes.forEach((layer, i) =>
    layer.forEach((p, j) => {
      const active = path[i] === p;
      dot(...p, active ? 9 : 6, active ? color : blue, active ? 15 : 4);
      if (active && i) packet(...path[i - 1], ...p, ice, (i + 1) / 3);
    }),
  );
  text('学生模型', 448, 291, 20, pale);
  ['普通处理', '立即升级'].forEach((out, i) => {
    const y = 99 + i * 118,
      active = i === +upgrade;
    const [x0, y0] = nodes[3][i];
    const ink = i ? amber : aqua;
    group(active ? 0.6 + 0.4 * close : 0.31, () => {
      stroke(
        [
          [x0, y0],
          [567, y0],
          [599, y],
        ],
        ink,
        2.5,
      );
      if (active) packet(567, y0, 599, y, ink);
      tag(out, 688, y, 166, ink, 65, 25);
      if (active) group(close, () => text('✓', 688, y - 57, 26, ink, 650));
    });
  });
}

function matrix() {
  const train = at(0.82, 0.9),
    add = at(2, 0.92);
  const cell = 13;
  text(beat < 2 ? '基座 W  ·  冻结' : '有效权重 W′', 157, 35, 22, beat < 2 ? blue : aqua);
  grid(54, 62, 16, 16, cell, cell, (i) => (i % 16 === Math.floor(i / 16) ? blue : '#4474ac'));
  text('4096 × 4096', 157, 295, 22, pale);
  group(0.27 + 0.73 * train, () => {
    text(beat < 2 ? '+' : '←', 302, 162, 32, pale);
    text('α / r', 362, 162, 26, aqua);
    text('×', 416, 162, 28, pale);
    const x = 461;
    const row = Math.min(15, Math.floor(add * 16));
    grid(x, 62, 2, 16, cell, cell, (i) =>
      i / 32 < train ? (beat === 2 && Math.floor(i / 2) === row ? ice : aqua) : line,
    );
    text('B', x + 12, 35, 25, aqua);
    text('×', 520, 162, 30, pale);
    grid(551, 151, 16, 2, cell, cell, (i) => (i / 32 < train ? amber : line));
    text('A', 655, 116, 25, amber);
    text('r = 16    /    131,072 个参数', 583, 295, 22, aqua);
    // Downsampled illustration of a two-factor update. Each row of B
    // combines rows of A; the frozen matrix underneath stays unchanged.
    if (beat >= 2) {
      grid(54, 62, 16, 16, cell, cell, (i) => {
        const r = Math.floor(i / 16),
          col = i % 16;
        const delta = Math.sin(r * 0.42) * Math.sin(col * 0.48) + Math.cos(r * 0.53) * Math.cos(col * 0.34);
        const alpha = clamp(add * 16 - r) * (0.27 + Math.abs(delta) * 0.32);
        return (
          (delta > 0 ? aqua : amber) +
          Math.round(255 * alpha)
            .toString(16)
            .padStart(2, '0')
        );
      });
      text('W′ = W + (α / r) BA', 620, 229, 21, ice);
      if (beat === 2) {
        stroke(
          [
            [271, 68 + row * cell],
            [450, 68 + row * cell],
          ],
          aqua + '88',
          2,
          [3, 6],
        );
        dot(271, 68 + row * cell, 5, ice, 8);
      }
    }
  });
}

function crop(kind) {
  const conflict = kind === 'labels',
    limit = at(0.8, 0.76);
  const shift = kind === 'length' ? at(2) : 0;
  const rows = conflict ? ['工单 A', '工单 B'] : ['老师', '学生'];
  const mark = conflict ? 428 : 454 + shift * 151;
  text(conflict ? '有效输入相同  ·  目标不同' : '原文留存   /   有效输入', 400, 31, 24, pale);
  rows.forEach((name, i) => {
    const y = 83 + i * 104;
    text(name, 75, y + 26, 22);
    const color = i ? amber : aqua;
    rect(144, y, 462, 53, '#284970', line);
    text('收到异常登录提醒', 274, y + 26, 22);
    group(conflict || i ? 1 - 0.89 * limit + 0.89 * shift : 1, () => {
      rect(455, y, 151, 53, color + '28', color);
      text(conflict ? (i ? '持续扣费' : '本人登录') : '持续扣费', 530, y + 27, 21, color);
    });
    text(conflict ? (i ? '升级' : '普通') : i && limit - shift > 0.25 ? '？' : '升级', 693, y + 26, 24, color);
  });
  group(limit, () =>
    stroke(
      [
        [mark, conflict ? 59 : 157],
        [mark, 262],
      ],
      amber,
      3,
      [7, 6],
    ),
  );
  text(
    conflict
      ? ['校验 JSON · 枚举 · 解释', '截断后只剩相同前缀', '排除冲突，留存清单'][beat]
      : ['稳定 ID  +  原文', '决定性证据被截断', 'P50  ·  P90  ·  P95  ·  P99  ·  最大值'][beat],
    400,
    293,
    22,
    beat === 1 ? amber : aqua,
  );
}
function split() {
  const names = ['Train', 'Dev', 'Test', '外部集'];
  const colors = [blue, aqua, amber, purple];
  range(4, (i) => {
    const x = 127 + 182 * i;
    text(names[i], x, 44, 24, colors[i]);
    rect(x - 76, 75, 152, 170, colors[i] + '14', colors[i] + '99', 12);
    range(3, (j) => {
      const k = i * 3 + j;
      const f = at(i === 3 ? 0 : 1.1 + j * 0.24, 0.68);
      const cx = (100 + (k % 5) * 101) * (1 - f) + x * f;
      const cy = (93 + Math.floor(k / 5) * 62) * (1 - f) + (108 + j * 52) * f;
      rect(cx - 60, cy - 20, 120, 40, dark, colors[i], 7);
      range(2, (n) => rect(cx - 49 + 54 * n, cy - 10, 43, 20, colors[i]));
    });
    if (beat >= 2) text(['学习', '选型', '验收', '泛化'][i], x, 282, 23, ice);
  });
  if (beat < 2) text(beat ? '近似表述随事件整组移动' : '先隔离外部评测', 400, 288, 22, aqua);
}
function sample() {
  const keys = ['system', 'instruction', 'input', 'output'];
  const vals = ['学生指令', '有效正文', '""', '{"route":"立即升级"}'];
  range(4, (i) => {
    const y = 56 + 60 * i;
    const color = [purple, blue, pale, aqua][i];
    text(keys[i], 220, y, 24, color, 600, 183, 'right');
    arrow(248, y, 330, y, color, at(i * 0.15, 0.35));
    tag(vals[i], 529, y, 360, color, 48, 21);
    if (!i && beat > 0) text('v2', 747, y, 22, aqua);
  });
  if (beat === 2) {
    bar(350, 277, 360, 15, [
      [0.39, aqua],
      [0.61 * at(2), amber],
    ]);
    text('标签  +  解释', 224, 285, 21, ice);
  } else text(beat ? '重新生成训练文件' : '字段映射', 400, 294, 21, pale);
}
function pack() {
  const q = at(1, 0.85);
  text('序列容量', 400, 33, 24, ice);
  [6, 4, 2].forEach((count, j) => {
    const x = 90,
      y = 75 + 65 * j;
    grid(x, y, 12, 1, 52, 45, '#294769', 5);
    const dest = [0, 6, 10][j];
    grid(x + dest * 52 * q, y - 65 * j * q, count, 1, 52, 45, [blue, aqua, amber][j], 5);
  });
  group(q, () =>
    [6, 10].forEach((n) =>
      stroke(
        [
          [88 + 52 * n, 64],
          [88 + 52 * n, 128],
        ],
        ice,
        2.5,
      ),
    ),
  );
  text(
    ['填充位', '保留文档边界和掩码', '有效 token  /  更新步数  /  吞吐', '长序列  →  梯度检查点'][beat],
    400,
    288,
    22,
    aqua,
  );
}
function balance() {
  range(2, (i) => {
    const x = 64 + i * 381;
    text('训练集 ' + (i ? 'B' : 'A'), x + 145, 33, 24, ice);
    grid(x, 62, 10, 10, 30, 20, (j) => {
      if (j < 80) return '#4678ad';
      return i
        ? t > 2 + (j - 80) * 0.03
          ? [amber, aqua, purple, ice][Math.floor((j - 80) / 5)]
          : amber
        : j < 96 && at(1 + (j - 80) * 0.025)
          ? '#ff8675'
          : amber;
    });
    text(
      i && beat >= 2 ? '不同判定证据' : !i && beat >= 1 ? '16 条同模板' : '普通 80   /   升级 20',
      x + 147,
      288,
      22,
      i ? aqua : amber,
    );
  });
}
function predict() {
  // Show the prefix passed to the model at each step, without implying
  // that these text fragments are the tokens of a particular tokenizer.
  const variants = ['普通处理','立即升级'];
  text('同一张工单    /    本人在新设备登录',400,28,22,pale);
  variants.forEach((answer,i)=>{
    const y=96+117*i;
    text(i?'生成':'训练',73,y,23,ice);
    const fragments=['{','"route"',':','"'+answer+'"','}'];
    const widths=[60,142,54,190,60];
    let x=145;
    fragments.forEach((val,j)=>{
      const f=at(i+j*.155,.31);
      const color=i&&j>=3?amber:i?blue:aqua;
      const w=widths[j];
      group(.16+.84*f,()=>{
        tag(val,x+w/2,y,w,color,55,22);
        if(j<4)arrow(x+w+2,y,x+w+24,y,color,f);
      });
      x+=w+28;
    });
  });
  if(beat===2){
    arrow(568,248,712,248,amber,at(2,.55));
    text('错误答案也会进入后续输入',400,290,22,amber);
  } else text(beat?'沿自己的输出继续生成':'给定正确前文，预测下一项',400,290,22,pale);
}

function cut() {
  const pieces = [200, 850, 100, 20],
    colors = [purple, blue, aqua, amber];
  const ratio = 676 / 1170,
    x = 62;
  text('200    +    850    +    100    +    20    =    1,170', 400, 37, 26, ice);
  ['模板', '正文', '答案', '结束'].forEach((name, i) => text(name, 139 + i * 173, 87, 22, colors[i]));
  const reserved = at(2, 0.68);
  const limit = at(1, 0.64);
  bar(
    x,
    131,
    676,
    62,
    pieces.map((size, i) => [(size - (i === 1 ? 146 * reserved : 0)) / 1170, colors[i]]),
  );
  const edge = x + ratio * 1024;
  group(limit, () => {
    rect(edge, 124, 146 * ratio, 78, '#091629b3', amber, 0);
    stroke(
      [
        [edge, 105],
        [edge, 211],
      ],
      amber,
      3,
      [7, 5],
    );
    text('1,024', edge, 235, 24, amber);
  });
  text(['完整序列', '尾部丢失 146 token', '保住答案，再检查正文证据'][beat], 400, 287, 24, aqua);
}
function recall() {
  // Each row is one complete confusion matrix from §14.1. Reveal cells
  // instead of mixing an intermediate count with a finished percentage.
  const models = [
    ['全判普通',0,0],
    ['模型 A',40,30],
    ['模型 B',65,55],
  ];
  const [name,tp,fp]=models[Math.min(beat,2)];
  if(beat===3){
    text('同样答对 910 / 1,000 张',400,32,24,pale);
    const metrics=[
      ['召回率',(hit)=>hit/100],
      ['精确率',(hit,falseAlarm)=>hit/(hit+falseAlarm)],
      ['升级 F1',(hit,falseAlarm)=>2*hit/(100+hit+falseAlarm)],
    ];
    metrics.forEach(([title,calc],i)=>{
      const x=155+245*i;
      text(title,x,276,22);
      models.slice(1).forEach(([model,hit,falseAlarm],j)=>{
        const val=calc(hit,falseAlarm), ink=j?aqua:blue;
        const h=val*173*at(3+i*.13+j*.12,.45);
        const center=x-52+104*j;
        rect(center-29,210-h,58,h,ink);
        text(model,center,232,18,ink);
        group(at(3+i*.13+j*.12+.2,.35),()=>text((val*100).toFixed(2)+'%',center,188-h,21,ink,650,102));
      });
    });
    return;
  }
  text('应升级的 100 张工单',202,32,23,pale);
  const f=at(beat,.6);
  grid(63,62,10,10,29,21,i=> i>=Math.round(100*f)?line:i<tp?aqua:amber,4);
  group(f,()=>{
    text('命中 '+tp,122,293,22,aqua);
    text('漏检 '+(100-tp),283,293,22,amber);
  });
  text(name,580,43,25,ice);
  text((tp+900-fp)/10+'%',578,104,53,ice,650);
  text('准确率',580,153,21,pale);
  text('误报 '+fp+'     正确判普通 '+(900-fp),580,204,22,amber);
  text('召回率    '+tp+' / 100 = '+tp+'%',580,253,21,aqua);
  const precision=tp+fp?'精确率    '+tp+' / '+(tp+fp)+' = '+(100*tp/(tp+fp)).toFixed(2)+'%':'没有预测为升级的工单';
  text(precision,580,291,21,pale,550,382);
}

function pair() {
  // Consistent with the two sets of totals; this is an illustrative pairing,
  // not a claim that the per-ID changes follow from those totals.
  text('同一批 1,000 张工单   /   配对示例',400,25,23,pale);
  text('模型 A',122,73,21,blue);
  text('模型 B',671,73,21,aqua);
  const y=[124,224];
  const pairs=[
    [0,0,860,'都对',blue],[1,1,40,'都错',purple],
    [1,0,50,'修复',aqua],[0,1,50,'退化',amber],
  ];
  pairs.forEach(([from,to,n,title,color],i)=>{
    const q=at([0,.25,1,1.32][i],.55);
    group(q,()=>{
      const x1=196,x2=594;
      const pts=Array.from({length:41},(_,j)=>{
        const r=j/40;
        return [x1+(x2-x1)*r,y[from]+(y[to]-y[from])*r+(i<2?(from?29:-29):0)*Math.sin(Math.PI*r)];
      });
      stroke(pts.slice(0,1+Math.floor(40*q)),color,2+Math.sqrt(n)*.26);
      const p=pts[Math.floor((t*40+i*11)%40)];
      dot(...p,4,color,7);
      const [x,cy]=pts[[20,20,31,9][i]];
      tag(title+' '+n,x,cy,110,color,37,18);
    });
  });
  range(2,i=>{
    tag((i?'错  ':'对  ')+(i?90:910),122,y[i],141,blue);
    tag((i?'错  ':'对  ')+(i?90:910),671,y[i],141,aqua);
  });
  text(['按工单 ID 配对','修复和退化各占 5%','(50 − 50) / 1,000 = 0','按工单组配对重采样，估计差值区间'][beat],400,294,22,ice);
}
function factor() {
  const positions = [
    [261, 120],
    [588, 120],
    [261, 228],
    [588, 228],
  ];
  text('原数据', 261, 36, 22, pale);
  text('边界替换', 588, 36, 22, pale);
  text('原学习率', 97, 120, 20, pale);
  text('新学习率', 97, 228, 20, pale);
  positions.forEach(([x, y], i) =>
    group(0.27 + 0.73 * at([0, 1, 1.36, 2][i]), () => {
      tag('ABCD'[i], x, y, 120, [blue, aqua, amber, purple][i], 56, 28);
    }),
  );
  arrow(333, 120, 512, 120, aqua, at(1));
  arrow(261, 157, 261, 193, amber, at(1.36));
  arrow(333, 228, 512, 228, aqua, at(2));
  arrow(588, 157, 588, 193, amber, at(2));
  text('B − A', 423, 92, 19, aqua);
  text('D − C', 423, 202, 19, aqua);
  text(beat < 3 ? '横向看数据，纵向看学习率' : '主指标   /   守门指标   /   回滚条件', 400, 296, 21, ice);
}

function demo() {
  if (beat < 2) {
    text('prepare   /   两层教学网络', 400, 31, 24, pale);
    icon('data', 115, 145, blue);
    text('历史 96 条', 115, 233, 23, blue);
    arrow(186, 145, 301, 145, blue, at(0));
    packet(186, 145, 301, 145);
    stack(400, 179, 163, 4, aqua, 21, 1);
    text('冻结基座', 400, 256, 23, aqua);
    group(0.22 + 0.78 * at(1), () => {
      tag('Dev   16 组', 641, 99, 201, amber, 56);
      tag('Test   16 组', 641, 188, 201, purple, 56);
      text('每组两种表述', 641, 256, 21, ice);
    });
    return;
  }
  text('train     /     batch 8 × 160 步', 400, 33, 24, pale);
  const base = 48;
  ['A', 'B', 'C'].forEach((name, i) => {
    const y = 83 + 82 * i;
    text(name, 82, y + 16, 24);
    bar(125, y, 395, 31, [
      [base / 72, blue],
      [i === 1 ? at(2) / 3 : 0, amber],
    ]);
    text(i === 1 ? '48 + 24' : '48', 177, y + 16, 20, dark, 650);
    group(i === 2 ? at(3) : 1, () =>
      text(i === 2 ? 'LR 0.36' : 'LR 0.12', 631, y + 16, 25, i === 2 ? amber : aqua));
  });
}
function dev() {
  const counts = [22, 30, 24], f1 = ['50.00','88.89','66.67'];
  const loss = [0.0321,0.0171,0.0061];
  text(['第 0 步   /   ΔW = 0，三组起点相同','边界样本曝光次数   /   总曝光 1,280 次',
    '第 160 步   /   训练 Loss','Dev 答对数   /   边界 F1'][beat],400,29,23,pale);
  ['A 基线','B 补样','C 调学习率'].forEach((name,i)=>{
    const y=88+i*65, color=[blue,aqua,amber][i];
    text(name,171,y,21,color,600,162,'right');
    if(beat===0||beat===3){
      const initial=beat===0;
      const count=initial?22:counts[i];
      const n=initial?Math.round(22*at(0,.55)):22+Math.round((count-22)*at(3,.58));
      grid(202,y-21,16,2,20,23,j=>j<n?color:line,3);
      text(n+'/32',579,y,22,color);
      if(n===count)text((initial?'44.44':f1[i])+'%',706,y,22,color);
    }else{
      const val=beat===1?(i===1?416:0):loss[i];
      const q=at(beat,.55);
      bar(196,y-13,395,26,[[val*q/(beat===1?1280:.033),color]]);
      group(q,()=>text(beat===1?val:val.toFixed(4),672,y,24,color));
    }
  });
  if(beat===3)rect(30,125,740,55,aqua+'14',aqua,12);
  text(['训练后核验    W 不变，A 和 B 均更新','仅 B 接触边界样本','C 修复 2 条    ·    不同配方的训练损失不可直接比较','B 修复 8 条，退化 0 条    →    锁定 B'][beat],400,286,21,beat===2?amber:aqua,550,748);
}

function test() {
  text('Test    /    32 张工单    ·    种子 23',400,26,23,pale);
  text('普通 16',287,70,22,blue);
  text('边界 16',557,70,22,aqua);
  // Pair the same tickets in each row, sorted by the outcome under A.
  const corrected=Math.round(9*at(.18,.65));
  ['A','B'].forEach((label,i)=>{
    const y=96+i*100, fixed=i?corrected:0;
    text(label,87,y+28,26);
    grid(161,y,8,2,32,30,blue,5);
    grid(429,y,8,2,32,30,j=>{
      if(j<5+fixed)return aqua;
      return j<8?amber:purple;
    },5);
    text((21+fixed)+'/32',739,y+26,21,ice);
  });
  if(beat===1||beat===2){
    const miss=beat===1, color=miss?amber:purple;
    const x=miss?589:429,y=miss?93:123;
    const count=miss?3:8, fixes=miss?3:6;
    rect(x-3,y,count*32-1,31,color+'33',color,4);
    range(fixes,j=>{
      const q=at(beat+j*.07,.38);
      arrow(x+13+j*32,158,x+13+j*32,189,color,q);
      group(q,()=>rect(x+j*32-2,y+101,31,29,aqua+'33',ice,4));
    });
  }
  text(['修复 '+corrected+'    /    退化 0','边界漏检    3 → 0','边界误报    8 → 2','合成工单  ·  单个种子  ·  仍需复验'][beat],
    400,285,24,[ice,amber,purple,aqua][beat]);
}

playLesson(scenes, {
  ticket: () => ticket(),
  matrix,
  contract() {
    const f = at(0.88, 0.68);
    range(3, (i) => {
      const y = 82 + 72 * i;
      group(i === 1 ? 1 : 1 - 0.83 * f, () =>
        tag(['批次 ID', '单条正文', '审查过程'][i], 145, y, 194, i === 1 ? aqua : blue),
      );
    });
    arrow(250, 154, 350, 154, aqua, f);
    stack(419, 171, 113, 3, blue, 17, 1);
    packet(257, 154, 359, 154);
    group(0.35 + 0.65 * f, () => {
      tag('{"route":"普通处理"}', 636, 153, 274, aqua, 68, 22);
      text(beat >= 2 ? '枚举  ·  类型  ·  互斥' : '单个对象', 636, 225, 21, pale);
    });
    text(
      beat === 3 ? '训练与推理共用输入规则' : '老师批量标注      →      学生单条输出',
      400,
      290,
      23,
      ice,
    );
  },
  length: () => crop('length'),
  labels: () => crop('labels'),
  split,
  more: () =>
    flow([
      ['FN', '漏检', '查正例'],
      ['FP', '误报', '查难负例'],
      ['data', '独立补样', '边界两侧'],
      ['chart', '固定验证集', '收益和回退'],
    ]),
  sft: sample,
  batch() {
    text('每卡 batch   ×   累积次数   ×   并行副本', 400, 35, 24, pale);
    range(8, (i) => {
      const x = 93 + i * 78;
      grid(x, 87, 1, 2, 60, 52, i / 10 < t ? aqua : line, 7);
      text(i + 1, x + 25, 213, 20, pale);
    });
    text(['2 × 8 × 1 = 16', '16 × 数据并行副本数', '前向 → 反向 → 写入检查点'][beat], 400, 277, 27, aqua);
  },
  pack,
  gpu: () =>
    flow(
      [
        ['lens', '核对 PID', '释放显存'],
        ['model', '训练 → 评测', '检查存盘'],
        ['file', '恢复保活', '日志与退出码'],
      ],
      '单卡顺序执行',
    ),
  layers: () =>
    flow([
      ['check', '运行正确', '解析与加载'],
      ['≈', '蒸馏保真', '同版老师'],
      ['lens', '泛化与分组', '人工真值 · 来源'],
      ['chart', '生成验证', 'Loss ↓ ≠ 准确率 ↑'],
    ]),
  load: () =>
    flow([
      ['model', '裸基座', '同一输入'],
      ['ΔW', '适配器', '键匹配 · 非零'],
      ['{ }', '原始输出', '转义与截断'],
    ]),
  record: () =>
    flow([
      ['data', '数据版本', '切分清单'],
      ['model', '模型版本', '配置和种子'],
      ['file', '评测记录', '预测与错例'],
    ]),
  gold() {
    text('人工复核   /   1,000 条', 400, 34, 26, ice);
    grid(
      68,
      75,
      50,
      20,
      13.35,
      8.7,
      (j) => {
        if (beat === 0) return blue;
        if (j < 300) return purple;
        return beat >= 2 && j - 300 < 7 * at(2) ? amber : aqua;
      },
      2,
    );
    if (beat) {
      text('Dev 300', 153, 280, 23, purple);
      text('Test 700', 369, 280, 23, aqua);
    }
    if (beat >= 2) text('1% → 约 7 条', 619, 280, 23, amber);
  },
  review: () =>
    flow([
      ['2', '独立标注', '保留证据'],
      ['≠', '分歧仲裁', '单列多解'],
      ['lens', '分组盲审', '包含都对'],
      ['file', '同版复算', '新旧模型'],
    ]),
  balance,
  boundary: () => ticket(true),
  predict,
  knobs() {
    const setting = [
      ['0.5×', '1×', '2×'],
      ['r = 16', '→', 'r = 32'],
      ['32 / 16', '2', '64 / 32'],
      ['模块', '正则', '量化'],
    ][beat];
    text(['学习率扫描', '固定目标模块', '标准缩放 α / r', '分别做对照'][beat], 400, 40, 24, pale);
    setting.forEach((label, i) => {
      const color = [blue, aqua, amber][i],
        x = 163 + i * 237;
      const layers = beat === 0 ? [2, 4, 8][i] : beat < 3 ? [3, 0, 6][i] : 4;
      if (layers) stack(x, 189, 132, 1 + (layers - 1) * at(beat + i * 0.09), color, 14, 1);
      else text(beat === 1 ? '→' : '=', x, 153, 40, ice);
      text(label, x, 272, 26, color);
    });
  },
  cut,
  steps() {
    const fixed = beat === 2;
    plot(
      [
        ['batch 16', fixed ? 8192 : 256, fixed ? '8,192 次' : '256 步', blue],
        ['batch 32', fixed ? 16384 : 128, fixed ? '16,384 次' : '128 步', aqua],
      ],
      fixed ? 16384 : 256,
      fixed ? '固定 512 步   /   样本曝光' : '固定一轮   /   4,096 条',
      fixed ? '曝光翻倍' : '步数减半',
      fixed ? 2 : 0,
      fixed ? 0.1 : 1,
    );
  },
  metric: () =>
    flow([
      ['{ }', '全量分母', '非法算错'],
      ['lens', '合法行', '单看语义'],
      ['Σ', '汇总计数', 'micro F1'],
      ['÷', '逐类平均', 'macro F1'],
    ]),
  recall,
  pair,
  teacher: () =>
    flow([
      ['≈', '各自老师', '模仿程度'],
      ['check', '共同人工参考', '任务质量'],
      ['lens', '老师新改对', '学生跟进'],
    ]),
  stable: () =>
    flow([
      ['model', '推理复跑', '同 ID 对比'],
      ['chart', '训练重跑', '多种子波动'],
      ['data', '分布变化', '独立切片'],
    ]),
  diagnose: () =>
    flow([
      ['lens', '链路审计', '覆盖和梯度'],
      ['data', '小集短跑', '16 – 32 条'],
      ['file', '归因错例', '三种输入'],
      ['chart', '检查过拟合', '早停与去重'],
    ]),
  factor,
  demo,
  dev,
  test,
  config,
  distribution,
  fix,
  accept,
  trace,
});

function config() {
  text('示例基线    /    SFT + LoRA', 400, 29, 23, pale);
  const knobs = [
    ['rank', '16'],
    ['α', '32'],
    ['dropout', '0.05'],
    ['学习率', '1e−4'],
    ['epoch', '2 – 3'],
  ];
  knobs.forEach(([name, value], i) => {
    const x = 105 + i * 148;
    const q = at([0, 0.3, 1, 2, 2.35][i]);
    group(0.25 + 0.75 * q, () => {
      c.beginPath();
      c.arc(x, 136, 51, 0, Math.PI * 2);
      c.lineWidth = 6;
      c.strokeStyle = line;
      c.stroke();
      if (q > 0) {
        c.beginPath();
        c.arc(x, 136, 51, -Math.PI / 2, Math.PI * (2 * q - 0.5));
        c.strokeStyle = aqua;
        c.stroke();
      }
      text(value, x, 136, 26, ice);
      text(name, x, 223, 21, pale);
    });
  });
  text(['标准缩放 α / r = 2', '核对模块，只在适配分支随机失活', '先看短跑表现', '验证集选 checkpoint'][beat], 400, 289, 22, aqua);
}
function distribution() {
  const q = at(1, 0.9) - at(3, 0.7);
  text(
    ['线上自然分布', '训练侧提高曝光', '损失按哪些 token 计算？', '回到自然流量验收'][beat],
    400,
    34,
    24,
    ice,
  );
  grid(85, 74, 20, 5, 32, 33, (i) => (i % 20 === 0 || i < 20 * q ? amber : blue), 5);
  text(
    beat === 2
      ? '样本次数  ≠  监督 token 数  ≠  字段权重'
      : q > 0
        ? '训练采样示意'
        : '普通 95     /     升级 5',
    400,
    280,
    23,
    q > 0 ? amber : aqua,
  );
}
function fix() {
  const questions = ['老师判错', '缺少边界样本', '干净小集学不会', '仅上线退步'];
  const actions = ['盲审与重标', '训练侧补正反例', '查梯度和优化', '对齐模板与解码'];
  const cols = [amber, blue, purple, aqua];
  questions.forEach((name, i) => {
    const y = 51 + i * 73,
      color = cols[i];
    group(beat === i ? 1 : i < beat ? 0.6 : 0.28, () => {
      text(name, 284, y, 23, ice, 550, 255, 'right');
      arrow(310, y, 454, y, color, at(i));
      if (beat === i) packet(310, y, 454, y, color);
      tag(actions[i], 611, y, 254, color, 47);
    });
  });
}
function accept() {
  text('原文示例   /   预设验收门槛', 400, 34, 23, ice);
  [aqua, amber].forEach((color, i) => {
    const y = 109 + i * 85,
      x = i ? 374 : 614;
    text(['召回率', '精确率'][i], 108, y, 22, color);
    stroke(
      [
        [182, y],
        [732, y],
      ],
      line,
      5,
    );
    stroke(
      [
        [464, y - 20],
        [464, y + 20],
      ],
      pale,
      1.8,
    );
    group(at(i), () => {
      dot(x, y, 8, color, 10);
      arrow(x, y, 726, y, color, at(i, 0.8));
      text(i ? '−3 pp' : '+5 pp', x, y - 29, 21, color);
    });
  });
  text(
    ['召回增幅 ≥ 5 个百分点', '精确率降幅 ≤ 3 个百分点', '样本不足 → 扩大盲测', '方案变更 → 新的独立测试集'][
      beat
    ],
    400,
    280,
    23,
    pale,
  );
}
// Reproduced from the article's Python demo (seed 23, fit.json → trace).
function trace() {
  const xs = [0, 40, 80, 160];
  const values = [
    [0.4444, 0.4444, 0.4444, 0.5],
    [0.4444, 0.8, 0.8889, 0.8889],
    [0.4444, 0.4706, 0.5, 0.6667],
  ];
  const f = at(0.6, 1.62);
  text('Dev    /    边界 F1    ·    种子 23', 400, 26, 23, ice);
  const point = (step, val) => [113 + step * 3.32, 236 - (val - 0.4) * 313];
  [0.4, 0.6, 0.8].forEach((v) => {
    const [x, y] = point(0, v);
    stroke(
      [
        [x, y],
        [650, y],
      ],
      line,
      1,
      [5, 6],
    );
    text(v * 100 + '%', 66, y, 18, pale);
  });
  xs.forEach((step) => text(step, point(step, 0)[0], 263, 18, pale));
  values.forEach((row, i) => {
    const color = [blue, aqua, amber][i];
    const points = [point(0, row[0])];
    range(3, (j) => {
      const q = clamp((160 * f - xs[j]) / (xs[j + 1] - xs[j]));
      if (q > 0) points.push(point(xs[j] + (xs[j + 1] - xs[j]) * q, row[j] + (row[j + 1] - row[j]) * q));
    });
    stroke(points, color, 3);
    points.forEach((p) => dot(...p, 5, color));
    group(at(2, 0.24), () => {
      text(
        'ABC'[i] + '  ' + (row[3] * 100).toFixed(2) + '%',
        719,
        point(160, row[3])[1],
        19,
        color,
        650,
        128,
      );
    });
  });
  text(
    [
      'prepare   →   train      /      封存 Test',
      '优化步',
      'B − A 看补样      C − A 看学习率',
      'test  --candidate B',
    ][beat],
    400,
    300,
    20,
    aqua,
  );
}
