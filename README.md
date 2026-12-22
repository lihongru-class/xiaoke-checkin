# 小可打卡

[打开小橘的小屋](https://lihongru-class.github.io/xiaoke-checkin/)

在房间空处横向滑动切换视角。摸小猫的头、点冰箱喂食、点黑板选择任务、点扭蛋机领奖。点金币打开商城，点齿轮管理每日任务。

数据使用浏览器 localStorage 保存在当前站点和设备，清除站点数据会删除记录。支持 WebGL 2 的现代浏览器可用。定时提醒需要页面打开，语音引导优先播放内置音频，自定义内容使用设备语音合成。家长算术题用于减少误触。

## 构建

使用 Node.js 和 npm。运行 `npm ci` 后执行 `sh build.sh` 生成自包含的 index.html，GitHub Pages 从 main 根目录直接提供页面。

修改 3D 模型后，在安装 Chrome 的电脑上运行 `node bake.cjs` 重新生成 icons.json，再构建 HTML。测试可运行 `node test.cjs flow` 和 `node orbit-test.cjs`。

第三方许可见 THREE-LICENSE.txt、OFL.txt 和 THIRD-PARTY.txt。

## 微信扫码登录

使用微信开放平台审核通过的「网站应用」。在微信后台登记前端域名，将线上主页的完整 HTTPS 地址作为回调地址。扫码和授权发生在微信页面，回调回到同一个浏览器标签页。尚未设置接口地址时，家长入口会显示「微信扫码暂未开通」。

1. 将 `supabase/migrations/20261221000000_wechat_login.sql` 应用到 Supabase 项目。
2. 在项目的 Edge Function secrets 中配置 `WECHAT_APP_ID`、`WECHAT_APP_SECRET`、`WECHAT_CALLBACK_URL`。回调 URL 必须与微信授权时使用的 URL 完全相同。服务端使用 Supabase 自动注入的项目 URL 与服务密钥。
3. 部署 `supabase functions deploy wechat-login --no-verify-jwt`。登录入口在还未拥有会话时需要可访问。函数会校验扫码尝试与浏览器凭证，且只接受已配置的前端来源。生产环境应对公开入口限流，并定期删除两个会话表里已过期的记录。
4. 用 `XIAOKE_WECHAT_ENDPOINT=https://PROJECT.supabase.co/functions/v1/wechat-login sh build.sh` 构建前端。公开仓库只需要函数 URL，微信密钥和服务密钥保留在服务端。
5. 在发布网址测试微信扫码授权、撤销或超时后的重试、重新打开以及退出登录。

此接入建立微信账号及最长 30 天的应用登录会话。手机号绑定和进度同步尚未接入，原有本地存档仍保存在浏览器中。

[微信扫码流程参考](https://developer.cloud.tencent.com/article/2434546)
