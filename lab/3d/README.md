# 机械结构 · 3D 示教室

[主平台 · 实验室 11](https://ypp-peipei.github.io/crank-rocker/lab/#lab11) · [独立示教室](https://ypp-peipei.github.io/crank-rocker/lab/3d/)

九节课分别使用独立装置。点选零件可淡化其他零件，点「拆开」观察层次。开启「手动」后左右拖动推进演示。进度条下方有三个动作位置，可在暂停时切换两种参数。蓝、金、绿分别标识输入、中间传动和输出。色彩用于教学区分。

| 课 | 装置 | 课堂操作 | 预期观察 |
| --- | --- | --- | --- |
| 01 | [轮毂轴承](https://ypp-peipei.github.io/crank-rocker/lab/3d/#bearing) | 内圈转一圈，换一组钢球数量 | 在本例相同滚道和钢球直径下，保持架均转约 134.1° |
| 02 | [平口台钳](https://ypp-peipei.github.io/crank-rocker/lab/3d/#vise) | 比较手柄转两圈的前进量 | 4 mm 和 8 mm 导程分别前进 8 mm 和 16 mm |
| 03 | [台钻带轮](https://ypp-peipei.github.io/crank-rocker/lab/3d/#belt) | 小轮转一圈，对比从动轮刻线 | 大轮分别转 180° 和 240° |
| 04 | [气门配气](https://ypp-peipei.github.io/crank-rocker/lab/3d/#valve) | 切换偏心距并停在最大开度 | 本例偏心圆凸轮的升程为 6 mm 或 12 mm |
| 05 | [齿条转向器](https://ypp-peipei.github.io/crank-rocker/lab/3d/#rack) | 观察中位和右端，切换小齿轮 | 在相同输入角下分别移动约 15.9 mm 和 21.2 mm |
| 06 | [行星减速器](https://ypp-peipei.github.io/crank-rocker/lab/3d/#planet) | 固定 54 齿内齿圈，让太阳轮转一圈 | 两组配齿下行星架分别转 90° 和约 110.8° |
| 07 | [槽轮分度台](https://ypp-peipei.github.io/crank-rocker/lab/3d/#geneva) | 看拨销进入、接近槽底和停歇 | 四槽、六槽的单次分度分别为 90°、60° |
| 08 | [十字轴万向节](https://ypp-peipei.github.io/crank-rocker/lab/3d/#joint) | 观察输入转过 0° 和 90° 时的转速比 | 在 32° 轴夹角下，瞬时输出与输入转速之比约从 1.179 变为 0.848 |
| 09 | [SCARA 机械臂](https://ypp-peipei.github.io/crank-rocker/lab/3d/#robot) | 在俯视位置切换两种插补 | 两个目标工位不变，工件搬运轨迹不同 |

## 范围

- 使用解析几何和理想运动关系。轴承按理想纯滚动，带传动按无滑动。偏心圆凸轮为配气教学简化，弹簧按端点间距显示。轮齿及槽口为离散几何。机械臂的真空吸附按动作时序切换。
- 进度表示一个演示周期。台钳包含进给和退回，转向器左右往复，机械臂完成来回搬运。拆开时仅平移各装配层，逻辑仍按装配状态运动。
- 图示省略部分外壳、支座、连接细节和间隙，未校核干涉、负载、材料、强度或安全性。只用于结构和运动教学。

## 技术说明

静态页面依赖 WebGL 2。运行时依赖、预览图与模型均从站点自身加载。无法建立三维上下文时显示已渲染的预览图。

`three.js` 由 Three.js 0.170.0 和 esbuild 0.25.12 生成，授权见 `THREE-LICENSE.txt`。在副本中安装对应依赖后，进入本目录运行 `npx esbuild three-entry.js --global-name=T --bundle --minify --outfile=three.js` 可重新构建。仅修改机械模型和交互逻辑时不需要打包。

在仓库根目录，用带有 Playwright 和支持 WebGL 2 的 Chromium 的环境运行 `node tests/room.cjs`。`LAB_URL` 可切换到已部署网址。生成单文件可运行 `python3 tests/room_pack.py mechanics-3d.html`。
