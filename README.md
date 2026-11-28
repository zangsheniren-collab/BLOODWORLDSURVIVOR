# BLOODWORLD : SURVIVAL v0.6

## 納品形式
- `index.html`：ゲーム本体（CSS・JavaScript・キャラクター画像を内蔵）
- `README.md`：説明書
- `.nojekyll`：GitHub Pages用設定

`assets` フォルダ、`game.js`、`style.css` は不要です。

## v0.6 主な更新
### マップ
- 旧マップの縦横3倍、総面積9倍のワールド
- プレイヤー追従カメラとワールド座標へ刷新
- 祈京の「庭園跡」「旧市街」「工業外縁」の3エリア
- 草むら、花、石畳、亀裂、瓦礫、金属床、汚れなどの環境テクスチャ
- 全体マップと敵・血晶・プレイヤー位置を表示するミニマップ
- ワールド境界と画面外からの敵出現を実装

### ドット表現
- 16-bit風の輪郭、陰影、ハイライト、髪束、衣装パネル、装飾を重ねたキャラクタースプライト
- 花森鈴音は銀髪・花飾り・黄花と緑葉・紫のスカートをモチーフに描画
- 飛雷走過は銀髪・青いヘアアクセサリー・紺のコート・シアンの回路発光をモチーフに描画
- 敵も単純な四角形から、影の輪郭・角・顔・装甲・コアを持つ敵スプライトに変更
- キャラクターは移動方向にかかわらず正面を向く

### 内部構成
同一HTML内で以下のデータ・処理を分けています。
- Character Data / Character Renderer
- Ability Data / Ability System
- Enemy Data / Enemy Renderer
- World Data / Map Renderer / Camera
- Audio System
- System Registry（GAME_DATA / GAME_SYSTEMS）

### 維持した仕様
- 初期キャラクター：花森鈴音・飛雷走過
- 能力：共通80、花森専用10、走過専用10（合計100）
- 最大5段階の能力ランクアップ、6種類の特殊コンボ
- TIME SURVIVAL / ENDLESS、STANDARD / INTENSE
- 自動攻撃、固有スキル、レベルアップ、効果音、ブラウザ内ベスト記録

## GitHub Pages
1. ZIPを解凍
2. `index.html`、`README.md`、`.nojekyll` をリポジトリ直下へアップロード
3. `index.html` を置き換えて公開

## 操作
- スマートフォン：左スティックで移動、右下ボタンで固有スキル
- PC：WASD / 矢印キーで移動、Spaceで固有スキル、Escで一時停止
- 攻撃は射程内の最も近い敵を自動で狙います

## 注意
単一ファイル構成です。外部画像・音声・JavaScriptライブラリの読み込みはありません。実機での連続プレイ・画面回転・負荷テストは未完了のため、公開後にAndroidで確認してください。
