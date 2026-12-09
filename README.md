# 班級聯絡簿

聯絡簿可記錄攜帶與繳交、作業、考試及其他事項。聯絡簿日期決定事項刊登在哪一天。填寫行事曆日期後，同一筆事項會在月曆上以類別顏色標記，點選該日期也能看到這筆事項。修改或刪除事項會同步更新標記。日期以台北時間為準。

儲存「攜帶與繳交」、「作業」或「考試」前必須填寫截止日期，這個日期也會顯示在行事曆。「其他」的行事曆日期可以留空。

新增或編輯「考試」時，先選科目和類型，再輸入考試項目。考試會依截止日期同步到班級成績簿，沿用同一筆聯絡簿事項的登記紀錄。

## 本機預覽

在專案根目錄執行以下指令，開啟 [本機預覽](http://127.0.0.1:43271/)。

```sh
python3 -m http.server 43271 --bind 127.0.0.1 --directory public
```

預設顯示範例事項，新增、編輯及刪除會儲存在目前瀏覽器。設定 Firebase 後，網站會切換為登入及雲端同步模式。

## Firebase 部署

預設專案為 `class-contact-zoe-20261206`。Firebase Hosting 會提供網頁應用程式的 SDK 設定。本機預覽會繼續使用範例資料。可在 `public/config.js` 修改班級名稱。

```sh
firebase deploy --only hosting --project class-contact-zoe-20261206
```

正式環境與班級成績簿共用 Firestore。跨站部署時，先從 `class_score` 部署共用規則，再部署聯絡簿 Hosting。

若 CLI 登入已失效，請執行 `firebase login --reauth`。部署到其他專案時，請先註冊 Web 應用程式、建立預設 Cloud Firestore 資料庫並啟用電子郵件／密碼登入，再以 `--project` 指定目標專案。

## 開通班級帳號

1. 在 [Firebase Authentication](https://console.firebase.google.com/project/class-contact-zoe-20261206/authentication/users) 新增帳號，記下各帳號的 UID。
2. 在 Firestore 的 `members` 集合，以 UID 為文件 ID 建立文件，並新增字串欄位 `role`。教師填 `teacher`，家長或學生填 `reader`。可由 Firebase 管理者在 Console 新增、變更或移除這些文件。

應用程式使用單一班級資料集。教師可新增、修改及刪除事項，家長與學生登入後可查看該班資料。

- [Firebase Web 設定](https://firebase.google.com/docs/web/setup)
- [Firestore 安全規則](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)
