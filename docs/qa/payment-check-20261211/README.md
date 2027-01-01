# 請求・入金チェック 入力と結果の接続

2026-12-11 JST、既存PR15へ継続。親2831fc6c646bc1065a1b14be18ab2f01e9f367a7、main83dfaa43f056552ab5f4fde4a03e5c3b30c4d79d。照合coreは変更せず、案内/tools/payment-check/→処理/payment-check/→結果の1工程を接続。

架空例は請求0001=1000円/未入金、0002=2000円に500円/一部入金、0003=3000円に1000+2000円/入金済み、0004=4000円に5000円/要確認。請求9999宛100円は未振分として別表へ。重複IDは確認済み額に加算せず、要確認残額は未確定。入力変更で旧結果を隠し、エラー時は入力維持、消去/pagehideで本文破棄。本文のURL渡し・保存・外部送信なし、入力をtextContentで表示。

ローカル：全Git取得blob一致。npm ci --ignore-scripts --no-audit --no-fund（既存lockの1依存のみ）、build、51/51テスト、構文、release guard成功。ガードfixtureへ新import元を追加、広告誤有効化の拒否を維持。新ルート追加に伴い案内20/処理index12（一覧含む）へ期待件数を更新。処理13HTMLは404を含む。基本8＋見積王＋請求入金＝10サービス、pipelineは横断機能。

ローカルPlaywrightは既存バンドルChromium欠落、/usr/bin/chromiumもラッパーのみで実体欠落。PC/390pxの実操作・入力後ネットワーク・実配信SHAは未確認、合格を捏造しない。qa-payment.cjsは既存Playwright/実ブラウザが使える環境向けの再現ハーネス（新依存追加なし）。Draft previewで確認後、同版証拠を追補する。

案内・処理を別origin、処理CSP connect-src none/form-action none/noindex/no-referrerを維持。広告フラグ/コード/既存本文/見積王PDFの変更なし。AdSense申請・所有確認・承認・配信・収益、一般PV/開始/検索は未確認。本番10件稼働の認定なし。

## 2026-12-21 JST：入力処理の回帰検査

公開前の未完ゲートを維持したまま、tests/payment-app.test.mjsに実アプリのイベントハンドラを実行する2件を追加。照合→入力訂正→金額エラー→ショートカットで復帰→消去→pagehide、およびHTML風の架空IDを文字として表示する経路を検査。ネットワーク・保存・Cookie・ログ・ナビゲーション・タイマーの呼び出しを検出するDOM模擬環境で副作用0件。既存照合4件と合わせローカル6/6成功。fetch呼び出し追加とinnerHTML代入の故意の変更を別の一時コピーへ入れ、どちらも新検査が失敗することを確認。

これはNode上のDOM模擬検査であり、実ブラウザーの入力後HTTP要求0件を証明しない。既存51件の結果は旧head4d1d451の証拠として保持し、新headの全体結果はCIで別に記録する。処理プレビューのDOMではformなし、入力欄autocomplete=off/nameなし、処理スクリプト/payment-app.mjs、結果通知role=status/aria-live=politeを確認（クラウドChrome1363×936 CSS px）。スマホ/実機と入力後の実通信記録は未確認。

案内プレビューから同版処理への接続は、既存Preview TOOLS_ORIGINの設定条件待ち。Cloudflareの所有者専用設定を変更せず、PRはDraft・本番第10サービスは公開未達。前回のPC架空4判定は再実行しない。本番はmain83dfaa43の既存9サービス構成を維持。次は同版プレビューの接続とモバイル/通信実測を検収可能な環境で確認する。

## 2026-12-23 JST：既存CIでのブラウザー検収

ローカルChromium本体の欠落と実画面の幅変更・通信取得機能の不足を踏まえ、既存validateのPR検査へPlaywright 1.57.0の一時インストールと既存qa-payment.cjsの実行を接続。package.json/lock・処理側配信物へ依存を追加しない。ハーネスは320/390/1280 CSS pxで、案内→新規タブの処理→架空4判定→訂正→重複除外→金額エラーと復帰→消去を操作する。入力後のrequest/pageerror・保存領域、画面全体の横溢れを照合しJSON/画像を7日間のCI artifactへ保存する。本文は架空のみ。

ブラウザーは実行するが、HTTPSの案内/処理リクエストは同じdistのファイルで応答する隔離試験。実Cloudflareプレビューの直通・実レスポンス・実機や独立受入とは分離する。案内Preview TOOLS_ORIGIN設定待ち、PR Draft、本番第10サービス公開未達を維持。実行の合否は同コミットのvalidateログとartifactを確認して記録し、本書の追加だけでは合格にしない。
