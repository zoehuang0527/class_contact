# 班級聯絡簿

聯絡簿可記錄攜帶與繳交、作業、考試及其他事項。聯絡簿日期決定事項刊登在哪一天。填寫行事曆日期後，同一筆事項會在月曆上以類別顏色標記，點選該日期也能看到這筆事項。修改或刪除事項會同步更新標記。日期以台北時間為準。

## 本機預覽

在專案根目錄執行以下指令，開啟 [本機預覽](http://127.0.0.1:43271/)。

```sh
python3 -m http.server 43271 --bind 127.0.0.1 --directory public
```

預設顯示範例事項，新增、編輯及刪除會儲存在目前瀏覽器。設定 Firebase 後，網站會切換為登入及雲端同步模式。

## 開通 Firebase 並部署

1. 在 [Firebase Console](https://console.firebase.google.com/) 建立專案並註冊 Web 應用程式。將 Web 應用程式設定物件填入 `public/config.js` 的 `firebaseConfig`，可在同一個檔案修改班級名稱。Firebase Web 設定物件可由瀏覽器讀取，請勿放入管理員金鑰或服務帳戶憑證。
2. 在同一專案建立預設的 Cloud Firestore 資料庫，並在 Authentication 啟用電子郵件／密碼登入。從 Authentication 新增使用者，記下各帳號的 UID。
3. 在 Firestore 建立 `members` 集合，以 UID 作為文件 ID。文件內新增字串欄位 `role`，教師填 `teacher`，家長或學生填 `reader`。可由 Firebase 管理者在 Console 新增、變更或移除這些文件。
4. 使用已授權的 Firebase CLI，將下方的 `YOUR_PROJECT_ID` 改為班級專案 ID，再部署 Firestore 規則與 Hosting。部署後的網址會由 CLI 顯示。若原本的登入已失效，請執行 `firebase login --reauth`。

```sh
firebase login
firebase deploy --only firestore:rules,hosting --project YOUR_PROJECT_ID
```

應用程式使用單一班級資料集。教師可新增、修改及刪除事項，家長與學生登入後可查看該班資料。規則以 `members` 文件控制讀寫權限。

- [Firebase Web 設定](https://firebase.google.com/docs/web/setup)
- [Firestore 安全規則](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)
