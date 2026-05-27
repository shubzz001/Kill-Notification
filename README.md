# 🔔 Kill-Notification Center

A React Native + TypeScript notification control system with a master **Global Kill Switch** and granular sub-channel filters.

---

## 🛠️ Quick Installation

Install dependencies:
```bash
# 1. Install Node modules
npm install

# 2. Install iOS CocoaPods (macOS Only)
cd ios && pod install && cd ..
```

---

## 🏃 Running the Application

### 1. Start Metro Bundler
```bash
npm start
```

### 2. Compile & Run App
* **Android:** `npx react-native run-android`
* **iOS:** `npm run ios`

---
### 3. For server 
```bash
node server.js
```


## ⚡ Handling Port Conflicts (Port 8081 busy)

If port `8081` is already in use, you have two quick options:

### Option A: Free Port 8081 (Recommended)
* **Windows (PowerShell):**
  ```powershell
  Stop-Process -Id (Get-NetTCPConnection -LocalPort 8081).OwningProcess -Force
  ```
* **macOS / Linux:**
  ```bash
  kill -9 $(lsof -t -i:8081)
  ```

### Option B: Run on a Custom Port (e.g. 8082)
* **Start Metro:** `npx react-native start --port 8082`
* **Run App:** `npx react-native run-android --port 8082` (or `run-ios --port 8082`)

---

## 🧪 Testing the "Kill Gate" Gateways

The project automatically initializes in **Developer Sandbox Mode** if native Firebase configs are missing, allowing instant local manual testing:

1. Scroll down to the **🔬 Notification Verification Playground** in the app UI settings dashboard.
2. Toggle the **Allow Push Notifications** switch `OFF` and click **Simulate Marketing**.
   * *Result:* The notification is successfully suppressed (`🚫 Blocked! Reason: KILLED_GLOBAL`).
3. Toggle the global switch `ON`, but turn **Marketing & Deals** `OFF`. Click **Simulate Marketing**.
   * *Result:* Suppressed locally (`🚫 Blocked! Reason: MARKETING_DISABLED`).
4. Keep marketing disabled but turn **Transactions & Billing** `ON`. Click **Simulate Transaction**.
   * *Result:* The push passes evaluation checks (`✅ Allowed`) and triggers a high-priority system status-bar notification instantly.
    