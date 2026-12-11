# サッカーセレクション iOSアプリ（Expo）

soccer-selection.jp のセレクション情報をアプリで見る。お気に入りクラブの募集公開・締切／開催3日前をプッシュ通知する。

- データ：サイトの `/api/app/*`（selections / clubs / register / watch）
- 通知：サイトの `/api/cron/app-push`（毎朝8:07 JST、Expo Push Service 経由）
- DB：`supabase/migrations/20261212000000_app_push.sql`（app_devices / app_watches / app_push_log）

## 初回だけ（Mac mini のターミナル）

```bash
cd mobile
npm install
npx eas-cli@latest login          # Expoアカウント
npx eas-cli@latest init           # projectId が app.json に入る（通知に必須）
npx eas-cli@latest build -p ios --profile production   # Apple ID でログイン → 証明書は自動作成
npx eas-cli@latest submit -p ios --latest              # App Store Connect へ送る
```

## 動作確認

```bash
npx expo start          # iPhone の Expo Go で読み取り（通知以外の確認）
npx expo start --web    # ブラウザで画面確認
```

## 更新

- 画面・文言だけの修正：`npx eas-cli@latest update --branch production`
- ネイティブ設定（app.json の plugins 等）を変えたら：build → submit をやり直す
