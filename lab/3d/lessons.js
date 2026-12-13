'use strict';
// Reuse the same lesson titles and order in the main catalogue and in the 3D room.
const roomLessons=[
 ['bearing','轮毂轴承','滚动连接','内圈 外圈 钢球 保持架 滚动轴承'],
 ['vise','平口台钳','螺旋进给','丝杠 螺杆 螺纹 手柄 螺母 夹紧'],
 ['belt','台钻带轮','带传动','皮带 带轮 传动比 电机 钻轴'],
 ['valve','气门配气','凸轮与从动件','升程 滚子 弹簧 偏心轮',36],
 ['rack','齿条转向器','齿轮齿条','转向 横拉杆 小齿轮 直线移动'],
 ['planet','行星减速器','轮系与减速','行星轮系 太阳轮 行星架 内齿圈 减速比',46],
 ['geneva','槽轮分度台','间歇定位','槽轮机构 分度盘 拨销 锁止 停歇 间歇运动',49],
 ['joint','十字轴万向节','空间传动','联轴器 传动轴 轴夹角 叉头'],
 ['robot','SCARA 机械臂','自动取放','机器人 工业机械臂 关节 轨迹 插补 吸盘']
].map(([key,name,topic,tags,model],i)=>({key,name,topic,tags,model,number:i+1}));
