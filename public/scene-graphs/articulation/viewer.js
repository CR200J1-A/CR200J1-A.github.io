const sceneSelect = document.querySelector('#joint-scene')
const segmentSelect = document.querySelector('#joint-segment')
const message = document.querySelector('#joint-status')
const fields = document.querySelector('#joint-fields')
const figure = document.querySelector('#joint-figure')
const figureNote = document.querySelector('#joint-figure-note')
const vec = v => Array.isArray(v) ? `[${v.map(x => Number(x).toFixed(4)).join(', ')}]` : '—'
const scalar = v => typeof v === 'number' && Number.isFinite(v) ? v.toFixed(5) : '—'
let scenes = []
function render() {
  const scene = scenes[Number(sceneSelect.value)]
  const model = scene?.models[Number(segmentSelect.value)]
  if (!model) return
  message.textContent = model.success ? '模型已输出 · 结果未经真值验证' : '估计失败 · 未输出关节模型'
  const type = model.type === 'revolute' ? '旋转关节 / revolute' : model.type === 'prismatic' ? '平移关节 / prismatic' : '未识别'
  const values = [ ['估计状态', model.success ? '成功输出' : '失败'], ['关节类型', type], ['帧范围', `${model.start_idx}–${model.end_idx}`], ['轴方向', vec(model.axis)], ['轴上一点', vec(model.position)], ['拟合损失', scalar(model.loss)], ['运动模式', model.motion_type || '—'], ['末状态', model.last_observed_state || '—'] ]
  fields.replaceChildren(...values.map(([key,value]) => { const item=document.createElement('div'); const label=document.createElement('dt'); const val=document.createElement('dd'); label.textContent=key; val.textContent=value; item.append(label,val); return item }))
  if (model.image_row !== null) {
    const n=scene.image_rows
    figure.style.backgroundImage=`url("./articulation/${encodeURIComponent(scene.scene)}.jpg")`
    figure.style.backgroundSize=`100% ${n*100}%`
    figure.style.backgroundPosition=`0 ${n>1 ? 100*model.image_row/(n-1) : 0}%`
    figure.hidden=false
    figureNote.textContent='轴及点轨迹可视化：来自本次运行的 estimated_axis 输出。'
  } else { figure.hidden=true; figure.style.backgroundImage='none'; figureNote.textContent='此片段没有轴可视化输出。' }
}
function loadScene() {
 const scene=scenes[Number(sceneSelect.value)]
 segmentSelect.replaceChildren(...scene.models.map((m,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`片段 ${m.id} · ${m.success ? (m.type || '已输出') : '估计失败'}`;return o}))
 segmentSelect.disabled=false;render()
}
sceneSelect.addEventListener('change',loadScene)
segmentSelect.addEventListener('change',render)
try {
 const response=await fetch('./articulation/results.json')
 if(!response.ok)throw new Error(`HTTP ${response.status}`)
 const data=await response.json(); scenes=data.scenes
 sceneSelect.replaceChildren(...scenes.map((s,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`${s.dataset.toUpperCase()} / ${s.scene}`;return o}))
 sceneSelect.disabled=false;loadScene()
} catch(e) { message.textContent='关节数据加载失败，请刷新重试。'; console.error(e) }
