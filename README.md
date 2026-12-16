# 鹈鹕骑行大冒险 · Pelican Ride Adventure

[**点击开始游戏**](https://chaoyuzhang001.github.io/pelican-ride-adventure/)

一只系着红围巾的鹈鹕，一辆自行车，五座海岛。沿着小鱼组成的弧线起跳，展开双翼飞过断桥，在霓虹港湾收集三颗光珠，平息章鱼风暴。

[![鹈鹕骑行大冒险游戏封面](assets/cover.jpg)](https://chaoyuzhang001.github.io/pelican-ride-adventure/)

## 操作

游戏会自动向前骑行。长按跳跃能在空中滑翔，比轻按时飞得更远。

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 跳跃 / 滑翔 | 空格或 ↑ | 轻触 / 长按 ↑ |
| 加速 / 减速 | → / ← 或 D / A | + / − |
| 冲刺 | Shift 或 X | 闪电按钮 |
| 暂停 | Esc 或 P | 暂停按钮 |
| 声音 | M | 扬声器按钮 |

收集小鱼给冲刺充能。冲刺能吸取周围的小鱼，也能撞开螃蟹和水母。经过蓝色风柱时会自动升空。每关有三颗海星，通关后记入收藏，能解锁自行车和围巾的配色。

| 航线 | 玩法 |
| --- | --- |
| 晴帆海岸 | 根据鱼群位置起跳，练习滑翔 |
| 樱花水镇 | 越过漂浮水母和长桥缺口 |
| 萤火森林 | 借助风柱收集高空海星 |
| 极光雪岭 | 调整落地节奏，飞越连续冰谷 |
| 霓虹港湾 | 在章鱼追逐中跳起收集三颗光珠 |

过关记录和配色保存在当前浏览器。存档旗只在本次闯关期间有效。推荐使用支持 WebGL 的现代浏览器，手机横屏能看到更远的赛道。

## 本地运行和构建

下载 [index.html](https://raw.githubusercontent.com/ChaoYuZhang001/pelican-ride-adventure/main/index.html) 后即可离线打开。游戏运行时无需服务器，也不会请求外部模型、字体或音频。

修改源代码时可使用 Node.js 20 以上版本执行以下命令。

```sh
npm ci
npm test
npm run build
```

构建生成的 `index.html` 包含 Three.js、字体、样式和游戏代码。GitHub Pages 从 `main` 分支根目录发布。

- `src/course.js` 和 `src/physics.js` 定义关卡、固定时间步长模拟和碰撞。
- `src/rider.js` 通过曲柄、链条传动和双段逆向运动学协调踩踏动作。
- `src/view.js`、`src/backdrop.js`、`src/track.js` 与 `src/actors.js` 生成三维场景及视觉效果。
- `src/sound.js` 使用 Web Audio 生成配乐和音效。
- `test/` 提供关卡可达性及操作测试。

Three.js、Bootstrap Icons、Baloo 2 和 Noto Sans SC 的许可见 [licenses](licenses/)。所用字体经过子集化处理。
