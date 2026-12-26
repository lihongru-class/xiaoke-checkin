# 小可打卡

新版本功能、试玩价格和成长门槛请看 [产品路线](ROADMAP.md)。


[打开小橘的小屋](https://xiaoke-auto-crowded-kiwi-d3gr8r4z5d3c3425e.webapps.tcloudbase.com/)

第一次进入小屋会有五步互动引导。点右上角齿轮进入家长设置，可以重播引导、编辑任务、约定愿望和调整作息。点墙上的钟可查看本地时间。默认 07:00 起床、20:30 睡觉，房间只有白天和夜晚两种状态。

横向滑动房间切换视角。点星星去任务板，完成后确认打卡。新存档有 35 颗星和一把梳子。点底部商店换玩具，拖动左边圆桌上的玩具和小猫玩。玩具用完会留在地上，拖回右边任一收纳箱，每天首次收拾奖励 1 颗星。点箱子可以取出已拥有的玩具，拖回圆桌也能重新摆放。点窗边的许愿瓶存愿望。摸猫、玩耍和护理每天分别奖励 1、2、2 颗星。所有任务完成后每天另得 5 颗星。购物不影响累计等级或愿望进度。点击左上角头像可查看荣誉墙、挂勋章、查看愿望和每日记录。

未登录存档使用浏览器 localStorage 的 `xiaoke.guest`。已注册用户可在故事首页或取名页直接用邮箱验证码登录，也能从家长设置登录。使用支持 WebGL 2 的现代浏览器。提醒需要页面在前台，语音使用内置录音，自定义任务名只以文字显示。家长算术题用于减少误触。

## 构建与本地预览

使用 Node.js 和 npm。先准备 `.env.local`（可从 `.env.example` 复制）并填入三个公开的 CloudBase 设置，然后：

```sh
npm ci
bash build.sh
npm start
# 打开 http://127.0.0.1:8787
```

```dotenv
CLOUDBASE_ENV_ID=你的环境ID
CLOUDBASE_REGION=ap-shanghai
CLOUDBASE_PUBLISHABLE_KEY=你的Publishable Key
```

构建脚本只读取这三个公开值并注入前端；`.env.local` 已被 Git 忽略。缺少它们时页面仍能打开，但登录会提示未配置。`server.mjs` 只是本地静态预览服务器，不提供账号或数据库 API。Publishable Key 在前端可见，**不要**把 CloudBase 的 API Key / 服务端密钥放进仓库或 `.env.local`。

修改 3D 模型后，在安装 Chrome 的电脑上运行 `node bake.cjs` 重新生成 icons.json，再构建 HTML。运行 `node phase-one.cjs` 检查新手引导、打卡、商城和昼夜切换。运行 `node mock-login.cjs` 可在不发送邮件、不连接真实存档的情况下检查老用户登录和会话恢复。腾讯云从 main 分支运行 `npm run hosting`，发布预先构建的 index.html 和静态资源到 dist。

## 邮箱验证码登录（CloudBase）

- 前端使用 `cloudbase.init({env, region, accessKey, persistence:'local'})`。直接登录使用 `shouldCreateUser:false`，注册入口允许建号。通过 `data.verifyOtp({token})` 校验验证码。启动时由 `auth.getSession()` 恢复会话。默认客户端刷新令牌有效期为 30 天，退出登录、清除站点数据或会话失效后需重新验证。
- 当前环境 `crowded-kiwi-d3gr8r4z5d3c3425e`（上海 ap-shanghai，免费体验版）已开启「邮箱验证码」登录、关闭用户名密码/匿名/手机号登录，并开启了平台默认邮件代发。在控制台可检查：云开发平台 → 身份认证 → 登录方式 → 邮箱验证码 → 配置发件邮箱 → 开启邮件代发。
- 仓库不含任何邮件或云服务密钥。`.env.local` 中的 Publishable Key 是公开的客户端密钥，只有登录/数据库权限由 CloudBase Auth + RLS 控制。
- 换设备时用同一个邮箱登录即可；退出登录只清除当前登录态并切回本机未登录缓存，云端数据保留。

## 数据模型与安全规则

CloudBase 环境是 PostgreSQL 模式，`auth.uid()` 返回当前用户的 `sub` 文本（即 `auth.users.sub`，与 `user.id` 一致）。四张业务表都以 `user_id text` 归属，并开启行级安全（RLS）：

| 表 | 内容 | 主键 |
| --- | --- | --- |
| `player_profiles` | 小猫/小朋友资料、adopted、帽子/樱花装扮 | `user_id` |
| `player_wallets` | 星星、旧券与成长值、背包道具。items 前六项保留旧存档，第七项是版本化的小屋进度 | `user_id` |
| `player_tasks` | 自定义任务：名称、图标、时长、奖励、提醒时间、顺序 | `(user_id, task_id)` |
| `player_days` | 每日打卡（done/alerts 任务 id 数组）、wash、brush | `(user_id, day)` |

安全规则（见 `cloudbase/migrations/20261223145958_create_cloud_sync_tables.sql`）：

- 四张表都启用 RLS，并各有 SELECT / INSERT / UPDATE / DELETE 四条策略；策略条件是 `user_id = (select auth.uid())`。
- 回收了 `public`、`anon`、`authenticated` 的默认表权限，只给 `authenticated` 授予 CRUD 权限；`anon` 无法读写任何业务表。

### 同步与合并规则

- 登录后本机先写入 `xiaoke.account.<user_id>` 缓存，这是当前账号专属的本地缓存。**未登录缓存**是 `xiaoke.guest`（旧的 `xiaoke.1` 首次加载时会迁移过来）。
- 邮箱验证码登录成功后，如果游客缓存里有真实进度（有打卡、经验、装扮等），会把本机进度**主动合并**进账号并上传；合并后清除游客缓存。
  - 每日 done / alerts 按日期取并集；任务按 id 取并集（云端任务优先/在前，本机新增任务追加）。
  - 金币、扭蛋券、成长值取两边较大值；背包道具逐项取较大值；资料优先用云端已有资料。
- 普通刷新或已有会话重新进入时，以云端数据为准，不会拿旧账号缓存做 `max` 合并——这样另一台设备花掉金币后，旧设备刷新不会被缓存“还原”。
- 已登录状态下的改动先写本地账号缓存，约 600ms 防抖后只上传发生变化的行（wallet/profile 整行 upsert，tasks 列表变更时整组替换，days 只 upsert 变更日期并删除已移除日期）。待上传状态用 `xiaoke.pending.<user_id>` 标记；如果还没上传成功就刷新，会用该标记把本地脏缓存合并后重传。
- 退出当前账号会把内存状态切回 `xiaoke.guest`，不会加载上一个账号的数据；每个账号的缓存各自放在 `xiaoke.account.<user_id>`，所以同设备换账号时 B 只会读 B 的缓存或云端，不会带入 A 的打卡、任务和积分。
- 声音开关、愿望、正在进行的计时保存在当前设备。作息随小屋进度同步。

## 维护命令

已关联环境 `crowded-kiwi-d3gr8r4z5d3c3425e`（CLI 登录后）。

```sh
npx @cloudbase/cli@3.10.1 db pg migration list
npx @cloudbase/cli@3.10.1 db pg migration up
```

也可以使用 CloudBase MCP 的 `managePgDatabase`（`action=applyMigration`）应用迁移。邮箱登录方式的开关与 `EmailConfig.On`（平台默认邮件代发）通过 CloudBase 控制台或 `manageAppAuth` 维护；`.env.local` 只供前端构建使用。

第三方许可见 THREE-LICENSE.txt、OFL.txt 和 THIRD-PARTY.txt。
