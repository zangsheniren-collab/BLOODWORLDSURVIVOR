# BLOODWORLD : SURVIVAL v0.38 — Test Report

## 検査結果

- [x] ZIPの展開先を確認：ルート直下のファイルのみ、サブフォルダ0件
- [x] JavaScript構文検査：12ファイル（データ8／ゲーム本体／音響／セーブ管理／Service Worker）
- [x] HTMLパース：214個のID、重複0件
- [x] HTMLから参照するローカルCSS／JS／アイコン／manifestの欠落0件
- [x] CSSパース：772ルール、パーサーエラー0件
- [x] PWA manifestのJSON検査、SVG／PNGアイコン参照確認
- [x] Service Workerのキャッシュ一覧：ルートのアプリ資産65件、欠落0件
- [x] 旧 `audio/` パス参照が残っていないことを確認
- [x] 41音源の内訳：SFX 38件、BGM 3件
- [x] ffprobeで41個すべてのMP3メタデータ検査
- [x] ffmpegで41個すべてのMP3全編デコード検査
- [x] `sound-engine.js` をNode.jsのAudioContextテストダブルで実行：実ファイル41/41読み込み・デコード成功
- [x] 音響ミキサー：MASTER／SFX／BGMの変更、ミュート切替、標準音量へ戻す処理を確認
- [x] 音響エンジン：UI効果音とBGM再生メソッドの呼び出し確認
- [x] `save-manager.js` のNode.jsテスト：`bw_` キーのみをバックアップ、無効形式の拒否、値の復元、バックアップ外キーの保持
- [x] セーブ復元中の書き込みエラーを模擬し、ロールバックで元の値が復旧することを確認
- [x] ZIPのCRC／ファイル整合性検査

## 構成

- 配布ZIPのファイル数：66
- ディレクトリ項目：0
- MP3：41（SFX 38／BGM 3）
- PNGアイコン：192px、512px
- 既存のゲーム本体・データ・スプライト画像を維持

## 実行環境上の制約

この実行環境ではChromiumによる `http://127.0.0.1` と `file://` のページ遷移が `ERR_BLOCKED_BY_ADMINISTRATOR` で拒否されたため、実画面のブラウザ操作テストは完了していません。そのため、v0.38ではHTML/CSS/JavaScriptの静的検査、Node.jsの音響・セーブ管理テスト、実MP3の全件デコード検査を行いました。GitHub Pages公開後のService Workerインストール、Android実機の表示・音質、ブラウザ再起動後の保存動作は公開環境で最終確認が必要です。

## 注意点

- セーブデータはブラウザの `localStorage` に保存され、端末間同期はありません。
- Service Workerの初回キャッシュ完了前はオフライン利用できません。
- すべての音声再生はブラウザの自動再生制限に従い、ユーザーの最初の操作後に有効化されます。
