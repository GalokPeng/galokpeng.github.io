const report = document.querySelector('.ranking-report');
const $ = selector => report.querySelector(selector);
const $$ = selector => report.querySelectorAll(selector);
const data = JSON.parse($('#data').textContent);
const get = id => data.find(x => x.id === Number(id));
const english = () => document.documentElement.lang === 'en';
const local = (zh, en) => english() ? en : zh;
const fmt=n=>n.toLocaleString('en-US'), icon=id=>'<svg aria-hidden="true" class="ic"><use href="#'+id+'"/></svg>';
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const zhLabels=['累计榜','近 8 期','Agent 工作流','Agent 开发','文档办公','全部'], counts=[30,10,15,13,5,63], note=[
'','以首批 600 项的 8 个周安装量之和排名，末期可能不完整。','skills.sh 工作流专题与首批 600 项的交集，按累计安装量排序。','从首批 600 项中选取 13 个开发与运维技能，按累计安装量排序。','选取 Anthropic 的 5 个文档技能，按累计安装量排序。','合并五个榜单并去重，按这 63 项的累计安装量排序。'];
const zhStatuses=['通过','有警告','未通过'], audits=['Gen Agent Trust Hub','Socket','Snyk'], providers=['agent-trust-hub','socket','snyk'];
const enLabels = ['All time', '8 weeks', 'Workflows', 'Development', 'Office', 'All'];
const enNotes = [
  '',
  'Top 10 of the first 600 skills by installs over eight weeks. The last week may be incomplete.',
  'Skills in both the skills.sh workflows topic and the first 600 results, sorted by total installs.',
  '13 development and operations skills from the first 600 results, sorted by total installs.',
  'Five Anthropic document skills, sorted by total installs.',
  'All 63 distinct skills across the five lists, sorted by total installs.'
];
const paths={
 search:'<circle cx="10" cy="11" r="6.6"/><path d="m15 16 5.3 5.3M18 2v6m-3-3h6"/>',
 screen:'<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M2 9h20M5 6.5h.2m2.8 0h.2M7 14h5m-2.5-2.5v5"/>',
 web:'<circle cx="11" cy="11" r="9"/><path d="M2.5 11h12M11 2Q4 11 11 20M11 2q3.5 4 3.6 8M14 14l8 2-3.5 2-1.8 3.5Z" fill="none"/>',
 term:'<rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="m6 8 4 4-4 4m7 0h4.5"/>',
 film:'<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M2 8h20M7 4l3 4m3-4 3 4M10 12l4 2.5L10 17Z"/>',
 photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.6"/><path d="m4 18 5-5 3 3 4.5-6 4.5 6"/>',
 blocks:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/><path d="M17.5 3v7M14 6.5h7"/>',
 chat:'<path d="M4.5 4h15Q22 4 22 7v9q0 2-2.5 2H10l-5.5 3v-3Q2 18 2 15V7q0-3 2.5-3ZM7 9h10M7 13h6"/>',
 flow:'<rect x="8" y="2" width="8" height="6" rx="1.6"/><rect x="2" y="16" width="7" height="6" rx="1.6"/><rect x="15" y="16" width="7" height="6" rx="1.6"/><path d="M12 8v4M5.5 16v-4h13v4"/>',
 checks:'<path d="M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 12l3 3 7-7"/>',
 code:'<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
 doc:'<path d="M5 2h9l5 5v15H5zm9 0v6h5M9 12h6M9 16h5"/>',
 send:'<path d="M3 6h16l-4-4m4 4-4 4M21 18H5l4-4m-4 4 4 4"/>',
 bot:'<rect x="3" y="7" width="18" height="14" rx="4"/><path d="M12 7V3m-2 0h4M8 12v2m8-2v2m-6 3h4"/>',
 table:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20m-20 5h20M9 9v11"/>',
 cloud:'<path d="M6 19a4.5 4.5 0 0 1-.5-9c.5-8 12.5-8 13 0a4.5 4.5 0 0 1-.5 9Z"/>'
};
const shapes={1:'search0',2:'web1',3:'term2',4:'film4',5:'photo3',6:'chat1',7:'blocks0',8:'doc2',9:'flow0',10:'checks1',11:'chat3',12:'screen4',13:'blocks2',14:'send0',15:'screen1',16:'checks3',17:'film0',18:'flow1',19:'code2',20:'doc3',21:'search4',22:'code0',23:'checks2',24:'code1',25:'film5',26:'term0',27:'chat0',28:'doc1',29:'bot0',30:'flow2',60:'bot2',62:'doc1',68:'code0',69:'cloud1',70:'send2',71:'flow3',72:'checks0',73:'blocks1',74:'search2',77:'film3',120:'film1',126:'photo2',142:'chat4',145:'blocks3',173:'search1',188:'doc0',193:'checks1',195:'code3',196:'checks0',202:'flow2',207:'bot3',211:'screen3',215:'flow0',218:'code1',219:'send1',222:'doc4',224:'doc0',232:'table1',284:'blocks4',292:'bot3',350:'doc2',382:'web2',483:'code5'};
const pairs=[['#eaf1ff','#315feb'],['#e2f7f4','#008c80'],['#f0ebff','#8054da'],['#fff1df','#d77513'],['#ffebf2','#d24e84'],['#ebf0f8','#526582']];
function emblem(x){
 const k=shapes[x.id], [bg,c]=pairs[+k.slice(-1)];
 return '<span class="emblem" style="background:'+bg+';color:'+c+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">'+paths[k.slice(0,-1)]+'</svg></span>'
}
function medal(n){
 if(n>3)return '<span class="position">'+n+'</span>';
 let [b,c,t]=[['#ffcb5a','#da9613','#895100'],['#d4dfed','#97a9c3','#435978'],['#f5c4a0','#d69362','#874b25']][n-1];
 return '<svg viewBox="0 0 38 36" class="medal" role="img" aria-label="'+local('第 '+n+' 名','Rank '+n)+'"><path d="M10 19h18l3 14-12-5-12 5z" fill="'+c+'"/><circle cx="19" cy="15" r="13.5" fill="'+c+'"/><circle cx="19" cy="14.2" r="13" fill="'+b+'"/><circle cx="19" cy="14.2" r="10.2" stroke="white" stroke-opacity=".7" fill="none"/><text x="19" y="19.4" text-anchor="middle" font-size="15" font-weight="800" fill="'+t+'">'+n+'</text></svg>'
}
function spark(x){
 const a=x.wk, hi=Math.max(...a),lo=Math.min(...a),span=Math.max(hi-lo,hi*.18,1);
 const points=a.map((v,i)=>[2+i*15,5+26*(hi-v)/span]), d='M'+points.map(([i,j])=>i+' '+j.toFixed(1)).join(' L'), gid='g'+x.id;
 const desc=local('周安装量依次为 ','Weekly installs: ')+a.map(fmt).join(local('、',', '));
 return '<svg role="img" aria-label="'+desc+'" viewBox="0 0 110 38" class="spark"><title>'+desc+'</title><defs><linearGradient id="'+gid+'" x2="0" y2="1"><stop stop-color="#6090ff" stop-opacity=".23"/><stop offset="1" stop-color="#b4ccff" stop-opacity=".04"/></linearGradient></defs><path d="'+d+' V37H2Z" fill="url(#'+gid+')"/><path d="'+d+'" stroke="#4a78f4" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none"/><circle cx="107" cy="'+points[7][1]+'" r="2.6" fill="#416df3"/></svg>'
}
const badge=x=>'<span class="badge l'+x.level+'">'+local(zhStatuses[x.level],['Passed','Warning','Failed'][x.level])+'</span>';
let tab=0,shown=[],prevTab=null;
const q=$('#q'),type=$('#type'),repo=$('#repo'),audit=$('#audit'),filters=$('#filters'),filterBtn=$('#filterbtn');
for(const [el,field,label] of [[type,'cat','全部分类'],[repo,'repo','全部仓库']]){
 el.add(new Option(label,''));[...new Set(data.map(x=>x[field]))].sort((a,b)=>a.localeCompare(b,local('zh','en'))).forEach(t=>el.add(new Option(t,t)))
}
const tabs = $('#tabs');


function applyLanguage() {
  q.placeholder = local('搜索技能、用途或仓库','Search skills or repos');
  type.options[0].text = local('全部分类','All categories');
  repo.options[0].text = local('全部仓库','All repositories');
  tabs.innerHTML = local(zhLabels, enLabels).map((label, i) =>
    '<button data-tab="'+i+'">'+label+'<small>'+counts[i]+'</small></button>'
  ).join('');
  render();
}
document.addEventListener('indexlanguagechange', applyLanguage);
function render(){
 const labels = local(zhLabels, enLabels);
 const notes = local(note, enNotes);
 const recent=tab===1, field=recent?'recent':'total',term=q.value.trim().toLowerCase();
 $$('#tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===tab));
 const items=data.filter(x=>tab===5||x.tags.includes(tab)).sort((a,b)=>b[field]-a[field]||a.id-b.id);
 const filterCount=[type,repo,audit].filter(e=>e.value!=='').length;
 filterBtn.classList.toggle('set',filterCount>0);
 const all=items.map((x,j)=>({...x,rank:j+1}));
 shown=all.filter(x=>(!type.value||type.value===x.cat)&&(!repo.value||repo.value===x.repo)&&(!audit.value||Number(audit.value)===x.level)&&term.split(/\s+/).every(w=>[x.name,x.repo,x.cat,x.brief,x.use].join(' ').toLowerCase().includes(w)));
 const metric=recent?local('8 期安装量','8 weeks'):local('累计安装量','Installs');$('#metric').textContent=metric;
 const status=[term?local('搜索','Search ' )+'“'+q.value.trim()+'”':'',type.value,repo.value,audit.value?audit.selectedOptions[0].text:''].filter(Boolean).join(' / ');
 const c=$('#context');c.hidden=!(notes[tab]||status);
 const matches = local('，匹配 '+shown.length+' 项，保留榜内名次。',' · '+shown.length+' matches, original ranks shown.');
 c.innerHTML = status ? '<span>'+esc(status)+matches+'</span><button class="reset clear">'+local('重置筛选','Reset filters')+'</button>' : icon('info')+'<span>'+notes[tab]+'</span>';
 $('.p-title').textContent = labels[tab]+' · '+metric+local('降序 · '+shown.length+' 项',' descending · '+shown.length+' skills');
 $('#tbody').innerHTML=shown.map(x=>'<tr data-id="'+x.id+'"><td>'+medal(x.rank)+'</td><td><div class="line">'+emblem(x)+'<div class="names"><button class="skill '+(x.name.length>=23?'long':'')+'" aria-label="'+local('查看 '+x.name+' 详情', 'View '+x.name+' details')+'">'+x.name+'</button><span class="repository">'+x.repo+'</span></div></div></td><td class="brief">'+x.brief+'</td><td class="num"><span class="vol">'+fmt(x[field])+'</span><span class="gauge"><i style="width:'+(100*x[field]/items[0][field]).toFixed(2)+'%"></i></span></td><td class="trend">'+spark(x)+'</td><td class="safety">'+badge(x)+'</td><td>'+icon('chevron').replace('class="ic"','class="ic go"')+'</td></tr>').join('');
 $('#count').textContent=local('显示 ','Showing ')+shown.length+' / '+items.length+local(' 项',' skills');$('#empty').hidden=!!shown.length;$('#export').disabled=!shown.length;
}
function resetFilters(){type.value=repo.value=audit.value=q.value='';prevTab=null}
function choose(i,reset=false){
 tab=i;if(reset)resetFilters();render();
 const b=tabs.children[i];
 if(b.offsetLeft-b.parentElement.offsetLeft<tabs.scrollLeft||b.getBoundingClientRect().right>tabs.getBoundingClientRect().right||b.getBoundingClientRect().left<tabs.getBoundingClientRect().left) tabs.scrollLeft=Math.max(0,b.getBoundingClientRect().left-tabs.getBoundingClientRect().left+tabs.scrollLeft-14)
}
tabs.addEventListener('click',e=>{let b=e.target.closest('button');if(b){choose(+b.dataset.tab,true)}});
q.addEventListener('input',()=>{
 if(q.value.trim()&&prevTab===null){prevTab=tab;choose(5)}
 else if(!q.value.trim()&&prevTab!==null){let t=prevTab;prevTab=null;choose(t)}
 else render();
});
filterBtn.onclick=()=>{filters.hidden=!filters.hidden;filterBtn.setAttribute('aria-expanded',!filters.hidden)};
[type,repo,audit].forEach(el=>el.onchange=render);
const week = i => local('第 '+(i+1)+' 期','W'+(i+1));
function comparison(){
 const y=n=>156-132*n/150000, xp=i=>47+i*60;
 let svg='<svg viewBox="0 0 493 188" role="img" aria-label="'+local('8 期中 agent-browser 在后 5 个数据点高于 find-skills','agent-browser led find-skills for the last five of eight weeks')+'">';
 [0,50000,100000,150000].forEach(n=>{let v=y(n);svg+='<path d="M47 '+v+'H467" stroke="#dfe6f1" stroke-dasharray="3 3"/><text x="35" y="'+(v+4)+'" text-anchor="end" font-size="12" fill="#647793">'+(n===0?'0':local(n/10000+'万',n/1000+'k'))+'</text>'});
 for(let i=0;i<8;i++)svg+='<text x="'+xp(i)+'" y="177" text-anchor="middle" font-size="11" fill="#677890">'+week(i)+'</text>';
 [1,2].forEach(id=>{
 let x=get(id),c=id===1?'#416bf1':'#039e87';svg+='<polyline points="'+x.wk.map((n,i)=>xp(i)+','+y(n)).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2.7" stroke-linejoin="round"/>';
 svg+=x.wk.map((n,i)=>'<circle cx="'+xp(i)+'" cy="'+y(n)+'" r="4" stroke="white" stroke-width="1.3" fill="'+c+'"><title>'+x.name+' · '+week(i)+' '+fmt(n)+'</title></circle>').join('');
 });$('#duel').innerHTML=svg+'</svg>';
}
const chip=id=>'<button class="chip" data-id="'+id+'">'+get(id).name+'</button>';
const routes=english() ? [
 ['Find or create a skill',[1,145,62],'Search first. For recurring work, document the workflow and test both matching and unrelated requests.'],
 ['Plan and deliver',[188,202,193],'Break requirements into testable steps. Implement in order and record evidence and any checks still outstanding.'],
 ['Coordinate agents',[215,207,14],'Separate independent investigations. Review each deliverable and hand off decisions, evidence and what remains.'],
 ['Process pages and reports',[2,222,232],'Capture sources and screenshots, check OCR against originals and reconcile formulas. Start with public samples.'],
 ['Build agent services',[71,29,292,483],'Match the stack to your needs. Consider agents-cli for Google, Foundry for Azure, Cloudflare for state and AI SDK for TypeScript.']
] : [
 ['找到或创建技能',[1,145,62],'先检索同类技能。需求反复出现且现成工具不合适时，再把流程写成技能，拿正反例检查是否在正确场景触发。'],
 ['规划并完成任务',[188,202,193],'把需求拆成可验收步骤，按顺序实现。交付前逐项补上新证据，明确哪些检查还没有做。'],
 ['协调多个 Agent',[215,207,14],'相互独立的调查可并行。需要逐项审查的实现工作可分派给子 Agent。换会话时交接决定、证据和剩余任务。'],
 ['处理网页和报告',[2,222,232],'网页先提取来源与截图，扫描件先验证 OCR，表格保留公式并对账。审计有提示时，先用公开样本试跑。'],
 ['搭建 Agent 服务',[71,29,292,483],'按现有技术栈择一。Google 项目看 agents-cli，Azure 看 Foundry，Cloudflare 适合持久状态，TypeScript 应用可看 AI SDK。']
];
$('#routes').innerHTML=routes.map(([name,ids,desc])=>'<div class="route"><b>'+name+'</b><div>'+ids.map(chip).join('')+'</div><p>'+desc+'</p></div>').join('');
const detail=$('#detail'),db=$('#detailbody');
let activeId=0,lastFocus,historyIds=[];
function link(url,title,cls='btn'){return '<a class="'+cls+'" href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+icon('external')+'</a>'}
function openDetail(id,back=false){
 let x=get(id);
 if(!detail.open){lastFocus=document.activeElement;historyIds=[]}
 else if(!back)historyIds.push(activeId);
 activeId=x.id;let au=x.au.map((st,j)=>link(x.link+'/security/'+providers[j],audits[j]+' · '+st,'auditrow l'+['Pass','Warn','Fail'].indexOf(st))).join('');
 const bars=x.wk.map((n,i)=>'<span><small>'+fmt(n)+'</small><i style="height:'+Math.max(1,n*54/Math.max(1,...x.wk))+'px"></i>'+week(i)+'</span>').join('');
 const refs={1:[145],2:[382],3:[4,5],4:[3,7],5:[4],6:[11],8:[11,18],25:[4],26:[10,22],28:[30],29:[60],71:[68,72],145:[62],188:[202,193],193:[188],202:[207],207:[215],215:[207],222:[232],284:[483]};
 const related=refs[x.id]||[];
 db.innerHTML='<div class="dtop">'+(historyIds.length?'<button class="textlink" id="previous">'+local('返回上一项','Previous skill')+'</button>':'<span>'+local('技能详情','Skill details')+'</span>')+'<button class="btn" id="dismiss" aria-label="'+local('关闭详情','Close details')+'" autofocus>'+icon('close')+'</button></div><div class="inside">'+
 '<div class="detailname">'+emblem(x)+'<div><h2 id="detailTitle">'+x.name+'</h2>'+link('https://github.com/'+x.repo,x.repo,'')+'</div></div>'+
 '<div class="stats"><div><small>'+local('累计安装量','Total installs')+'</small><b>'+fmt(x.total)+'</b></div><div><small>'+local('8 期安装量合计','Eight-week installs')+'</small><b>'+fmt(x.recent)+'</b></div></div>'+
 '<div class="week">'+bars+'</div><p class="muted">'+local('原站累计榜第 ','Original position ')+''+x.id+''+local(' 位。周数据沿用原站顺序，末期可能不完整。','. Weeks follow the source order. The last week may be incomplete.')+'</p>'+
 '<div class="dsection"><h3>'+x.cat+' · '+local('适用场景','Use cases')+'</h3><p>'+x.use+'</p>'+(x.manual?'<p class="muted">'+local('源文件标有 disable-model-invocation，支持该配置的客户端需由用户主动调用。','The source sets disable-model-invocation. Clients supporting it require a manual request.')+'</p>':'')+(related.length?'<div>'+related.map(chip).join(' ')+'</div>':'')+'</div>'+
 '<div class="dsection"><h3>'+local('使用前要确认的事','Before you use it')+' '+badge(x)+'</h3><p>'+x.limit+'</p><div class="au-set">'+au+'</div><p class="muted">'+local('点击查看原始扫描结果。自动审计可能误报或漏报，使用前应核对版本和权限。','Open the original scans for details. Automated checks can miss issues or raise false alarms. Review versions and permissions.')+'</p></div>'+
 '<div class="dsection example"><h3>'+local('试用提问','Example prompt')+'<button id="copyPrompt">'+icon('copy')+''+local('复制','Copy')+'</button></h3><p id="prompttext">'+x.example+'</p></div>'+
 '<div class="dsection"><h3>'+local('来源与维护','Sources and maintenance')+'</h3><p>'+local('仓库最近推送于 ','Last repository push on ')+''+x.push+''+local('（UTC），该时间适用于整个仓库。',' UTC. This date applies to the whole repository.')+'</p><div class="sourceactions">'+link(x.link,local('skills.sh 详情','skills.sh details'))+link(x.md,x.id===25?local('查看合并记录','Merge history'):local('查阅 SKILL.md','Read SKILL.md'))+link('https://api.github.com/repos/'+x.repo,local('仓库元数据','Repository metadata'))+'</div></div></div>';
 detail.setAttribute('aria-labelledby','detailTitle');
 if(!detail.open)detail.showModal();detail.scrollTop=0;$('#dismiss').focus({preventScroll:true});
 $('#dismiss').onclick=()=>detail.close();
 if($('#previous'))$('#previous').onclick=()=>openDetail(historyIds.pop(),true);
 $('#copyPrompt').onclick=async e=>{
  let b=e.currentTarget;
  try{await navigator.clipboard.writeText(x.example);b.textContent=local('已复制','Copied')}
  catch{let r=document.createRange();r.selectNodeContents($('#prompttext'));let s=window.getSelection();s.removeAllRanges();s.addRange(r);b.textContent=document.execCommand('copy')?local('已复制','Copied'):local('已选中，请手动复制','Selected. Copy manually.')}
 };
}
report.addEventListener('click',e=>{
 const b=e.target.closest('[data-id]');
 if(b){if(b.tagName==='TR'&&!detail.open)b.querySelector('button').focus({preventScroll:true});openDetail(+b.dataset.id);return}
 if(e.target.closest('.clear')){let t=prevTab===null?tab:prevTab;choose(t,true)}
});
detail.addEventListener('click',e=>{if(e.target===detail&&e.clientX<detail.getBoundingClientRect().left)detail.close()});
detail.addEventListener('close',()=>lastFocus?.focus({preventScroll:true}));
$$('a[href^="https"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
function setNav(){
 const selected=$('#method').getBoundingClientRect().top<=130||innerHeight+scrollY>=document.documentElement.scrollHeight-4?2:$('#guide').getBoundingClientRect().top<=130?1:0;
 $$('nav a').forEach((a,i)=>a.classList.toggle('active',i===selected));$('#back').hidden=scrollY<600;
}
window.addEventListener('scroll',setNav,{passive:true});
$('#back').onclick=()=>$('#rank').scrollIntoView();
let timer;
$('#export').onclick=()=>{
 const cols=english() ? ['Snapshot','List','Rank','Original position','Skill','Repository','Category','Purpose','Total installs','Eight-week installs',...Array.from({length:8},(_,i)=>week(i)),...audits,'Audit','Use cases','Before you use it','Last push UTC','skills.sh','Source or change history'] : ['快照日期','榜单','榜内排名','原站位置','技能','仓库','分类','核心用途','累计安装量','8期合计',...Array.from({length:8},(_,i)=>'周数据'+(i+1)),...audits,'审计汇总','适用场景','注意事项','仓库最近推送 UTC','skills.sh','源码或变更记录'];
 const rows=shown.map(x=>['2026-12-31',local(zhLabels,enLabels)[tab],x.rank,x.id,x.name,x.repo,x.cat,x.brief,x.total,x.recent,...x.wk,...x.au,local(zhStatuses,['Passed','Warning','Failed'])[x.level],x.use,x.limit,x.push,x.link,x.md]);
 const csv=[cols,...rows].map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n');
 let url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='Agent-Skills-'+local(zhLabels,enLabels)[tab]+'-20261231.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
 $('#toast').textContent=local('已生成 CSV，共 '+rows.length+' 项','Exported '+rows.length+' rows to CSV');$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2000);
};
applyLanguage();comparison();setNav();
