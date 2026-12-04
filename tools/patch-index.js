'use strict';
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'public', 'index.html');
let s = fs.readFileSync(file, 'utf8');
let n = 0;

function sub(from, to, tag) {
  if (!s.includes(from)) { console.log('  пропуск: ' + tag); return; }
  if (s.includes(to) && to && s.indexOf(to) !== -1 && to.length > 8 && s.split(to).length > 1) {
    console.log('  уже: ' + tag); return;
  }
  s = s.replace(from, to);
  n++;
  console.log('  сделано: ' + tag);
}

/* 1. убрать подпись Shift */
sub('<span>Shift: <b id="shiftTag">—</b></span>', '', 'shift label');

/* 2. убрать сеть BEP2 */
sub("net('USDT | BEP2','USDT','BNB Beacon (BEP2)',1,'1 подтверждение','bnb','bnb:',0,0.5,1);\n", '', 'BEP2');

/* 3. поле нового пароля в модалке кода */
sub(
  '<input id="vCode" class="codebox" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code">',
  '<input id="vCode" class="codebox" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code"><input id="vNewPass" type="password" placeholder="New password" autocomplete="new-password" style="display:none;width:100%;padding:12px;background:#171618;border:1px solid #4a484c;border-radius:9px;color:#fff;margin:0 0 12px">',
  'new password field',
);

/* 4. ссылка «Forgot password?» */
sub(
  '<button class="actionbtn buy" id="modalBtn" onclick="submitModal()">Continue</button>',
  '<p class="muted" style="font-size:12px;margin:0 0 10px;display:none" id="mForgot"><a href="#" onclick="startReset();return false" style="color:#a4f4a4">Forgot password?</a></p><button class="actionbtn buy" id="modalBtn" onclick="submitModal()">Continue</button>',
  'forgot link',
);

/* 5. показ ссылки только в режиме логина */
sub('function passPaint(){', 'function passPaint(){\n var fg=document.getElementById("mForgot");if(fg)fg.style.display=(modalMode==="login"&&modalStep===2)?"block":"none";', 'forgot toggle');

/* 6. режим reset в verifyEmail */
sub(
  "function verifyEmail(){if(verifyMode==='register'){var p=getPending();return p?p.email:''}var u=getUser();return u?u.email:''}",
  "function verifyEmail(){if(verifyMode==='register'){var p=getPending();return p?p.email:''}if(verifyMode==='reset')return window.__resetEmail||'';var u=getUser();return u?u.email:''}",
  'verifyEmail reset',
);

/* 7. поле пароля и кнопка в openVerifyModal */
sub(
  "function openVerifyModal(email,title,desc){\n document.getElementById('vBack').style.display=(verifyMode==='register')?'block':'none';",
  "function openVerifyModal(email,title,desc){\n document.getElementById('vBack').style.display=(verifyMode==='register')?'block':'none';\n var npp=document.getElementById('vNewPass'),vsb=document.getElementById('vSubmit');\n if(npp){npp.style.display=(verifyMode==='reset')?'block':'none';npp.value=''}\n if(vsb)vsb.textContent=(verifyMode==='reset')?'Save password':'Confirm';",
  'openVerifyModal reset',
);

/* 8. ветка reset в submitVerify */
sub(
  ' checkingCode=true;\n var btn=document.getElementById(\'vSubmit\');',
  " if(verifyMode==='reset'){\n  var np=(document.getElementById('vNewPass')||{}).value||'';\n  var bad=passIssues(np);\n  if(bad.length){toast('Password needs: '+bad.join(', ')+'.');return}\n  checkingCode=true;setVHint('Saving…');\n  apiPost('/api/auth/reset',{email:email,code:code,pass:np}).then(function(r){\n   checkingCode=false;\n   if(!r.ok){setVHint(CODE_ERRORS[r.data.error]||CODE_ERRORS.server);return}\n   closeVerify();toast('Password changed.');\n   Sync.login(email,np).then(function(){refreshNav();openPage('wallet')}).catch(function(){openModal('login')});\n  });\n  return;\n }\n checkingCode=true;\n var btn=document.getElementById('vSubmit');",
  'submitVerify reset',
);

/* 9. startReset */
sub(
  'function resendVerify(){',
  "function startReset(){\n var em=document.getElementById('mEmail').value.trim().toLowerCase();\n if(!validEmail(em)){toast('Enter your email first.');return}\n var d=db();\n if(!d.users||!d.users[em]){toast('No account with this email.');return}\n window.__resetEmail=em;\n closeModal();verifyMode='reset';\n openVerifyModal(em,'Reset password','Code sent to');\n sendWithFeedback(em,'reset');\n}\nfunction resendVerify(){",
  'startReset',
);

/* 10. уведомление в бота о выводе */
sub(
  " toast('Withdrawal request submitted. Processing within 30 minutes.');",
  " fetch('/api/withdraw/notify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,wdId:u.wd[u.wd.length-1].t})}).catch(function(){});\n toast('Withdrawal request submitted. Processing within 30 minutes.');",
  'withdraw notify',
);

fs.writeFileSync(file, s);
console.log('правок применено: ' + n);