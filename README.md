# 机械原理交互实验室

[打开教学平台](https://ypp-peipei.github.io/crank-rocker/lab/) · [实验室 11 · 3D 机械结构](https://ypp-peipei.github.io/crank-rocker/lab/#lab11) · [原曲柄摇杆单页](https://ypp-peipei.github.io/crank-rocker/)

平台覆盖 16 个单元，共 11 个实验室。前 10 个实验室保留 50 个原有模型，实验室 11 包含 9 套可拆装的三维装置。浏览器直接完成计算和绘图。手机可用 Safari 打开平台地址，在分享菜单选择「添加到主屏幕」。电脑可在本地打开 `lab/index.html`。

## 实验室 11 　3D 机械结构

从首页进入 3D 实验室，或直接在课程目录中选择装置。支持装置名称和关键词检索、继续学习及课堂投影。切换装置后可复制地址分享当前课程。凸轮、行星轮系和槽轮可在对应平面模型与 3D 课之间切换。

[九课目录与操作说明](lab/3d/README.md) · [行星减速器](https://ypp-peipei.github.io/crank-rocker/lab/#lab11/planet) · [SCARA 机械臂](https://ypp-peipei.github.io/crank-rocker/lab/#lab11/robot)

## 课堂上可以试的五个操作

| 模型 | 试一试 | 观察 |
| --- | --- | --- |
| [03 自由拼装](https://ypp-peipei.github.io/crank-rocker/lab/#m3) | 在连杆模式依次点 B 和 D，再点一次这对节点 | 低副计数、自由度与驱动数的关系 |
| [28 铰链四杆](https://ypp-peipei.github.io/crank-rocker/lab/#m28) | 转动 B，移动描点 P，再横向拖动支点 D | 描点轨迹、摇杆摆角与装配条件 |
| [38 反转法](https://ypp-peipei.github.io/crank-rocker/lab/#m38) | 改变滚子半径并逐步回放 | 理论轮廓和实际轮廓的关系 |
| [46 行星轮系](https://ypp-peipei.github.io/crank-rocker/lab/#m46) | 固定齿圈，太阳轮输入 120 rpm，采用 20、20、60 齿 | 行星架应为 30 rpm。切换参考系再观察 |
| [50 自动包装机](https://ypp-peipei.github.io/crank-rocker/lab/#m50) | 让送料与夹紧重叠，再挪动循环图上的手柄 | 冲突角段是否消失、是否跨过周期起点 |

每个模型的「典型工况」可加载示例。手机上点机构图右上角的方块图标打开。拖动曲线回看构型，点时间或角度精确定位。键盘空格控制播放，方向键逐步浏览。手机双指捏合缩放，单指操作标记点。回放倍率只改变观看速度。

[课程实验](https://ypp-peipei.github.io/crank-rocker/lab/#labs) 包含运动简图测绘、机械动力参数测定、平面连杆机构设计与特性分析。另有[专题研究](https://ypp-peipei.github.io/crank-rocker/lab/#project)、[练习中心](https://ypp-peipei.github.io/crank-rocker/lab/#quiz)和[课程资源](https://ypp-peipei.github.io/crank-rocker/lab/#learn)。

## 数据与适用范围

- 方案、结论和实验记录保存在当前设备的浏览器内。清理站点数据、切换浏览器或使用无痕窗口可能丢失记录。换设备前请导出 JSON。机构参数和实验报告分别导出，报告可包含姓名、结论和测量记录，分享前请检查内容。
- 支持采样 CSV、机构和曲线 SVG、实验打印与专题结果对照。用户程序在本机自行运行，页面读取结果文件。没有跨设备账户、云端收作业或集中成绩库。
- 模型页提供问题、方程、假设及参考资料。以各页明确的正方向与量纲为准。平面几何采用标示长度单位，动力计算进行 SI 换算。仿真值、模拟噪声和实测值分别处理。
- 03 自定义结构展示连接拓扑和自由度计数，需另行检查冗余约束。35 逆向设计在给定条件下数值搜索，可能遗漏可行解。42 范成使用离散几何。44、48 使用空间投影或近似几何。50 检查工作区间重叠，未求解实体碰撞。
- 本版用于课堂演示与探索。实物仪器操作、实际设备参数及评分规则需在课程现场复核。题目表述、推导和开放设计评价仍需任课教师审核。

## 复现与检查

静态站点没有构建依赖。`lab/core.js`、`lab/catalog.js` 维护模型注册、单位和参考链接，按专题分文件实现求解。`lab/draw.js`、`lab/studio.js` 处理 SVG 与交互，`lab/records.js`、`lab/course.js` 处理学习记录和实验。图标授权信息在 `lab/icons.js` 开头。

- `node tests/check.cjs` 运行 274 项检查并生成 `tests/cases.json`，另检查 132 个工况。包括默认、周期边界、异常参数，以及指定算例、运动学差分和能量积分步长对照。自动检查覆盖的是选定情形。
- 在可用 Playwright 和 Chromium 的环境中分别运行 `node tests/ui.cjs` 与 `node tests/flows.cjs`。前者输出 1440 与 390 像素视口的模型截图及检查结果，后者检查触控、投影、方案往返、实验报告、打印和专题比较。环境变量 `SHOTS` 可改变截图目录，`LAB_URL` 可指定已部署的入口，`CHROME_PATH` 可指定浏览器可执行文件。
- `python3 tests/standalone.py mechanics-lab.html` 生成含实验室 11 的离线单文件。运行教学模型无需网络，访问外部参考资料需要联网。
- `node tests/lab11.cjs` 检查桌面与移动端的嵌入导航、搜索、拆装和模型跳转。需要可用的 Playwright 和支持 WebGL 2 的 Chromium。
