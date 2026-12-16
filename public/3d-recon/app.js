const RAW = 'https://raw.githubusercontent.com/CR200J1-A/Asset2Sim-3D-Recon/main';

const CASES = [
  { id: 'metal', label: '镀铬圆凳 (metal)', group: 'abo6', view: '012' },
  { id: 'wood', label: '嵌套木桌 (wood)', group: 'abo6', view: '012' },
  { id: 'ceramic', label: '陶瓷花瓶 (ceramic)', group: 'abo6', view: '012' },
  { id: 'plastic', label: '碎纸机 (plastic)', group: 'abo6', view: '012' },
  { id: 'leather', label: '皮椅 (leather)', group: 'abo6', view: '012' },
  { id: 'fabric', label: '布椅 (fabric)', group: 'abo6', view: '012' },
  { id: 'basket', label: '开口篮 (basket)', group: 'gso32', gsoId: 'gso_basket', view: '002', hasMvTsdf: true, hasAgent: true },
  { id: 'bottle', label: '瓶子 (bottle)', group: 'gso32', gsoId: 'gso_bottle', view: '008', hasMvTsdf: true, hasAgent: true },
  { id: 'dinosaur', label: '恐龙 (dinosaur)', group: 'gso32', gsoId: 'gso_dinosaur', view: '012', hasMvTsdf: true },
];

const MODELS = {
  sf3d: 'SF3D',
  spar3d: 'SPAR3D',
  trellis2: 'TRELLIS.2',
  mv_tsdf: 'MV-TSDF (26-view)',
  agent_skill: 'Agent+Skill (Parametric)',
};

const METRICS = [
  ['generation_chamfer_l1', 'Chamfer-L1 ↓', '几何距离 · 越低越好'],
  ['generation_fscore@0.01', 'F-score @ 1% ↑', '严格几何精度 · 越高越好'],
  ['generation_fscore@0.02', 'F-score @ 2% ↑', '几何精度 · 越高越好'],
  ['generation_hausdorff95', 'HD95 ↓', '95% 豪斯多夫距离 · 越低越好'],
  ['generation_fscore@0.05', 'F-score @ 5% ↑', '宽松几何精度 · 越高越好'],
  ['texture_novel_lpips', 'LPIPS ↓', '新视角外观感知 · 越低越好'],
  ['texture_novel_mask_iou', 'Silhouette IoU ↑', '新视角轮廓重合度 · 越高越好'],
  ['texture_novel_psnr', 'PSNR ↑', '新视角峰值信噪比 (dB) · 越高越好'],
  ['texture_novel_ssim', 'SSIM ↑', '新视角结构相似性 · 越高越好'],
  ['pbr_novel_lpips', 'PBR LPIPS ↓', '固定 HDRI 渲染 · 越低越好'],
  ['pbr_novel_psnr', 'PBR PSNR ↑', '固定 HDRI (dB) · 越高越好'],
  ['pbr_novel_ssim', 'PBR SSIM ↑', '固定 HDRI · 越高越好'],
];

const GROUP_LABELS = {
  all: '全部',
  packaging: '包装',
  vessels: '容器',
  cookware: '厨具',
  tools: '工具',
  electronics: '电子',
  soft_goods: '软质',
  open_structure: '开放结构',
  toys: '玩具',
};

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const fmt = (v) => (v === '' || v == null ? '—' : Number(v).toFixed(5));

function modelUrl(item, model) {
  if (model === 'mv_tsdf') return `${RAW}/results/mv_tsdf_gso32/${item.gsoId}.glb`;
  if (model === 'agent_skill') return `${RAW}/results/agent_skill_gso16/${item.gsoId}.glb`;
  return `${RAW}/results/single_view/${item.group}/${item.id}/${model}.glb`;
}

function initCompareViewer() {
  const viewer = document.getElementById('cmp-viewer');
  const state = document.getElementById('cmp-state');
  const inputImg = document.getElementById('cmp-input');
  const modelName = document.getElementById('cmp-model-name');
  const objName = document.getElementById('cmp-obj-name');
  const meta = document.getElementById('cmp-meta');
  const indexEl = document.getElementById('cmp-index');
  const casesWrap = document.getElementById('cmp-cases');
  const modelsWrap = document.getElementById('cmp-models');

  let activeCase = CASES[6]; // default to Open basket so all 5 models are available!
  let activeModel = 'trellis2';

  for (const c of CASES) {
    const b = el('button', '', c.label);
    b.type = 'button';
    b.dataset.id = c.id;
    b.addEventListener('click', () => {
      activeCase = c;
      render();
    });
    casesWrap.append(b);
  }

  for (const [key, label] of Object.entries(MODELS)) {
    const b = el('button', '', label);
    b.type = 'button';
    b.dataset.model = key;
    b.addEventListener('click', () => {
      activeModel = key;
      render();
    });
    modelsWrap.append(b);
  }

  viewer.addEventListener('load', () => {
    viewer.style.visibility = 'visible';
    state.textContent = '三维模型已就绪';
  });
  viewer.addEventListener('error', () => {
    viewer.style.visibility = 'visible';
    state.textContent = '模型加载失败，请稍后重试';
  });

  function render() {
    if (activeModel === 'mv_tsdf' && !activeCase.hasMvTsdf) activeModel = 'trellis2';
    if (activeModel === 'agent_skill' && !activeCase.hasAgent) activeModel = 'trellis2';

    const src = modelUrl(activeCase, activeModel);
    if (viewer.getAttribute('src') !== src) {
      state.textContent = '正在加载三维模型…';
      viewer.style.visibility = 'hidden';
      viewer.setAttribute('src', src);
    }
    inputImg.src = `${RAW}/results/single_view/${activeCase.group}/${activeCase.id}/input.png`;
    modelName.textContent = MODELS[activeModel];
    objName.textContent = activeCase.label;
    indexEl.textContent = `${String(CASES.indexOf(activeCase) + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}`;

    if (activeModel === 'mv_tsdf') {
      meta.textContent = `${activeCase.group.toUpperCase()} · 26 视角标定 RGB-D TSDF 融合 + 1024×1024 UV 纹理`;
    } else if (activeModel === 'agent_skill') {
      meta.textContent = `${activeCase.group.toUpperCase()} · 参数化水密几何重建（参考网格输入，无贴图）`;
    } else {
      meta.textContent = `${activeCase.group.toUpperCase()} · 视角 ${activeCase.view} · 三个单图模型使用相同输入`;
    }

    casesWrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === activeCase.id)));
    modelsWrap.querySelectorAll('button').forEach((b) => {
      const m = b.dataset.model;
      b.disabled = (m === 'mv_tsdf' && !activeCase.hasMvTsdf) || (m === 'agent_skill' && !activeCase.hasAgent);
      b.setAttribute('aria-pressed', String(m === activeModel));
    });
  }

  render();
}

function initAll32Explorer(tsdfData) {
  const viewer = document.getElementById('tsdf-viewer');
  const state = document.getElementById('tsdf-state');
  const catsWrap = document.getElementById('tsdf-cats');
  const objsWrap = document.getElementById('tsdf-objs');
  const idxEl = document.getElementById('tsdf-index');
  const tagEl = document.getElementById('tsdf-tag');
  const groupEl = document.getElementById('tsdf-group');
  const titleEl = document.getElementById('tsdf-title');
  const gsoEl = document.getElementById('tsdf-gso');
  const statsEl = document.getElementById('tsdf-stats');

  const allItems = [...tsdfData.objects].sort((a, b) => a.object_id.localeCompare(b.object_id));
  const groups = ['all', ...new Set(allItems.map((x) => x.group))];
  let activeGroup = 'all';
  let activeId = allItems[0].object_id;

  const filtered = () => (activeGroup === 'all' ? allItems : allItems.filter((x) => x.group === activeGroup));

  function show(id) {
    const item = allItems.find((x) => x.object_id === id) || filtered()[0];
    if (!item) return;
    activeId = item.object_id;
    const src = `${RAW}/results/mv_tsdf_gso32/${item.object_id}.glb`;
    if (viewer.getAttribute('src') !== src) {
      state.textContent = '正在加载三维模型…';
      viewer.style.visibility = 'hidden';
      viewer.setAttribute('src', src);
    }
    tagEl.textContent = item.object_id;
    groupEl.textContent = (GROUP_LABELS[item.group] || item.group).toUpperCase();
    titleEl.textContent = item.object_id;
    gsoEl.textContent = item.gso_name.replaceAll('_', ' ');
    const pos = allItems.findIndex((x) => x.object_id === activeId);
    idxEl.textContent = `${String(pos + 1).padStart(2, '0')} / ${String(allItems.length).padStart(2, '0')}`;

    const m = item.metrics;
    const rows = [
      ['Chamfer-L1 ↓', Number(m.chamfer_l1_norm).toFixed(5)],
      ['F-score @ 1% ↑', `${Number(m.fscore_1pct).toFixed(2)}%`],
      ['F-score @ 2% ↑', `${Number(m.fscore_2pct).toFixed(2)}%`],
      ['三角面数', Number(m.faces).toLocaleString()],
      ['水密性', m.watertight ? '是' : '否'],
      ['CoACD 凸包数', String(m.coacd_parts)],
    ];
    if (item.probe_depth_mm) rows.push(['腔体探针深度', `${item.probe_depth_mm.recon_mesh} mm`]);
    statsEl.replaceChildren();
    for (const [k, v] of rows) statsEl.append(el('dt', '', k), el('dd', '', v));

    objsWrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === activeId)));
  }

  function renderControls() {
    catsWrap.replaceChildren();
    for (const g of groups) {
      const n = g === 'all' ? allItems.length : allItems.filter((x) => x.group === g).length;
      const b = el('button', '', `${GROUP_LABELS[g] || g} (${n})`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(g === activeGroup));
      b.addEventListener('click', () => {
        activeGroup = g;
        const list = filtered();
        if (!list.some((x) => x.object_id === activeId)) activeId = list[0].object_id;
        renderControls();
        show(activeId);
      });
      catsWrap.append(b);
    }

    objsWrap.replaceChildren();
    for (const item of filtered()) {
      const b = el('button', '', item.object_id.replace(/^gso_/, ''));
      b.type = 'button';
      b.dataset.id = item.object_id;
      b.setAttribute('aria-pressed', String(item.object_id === activeId));
      b.addEventListener('click', () => show(item.object_id));
      objsWrap.append(b);
    }
  }

  function step(delta) {
    const list = filtered();
    const i = Math.max(0, list.findIndex((x) => x.object_id === activeId));
    show(list[(i + delta + list.length) % list.length].object_id);
  }

  document.getElementById('tsdf-prev').addEventListener('click', () => step(-1));
  document.getElementById('tsdf-next').addEventListener('click', () => step(1));
  viewer.addEventListener('load', () => {
    viewer.style.visibility = 'visible';
    state.textContent = '三维模型已就绪';
  });
  viewer.addEventListener('error', () => {
    viewer.style.visibility = 'visible';
    state.textContent = '模型加载失败，请稍后重试';
  });

  renderControls();
  show(activeId);
}

function initMetrics(data) {
  const tabs = document.getElementById('dataset-tabs');
  const note = document.getElementById('ds-note');
  const cards = document.getElementById('metric-cards');
  const sumHead = document.getElementById('sum-head');
  const sumBody = document.getElementById('sum-body');
  const objTable = document.getElementById('obj-table');

  let ds = 'GSO32';

  function shownModels() {
    if (ds === 'GSO32') return ['sf3d', 'spar3d', 'trellis2', 'mv_tsdf'];
    if (ds === 'GSO16') return ['sf3d', 'spar3d', 'trellis2', 'agent_skill'];
    return ['sf3d', 'spar3d', 'trellis2'];
  }

  function shownMetrics() {
    if (ds === 'GSO16') return METRICS.filter(([k]) => ['generation_chamfer_l1', 'generation_fscore@0.01', 'generation_fscore@0.02'].includes(k));
    return METRICS.filter(([k]) => ds === 'ABO6' || !k.startsWith('pbr_'));
  }

  function render() {
    const set = data[ds];
    const ms = shownModels();
    const mets = shownMetrics();

    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ds === ds)));

    if (ds === 'GSO32') {
      note.hidden = false;
      note.innerHTML = '<strong>GSO32 对照说明：</strong>MV-TSDF 使用 26 视角标定 RGB-D 融合（报告几何指标，作为多视角对照上限），与单图生成基线 SF3D、SPAR3D、TRELLIS.2 在全部 32 个物体上并列对比。';
    } else if (ds === 'GSO16') {
      note.hidden = false;
      note.innerHTML = '<strong>GSO16 对照说明：</strong>Agent+Skill 为基于参考网格的纯几何参数化水密重建（16/16 水密，含 CoACD 凸包），与三个单图基线在相同 16 个物体上对比。';
    } else {
      note.hidden = true;
    }

    cards.replaceChildren();
    sumHead.replaceChildren();
    sumBody.replaceChildren();

    const hr = el('tr');
    ['指标', '有效 / 计划', ...ms.map((m) => MODELS[m])].forEach((t) => hr.append(el('th', '', t)));
    sumHead.append(hr);

    for (const [key, title, desc] of mets) {
      const allRows = ms.map((m) => set.medians.find((r) => r.model === m && r.metric === key));
      const valid = allRows.filter((r) => r && r.median !== '');
      if (valid.length < 2) continue;

      const vals = valid.map((r) => Number(r.median));
      const max = Math.max(...vals) * 1.1 || 1;
      const best = title.includes('↓') ? Math.min(...vals) : Math.max(...vals);

      const card = el('article', 'metric-card');
      card.append(el('h3', '', title), el('p', '', desc));
      valid.forEach((r, i) => {
        const row = el('div', 'm-row');
        const lbl = el('div', 'm-label');
        lbl.append(el('span', '', MODELS[r.model]), el('strong', '', fmt(r.median)));
        const track = el('div', 'm-track');
        const fill = el('div', 'm-fill');
        fill.style.width = `${(vals[i] / max) * 100}%`;
        fill.style.background = vals[i] === best ? '#316448' : '#b9c7bc';
        track.append(fill);
        row.append(lbl, track);
        card.append(row);
      });
      cards.append(card);

      const tr = el('tr');
      [title, `${valid[0].n_valid_objects} / ${valid[0].n_planned_objects}`, ...allRows.map((r) => (r && r.median !== '' ? fmt(r.median) : '—'))].forEach((v) => tr.append(el('td', '', v)));
      sumBody.append(tr);
    }

    objTable.replaceChildren();
    const thead = el('thead');
    const h = el('tr');
    ['对象', '方法', ...mets.map(([, title]) => title)].forEach((t) => h.append(el('th', '', t)));
    thead.append(h);
    const tbody = el('tbody');
    [...set.objects]
      .sort((a, b) => a.object_id.localeCompare(b.object_id) || a.model.localeCompare(b.model))
      .forEach((r) => {
        const tr = el('tr');
        [r.object_id, MODELS[r.model] || r.model, ...mets.map(([k]) => fmt(r[k]))].forEach((v) => tr.append(el('td', '', v)));
        tbody.append(tr);
      });
    objTable.append(thead, tbody);
  }

  tabs.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      ds = b.dataset.ds;
      render();
    }),
  );
  render();
}

async function main() {
  initCompareViewer();
  const [metricsRes, tsdfRes] = await Promise.all([fetch('./data/metrics.json'), fetch('./data/gso32_tsdf.json')]);
  const [metricsData, tsdfData] = await Promise.all([metricsRes.json(), tsdfRes.json()]);
  initAll32Explorer(tsdfData);
  initMetrics(metricsData);
}

main().catch((err) => console.error('Failed to initialize 3D recon visualizer:', err));
