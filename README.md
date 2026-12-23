# 小可打卡

[打开小橘的小屋](https://lihongru-class.github.io/xiaoke-checkin/)

在房间空处横向滑动切换视角。摸小猫的头、点冰箱喂食、点黑板选择任务、点扭蛋机领奖。点金币打开商城，点齿轮管理每日任务。

未登录时数据使用浏览器 localStorage 保存在当前站点和设备，清除站点数据会删除记录。可以在「家长设置 → 登录 / 注册」用手机号和短信验证码登录；首次登录会自动创建账号，登录后进度自动保存到 Supabase 的 Postgres 数据库，换设备用同一个手机号登录即可继续。不同账号的数据互相隔离。支持 WebGL 2 的现代浏览器可用。定时提醒需要页面打开，语音引导优先播放内置音频，自定义内容使用设备语音合成。家长算术题用于减少误触。

## 构建与本地预览

使用 Node.js 和 npm。先准备 `.env.local`（可从 `.env.example` 复制）并填入 `SUPABASE_URL` 和 `SUPABASE_PUBLISHABLE_KEY`，然后：

```sh
npm ci
sh build.sh
npm start
# 打开 http://127.0.0.1:8787
```

构建脚本只读取这两个公开值并注入前端；`.env.local` 已被 Git 忽略。缺少这两个值时页面仍能打开，但登录会提示未配置。`server.mjs` 只是本地静态预览服务器，不提供账号或数据库 API。

修改 3D 模型后，在安装 Chrome 的电脑上运行 `node bake.cjs` 重新生成 icons.json，再构建 HTML。测试可运行 `node test.cjs flow` 和 `node orbit-test.cjs`。

## 短信验证码登录

- 使用 Supabase Auth 的手机号 OTP：`signInWithOtp` 发送验证码，`verifyOtp` 校验登录。中国大陆手机号可直接输入 11 位数字，会自动规范为 `+86` 开头的 E.164 格式并保存到账号下。
- 登录页在「家长入口 → 每日任务管理 → 登录 / 注册（短信验证码）」。没有注册和密码步骤：第一次验证通过会自动创建账号，以后用同一手机号登录。
- 真实发送短信前，需要在 Supabase 控制台 **Authentication → Providers → Phone** 中启用 Phone provider，并填写短信服务商的凭据（例如 Twilio 的 Account SID、Auth Token、Messaging Service SID）。也可以改用 Send SMS Hook 接入国内短信服务。仓库不包含任何短信服务商密钥，`.env.local` 里也不应提交真实密钥。
- Supabase 的 CLI `config push` 不管理 Twilio 凭据和 `auth.sms.test_otp` 字段；这两类设置需要在控制台（或 Management API）里改。
- 测试时可以临时在 Auth 配置的 `auth.sms.test_otp` 中为测试号码设置固定验证码，验证完立即删除，并清理测试用户。

## 云存档

- 表：`public.player_saves`（`user_id uuid primary key references auth.users(id)`、`state jsonb`、`updated_at timestamptz`）。已启用 Row Level Security，并授权给 `authenticated` 角色：每个登录用户只能 SELECT / INSERT / UPDATE 自己的 `user_id` 那一行，`anon` 没有任何权限。
- 首次登录会读取云端存档；如果该账号还没有存档，就把本机当前进度上传作为初始存档。这保证了老用户第一次登录也能带走原来的打卡记录。
- 之后每次进度改动会先写入 localStorage，再经过约 600ms 防抖同步到云端；页面隐藏/离开时也会立即冲刷待同步的改动。同步进行中产生的新改动不会丢，会在同一次循环里继续上传。
- 退出登录只清除本机显示和登录会话，云端存档保留；换设备用同一手机号重新登录后自动恢复。
- 迁移文件：`supabase/migrations/20261221162405_create_player_saves.sql`，其中也包含移除旧微信登录相关表的清理语句。该迁移已应用到 Supabase 项目 `bfiwchrghpmquwgicqie` 并记入迁移历史。
- 后续手动应用迁移可使用：`npx supabase link --project-ref bfiwchrghpmquwgicqie`，然后 `npx supabase db push --remote=bfiwchrghpmquwgicqie`（需要有效的 `SUPABASE_DB_PASSWORD`）。如果数据库密码不可用，也可以 `npx supabase db query --remote=bfiwchrghpmquwgicqie --file <迁移文件> --yes`，然后补 `supabase_migrations.schema_migrations` 记录。

第三方许可见 THREE-LICENSE.txt、OFL.txt 和 THIRD-PARTY.txt。
