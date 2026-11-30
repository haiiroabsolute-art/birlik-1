// Вход, регистрация, заявки и админ-панель на Supabase
var ME=null,APPS=[],sb=null,ST={pending:"На рассмотрении",approved:"Одобрено",rejected:"Отклонено"};
save=function(){};REG={};
try{sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY)}catch(e){console.warn("Supabase не настроен: заполните js/config.js")}
function dt(s){return new Date(s).toLocaleDateString("ru-RU")}
function msg(x){var m=String(x&&x.message||"").toLowerCase();
return m.indexOf("invalid login")>-1?"Неверный email или пароль":m.indexOf("already")>-1?"Этот email уже зарегистрирован":m.indexOf("not confirmed")>-1?"Подтвердите email по ссылке из письма":m.indexOf("rate")>-1?"Слишком много попыток, попробуйте позже":m.indexOf("fetch")>-1||m.indexOf("network")>-1?"Нет связи с сервером":"Ошибка: "+(x&&x.message||"неизвестная")}
function drawAuth(){
$("auth").innerHTML=ME?'<span class="uname">'+esc(ME.full_name||ME.email||"")+'</span><button class="mine" data-out="1">Выйти</button>':'<button class="mine" data-am="in">Войти</button><button class="mine" data-am="up">Регистрация</button>';
$("t4").hidden=!ME;$("t5").hidden=!(ME&&ME.is_admin)}
async function loadApps(){
REG={};APPS=[];
if(ME&&sb){var r=await sb.from("applications").select("*").eq("user_id",ME.id).order("created_at",{ascending:false});
APPS=r.data||[];
APPS.forEach(function(a){if(a.status==="rejected")return;var i=CLUBS.findIndex(function(c){return c.n===a.club_name});if(i<0)return;
REG[i]={name:a.student_name,grade:(/Класс (\d+)/.exec(a.comment||"")||[])[1]||"",w:/ожидани/i.test(a.comment||""),id:a.id}})}
if(!$("v4").hidden)renderMy()}
async function setUser(s){
ME=null;
if(s&&sb){var r=await sb.from("profiles").select("*").eq("id",s.user.id).maybeSingle();
ME=r.data||{id:s.user.id,email:s.user.email,full_name:s.user.email,role:"student"}}
await loadApps();drawAuth();render();
if((!ME&&!$("v4").hidden)||(!(ME&&ME.is_admin)&&!$("v5").hidden))showTab("1")}
function renderMy(){
$("v4").innerHTML='<div class="box"><h2>Мои заявки</h2>'+(APPS.length?APPS.map(function(a){
return '<div class="lv"><div style="min-width:0"><b>'+esc(a.club_name)+'</b><div class="sm">'+esc(a.student_name)+' · '+dt(a.created_at)+'</div>'+(a.comment?'<div class="sm">'+esc(a.comment)+'</div>':'')+'</div><div class="r"><span class="tag '+(a.status==="approved"?"ok":a.status==="rejected"?"no":"")+'">'+ST[a.status]+'</span></div></div>'}).join(""):'<p class="sm">Вы ещё не подавали заявок. Выберите кружок во вкладке «Кружки».</p>')+'</div>'}
async function renderAdmin(){
var el=$("v5");el.innerHTML='<div class="box sm">Загрузка…</div>';
var q=await Promise.all([sb.from("applications").select("*").order("created_at",{ascending:false}),sb.from("profiles").select("*").order("created_at",{ascending:false})]);
if(q[0].error||q[1].error)return el.innerHTML='<div class="box err">Нет доступа или ошибка загрузки</div>';
var A=q[0].data,U=q[1].data,pm={};U.forEach(function(u){pm[u.id]=u});
el.innerHTML='<div class="box"><h2>Заявки · '+A.length+'</h2>'+(A.map(function(a){var u=pm[a.user_id]||{};
return '<div class="lv"><div style="min-width:0"><b>'+esc(a.club_name)+'</b><div class="sm">'+esc(a.student_name)+' · '+esc(a.parent_phone)+' · '+dt(a.created_at)+'</div><div class="sm">'+esc(a.comment||"")+' · аккаунт: '+esc(u.full_name||u.email||"—")+'</div></div><div class="r"><select data-st="'+a.id+'">'+Object.keys(ST).map(function(k){return '<option value="'+k+'"'+(k===a.status?" selected":"")+'>'+ST[k]+'</option>'}).join("")+'</select></div></div>'}).join("")||'<p class="sm">Заявок пока нет.</p>')+'</div>'+
'<div class="box"><h2>Пользователи · '+U.length+'</h2>'+U.map(function(u){return '<div class="lv"><div style="min-width:0"><b>'+esc(u.full_name||"—")+'</b>'+(u.is_admin?' <span class="tag">админ</span>':'')+'<div class="sm">'+(u.role==="parent"?"Родитель":"Ученик")+' · '+esc(u.email||"")+' · '+esc(u.phone||"")+' · '+dt(u.created_at)+'</div></div></div>'}).join("")+'</div>'}
function fld(id,l,t,ac,x){return '<label class="fld">'+l+'<input id="'+id+'" type="'+t+'" autocomplete="'+ac+'"'+(x||"")+'></label>'}
function openAuth(m){
if(!sb)return toast("Вход не настроен: заполните js/config.js");
var up=m==="up";
$("ac").innerHTML='<button class="x" data-aclose="1" aria-label="Закрыть">'+ic("x")+'</button><h2>'+(up?"Регистрация":"Вход")+'</h2><div class="chips"><button type="button" class="chip'+(up?"":" on")+'" data-am="in">Вход</button><button type="button" class="chip'+(up?" on":"")+'" data-am="up">Регистрация</button></div>'+
'<form id="af" data-m="'+m+'" novalidate style="display:grid;gap:12px">'+fld("ae","Email","email","email")+fld("ap","Пароль"+(up?" (не короче 8 символов)":""),"password",up?"new-password":"current-password")+
(up?fld("ap2","Подтверждение пароля","password","new-password")+fld("an","ФИО","text","name")+'<label class="fld">Роль<select id="ar"><option value="student">Ученик</option><option value="parent">Родитель</option></select></label>'+fld("aph","Телефон","tel","tel",' placeholder="+7 ___ ___-__-__"'):"")+
'<div class="err" id="aerr" role="alert"></div><button class="btn" type="submit">'+(up?"Зарегистрироваться":"Войти")+'</button></form>';
if(!$("adlg").open)$("adlg").showModal()}
async function submitApp(i){
var c=CLUBS[i],n=$("fn").value.trim(),p=$("fp").value.trim(),e=$("fe");
if(n.split(/\s+/).length<2)return e.textContent="Укажите фамилию и имя ученика";
if(p.replace(/\D/g,"").length<10)return e.textContent="Проверьте номер телефона";
if(!$("fa").checked)return e.textContent="Нужно согласие родителей";
if(conflict(i))return e.textContent="Время пересекается с вашим кружком";
var w=occ(c)>=c.c,b=document.querySelector("[data-sub]");b.disabled=true;
var r=await sb.from("applications").insert({club_name:c.n,student_name:n,parent_phone:p,comment:"Класс "+$("fg").value+(w?" · лист ожидания":"")});
if(r.error){b.disabled=false;return e.textContent=r.error.code==="23505"?"Вы уже подали заявку на этот кружок":"Не удалось отправить заявку. Попробуйте позже"}
await loadApps();$("dlg").close();render();toast((w?"Вы в листе ожидания: ":"Заявка отправлена: ")+c.n)}
async function cancelApp(i){
var r=REG[i];if(!r||!r.id)return;
var x=await sb.from("applications").delete().eq("id",r.id);
if(x.error)return toast("Не удалось отменить запись");
await loadApps();$("dlg").close();render();toast("Запись отменена")}
var _oc=openClub;openClub=function(i){_oc(i);if(ME){var f=$("fn"),p=$("fp");if(f&&ME.role!=="parent")f.value=ME.full_name||"";if(p)p.value=ME.phone||""}};
document.addEventListener("click",function(e){
var t=e.target.closest("[data-am],[data-out],[data-aclose],[data-login]");
if(!t){if(e.target===$("adlg"))$("adlg").close();return}
if(t.dataset.am)openAuth(t.dataset.am);
else if(t.dataset.out){if(sb)sb.auth.signOut()}
else if(t.dataset.aclose)$("adlg").close();
else if(t.dataset.login){$("dlg").close();openAuth("in")}});
document.addEventListener("submit",async function(e){
var f=e.target;if(f.id!=="af")return;e.preventDefault();
var up=f.dataset.m==="up",v=function(i){return f.elements[i].value.trim()},er=$("aerr"),em=v("ae"),pw=f.elements.ap.value;
var bad=!/^\S+@\S+\.\S+$/.test(em)?"Введите корректный email":pw.length<(up?8:1)?(up?"Пароль должен быть не короче 8 символов":"Введите пароль"):up&&pw!==f.elements.ap2.value?"Пароли не совпадают":up&&v("an").split(/\s+/).length<2?"Укажите фамилию и имя":up&&v("aph").replace(/\D/g,"").length<10?"Проверьте номер телефона":"";
if(bad)return er.textContent=bad;
var b=f.querySelector("[type=submit]");b.disabled=true;er.textContent="";
try{
var r=up?await sb.auth.signUp({email:em,password:pw,options:{data:{full_name:v("an"),role:v("ar"),phone:v("aph")}}}):await sb.auth.signInWithPassword({email:em,password:pw});
if(r.error)throw r.error;
if(up&&r.data.user&&r.data.user.identities&&!r.data.user.identities.length)throw{message:"already"};
if(up&&!r.data.session){er.textContent="Мы отправили письмо: подтвердите email и войдите.";return}
$("adlg").close();toast(up?"Регистрация прошла успешно":"Вы вошли")
}catch(x){er.textContent=msg(x)}finally{b.disabled=false}});
document.addEventListener("change",async function(e){
var s=e.target.closest&&e.target.closest("[data-st]");if(!s)return;
var r=await sb.from("applications").update({status:s.value}).eq("id",s.dataset.st);
toast(r.error?"Не удалось изменить статус":"Статус обновлён");if(r.error)renderAdmin()});
if(sb)sb.auth.onAuthStateChange(function(ev,s){if(["INITIAL_SESSION","SIGNED_IN","SIGNED_OUT","USER_UPDATED"].indexOf(ev)>-1)setTimeout(function(){setUser(s)},0)});
else drawAuth();
