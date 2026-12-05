"use strict";
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const naira=n=>"₦"+Number(n).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const KEY="opay-replica-v2";
const NAMES=["ADEBAYO TUNDE O.","CHINWE OKAFOR","IBRAHIM MUSA","FUNKE ADEYEMI","EMEKA NWOSU","AISHA BELLO","SEGUN OLADIPO","GRACE EZE","KELECHI OBI","BLESSING ADAMS"];
const BANKS=["Access Bank","GTBank","First Bank","UBA","Zenith Bank","Kuda","Moniepoint","Wema Bank","Sterling Bank","Fidelity Bank","Union Bank","Polaris Bank"];
const ICON={transfer:"fa-paper-plane",bank:"fa-landmark",withdraw:"fa-arrow-up-right-from-square",airtime:"fa-signal",data:"fa-server",betting:"fa-futbol",tv:"fa-tv",deposit:"fa-plus",safebox:"fa-wallet",loan:"fa-hand-holding-dollar",card:"fa-credit-card",reward:"fa-gift",received:"fa-arrow-down"};
const dt=ts=>new Date(ts).toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
const nameFor=s=>NAMES[[...s].reduce((a,c)=>a+ +c||a,0)%NAMES.length];
function seed(){const n=Date.now(),d=864e5;return{name:"Fikayo",phone:"08012345678",bal:48250,pin:"1234",hide:false,safebox:0,loan:0,
 card:{bal:0,frozen:false,show:false,num:"5399 8312 4407 "+(1000+Math.floor(Math.random()*8999)),cvv:String(100+Math.floor(Math.random()*899)),physical:false},
 points:120,streak:{last:null,count:0},spin:null,unread:2,
 tx:[{id:1,type:"received",title:"Received from CHINWE OKAFOR",cat:"Transfer",amt:15000,ts:n-d*2,ref:"OP240100000001",rows:[["Sender","CHINWE OKAFOR"]]},
     {id:2,type:"airtime",title:"Airtime · MTN 08031234567",cat:"Airtime",amt:-1000,ts:n-d*4,ref:"OP240100000002",rows:[["Network","MTN"]]},
     {id:3,type:"bank",title:"Transfer to IBRAHIM MUSA",cat:"Transfer",amt:-5000,ts:n-d*6,ref:"OP240100000003",rows:[["Bank","GTBank"]]}]}}
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.card)S=seed();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2200)}
const acctNo=()=>S.phone.replace(/^0/,"");
function addTx(o){const t={id:Date.now()+Math.random(),ts:Date.now(),ref:"OP"+String(Date.now()).slice(-10)+Math.floor(Math.random()*90+10),...o};S.tx.unshift(t);save();return t}

/* ---------- sheet ---------- */
function openSheet(html,mount){const s=$("#sheet");s.innerHTML='<div class="grab"></div>'+html;s.scrollTop=0;$("#scrim").classList.add("on");s.classList.add("on");$$("[data-close]",s).forEach(b=>b.onclick=closeSheet);mount&&mount(s)}
function closeSheet(){$("#sheet").classList.remove("on");$("#scrim").classList.remove("on")}
$("#scrim").onclick=closeSheet;
addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
const head=t=>`<h2>${t}<button class="x" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></h2>`;

/* ---------- PIN pad ---------- */
function padHtml(){return[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map(k=>k===""?"<span></span>":`<button data-k="${k}">${k}</button>`).join("")}
function pinPad(host,dots,errEl,onDone){let v="";const draw=()=>{dots.innerHTML=[0,1,2,3].map(i=>`<i class="${i<v.length?"f":""}"></i>`).join("")};draw();
 host.innerHTML=padHtml();host.onclick=e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.k;if(k==="⌫")v=v.slice(0,-1);else if(v.length<4)v+=k;draw();errEl.textContent="";
  if(v.length===4){const ok=onDone(v);if(!ok){v="";setTimeout(draw,200);errEl.textContent="Incorrect PIN. Try again."}}}}
pinPad($("#lockPad"),$("#lockDots"),$("#lockErr"),v=>{if(v!==S.pin)return false;$("#lock").classList.add("off");return true});

/* ---------- payment flow ---------- */
function summary({title,amount,fee=0,rows,type,cat,after,extra}){
  if(!(amount>0))return toast("Enter a valid amount");
  if(amount+fee>S.bal)return toast("Insufficient balance");
  openSheet(head("Confirm payment")+`<div class="ok" style="padding:0"><div class="big">${naira(amount)}</div><p class="hint">${title}</p></div>
   <div class="rcpt">${rows.map(r=>`<div><span>${r[0]}</span><span>${r[1]}</span></div>`).join("")}<div><span>Fee</span><span>${naira(fee)}</span></div><div><span>Total</span><span><b>${naira(amount+fee)}</b></span></div></div>
   <button class="btn" id="go">Pay ${naira(amount+fee)}</button>`,s=>{$("#go",s).onclick=()=>{
    openSheet(head("Enter PIN")+`<div class="pin" id="pd"></div><div class="err" id="pe" style="text-align:center"></div><div class="pad" id="pp"></div>`,s2=>{
     pinPad($("#pp",s2),$("#pd",s2),$("#pe",s2),v=>{if(v!==S.pin)return false;
      S.bal-=amount+fee;const t=addTx({type,title,cat,amt:-(amount+fee),fee,rows});if(after)after(t);save();render();receipt(t,"Payment successful");return true})})}})}
function receipt(t,msg){openSheet(`<div class="ok"><div class="tick"><i class="fa-solid fa-check"></i></div><h2>${msg}</h2><div class="big">${naira(Math.abs(t.amt))}</div><p class="hint">${dt(t.ts)}</p>
 <div class="rcpt">${(t.rows||[]).map(r=>`<div><span>${r[0]}</span><span>${r[1]}</span></div>`).join("")}${t.fee?`<div><span>Fee</span><span>${naira(t.fee)}</span></div>`:""}<div><span>Reference</span><span>${t.ref}</span></div><div><span>Status</span><span style="color:var(--g2)">Successful</span></div></div>
 <button class="btn" data-close>Done</button></div>`)}
function chipPick(host,opts,cb,sel){host.innerHTML=opts.map((o,i)=>`<button class="chip ${sel===i?"on":""}" data-i="${i}">${o}</button>`).join("");host.onclick=e=>{const b=e.target.closest(".chip");if(!b)return;$$(".chip",host).forEach(c=>c.classList.toggle("on",c===b));cb(+b.dataset.i)}}
const amountField=(id="amt",ph="0.00")=>`<label>Amount (₦)</label><input class="in" id="${id}" inputmode="decimal" placeholder="${ph}">`;
const val=(s,id)=>$("#"+id,s).value.trim();

/* ---------- actions ---------- */
const FLOWS={
 deposit(){openSheet(head("Add money")+`<p class="hint">Fund your wallet instantly (demo funds, no real money).</p>${amountField()}<div class="chips" id="pre"></div><button class="btn" id="go">Add money</button>`,s=>{
  const pre=[1000,5000,10000,20000];chipPick($("#pre",s),pre.map(x=>"₦"+x.toLocaleString()),i=>{$("#amt",s).value=pre[i]});
  $("#go",s).onclick=()=>{const a=+val(s,"amt");if(!(a>=100))return toast("Minimum is ₦100");if(a>1e6)return toast("Maximum is ₦1,000,000");S.bal+=a;const t=addTx({type:"deposit",title:"Wallet top-up",cat:"Deposit",amt:a,rows:[["Method","Card / Bank transfer"]]});save();render();receipt(t,"Money added")}})},
 opay(){openSheet(head("Transfer to OPay account")+`<label>OPay phone number</label><input class="in" id="ph" inputmode="numeric" maxlength="11" placeholder="080 1234 5678"><div id="res"></div>${amountField()}<label>Narration (optional)</label><input class="in" id="nar" maxlength="40" placeholder="What's it for?"><button class="btn" id="go" disabled>Next</button>`,s=>{
  let nm="";$("#ph",s).oninput=e=>{const v=e.target.value.replace(/\D/g,"");e.target.value=v;nm="";$("#res",s).innerHTML="";if(v.length===11){if(v===S.phone){$("#res",s).innerHTML='<div class="resolve" style="background:#3a1717;color:var(--red)">You cannot send money to yourself</div>'}else{nm=nameFor(v);$("#res",s).innerHTML=`<div class="resolve"><i class="fa-solid fa-circle-check"></i> ${nm}</div>`}}$("#go",s).disabled=!nm};
  $("#go",s).onclick=()=>summary({title:"Transfer to "+nm,amount:+val(s,"amt"),type:"transfer",cat:"Transfer",rows:[["To",nm],["OPay number",val(s,"ph")],["Narration",val(s,"nar")||"—"]]})})},
 bank(){let bank=0;openSheet(head("Transfer to bank")+`<label>Bank</label><div class="chips" id="bk"></div><label>Account number</label><input class="in" id="ac" inputmode="numeric" maxlength="10" placeholder="10-digit account number"><div id="res"></div>${amountField()}<p class="hint">Transfer fee: ₦10.00</p><button class="btn" id="go" disabled>Next</button>`,s=>{
  chipPick($("#bk",s),BANKS,i=>bank=i,0);let nm="";
  $("#ac",s).oninput=e=>{const v=e.target.value.replace(/\D/g,"");e.target.value=v;nm="";$("#res",s).innerHTML="";if(v.length===10){nm=nameFor(v);$("#res",s).innerHTML=`<div class="resolve"><i class="fa-solid fa-circle-check"></i> ${nm}</div>`}$("#go",s).disabled=!nm};
  $("#go",s).onclick=()=>summary({title:"Transfer to "+nm,amount:+val(s,"amt"),fee:10,type:"bank",cat:"Transfer",rows:[["To",nm],["Bank",BANKS[bank]],["Account",val(s,"ac")]]})})},
 withdraw(){openSheet(head("Withdraw to agent")+`<p class="hint">Generate a one-time code and give it to any OPay agent along with the cash amount.</p>${amountField()}<div class="chips" id="pre"></div><button class="btn" id="go">Generate code</button>`,s=>{
  const pre=[2000,5000,10000,20000];chipPick($("#pre",s),pre.map(x=>"₦"+x.toLocaleString()),i=>$("#amt",s).value=pre[i]);
  $("#go",s).onclick=()=>{const code=String(Math.floor(100000+Math.random()*900000));summary({title:"Cash withdrawal",amount:+val(s,"amt"),type:"withdraw",cat:"Withdrawal",rows:[["Method","Agent cash-out"],["Code",code+" (valid 24h)"]]})}})},
 airtime(){let net=0;const nets=["MTN","Airtel","Glo","9mobile"];openSheet(head("Buy airtime")+`<label>Network</label><div class="chips" id="n"></div><label>Phone number</label><input class="in" id="ph" inputmode="numeric" maxlength="11" value="${S.phone}">${amountField()}<div class="chips" id="pre"></div><button class="btn" id="go">Next</button>`,s=>{
  chipPick($("#n",s),nets,i=>net=i,0);const pre=[100,200,500,1000];chipPick($("#pre",s),pre.map(x=>"₦"+x),i=>$("#amt",s).value=pre[i]);
  $("#go",s).onclick=()=>{const p=val(s,"ph");if(p.length!==11)return toast("Enter a valid 11-digit number");const a=+val(s,"amt");if(a<50)return toast("Minimum is ₦50");summary({title:`Airtime · ${nets[net]} ${p}`,amount:a,type:"airtime",cat:"Airtime",rows:[["Network",nets[net]],["Phone",p]],after:()=>S.points+=Math.floor(a/100)})}})},
 data(){let net=0,pk=0;const nets=["MTN","Airtel","Glo","9mobile"],B=[["1GB · 7 days",350],["2GB · 30 days",750],["5GB · 30 days",1500],["10GB · 30 days",2500],["20GB · 30 days",4500]];
  openSheet(head("Buy data")+`<label>Network</label><div class="chips" id="n"></div><label>Phone number</label><input class="in" id="ph" inputmode="numeric" maxlength="11" value="${S.phone}"><label>Bundle</label><div class="chips" id="b"></div><button class="btn" id="go">Next</button>`,s=>{
  chipPick($("#n",s),nets,i=>net=i,0);chipPick($("#b",s),B.map(b=>`${b[0]} — ₦${b[1].toLocaleString()}`),i=>pk=i,0);
  $("#go",s).onclick=()=>{const p=val(s,"ph");if(p.length!==11)return toast("Enter a valid 11-digit number");summary({title:`Data · ${nets[net]} ${B[pk][0]}`,amount:B[pk][1],type:"data",cat:"Data",rows:[["Network",nets[net]],["Bundle",B[pk][0]],["Phone",p]]})}})},
 betting(){let pv=0;const P=["Bet9ja","SportyBet","1xBet","NairaBet"];openSheet(head("Fund betting wallet")+`<label>Provider</label><div class="chips" id="p"></div><label>User ID</label><input class="in" id="uid" maxlength="12" placeholder="Your betting ID">${amountField()}<p class="hint">Please gamble responsibly.</p><button class="btn" id="go">Next</button>`,s=>{
  chipPick($("#p",s),P,i=>pv=i,0);$("#go",s).onclick=()=>{if(val(s,"uid").length<4)return toast("Enter your betting ID");summary({title:`Betting · ${P[pv]}`,amount:+val(s,"amt"),type:"betting",cat:"Betting",rows:[["Provider",P[pv]],["User ID",val(s,"uid")]]})}})},
 tv(){let pv=0,pk=0;const P=["DStv","GOtv","Startimes"],K=[["Padi",2950],["Yanga",4200],["Confam",7400],["Compact",12500]];openSheet(head("Pay for TV")+`<label>Provider</label><div class="chips" id="p"></div><label>Smartcard / IUC number</label><input class="in" id="sc" inputmode="numeric" maxlength="11" placeholder="Card number"><label>Package</label><div class="chips" id="k"></div><button class="btn" id="go">Next</button>`,s=>{
  chipPick($("#p",s),P,i=>pv=i,0);chipPick($("#k",s),K.map(k=>`${k[0]} — ₦${k[1].toLocaleString()}`),i=>pk=i,0);
  $("#go",s).onclick=()=>{if(val(s,"sc").length<10)return toast("Enter a valid smartcard number");summary({title:`${P[pv]} ${K[pk][0]}`,amount:K[pk][1],type:"tv",cat:"TV",rows:[["Provider",P[pv]],["Package",K[pk][0]],["Smartcard",val(s,"sc")]]})}})},
 safebox(){openSheet(head("Safebox savings")+`<div class="card" style="margin-top:0"><small class="hint">Safebox balance</small><div style="font-size:1.6rem;font-weight:800">${naira(S.safebox)}</div><p class="hint">Earns 10% p.a. (illustrative). Move money in or out any time.</p></div>${amountField()}<button class="btn" id="in">Save to Safebox</button><button class="btn ghost" id="out">Withdraw to wallet</button>`,s=>{
  $("#in",s).onclick=()=>{const a=+val(s,"amt");if(!(a>=100))return toast("Minimum is ₦100");if(a>S.bal)return toast("Insufficient balance");S.bal-=a;S.safebox+=a;const t=addTx({type:"safebox",title:"Saved to Safebox",cat:"Savings",amt:-a,rows:[["Destination","Safebox"]]});save();render();receipt(t,"Saved")};
  $("#out",s).onclick=()=>{const a=+val(s,"amt");if(!(a>0))return toast("Enter an amount");if(a>S.safebox)return toast("Not enough in Safebox");S.safebox-=a;S.bal+=a;const t=addTx({type:"safebox",title:"Withdrawn from Safebox",cat:"Savings",amt:a,rows:[["Source","Safebox"]]});save();render();receipt(t,"Withdrawn")}})},
 loan(){const limit=50000,avail=limit-S.loan;openSheet(head("Quick loan")+`<div class="stat"><div class="card"><small>Available</small><b>${naira(avail)}</b></div><div class="card"><small>Outstanding</small><b>${naira(S.loan)}</b></div></div><p class="hint" style="margin-top:12px">Flat 5% fee, repay within 30 days. Demo loan, no real money.</p>${amountField()}<button class="btn" id="b">Borrow</button><button class="btn ghost" id="r">Repay from wallet</button>`,s=>{
  $("#b",s).onclick=()=>{const a=+val(s,"amt");if(!(a>=1000))return toast("Minimum is ₦1,000");if(a>avail)return toast("Above your available limit");S.bal+=a;S.loan+=a*1.05;const t=addTx({type:"loan",title:"Loan disbursed",cat:"Loan",amt:a,rows:[["Repayable",naira(a*1.05)],["Due","in 30 days"]]});save();render();receipt(t,"Loan received")};
  $("#r",s).onclick=()=>{if(!S.loan)return toast("No outstanding loan");const a=Math.min(+val(s,"amt")||S.loan,S.loan);if(a>S.bal)return toast("Insufficient balance");S.bal-=a;S.loan-=a;if(S.loan<1)S.loan=0;const t=addTx({type:"loan",title:"Loan repayment",cat:"Loan",amt:-a,rows:[["Outstanding",naira(S.loan)]]});save();render();receipt(t,"Repayment successful")}})},
 invite(){const code="OP"+S.phone.slice(-6);openSheet(head("Invite friends")+`<div class="card promo" style="margin-top:0"><i class="fa-solid fa-gift"></i><div><b>Earn up to ₦5,600</b><span>for every friend who signs up with your code</span></div></div><label>Your referral code</label><input class="in" readonly value="${code}" id="rc"><button class="btn" id="cp">Copy code</button>`,s=>{$("#cp",s).onclick=()=>{try{navigator.clipboard.writeText(code)}catch(e){}toast("Code copied")}})},
 more(){openSheet(head("More services")+`<div class="list">${[["fa-bolt","Electricity","Coming soon"],["fa-water","Water bill","Coming soon"],["fa-plane","Flights","Coming soon"],["fa-graduation-cap","School fees","Coming soon"]].map(r=>`<button class="item" data-t="${r[1]}"><i class="fa-solid ${r[0]}"></i><span>${r[1]}</span></button>`).join("")}</div>`,s=>$$("[data-t]",s).forEach(b=>b.onclick=()=>toast(b.dataset.t+" is coming soon")))}
};
function history(f="all"){const L=S.tx.filter(t=>f==="all"||(f==="in"?t.amt>0:t.amt<0));
 openSheet(head("Transaction history")+`<div class="seg" id="sg">${[["all","All"],["in","Money in"],["out","Money out"]].map(x=>`<button data-f="${x[0]}" class="${f===x[0]?"on":""}">${x[1]}</button>`).join("")}</div>${txList(L)||'<div class="empty">No transactions yet</div>'}`,s=>{$$("#sg button",s).forEach(b=>b.onclick=()=>history(b.dataset.f));bindTx(s)})}
function txList(L){return L.map(t=>`<div class="tx" data-id="${t.id}"><div class="ti"><i class="fa-solid ${ICON[t.type]||"fa-receipt"}"></i></div><div class="tt"><b>${t.title}</b><small>${dt(t.ts)}</small></div><div class="ta ${t.amt>0?"pos":"neg"}">${t.amt>0?"+":"-"}${naira(Math.abs(t.amt))}<small>Successful</small></div></div>`).join("")}
function bindTx(r){$$(".tx",r).forEach(e=>e.onclick=()=>{const t=S.tx.find(x=>String(x.id)===e.dataset.id);if(t)receipt(t,t.amt>0?"Money received":"Payment details")})}

/* ---------- views ---------- */
const mask=v=>S.hide?"₦ ••••••":naira(v);
function vHome(){const unread=S.unread>0;$("#v-home").innerHTML=`
 <div class="top"><div class="avatar">${S.name[0].toUpperCase()}</div><div class="hi"><small>Welcome back</small>Hi, ${S.name}</div>
  <button class="icon-btn" id="help" aria-label="Help"><i class="fa-solid fa-headset"></i></button>
  <button class="icon-btn" id="bell" aria-label="Notifications"><i class="fa-solid fa-bell"></i>${unread?'<span class="dot"></span>':""}</button></div>
 <div class="bal"><div class="lbl"><i class="fa-solid fa-shield-halved"></i> Available balance <button id="eye" aria-label="Toggle balance"><i class="fa-solid ${S.hide?"fa-eye-slash":"fa-eye"}"></i></button></div>
  <div class="amt">${mask(S.bal)}</div><div class="row"><button class="link" id="hist">Transaction history <i class="fa-solid fa-angle-right"></i></button><button class="pill" data-f="deposit">+ Add money</button></div></div>
 <div class="acts">${[["opay","fa-message","To OPay"],["bank","fa-landmark","To bank"],["withdraw","fa-arrow-up-right-from-square","Withdraw"],["deposit","fa-plus","Add money"]].map(a=>`<button class="act" data-f="${a[0]}"><i class="fa-solid ${a[1]}"></i>${a[2]}</button>`).join("")}</div>
 <div class="card" style="padding:14px 6px"><div class="acts" style="margin:0;row-gap:16px">${[["airtime","fa-signal","Airtime"],["data","fa-server","Data"],["betting","fa-futbol","Betting"],["tv","fa-tv","TV"],["safebox","fa-wallet","Safebox"],["loan","fa-hand-holding-dollar","Loan"],["invite","fa-bullhorn","Invite"],["more","fa-angles-right","More"]].map(a=>`<button class="act" data-f="${a[0]}"><i class="fa-solid ${a[1]}" style="background:var(--panel2)"></i>${a[2]}</button>`).join("")}</div></div>
 <div class="card promo"><i class="fa-solid fa-gift"></i><div><b>Special bonus for you</b><span>Check in daily in Rewards to earn points and cash.</span></div></div>
 <h3 class="sec">Recent transactions <a id="all">See all</a></h3><div class="card" style="padding:4px 14px">${txList(S.tx.slice(0,4))||'<div class="empty">No transactions yet</div>'}</div>`;
 const r=$("#v-home");$$("[data-f]",r).forEach(b=>b.onclick=()=>FLOWS[b.dataset.f]());$("#hist",r).onclick=()=>history();$("#all",r).onclick=()=>history();bindTx(r);
 $("#eye",r).onclick=()=>{S.hide=!S.hide;save();render()};$("#help",r).onclick=help;$("#bell",r).onclick=notifs}
function notifs(){S.unread=0;save();render();const N=[["fa-gift","Welcome bonus","Check in daily in Rewards to earn points."],["fa-shield-halved","Security tip","OPay will never ask for your PIN. Keep it private."],["fa-bullhorn","Invite & earn","Share your referral code and earn up to ₦5,600."]];
 openSheet(head("Notifications")+`<div class="list">${N.map(n=>`<div class="tx"><div class="ti"><i class="fa-solid ${n[0]}"></i></div><div class="tt"><b>${n[1]}</b><small style="white-space:normal">${n[2]}</small></div></div>`).join("")}</div>`)}
function help(){const F=[["How do I reset my PIN?","Go to Me › Security › Change PIN."],["Is this real money?","No. This is a portfolio demo. All balances live in your browser only."],["How long do transfers take?","Instant in this demo."]];
 openSheet(head("Help center")+`<div class="list">${F.map(f=>`<div class="card" style="margin-bottom:10px"><b>${f[0]}</b><p class="hint" style="margin-top:4px">${f[1]}</p></div>`).join("")}</div><button class="btn" id="ct">Contact support</button>`,s=>$("#ct",s).onclick=()=>toast("Support: demo only, no real chat"))}

function vRewards(){const today=new Date().toDateString(),done=S.streak.last===today,spun=S.spin===today;
 $("#v-rewards").innerHTML=`<div class="top"><div class="hi" style="font-size:1.3rem;font-weight:800">Rewards</div></div>
 <div class="bal" style="background:linear-gradient(135deg,#6b4e00,#d29a00 60%,#ffcf4a)"><div class="lbl">Your points</div><div class="amt">${S.points} pts</div><div class="row"><span class="link">100 pts = ₦100</span><button class="pill" style="color:#7a5800" id="rd">Redeem</button></div></div>
 <h3 class="sec">Daily check-in <span style="color:var(--mut);font-size:.8rem;font-weight:400">Streak: ${S.streak.count} day${S.streak.count===1?"":"s"}</span></h3>
 <div class="card"><div class="days">${[1,2,3,4,5,6,7].map(i=>`<div class="${i<=S.streak.count%8?"d":""}">${i===7?"🎁":i}</div>`).join("")}</div><button class="btn" id="ci" ${done?"disabled":""} style="margin-top:6px">${done?"Checked in today ✓":"Check in (+10 pts)"}</button></div>
 <h3 class="sec">Lucky spin</h3><div class="card" style="text-align:center"><div class="ptr"></div><div class="wheel" id="wh">${[10,0,50,5,100,20].map((v,i)=>`<span style="transform:rotate(${i*60+30-90}deg) translate(62px,-8px)">${v}</span>`).join("")}</div><p class="hint">Spin once a day to win up to 100 points.</p><button class="btn" id="sp" ${spun?"disabled":""}>${spun?"Come back tomorrow":"Spin now"}</button></div>`;
 const r=$("#v-rewards");
 $("#ci",r).onclick=()=>{const y=new Date(Date.now()-864e5).toDateString();S.streak.count=S.streak.last===y?S.streak.count+1:1;S.streak.last=today;S.points+=10+(S.streak.count%7===0?40:0);save();render();toast("Checked in! +10 points")};
 $("#sp",r).onclick=()=>{const seg=[10,0,50,5,100,20],i=Math.floor(Math.random()*6),w=$("#wh",r);const spin=360*5+(360-(i*60+30));w.style.transform=`rotate(${spin}deg)`;$("#sp",r).disabled=true;S.spin=today;
  setTimeout(()=>{S.points+=seg[i];save();toast(seg[i]?`You won ${seg[i]} points! 🎉`:"No luck this time. Try tomorrow!");render()},3300)};
 $("#rd",r).onclick=()=>{const c=Math.floor(S.points/100)*100;if(!c)return toast("You need at least 100 points");S.points-=c;S.bal+=c;const t=addTx({type:"reward",title:"Points redeemed",cat:"Reward",amt:c,rows:[["Points used",c]]});save();render();receipt(t,"Points redeemed")}}

function vFinance(){const m=Date.now()-30*864e5,cat={};S.tx.filter(t=>t.amt<0&&t.ts>m&&!["Savings","Loan"].includes(t.cat)).forEach(t=>cat[t.cat]=(cat[t.cat]||0)+Math.abs(t.amt));
 const E=Object.entries(cat).sort((a,b)=>b[1]-a[1]),mx=E.length?E[0][1]:1,tot=E.reduce((a,e)=>a+e[1],0);
 $("#v-finance").innerHTML=`<div class="top"><div class="hi" style="font-size:1.3rem;font-weight:800">Finance</div></div>
 <div class="stat"><div class="card"><small>Safebox</small><b>${naira(S.safebox)}</b><p class="hint">10% p.a.</p></div><div class="card"><small>Loan owed</small><b>${naira(S.loan)}</b><p class="hint">Limit ₦50,000</p></div></div>
 <div class="acts" style="grid-template-columns:repeat(2,1fr);margin:14px 0"><button class="act" data-f="safebox"><i class="fa-solid fa-wallet" style="width:100%"></i>Manage Safebox</button><button class="act" data-f="loan"><i class="fa-solid fa-hand-holding-dollar" style="width:100%"></i>Quick loan</button></div>
 <h3 class="sec">Savings calculator</h3><div class="card"><label style="margin-top:0">Amount to save (₦)</label><input class="in" id="sc" inputmode="numeric" value="100000"><div class="chips" id="mo"></div><div class="resolve" id="sr" style="margin-top:12px"></div></div>
 <h3 class="sec">Spending · last 30 days</h3><div class="card">${E.length?`<p class="hint" style="margin:0 0 6px">Total spent: <b style="color:var(--ink)">${naira(tot)}</b></p>`+E.map(e=>`<div class="bar"><div class="l"><span>${e[0]}</span><span>${naira(e[1])}</span></div><div class="t"><i style="width:${e[1]/mx*100}%"></i></div></div>`).join(""):'<div class="empty">No spending yet</div>'}</div>`;
 const r=$("#v-finance");$$("[data-f]",r).forEach(b=>b.onclick=()=>FLOWS[b.dataset.f]());
 let months=6;const calc=()=>{const p=+($("#sc",r).value.replace(/\D/g,""))||0,i=p*0.10*months/12;$("#sr",r).innerHTML=`Save ${naira(p)} for ${months} months → earn about <b>${naira(i)}</b>`};
 chipPick($("#mo",r),["3 months","6 months","12 months"],i=>{months=[3,6,12][i];calc()},1);$("#sc",r).oninput=calc;calc()}

function vCards(){const c=S.card;$("#v-cards").innerHTML=`<div class="top"><div class="hi" style="font-size:1.3rem;font-weight:800">Cards</div></div>
 <div class="vcard ${c.frozen?"frozen":""}"><div style="display:flex;justify-content:space-between;font-weight:800"><span>OPay Virtual</span><i class="fa-solid fa-wifi"></i></div>
  <div class="no">${c.show?c.num:"•••• •••• •••• "+c.num.slice(-4)}</div><div class="row"><div><small style="opacity:.8">Card holder</small><br><b>${S.name.toUpperCase()}</b></div><div><small style="opacity:.8">CVV</small><br><b>${c.show?c.cvv:"•••"}</b></div><div style="font-weight:800;font-size:1rem">VISA</div></div></div>
 <div class="card" style="margin-top:14px"><div class="row2"><span>Card balance</span><b>${naira(c.bal)}</b></div><div class="row2"><span>Show card details</span><button class="sw ${c.show?"on":""}" id="sh" aria-label="Show details"></button></div><div class="row2"><span>Freeze card</span><button class="sw ${c.frozen?"on":""}" id="fr" aria-label="Freeze card"></button></div></div>
 <button class="btn" id="fund" ${c.frozen?"disabled":""}>Fund card from wallet</button><button class="btn ghost" id="back">Move money back to wallet</button>
 <h3 class="sec">Physical card</h3><div class="card"><b>${c.physical?"Your physical card is on its way 🚚":"Order a physical OPay card"}</b><p class="hint">${c.physical?"Delivery in 3–5 working days.":"₦1,000 one-time fee. Delivered in 3–5 working days."}</p>${c.physical?"":'<button class="btn" id="ord" style="margin-top:12px">Order card</button>'}</div>`;
 const r=$("#v-cards");$("#sh",r).onclick=()=>{c.show=!c.show;save();render()};$("#fr",r).onclick=()=>{c.frozen=!c.frozen;save();render();toast(c.frozen?"Card frozen":"Card unfrozen")};
 $("#fund",r).onclick=()=>openSheet(head("Fund card")+amountField()+'<button class="btn" id="go">Fund card</button>',s=>$("#go",s).onclick=()=>{const a=+val(s,"amt");if(!(a>=100))return toast("Minimum is ₦100");if(a>S.bal)return toast("Insufficient balance");S.bal-=a;c.bal+=a;const t=addTx({type:"card",title:"Card funding",cat:"Card",amt:-a,rows:[["Card","•••• "+c.num.slice(-4)]]});save();render();receipt(t,"Card funded")});
 $("#back",r).onclick=()=>openSheet(head("Move to wallet")+amountField()+'<button class="btn" id="go">Move money</button>',s=>$("#go",s).onclick=()=>{const a=+val(s,"amt");if(!(a>0))return toast("Enter an amount");if(a>c.bal)return toast("Not enough on card");c.bal-=a;S.bal+=a;const t=addTx({type:"card",title:"Card to wallet",cat:"Card",amt:a,rows:[["Card","•••• "+c.num.slice(-4)]]});save();render();receipt(t,"Money moved")});
 const o=$("#ord",r);if(o)o.onclick=()=>summary({title:"Physical card order",amount:1000,type:"card",cat:"Card",rows:[["Item","OPay physical card"],["Delivery","3–5 working days"]],after:()=>{c.physical=true}})}

function vMe(){$("#v-me").innerHTML=`<div class="top"><div class="hi" style="font-size:1.3rem;font-weight:800">Me</div></div>
 <div class="card" style="display:flex;gap:14px;align-items:center"><div class="avatar" style="width:58px;height:58px;font-size:1.5rem">${S.name[0].toUpperCase()}</div><div style="flex:1"><b style="font-size:1.1rem">${S.name}</b><div class="hint" style="margin:0">Tier 2 · Verified</div></div><button class="icon-btn" id="ed" aria-label="Edit name"><i class="fa-solid fa-pen"></i></button></div>
 <div class="card"><div class="row2"><span>Account number</span><b>${acctNo()}</b></div><div class="row2"><span>Phone</span><b>${S.phone}</b></div><div class="row2"><span>Daily limit</span><b>₦5,000,000</b></div></div>
 <div class="card"><div class="row2"><span>Hide balance</span><button class="sw ${S.hide?"on":""}" id="hb" aria-label="Hide balance"></button></div><div class="row2"><span>Change PIN</span><button id="cp" style="color:var(--g2);font-weight:700">Change</button></div><div class="row2"><span>Lock app now</span><button id="lk" style="color:var(--g2);font-weight:700">Lock</button></div></div>
 <button class="btn ghost" id="hp">Help center</button><button class="btn red" id="rs">Reset demo data</button><p class="hint" style="text-align:center;margin-top:16px">OPay Replica · Portfolio demo by Fikayo<br>Not affiliated with OPay. No real money is used.</p>`;
 const r=$("#v-me");$("#hb",r).onclick=()=>{S.hide=!S.hide;save();render()};$("#hp",r).onclick=help;
 $("#ed",r).onclick=()=>openSheet(head("Edit name")+`<label>Display name</label><input class="in" id="nm" maxlength="20" value="${S.name}"><button class="btn" id="go">Save</button>`,s=>$("#go",s).onclick=()=>{const v=val(s,"nm");if(v.length<2)return toast("Name is too short");S.name=v;save();render();closeSheet()});
 $("#cp",r).onclick=()=>openSheet(head("Change PIN")+`<label>Current PIN</label><input class="in" id="o" type="password" inputmode="numeric" maxlength="4"><label>New PIN</label><input class="in" id="n" type="password" inputmode="numeric" maxlength="4"><button class="btn" id="go">Update PIN</button>`,s=>$("#go",s).onclick=()=>{if(val(s,"o")!==S.pin)return toast("Current PIN is wrong");if(!/^\d{4}$/.test(val(s,"n")))return toast("New PIN must be 4 digits");S.pin=val(s,"n");save();closeSheet();toast("PIN updated")});
 $("#lk",r).onclick=()=>{$("#lock").classList.remove("off");pinPad($("#lockPad"),$("#lockDots"),$("#lockErr"),v=>{if(v!==S.pin)return false;$("#lock").classList.add("off");return true})};
 $("#rs",r).onclick=()=>openSheet(head("Reset demo data")+'<p class="hint">This restores the starting balance, history and PIN (1234).</p><button class="btn red" id="go">Yes, reset</button>',s=>$("#go",s).onclick=()=>{S=seed();save();render();closeSheet();toast("Demo data reset")})}

/* ---------- shell ---------- */
let tab="home";
function render(){vHome();vRewards();vFinance();vCards();vMe();$$(".view").forEach(v=>v.classList.toggle("on",v.id==="v-"+tab));$$("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===tab))}
$("#tabs").onclick=e=>{const b=e.target.closest("button");if(!b)return;tab=b.dataset.t;render();$("#app").scrollTo?.(0,0);scrollTo(0,0)};
render();
