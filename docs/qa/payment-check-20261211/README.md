# 請求・入金チェック 入力と結果の接続

2026-12-11 JST、既存PR15へ継続。親2831fc6c646bc1065a1b14be18ab2f01e9f367a7、main83dfaa43f056552ab5f4fde4a03e5c3b30c4d79d。照合coreは変更せず、案内/tools/payment-check/→処理/payment-check/→結果の1工程を接続。

架空例は請求0001=1000円/未入金、0002=2000円に500円/一部入金、0003=3000円に1000+2000円/入金済み、0004=4000円に5000円/要確認。請求9999宛100円は未振分として別表へ。重複IDは確認済み額に加算せず、要確認残額は未確定。入力変更で旧結果を隠し、エラー時は入力維持、消去/pagehideで本文破棄。本文のURL渡し・保存・外部送信なし、入力をtextContentで表示。

ローカル：全Git取得blob一致。npm ci --ignore-scripts --no-audit --no-fund（既存lockの1依存のみ）、build、51/51テスト、構文、release guard成功。ガードfixtureへ新import元を追加、広告誤有効化の拒否を維持。新ルート追加に伴い案内20/処理index12（一覧含む）へ期待件数を更新。処理13HTMLは404を含む。基本8＋見積王＋請求入金＝10サービス、pipelineは横断機能。

ローカルPlaywrightは既存バンドルChromium欠落、/usr/bin/chromiumもラッパーのみで実体欠落。PC/390pxの実操作・入力後ネットワーク・実配信SHAは未確認、合格を捏造しない。qa-payment.cjsは既存Playwright/実ブラウザが使える環境向けの再現ハーネス（新依存追加なし）。Draft previewで確認後、同版証拠を追補する。

案内・処理を別origin、処理CSP connect-src none/form-action none/noindex/no-referrerを維持。広告フラグ/コード/既存本文/見積王PDFの変更なし。AdSense申請・所有確認・承認・配信・収益、一般PV/開始/検索は未確認。本番10件稼働の認定なし。
