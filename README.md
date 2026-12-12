# 砰！骰子版（多人連線網頁版）

不用帳號、不用特殊權限，朋友只要用手機打開你的網址就能一起玩。
支援 3～8 人、16 位角色能力、電腦玩家補位、斷線自動代打。

## 檔案說明

- `server.js`：多人連線伺服器（負責房間、規則、隱藏身分）
- `public/index.html`：遊戲網頁
- `public/game.js`：遊戲規則（伺服器與網頁共用）
- `package.json`：專案設定

## 方法一：先在自己電腦試玩

1. 安裝 Node.js（版本 18 以上，到 nodejs.org 下載）。
2. 在這個資料夾打開終端機，輸入：
   ```
   npm install
   npm start
   ```
3. 瀏覽器開 http://localhost:3000 。
4. 同一個 Wi-Fi 的手機，可以開 `http://你電腦的區域網路 IP:3000` 一起玩。

## 方法二：放上網路（Render 免費方案）

1. 到 github.com 註冊帳號，建立一個新的 repository（公開或私人都可以）。
2. 把這個資料夾裡的所有檔案上傳到 repository（網頁上有 Add file → Upload files）。
   `node_modules` 資料夾不用上傳。
3. 到 render.com 註冊（可用 GitHub 帳號登入）。
4. 按 New → Web Service，連接剛剛的 GitHub repository。
5. 設定：
   - Runtime（環境）：Node
   - Build Command：`npm install`
   - Start Command：`npm start`
   - Instance Type：Free
6. 按 Create / Deploy，等幾分鐘。完成後畫面上方會出現網址，例如 `https://xxxx.onrender.com`。
7. 把網址傳給朋友，輸入暱稱就能建立或加入房間。

## 要知道的事

- 免費方案閒置約 15 分鐘後會休眠，下次有人打開時要等約 1 分鐘醒來。休眠或重新部署後，進行到一半的遊戲會消失。
- 房間資料只存在伺服器記憶體，不需要資料庫。
- 其他主機（Railway、Fly.io、Glitch 等）也能用，只要支援 Node.js 和 WebSocket，啟動指令一樣是 `npm start`。
- 離線超過 15 秒的玩家，輪到他時會由電腦代打，重新連線後會自動回到原本的房間。
