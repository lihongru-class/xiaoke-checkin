# 小可打卡

新版本功能、试玩价格和成长门槛请看 [产品路线](ROADMAP.md)。


[打开小橘的小屋](https://xiaoke-auto-crowded-kiwi-d3gr8r4z5d3c3425e.webapps.tcloudbase.com/)

点窗边的挂历或底部的「今日任务」打卡、补卡。点墙上的时钟开启专注。点齿轮进入家长设置，可编辑任务、约定愿望和调整作息。

横向滑动可以绕小屋一周。首页只有一个玩具柜。玩具可以放在地板、圆桌或柜子上，轻点收好。点头像查看成长奖励、猫咪和场景。从首页向左是绘本柜和书桌，点书桌也能打开今日任务。向右是神秘帐篷和荣誉墙，勋章可拖动换位。窗户对面是冰箱和扭蛋机。游戏互动奖励默认关闭。星星可在商城兑换，家长也可记录现实消费。兑换不影响累计等级和愿望进度。

未登录存档使用浏览器 localStorage 的 `xiaoke.guest`。已注册用户可在故事首页或取名页直接用邮箱验证码登录，也能从家长设置登录。使用支持 WebGL 2 的现代浏览器。提醒需要页面在前台，绘本使用内置朗读，未收录的自定义任务使用通用提示音。家长算术题用于减少误触。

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

构建脚本只读取这三个公开值并注入前端；`.env.local` 已被 Git 忽略。配置不全会中止构建，避免覆盖线上登录版。`server.mjs` 只是本地静态预览服务器，不提供账号或数据库 API。Publishable Key 在前端可见，**不要**把 CloudBase 的 API Key / 服务端密钥放进仓库或 `.env.local`。

当前生产入口为 `room.html`，以私密预览 a179b515 为基础，包含场景引导、绘本配音及完整装扮。通过 `bash build.sh` 调用 `release.cjs` 注入 CloudBase SDK 和公开设置。旧的模块源码与 `preview.cjs` 用于查阅和历史测试，不能直接覆盖当前页面。腾讯云从 main 分支运行 `npm run hosting`，发布预先构建的 index.html 和静态资源到 dist。

首次进入小屋自动显示场景引导。可以从头像的「打卡指南」或家长中心的「重温引导」再次打开。引导不会提交练习结果。正式注册从开场故事最后一页进入，已有账号可以在第一页直接登录。演示请使用 `?tour#demo`，它会停用登录并使用隔离的示例存档。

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
