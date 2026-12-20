export const DOCS_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sunny API · sandbox</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;800&family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap" rel="stylesheet">
<style>
:root{--cream:#FFFBF0;--navy:#0B1220;--sun:#FFC83D;--soft:#55607a;--line:#efe6cc}
*{box-sizing:border-box}body{margin:0;background:var(--cream);color:var(--navy);font:16px/1.6 Inter,system-ui,sans-serif}
header{background:var(--navy);color:var(--cream);padding:48px 24px}
.wrap{max-width:860px;margin:0 auto}
h1,h2,h3{font-family:Outfit,Inter,sans-serif;letter-spacing:-.02em;line-height:1.15}
h1{font-size:44px;margin:12px 0 8px}h2{font-size:28px;margin-top:48px}h3{font-size:19px;margin-top:28px}
.logo{display:flex;align-items:center;gap:12px;font:800 26px Outfit}
.badge{display:inline-block;background:var(--sun);color:var(--navy);font:600 12px Inter;padding:3px 10px;border-radius:99px;letter-spacing:.04em}
header p{color:#c9cfdd;max-width:640px}
main{padding:8px 24px 80px}
pre{background:var(--navy);color:#e8ecf5;padding:16px 18px;border-radius:14px;overflow:auto;font:13.5px/1.55 "JetBrains Mono",monospace}
code{font-family:"JetBrains Mono",monospace;font-size:.92em;background:#f6edd2;padding:1px 6px;border-radius:6px}pre code{background:none;padding:0}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:15px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{font:600 13px Inter;color:var(--soft);text-transform:uppercase;letter-spacing:.05em}
.step{display:flex;gap:14px;margin:18px 0}.n{flex:none;width:30px;height:30px;border-radius:50%;background:var(--sun);font:800 15px Outfit;display:grid;place-items:center}
.note{background:#fff3c4;border-left:4px solid var(--sun);padding:12px 16px;border-radius:10px}
a{color:#1e42d8}
</style></head><body>
<header><div class="wrap">
<div class="logo"><svg width="40" height="40" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="#FFC83D"/><path d="M136 296 A120 120 0 0 1 376 296 Z" fill="#0B1220"/><rect x="120" y="326" width="272" height="34" rx="17" fill="#0B1220"/><rect x="176" y="384" width="160" height="34" rx="17" fill="#0B1220" opacity=".55"/></svg>sunny</div>
<span class="badge">SANDBOX · STELLAR TESTNET</span>
<h1>Pay any local QR with USDC on Stellar.</h1>
<p>One API to accept a PIX, VietQR, QR Ph, Peru, Argentina or Colombia QR code and settle it from a Stellar USDC wallet. The payer always signs: Sunny never holds funds or keys. Local payouts are provided by Gaian.</p>
</div></header>
<main><div class="wrap">

<h2>Quickstart (5 calls)</h2>
<div class="step"><div class="n">1</div><div><b>Get a sandbox key</b><pre><code>curl -X POST $BASE/v1/sandbox/keys -H 'content-type: application/json' -d '{"name":"acme"}'
# → { "apiKey": "sk_test_…" }   shown once</code></pre></div></div>
<div class="step"><div class="n">2</div><div><b>Register the payer</b> (any Stellar testnet account with a USDC trustline)<pre><code>curl -X POST $BASE/v1/payers -H "authorization: Bearer $KEY" -H 'content-type: application/json' \\
  -d '{"address":"G…","country":"BR"}'
# → { "markets": { "BR": "APPROVED", … } }   sandbox KYC is approved automatically</code></pre></div></div>
<div class="step"><div class="n">3</div><div><b>Quote the QR</b> (valid 120 s)<pre><code>curl -X POST $BASE/v1/quotes -H "authorization: Bearer $KEY" -H 'content-type: application/json' \\
  -d '{"address":"G…","qr":"00020126380014br.gov.bcb.pix…6304EC18","country":"BR"}'
# → { "quoteId": "…", "pay": { "amount": 25, "currency": "BRL" }, "cost": { "usdc": "4.79", "rate": "5.35" } }</code></pre></div></div>
<div class="step"><div class="n">4</div><div><b>Create the payment</b>, then sign and submit the returned Stellar transaction with the payer's wallet<pre><code>curl -X POST $BASE/v1/payments -H "authorization: Bearer $KEY" -H 'content-type: application/json' -d '{"quoteId":"…"}'
# → { "paymentId": "…", "transaction": "AAAA…(base64 XDR)", "memo": "…", "usdc": "4.79" }</code></pre></div></div>
<div class="step"><div class="n">5</div><div><b>Confirm and track</b><pre><code>curl -X POST $BASE/v1/payments/$ID/confirm -H "authorization: Bearer $KEY" -H 'content-type: application/json' -d '{"txHash":"…"}'
curl $BASE/v1/payments/$ID -H "authorization: Bearer $KEY"
# → { "status": "completed", "final": true }</code></pre></div></div>

<div class="note"><b>Sandbox behaviour.</b> The Stellar leg is real (testnet USDC, issuer <code>GBBD47IF…LFLA5</code>). The local payout is simulated and succeeds by default. Get testnet USDC by swapping XLM on the testnet DEX or at faucet.circle.com.</div>

<h2>Endpoints</h2>
<table><tr><th>Method</th><th>Path</th><th>What it does</th></tr>
<tr><td>POST</td><td><code>/v1/sandbox/keys</code></td><td>Self-serve sandbox key (no auth)</td></tr>
<tr><td>GET</td><td><code>/v1/rates</code></td><td>Live corridors and USDC rates (no auth)</td></tr>
<tr><td>POST</td><td><code>/v1/payers</code></td><td>Registers a Stellar payer; returns approved markets</td></tr>
<tr><td>POST</td><td><code>/v1/quotes</code></td><td>Decodes the QR and prices it in USDC (expires in 120 s)</td></tr>
<tr><td>POST</td><td><code>/v1/payments</code></td><td>Creates the payment; returns an unsigned Stellar transaction with memo</td></tr>
<tr><td>POST</td><td><code>/v1/payments/{id}/confirm</code></td><td>Verifies the submitted transaction hash</td></tr>
<tr><td>GET</td><td><code>/v1/payments/{id}</code></td><td>Status: awaiting_payment → processing → completed | failed | expired</td></tr>
<tr><td>GET</td><td><code>/v1/health</code></td><td>Liveness</td></tr></table>

<h2>Errors</h2>
<p>Every error is <code>{"error":{"code","message"}}</code>. Common codes: <code>unauthorized</code>, <code>invalid_address</code>, <code>qr_required</code>, <code>USER_NOT_ELIGIBLE</code> (payer not approved for that country), <code>QUOTE_EXPIRED</code>.</p>

<h2>Security model</h2>
<ul><li>Non-custodial: the API only returns unsigned transactions. Signing happens in the payer's wallet.</li>
<li>Sandbox keys are stored hashed (SHA-256). Gaian credentials live as Worker secrets and are never sent to clients.</li>
<li>Production would replace the sandbox KYC with Gaian's hosted KYC and issue live keys after KYB.</li></ul>
</div></main></body></html>`;
