// Pay a PIX holding only XLM: a path payment swaps XLM → USDC on the Stellar DEX and delivers
// exactly the quoted USDC to Gaian's deposit address, with the order memo, in one transaction.
//   node pay-pix-xlm.mjs        (creates and funds a throwaway testnet account with Friendbot)
import * as S from "@stellar/stellar-sdk";
const API="https://sunny-api.jairoamayac.workers.dev", H=new S.Horizon.Server("https://horizon-testnet.stellar.org");
const USDC=new S.Asset("USDC","GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const PIX="00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18";
const kp=S.Keypair.random(); await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
const {apiKey}=await (await fetch(API+"/v1/sandbox/keys",{method:"POST",body:JSON.stringify({name:"xlm-example"})})).json();
const api=async(m,p,b)=>(await fetch(API+p,{method:m,headers:{authorization:"Bearer "+apiKey,"content-type":"application/json"},body:b&&JSON.stringify(b)})).json();
const q=await api("POST","/v1/quotes",{address:kp.publicKey(),qr:PIX}); const p=await api("POST","/v1/payments",{quoteId:q.quoteId});
console.log("order",p.paymentId,q.cost.usdc,"memo",p.memo);
const path=(await H.strictReceivePaths([S.Asset.native()],USDC,q.cost.usdc).call()).records[0];
console.log("path XLM needed",path?.source_amount);
const acc=await H.loadAccount(kp.publicKey());
const tx=new S.TransactionBuilder(acc,{fee:"10000",networkPassphrase:S.Networks.TESTNET}).addOperation(S.Operation.pathPaymentStrictReceive({sendAsset:S.Asset.native(),sendMax:(Number(path.source_amount)*1.02).toFixed(7),destination:p.depositAddress,destAsset:USDC,destAmount:q.cost.usdc,path:path.path.map(a=>a.asset_type==="native"?S.Asset.native():new S.Asset(a.asset_code,a.asset_issuer))})).addMemo(S.Memo.text(p.memo)).setTimeout(120).build();
tx.sign(kp); const r=await H.submitTransaction(tx); console.log("tx",r.hash);
for(let i=0;i<10;i++){const v=await api("POST",`/v1/payments/${p.paymentId}/confirm`,{txHash:r.hash});console.log("confirm",JSON.stringify(v).slice(0,150));if(v.verification!=="pending")break;await new Promise(r=>setTimeout(r,3000))}
let s;for(let i=0;i<30;i++){s=await api("GET",`/v1/payments/${p.paymentId}`);if(s.final)break;await new Promise(r=>setTimeout(r,3000))}console.log("final",s.status);
