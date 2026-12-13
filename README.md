# Private Travel Map Booklet

私密家庭旅行地图册。所有明文行程仅保存在本地 `private-data/`（已加入 `.gitignore`，不会上传至仓库），线上仅托管经 **AES-256-GCM** 加密后的 `data/vault.enc.js`。

---

## 日常维护流程（新增行程 / 修改内容 / 发布上线）

### 1. 新增一个城市行程
1. 复制 `private-data/_template.js`，按「城市-年月」重命名，例如：`private-data/chengdu-202705.js`。
2. 在新文件中填写酒店、每日站点（时间、名称、高德 GCJ-02 坐标 `lat`/`lng`、玩法说明、`backup` 人多备选）以及行前贴士。
3. 打开 `private-data/trips.js`，在 `window.TRIPS_INDEX` 数组中追加一条卡片索引，确保 `id` 与 `dataFile`（如 `"data/chengdu-202705.js"`）对应。

> 如果只是修改现有行程，直接编辑 `private-data/` 下对应的 `.js` 文件即可。

### 2. 本地加密打包
在仓库根目录运行（将 `<账号>` 和 `<密码>` 替换为实际访问凭据，**切勿写入仓库文件**）：

```bash
node tools/encrypt-vault.js <账号> <密码>
```

执行成功后会自动更新加密数据文件 `data/vault.enc.js`。

### 3. 提交并推送上线

```bash
git add data/vault.enc.js
git commit -m "Update travel vault"
git push
```

推送后等待约 30–60 秒，GitHub Pages 会自动完成更新。

---

## 修改访问账号或密码

无需修改任何网页代码，直接使用新凭据重新加密并推送即可（旧凭据随即失效）：

```bash
node tools/encrypt-vault.js <新账号> <新密码>
git add data/vault.enc.js
git commit -m "Rotate access credentials"
git push
```

---

## 安全说明
- `private-data/` 已被 `.gitignore` 忽略，执行 `git status` 时不应出现任何明文行程文件。
- 每次运行 `encrypt-vault.js` 都会生成全新的随机 `salt`（16 字节）与 `iv`（12 字节），通过 `PBKDF2-SHA256`（150,000 次迭代）派生 256 位密钥并以 `AES-256-GCM` 加密。
- 请务必使用不易被猜中的账号与较长密码，并避免将真实凭据写入 `README.md`、提交信息或脚本中。
