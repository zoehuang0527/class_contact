# 班級聯絡簿

聯絡簿可記錄攜帶與繳交、作業、考試及其他事項。聯絡簿日期決定事項刊登在哪一天。填寫行事曆日期後，同一筆事項會在月曆上以類別顏色標記，點選該日期也能看到這筆事項。修改或刪除事項會同步更新標記。日期以台北時間為準。

儲存「攜帶與繳交」、「作業」或「考試」前必須填寫截止日期，這個日期也會顯示在行事曆。「其他」的行事曆日期可以留空。

新增或編輯「考試」時，先選科目和類型，再輸入考試項目。考試會依截止日期同步到班級成績簿，沿用同一筆聯絡簿事項的登記紀錄。

教師確認刪除聯絡簿事項後，會一併刪除從該事項同步的成績、訂正、作業繳交及相關封存紀錄。

## 本機預覽

在專案根目錄執行以下指令，開啟 [本機預覽](http://127.0.0.1:43271/)。

```sh
python3 -m http.server 43271 --bind 127.0.0.1 --directory public
```

預設顯示範例事項，新增、編輯及刪除會儲存在目前瀏覽器。設定 Firebase 後，網站會切換為登入及雲端同步模式。

## 正式入口與部署

[正式聯絡簿](https://class-accounts-zoe-20261206.web.app/?platform=contact) 由 `class_accounts` 統一管理登入與權限。發布聯絡簿更新時，在 `class_accounts/scripts/platforms.json` 更新聯絡簿的提交版本，再依權限中心的部署流程發布。

本專案的 Firestore 規則供獨立版本與本機模擬器使用。正式入口使用 `class_accounts/firestore.rules`。可在 `public/config.js` 修改聯絡簿名稱。

## 獨立版本的班級帳號

1. 在 [Firebase Authentication](https://console.firebase.google.com/project/class-contact-zoe-20261206/authentication/users) 新增帳號，記下各帳號的 UID。
2. 在 Firestore 的 `members` 集合，以 UID 為文件 ID 建立文件，並新增字串欄位 `role`。教師填 `teacher`，家長或學生填 `reader`。可由 Firebase 管理者在 Console 新增、變更或移除這些文件。

應用程式使用單一班級資料集。教師可新增、修改及刪除事項，家長與學生登入後可查看該班資料。

- [Firebase Web 設定](https://firebase.google.com/docs/web/setup)
- [Firestore 安全規則](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)
