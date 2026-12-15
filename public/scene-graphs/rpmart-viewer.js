import * as THREE from 'three';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const el = id => document.getElementById(id);
const viewer = el('rpmart-viewer'), status = el('rpmart-status');
const sample = el('rpmart-sample'), mode = el('rpmart-mode');
const base = './articulation-repro/rpmart/annotated_pointclouds/';
let records = [], cloud, token = 0, center = new THREE.Vector3(), distance = 2;

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f8faf8');
  const camera = new THREE.PerspectiveCamera(45, 1, .001, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewer.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  const resize = () => {
    const { width, height } = viewer.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(viewer);
  function reset() {
    controls.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(distance * .8, distance * .65, distance));
    camera.near = Math.max(distance / 1000, .001); camera.far = Math.max(distance * 100, 100);
    camera.updateProjectionMatrix(); controls.update();
  }
  function render() { requestAnimationFrame(render); controls.update(); renderer.render(scene, camera); }
  resize(); render();
  el('rpmart-reset').addEventListener('click', reset);
  const loader = new PLYLoader();
  async function load() {
    const record = records[Number(sample.value)];
    if (!record) return;
    const current = ++token;
    status.textContent = '正在加载点云…';
    try {
      const geometry = await loader.loadAsync(base + (mode.value === 'pred_only' ? record.pred_only_ply : record.pred_and_gt_ply));
      if (current !== token) { geometry.dispose(); return; }
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      if (!box || box.isEmpty()) throw new Error('点云为空');
      if (cloud) { scene.remove(cloud); cloud.geometry.dispose(); cloud.material.dispose(); }
      const extent = box.getSize(new THREE.Vector3()).length();
      cloud = new THREE.Points(geometry, new THREE.PointsMaterial({ size: Math.max(extent * .003, .001), vertexColors: true, sizeAttenuation: true }));
      scene.add(cloud); box.getCenter(center); distance = Math.max(extent, .1); reset();
      status.textContent = `${record.sample} · ${geometry.getAttribute('position').count.toLocaleString()} 个点`;
      const joint = record.joints?.[0];
      const format = a => Array.isArray(a) ? a.map(v => Number(v).toFixed(3)).join(', ') : '—';
      el('rpmart-values').textContent = joint ? `预测轴 [${format(joint.pred_axis)}] · 预测原点 [${format(joint.pred_origin)}] · 真值轴 [${format(joint.gt_axis)}] · 真值原点 [${format(joint.gt_origin)}]` : '';
    } catch (error) { if (current === token) status.textContent = `点云加载失败：${error.message}`; }
  }
  sample.addEventListener('change', load); mode.addEventListener('change', load);
  fetch(base + 'rpmart_predictions.json').then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); }).then(data => {
    records = data;
    sample.replaceChildren(...records.map((r, i) => new Option(r.sample, i)));
    sample.disabled = false;
    if (records.length) load(); else status.textContent = '没有可用样本';
  }).catch(error => { status.textContent = `结果加载失败：${error.message}`; });
} catch (error) {
  status.textContent = `三维视图不可用：${error.message}。可在下方下载 PLY 文件。`;
}
