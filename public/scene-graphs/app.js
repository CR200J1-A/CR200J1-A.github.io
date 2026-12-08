import * as THREE from 'three';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const byId = id => document.getElementById(id);
const select = byId('scene');
const status = byId('status');
const networkElement = byId('network');
const viewer = byId('viewer');
const threshold = byId('threshold');
const selected = byId('selected');
const cloudModeSelect = byId('cloud-mode');
let index = [], graph = null, network = null, selectedBox = null, points = null, referencePoints = null, currentSceneId = '', sceneToken = 0, center = new THREE.Vector3(), distance = 3;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f8faf8');
const camera = new THREE.PerspectiveCamera(48, 1, 0.001, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewer.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.screenSpacePanning = true;
const axes = new THREE.AxesHelper(.35);
scene.add(axes);
function resize() {
  const { width, height } = viewer.getBoundingClientRect();
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewer);
function animate() { requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); }
animate(); resize();
function resetView() {
  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(distance * .8, distance * .65, distance));
  camera.near = Math.max(distance / 1000, .001);
  camera.far = Math.max(distance * 100, 100);
  camera.updateProjectionMatrix(); controls.update();
  network?.fit({ animation: { duration: 350 } });
}
byId('reset').addEventListener('click', resetView);
function setStatus(text, isError = false) { status.textContent = text; status.classList.toggle('error', isError); }
function nodeFocus(id) {
  const node = graph.nodes.find(n => n.id === id);
  const box = graph.bounding_boxes.find(b => Number(b.id) === Number(id));
  if (selectedBox) { scene.remove(selectedBox); selectedBox.geometry.dispose(); selectedBox.material.dispose(); selectedBox = null; }
  selected.textContent = node ? `#${node.id} · ${node.name} — ${node.is_object ? '物体' : '部件'}` : '未找到节点';
  if (!box?.vertices?.length) { selected.textContent += '（无对应包围盒）'; return; }
  const bounds = new THREE.Box3().setFromPoints(box.vertices.map(v => new THREE.Vector3(...v)));
  selectedBox = new THREE.Box3Helper(bounds, 0xe5a14e);
  scene.add(selectedBox);
  controls.target.copy(bounds.getCenter(new THREE.Vector3()));
  controls.update();
}
function showNetwork() {
  if (!graph || !window.vis) return;
  const nodes = graph.nodes.map(n => ({id:n.id,label:`${n.id} · ${n.name}`,color:{background:n.is_object?'#e5f1e8':'#e7f1f4',border:n.is_object?'#50866d':'#7d9eae',highlight:{background:'#cde7d4',border:'#326a51'}},font:{color:'#263b32',size:12},shape:'box',margin:8,borderWidth:1}));
  const edges = graph.edges.filter(e => e.confidence === null || e.confidence >= Number(threshold.value)).map(e => ({from:e.from,to:e.to,arrows:'to',title:e.confidence === null ? e.relation : `${e.relation} · ${e.confidence.toFixed(2)}`,color:{color:e.confidence === null?'#b5c6bb':'#d3a079',opacity:.8},dashes:e.confidence!==null,width:e.confidence===null?1:1.5}));
  network?.destroy();
  network = new window.vis.Network(networkElement,{nodes:new window.vis.DataSet(nodes),edges:new window.vis.DataSet(edges)},{interaction:{hover:true,navigationButtons:false},physics:{stabilization:{iterations:150},barnesHut:{gravitationalConstant:-4200,springLength:130}},edges:{smooth:{type:'dynamic'},arrows:{to:{scaleFactor:.55}}}});
  network.on('click', event => { if (event.nodes.length) nodeFocus(Number(event.nodes[0])); });
  return edges.length;
}
threshold.addEventListener('input', () => { byId('threshold-value').textContent=Number(threshold.value).toFixed(2); if(graph) showNetwork(); });
function joinArrayBuffers(buffers) {
  const bytes=new Uint8Array(buffers.reduce((n,b)=>n+b.byteLength,0));let offset=0;
  for(const b of buffers){bytes.set(new Uint8Array(b),offset);offset+=b.byteLength;}
  return bytes.buffer;
}
function setCloudDisplay() {
  const showReference=cloudModeSelect.value==='reference';
  if(points)points.visible=!showReference;
  if(referencePoints)referencePoints.visible=showReference;
  const active=showReference?referencePoints:points;
  if(active?.geometry.boundingBox){
    active.geometry.boundingBox.getCenter(center);
    distance=Math.max(active.geometry.boundingBox.getSize(new THREE.Vector3()).length()*.8,1);
    resetView();
    if(graph)setStatus(`${currentSceneId} · ${(active.geometry.attributes.position.count).toLocaleString()} 个点 · ${showReference?'全场景参考点云（数据集扫描）':'算法输出点云（物体/部件）'}`);
  }
}
cloudModeSelect.addEventListener('change',setCloudDisplay);
async function loadScene(id) {
  const token=++sceneToken, item=index.find(x=>x.id===id);
  if(!item)return;
  graph=null;currentSceneId=item.id;selected.textContent='选择左侧节点以高亮对应三维包围盒';
  if(selectedBox){scene.remove(selectedBox);selectedBox.geometry.dispose();selectedBox.material.dispose();selectedBox=null;}
  setStatus('正在加载场景图与两种点云…');
  try {
    const base=`./data/${encodeURIComponent(id)}/`, referenceParts=item.reference_parts||[];
    if(!referenceParts.length)throw new Error('该场景缺少全场景参考点云');
    const responses=await Promise.all([fetch(base+'graph.json'),...item.parts.map(p=>fetch(base+p)),...referenceParts.map(p=>fetch(base+p))]);
    const graphResponse=responses[0],outputResponses=responses.slice(1,1+item.parts.length),referenceResponses=responses.slice(1+item.parts.length);
    if(responses.some(r=>!r.ok))throw new Error('场景文件下载失败');
    const [newGraph,...buffers]=await Promise.all([graphResponse.json(),...responses.slice(1).map(r=>r.arrayBuffer())]);
    if(token!==sceneToken)return;
    const outputBuffers=buffers.slice(0,item.parts.length),referenceBuffers=buffers.slice(item.parts.length);
    const geometry=new PLYLoader().parse(joinArrayBuffers(outputBuffers)),referenceGeometry=new PLYLoader().parse(joinArrayBuffers(referenceBuffers));
    geometry.computeBoundingBox();referenceGeometry.computeBoundingBox();
    if(points){scene.remove(points);points.geometry.dispose();points.material.dispose();}
    if(referencePoints){scene.remove(referencePoints);referencePoints.geometry.dispose();referencePoints.material.dispose();}
    points=new THREE.Points(geometry,new THREE.PointsMaterial({size:.012,vertexColors:geometry.hasAttribute('color'),color:geometry.hasAttribute('color')?0xffffff:0x4d8c76,sizeAttenuation:true}));
    referencePoints=new THREE.Points(referenceGeometry,new THREE.PointsMaterial({size:.009,vertexColors:referenceGeometry.hasAttribute('color'),color:referenceGeometry.hasAttribute('color')?0xffffff:0x4d8c76,sizeAttenuation:true}));
    scene.add(points,referencePoints);graph=newGraph;
    setCloudDisplay();
    const edgeCount=showNetwork();
    setStatus(`${item.id} · ${graph.nodes.length} 个节点 · 当前显示 ${edgeCount} 条关系 · ${(points.geometry.attributes.position.count).toLocaleString()} 个算法输出点；可切换全场景扫描参考云`);
  }catch(error){if(token===sceneToken){console.error(error);setStatus(`加载失败：${error.message}。请检查网络后刷新页面。`,true);}}
}
async function init(){
 try{
  const response=await fetch('./data/index.json?v=20261208-cloud1');if(!response.ok)throw new Error('无法读取场景列表');index=await response.json();
  if(!window.vis)throw new Error('图谱组件加载失败，请检查网络');
  select.replaceChildren(...index.map((item,i)=>{const opt=document.createElement('option');opt.value=item.id;opt.textContent=`${String(i+1).padStart(2,'0')} / ${item.id}`;return opt;}));
  select.disabled=false;select.addEventListener('change',()=>loadScene(select.value));await loadScene(index[0].id);
 } catch(error){console.error(error);setStatus(`加载失败：${error.message}`,true);}
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();

async function loadMetrics(){
 try{
  const response=await fetch('./data/metrics.json?v=20261208-cloud1');if(!response.ok)throw new Error('无法读取指标文件');
  const data=await response.json(),e=data.evaluation,s=e.summary;
  const cardDefs=[["object_r3","物体召回 R@3"],["object_r10","物体召回 R@10"],["functional_r3","交互元素召回 R@3"],["functional_r10","交互元素召回 R@10"],["node_r3","整体节点召回 R@3"],["node_r10","整体节点召回 R@10"],["triplet_recall_r5","三元组召回 R@5"],["triplet_recall_r10","三元组召回 R@10"]];
  const cards=cardDefs.map(([key,label])=>[ (s[key].score*100).toFixed(1)+'%',label,s[key].correct+'/'+s[key].total ]);
  byId('metric-summary').replaceChildren(...cards.map(([value,label,count])=>{const card=document.createElement('div');card.className='metric-card';const strong=document.createElement('strong');strong.textContent=value;const span=document.createElement('span');span.textContent=label;const small=document.createElement('small');small.textContent=count;card.append(strong,span,small);return card;}));
  const fmt=x=>(100*x[0]/x[1]).toFixed(1)+'% ('+x[0]+'/'+x[1]+')';
  const nodeBody=byId('node-metric-rows');
  nodeBody.replaceChildren(...e.scenes.map(row=>{const tr=document.createElement('tr');[row.id,fmt(row.o3),fmt(row.o10),fmt(row.f3),fmt(row.f10),fmt(row.n3),fmt(row.n10)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});return tr;}));
  const f1=(r,p)=>2*(r[0]/r[1])*(p[0]/p[1])/((r[0]/r[1])+(p[0]/p[1]));
  const tripBody=byId('triplet-metric-rows');
  tripBody.replaceChildren(...e.scenes.map(row=>{const tr=document.createElement('tr');[row.id,fmt(row.r5),fmt(row.p5),(100*f1(row.r5,row.p5)).toFixed(1)+'%',fmt(row.r10),fmt(row.p10),(100*f1(row.r10,row.p10)).toFixed(1)+'%'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});return tr;}));
  const ps={"object_r3":70.7,"object_r10":79.1,"functional_r3":44.4,"functional_r10":57.6,"node_r3":55.5,"node_r10":65.8,"triplet_r5":29.8,"triplet_r10":45};
  const compare=[["物体 R@3","object_r3","object_r3"],["物体 R@10","object_r10","object_r10"],["交互元素 R@3","functional_r3","functional_r3"],["交互元素 R@10","functional_r10","functional_r10"],["整体节点 R@3","node_r3","node_r3"],["整体节点 R@10","node_r10","node_r10"],["三元组 Recall@5","triplet_recall_r5","triplet_r5"],["三元组 Recall@10","triplet_recall_r10","triplet_r10"]];
  const paperBody=byId('paper-metric-rows');
  paperBody.replaceChildren(...compare.map(([label,key,pk])=>{const tr=document.createElement('tr');[label,(s[key].score*100).toFixed(1)+'%',ps[pk].toFixed(1)+'%'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});return tr;}));
 }catch(error){console.error(error);for(const id of ['node-metric-rows','triplet-metric-rows','paper-metric-rows'])byId(id).innerHTML='<tr><td colspan="7">评测指标加载失败，请刷新页面重试。</td></tr>';}
}
loadMetrics();