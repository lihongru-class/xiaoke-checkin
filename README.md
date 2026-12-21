# 小可打卡

[打开小橘的小屋](https://lihongru-class.github.io/xiaoke-checkin/)

在房间空处横向滑动切换视角。摸小猫的头、点冰箱喂食、点黑板选择任务、点扭蛋机领奖。点金币打开商城，点齿轮管理每日任务。

数据使用浏览器 localStorage 保存在当前站点和设备，清除站点数据会删除记录。支持 WebGL 2 的现代浏览器可用。定时提醒需要页面打开，语音引导优先播放内置音频，自定义内容使用设备语音合成。家长算术题用于减少误触。

## 构建

使用 Node.js 和 npm。运行 `npm ci` 后执行 `sh build.sh` 生成自包含的 index.html，GitHub Pages 从 main 根目录直接提供页面。

修改 3D 模型后，在安装 Chrome 的电脑上运行 `node bake.cjs` 重新生成 icons.json，再构建 HTML。测试可运行 `node test.cjs flow` 和 `node orbit-test.cjs`。

第三方许可见 THREE-LICENSE.txt、OFL.txt 和 THIRD-PARTY.txt。
