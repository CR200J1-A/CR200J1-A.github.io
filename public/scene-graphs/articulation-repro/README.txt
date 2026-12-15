# Articulation Reproduction Results & Joint-Annotated Point Clouds

本目录包含 RPMArt 与 FAMOS 的完整复现评估结果、运行日志，以及**带有关节标注的 3D 点云（.ply）与可视化图/动图**。
所有 `.ply` 文件均可直接用 **CloudCompare / MeshLab / Open3D / Blender** 打开并在三维空间旋转查看。

---

## 一、目录结构

1. `rpmart/`
   - `eval_output/formal_microwave_without_without_2026_12_14_13_55_00/`：RealArt-6 `without_table/microwave` 全部 84 样本评估明细（`metrics0.csv`、`test_real.log`）
   - `rpmart-eval.log`：RPMArt 完整终端输出日志
   - `annotated_pointclouds/`：10 个代表性微波炉点云的**带关节标注 `.ply` 点云**与 `rpmart_predictions.json`
     - `*_pred_only.ply`：原始点云 + 模型预测关节标注
     - `*_pred_and_gt.ply`：原始点云 + 模型预测关节标注 + 真值（GT）关节标注对比

2. `famos/`
   - `eval_articraft_states_2/famos/articraft_eval/`：ArtiCraft-10K test（180 物体）评估结果（`metrics.json`、`per_object.json`）
   - `famos-eval.log`：FAMOS 完整终端输出日志
   - `annotated_pointclouds/benchmark/<object>/`：5 个 benchmark 物体
   - `annotated_pointclouds/real_world/<object>/`：5 个真实扫描物体
     每个物体文件夹内包含：
     - `annotated_pointcloud.ply`：**带部件分割着色 + 3D 关节轴箭头与原点标注的 `.ply` 点云**
     - `prediction.png`：关节标注渲染预览图
     - `prediction.gif`：沿预测关节开合运动的动画
     - `prediction.json`：每个可动部件的关节类型（revolute / prismatic）、轴向（axis）、原点（origin）
     - `prediction.npz`：原始输入点云与逐点部件分割标签（0=静态）

3. `reproduction-queue.log`：完整复现执行流水日志

---

## 二、点云颜色标注说明（Color Legend）

### 1. RPMArt（`rpmart/annotated_pointclouds/*.ply`）
- **物体点云**：原始 RGB 颜色（或浅蓝灰）
- **红色箭头**：模型预测的关节轴方向（Predicted Joint Axis）
- **黄色球体**：模型预测的关节原点（Predicted Joint Origin）
- **品红色球体**：模型预测的可操作/抓取点（Predicted Affordance Point）
- **亮绿色箭头 & 球体**（仅 `*_pred_and_gt.ply`）：真值关节轴与原点（GT Joint）
- **青色球体**（仅 `*_pred_and_gt.ply`）：真值可操作点（GT Affordance）

### 2. FAMOS（`famos/annotated_pointclouds/*/*/annotated_pointcloud.ply`）
- **浅灰色点云**：静态主体（`label = 0`）
- **蓝 / 橙 / 绿 / 紫 / 青 / 粉 点云**：不同可动部件（`label = 1, 2, 3, ...`）
- **红色箭头 + 黄色原点球**：旋转关节（`revolute`）
- **亮绿色箭头 + 青色原点球**：平动关节（`prismatic`）
