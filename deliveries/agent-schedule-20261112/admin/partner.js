(() => {
 'use strict';
 const root=document.querySelector('.partner-workspace'), $=(s,p=root)=>p.querySelector(s), $$=(s,p=root)=>[...p.querySelectorAll(s)];
 $$('.partner-nav i').forEach(el=>el.setAttribute('aria-hidden','true'));
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const model=window.BookingPreview;
 const demoScenario=new URLSearchParams(location.search).get('scenario');
 const scheduleAdmin=new URLSearchParams(location.search).get('scheduleView')!=='agent';
 if(model.adminRole()==='leader'&&new URLSearchParams(location.search).get('group')==='other'){root.innerHTML='<div class="partner-box"><h2>Группа недоступна</h2><div class="partner-body"><p>Руководитель видит только сотрудников своей группы.</p></div></div>';return;}
 const transferDemo=['transfer-free','transfer-conflict','transfer-multiple'].includes(demoScenario);
 const {today,clone,active,labels:statuses}=model;
 if(model.otherView){
  document.title='Пользователь #12 · Confideline';
  document.querySelector('.content-header h1').textContent='Пользователь #12';
  document.querySelector('.content-header .breadcrumb .active').textContent='Пользователь #12';
  $('.widget-user-username').textContent='Kristy';$('.widget-user-desc').textContent='Агент';
  const photo=$('.widget-user-image img');photo.src='assets/avatar.svg';photo.alt='Kristy';
  $$('.partner-nav a[href*="id=195"]').forEach(a=>a.href=a.href.replace('id=195','id=12'));
  $('#page-info').innerHTML='<div class="box box-default"><div class="box-header with-border"><h2 class="box-title">Информация аккаунта</h2></div><div class="box-body">Агент Kristy</div></div>';
  $('#transfer-agent').innerHTML='<option value="">Выберите агента</option><option value="partner195">saffettr</option>';
 }
 if(!scheduleAdmin){
  document.querySelectorAll('.admin-user-trigger-text,.admin-user-name').forEach(el=>el.textContent=model.partnerName);
  document.querySelector('.admin-user-trigger-avatar').textContent=model.partnerName.charAt(0).toUpperCase();
  document.querySelectorAll('.sidebar-menu > li').forEach(li=>{
   const a=li.querySelector(':scope > a'),title=a?.getAttribute('title');
   if(title==='Пользователи'){a.href='https://confideline.com/ru/admin/expert/index';a.title='Эксперты';a.querySelector('span').textContent='Эксперты';return;}
   if(['Отзывы','Группы','Содержимое','Фотографии','Верификации','Настройки','Обслуживание'].includes(title)||(!a&&li.textContent.trim().toLowerCase()==='система'))li.hidden=true;
  });
  $$('.partner-nav > li').forEach(li=>{const a=li.querySelector('a');if(!['profiles','schedule','bookings'].includes(a?.dataset.page))li.hidden=true;});
  $('#partner-mobile-nav').querySelectorAll('option').forEach(option=>{if(!['profiles','schedule','bookings'].includes(option.value))option.remove();});
  $('.partner-actions').hidden=true;
 }
 const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12);};
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const add=(s,n)=>{let d=parse(s);d.setDate(d.getDate()+n);return iso(d);};
 const dateText=s=>new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long'}).format(parse(s));
 const numeric=model.minutes;
 let data=model.read(),saved=data.agent,profiles=data.profiles,entries=data.entries;
 const requestedWeek=new URLSearchParams(location.search).get('week');
 let selectedWeek=requestedWeek&&/^\d{4}-\d{2}-\d{2}$/.test(requestedWeek)&&iso(parse(requestedWeek))===requestedWeek?model.weekOf(requestedWeek):model.weekOf(add(today(),7)),weekRevision=0;
 function rememberWeek(){const url=new URL(location.href);url.searchParams.set('week',selectedWeek);history.replaceState(history.state,'',url);}
 function weekDraft(agent,week){
  const record=model.getWeek(agent,week);
  return clone((scheduleAdmin?record.pending:record.draft||record.pending)||record.approved||model.plainSchedule(agent));
 }
 let agentBaseline=weekDraft(saved,selectedWeek),draft=clone(agentBaseline),view='list',date=data.firstDate,selected=null,detailOrigin='bookings',profileEditing=model.expertId,profileDrafts={},profileBaselines={},dialogAction=null;
 let profileSort='assignment',profileSortDirection=1,profileAction=null,bookingContext=null,lastProfileTrigger=null;
 let agentCalendar,profileCalendar;
 const mobileNav=$('#partner-mobile-nav'),leaveDialog=$('#schedule-leave-dialog');
 const historyKey='confidelinePartnerPosition';
 let historyPosition=history.state?.[historyKey]??0;
 let pendingLeave, restoringHistory, approvedHistory;
 history.replaceState({...history.state,[historyKey]:historyPosition},'');
 const fromExpert = new URLSearchParams(location.search).get('fromExpert');
 if (fromExpert === 'bookings') {
  const back = $('#return-expert-' + fromExpert);
  back.hidden = false;
  back.querySelector('a').href = model.link('index.html',fromExpert);
 }
 function sync(state=model.read()){
  data=state;saved=state.agent;profiles=state.profiles;entries=state.entries;
 }
 const name=id=>profiles.find(x=>x.id===id)?.name||(data.formerProfiles||[]).slice().reverse().find(x=>x.id===id)?.name||'Анкета';
 const titleMap={account:'Редактировать аккаунт','payment-info':'Платёжная информация',payments:'Начисления',payouts:'Выплаты',deductions:'Удержания',balance:'Редактировать баланс',login:'Войти как пользователь'};
 function show(page,scroll=false){
  if(page==='profile-schedule'){page='schedule';history.replaceState(history.state,'','#schedule');}
  const valid=['info','profiles','schedule','bookings'].includes(page),target=valid?page:'existing';
  $$('.partner-page').forEach(el=>{el.hidden=el.id!=='page-'+target;});
  $$('.partner-nav [data-page]').forEach(el=>{
   const current=el.dataset.page===page;
   el.classList.toggle('active',current);
   if(current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  const mobile=page;
  if([...mobileNav.options].some(x=>x.value===mobile))mobileNav.value=mobile;
  if(!valid)$('#existing-title').textContent=titleMap[page]||'Раздел';
  if(page==='bookings')renderBookings();
  if(page==='profiles')renderProfiles();
  if(page==='waiting'){
   const items=(data.interests || model.defaultInterests()).filter(item=>profiles.some(p=>p.id===item.profile));
   $('#waiting-list').innerHTML=items.map(item=>{const profile=profiles.find(p=>p.id===item.profile),when=item.date?dateText(item.date)+', '+item.at:'Дата запроса не указана';return '<div class="waiting-row"><div><strong>'+esc(item.client)+'</strong><span>'+esc(profile.name)+' · '+esc(when)+'</span></div><span class="status">Ожидает</span></div>';}).join('')||'<p class="empty">Ожидающих нет.</p>';
  }
  if(page==='schedule')renderSchedule();
  if(scroll&&matchMedia('(max-width:1000px)').matches)$('#page-'+target).scrollIntoView({block:'start'});
 }
 function focusPage(){
  const heading=$('.partner-page:not([hidden]) h2');
  heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});
 }
 function hasVisibleScheduleDraft(){
  const conflictOrigin=!$('#page-bookings').hidden&&selected?detailOrigin:null;
  if(!$('#page-schedule').hidden||conflictOrigin==='schedule')return !model.same(draft,agentBaseline);
  return false;
 }
 function requestScheduleLeave(proceed,trigger){
  if(!leaveDialog||!hasVisibleScheduleDraft()){proceed();return;}
  if(pendingLeave)return;
  pendingLeave={proceed,trigger};
  leaveDialog.showModal();$('#schedule-leave-stay').focus();
 }
 function finishScheduleLeave(confirmed){
  if(!pendingLeave)return;
  const {proceed,trigger}=pendingLeave;pendingLeave=null;
  leaveDialog.close();
  if(confirmed){proceed();return;}
  if(trigger?.isConnected&&trigger!==document.body)trigger.focus({preventScroll:true});
  else focusPage();
 }
 $('#schedule-leave-stay')?.addEventListener('click',()=>finishScheduleLeave(false));
 $('#schedule-leave-go')?.addEventListener('click',()=>finishScheduleLeave(true));
 leaveDialog?.addEventListener('cancel',event=>{event.preventDefault();finishScheduleLeave(false);});
 function nav(page){
  if(page==='bookings'){selected=null;$('#booking-detail').hidden=true;$('#booking-workspace').hidden=false;}
  const hash='#'+page+(page==='bookings'&&$('#booking-profile').value!=='all'?':'+$('#booking-profile').value:'');
  if(location.hash!==hash)history.pushState({...history.state,[historyKey]:++historyPosition},'',hash);
  show(page,true);
  focusPage();
 }
 mobileNav.addEventListener('change',e=>{
  const page=e.target.value;
  const id=model.otherView?'12':'195',urls={account:'/ru/admin/partner/update?id='+id,'payment-info':'/ru/admin/partner/payment-info?id='+id,payments:'/ru/admin/partner/payments?id='+id,payouts:'/ru/admin/partner/payouts?id='+id,deductions:'/ru/admin/partner/payments?id='+id+'&mode=minus',balance:'/ru/admin/partner/update-balance?id='+id};
  if(urls[page]){location.href='https://confideline.com'+urls[page];return;}
  if(page==='login'){e.target.value='info';return;}
  if(hasVisibleScheduleDraft()){
   mobileNav.value=!$('#page-schedule').hidden?'schedule':'bookings';
  }
  requestScheduleLeave(()=>{
   if(page==='bookings'){$('#booking-profile').value='all';$('#booking-status').value='all';bookingContext=null;}
   nav(page);
  },mobileNav);
 });
 function renderProfiles(){
  if(demoScenario==='transfer-conflict'&&!model.otherView){
   let example=$('#transfer-example');
   if(!example){example=document.createElement('section');example.id='transfer-example';example.className='transfer-review has-conflict';$('#profiles-summary').before(example);}
   const b=entries.find(x=>x.id===9),at=b?dateText(b.date)+' · '+b.time:'';
   example.innerHTML=profiles.some(p=>p.id==='alisa')?'<h3>Постоянная передача: конфликт времени</h3><p>Запись Марии Л. '+esc(at)+' совпадает с записью Solara Ortiz у Kristy. Передаются все будущие брони; исходное время сохраняется до согласия клиента.</p><p>Откройте передачу и выберите Kristy: увидите пересечение и ближайшие свободные интервалы. При вынужденном согласованном сдвиге на 1–120 минут в любую сторону начислим 5 минут, более 120 — 10; без сдвига — 0. Разово, без расходования лимита клиента.</p><button type="button" class="btn btn-default" data-profile-transfer="alisa">Проверить передачу и свободное время</button>':'<p>Анкета и будущие брони переданы. Конфликт ожидает согласованного переноса у нового агента.</p>';
  }
  const term=$('#profile-search').value.trim().toLocaleLowerCase(),id=$('#profile-id-filter').value.trim(),day=$('#profile-date-filter').value,end=$('#profile-date-to').value;
  const dateOf=p=>p.createdIso||(p.assignment===28?'2026-11-09':p.assignment?'2026-10-28':'');
  const list=profiles.filter(p=>(p.name+' '+(p.username||'')).toLocaleLowerCase().includes(term)&&String(p.assignment||'').includes(id)&&(!day||dateOf(p)>=day)&&(!end||dateOf(p)<=end)).sort((a,b)=>profileSortDirection*String(profileSort==='created'?dateOf(a):a[profileSort]??'').localeCompare(String(profileSort==='created'?dateOf(b):b[profileSort]??''),undefined,{numeric:true}));
  $('#profiles-summary').textContent=list.length?'Показаны записи 1–'+list.length+' из '+list.length+'.':'Анкеты не найдены.';
  $('#profiles-list').innerHTML=list.length?list.map(p=>{
   const photo=p.photo?'<img src="'+esc(p.photo)+'" alt="">':'<span class="profile-placeholder" aria-hidden="true">'+esc(p.name.charAt(0))+'</span>';
   const user=p.userId?'https://confideline.com/ru/admin/user/info?id='+p.userId:p.id===model.expertId?model.link('index.html','info'):null;
   const isLocal=p.previewOnly||!p.userId||(p.assignment&&![25,26,27,28].includes(p.assignment));
   const view=p.assignment?'https://confideline.com/ru/admin/chief-under/view?id='+p.assignment:user;
   const viewButton=isLocal?'<button class="btn btn-default btn-sm" type="button" title="Просмотр" aria-label="Просмотр: '+esc(p.name)+'" data-profile-view="'+p.id+'"><i class="fa fa-eye"></i></button>':'<a class="btn btn-default btn-sm" href="'+esc(view)+'" title="Просмотр" aria-label="Просмотр: '+esc(p.name)+'"><i class="fa fa-eye"></i></a>';
   const person=photo+'<span><strong>'+esc(p.name)+'</strong><small>'+esc(p.username||p.name)+'</small></span>';
   const personCell=user?'<a class="profile-user" href="'+esc(user)+'">'+person+'</a>':'<span class="profile-user">'+person+'</span>';
   return '<tr><td>'+esc(p.assignment||'—')+'</td><td>'+personCell+'</td><td>'+(p.city?'<span class="label label-success">'+esc(p.city)+'</span>':'—')+'</td><td>'+esc(p.created||'—')+'</td><td><div class="profile-actions">'+viewButton+'<button type="button" class="btn btn-default btn-sm" title="Города эксперта" aria-label="Города эксперта: '+esc(p.name)+'" data-profile-cities="'+p.id+'"><i class="fa fa-map-marker"></i></button><button type="button" class="btn btn-default btn-sm profile-action-text" aria-label="Записи: '+esc(p.name)+'" data-profile-bookings="'+p.id+'">Записи</button><button type="button" class="btn btn-default btn-sm profile-action-text" aria-label="Передать анкету: '+esc(p.name)+'" data-profile-transfer="'+p.id+'">Передать</button><button type="button" class="btn btn-default btn-sm text-danger" title="Снять назначение" aria-label="Снять назначение: '+esc(p.name)+'" data-profile-remove="'+p.id+'"><i class="fa fa-trash"></i></button></div></td></tr>';
  }).join(''):'<tr><td colspan="5" class="profiles-empty">Нет анкет по выбранным условиям</td></tr>';
 }
 ['profile-search','profile-id-filter','profile-date-filter','profile-date-to'].forEach(id=>$('#'+id).addEventListener('input',renderProfiles));
 $('#profile-filter-reset').addEventListener('click',()=>{['profile-search','profile-id-filter','profile-date-filter','profile-date-to'].forEach(id=>$('#'+id).value='');renderProfiles();});
 const availableProfiles={solara:{id:'solara',name:'Solara Ortiz',username:'SolaraOrtiz',userId:103},'stella-new':{id:'stella-new',name:'Stella Bērziņa',username:'StellaBerzina',userId:104},'talia-new':{id:'talia-new',name:'Talia Munkrest',username:'TaliaMunkrest',userId:105}};
 function addCandidates(){
  const candidates=[...Object.values(availableProfiles),...(data.formerProfiles||[]).slice().reverse()],unique=[];
  for(const item of candidates)if(!unique.some(p=>p.id===item.id)&&!profiles.some(p=>p.id===item.id||(item.userId!=null&&p.userId===item.userId)))unique.push(item);
  return unique;
 }
 function renderAddOptions(){$('#profile-add-options').innerHTML=addCandidates().map(item=>'<option value="'+esc(item.name)+'"></option>').join('');}
 renderAddOptions();
 $('#profile-add-button').addEventListener('click',()=>{const term=$('#profile-add').value.trim().toLocaleLowerCase(),candidate=addCandidates().find(x=>x.name.toLocaleLowerCase()===term||(x.username||'').toLocaleLowerCase()===term),msg=$('#profile-add-message');if(!candidate){msg.textContent='Выберите пользователя из списка.';return;}const p=Object.fromEntries(['id','name','username','userId','city','photo'].filter(key=>candidate[key]!=null).map(key=>[key,candidate[key]])),result=model.addProfile(p);if(result.error){msg.textContent=result.error;return;}sync(result.state);refillProfiles();renderAddOptions();renderProfiles();$('#profile-add').value='';msg.textContent='Анкета добавлена.';});
 $('#profile-view-close').addEventListener('click',()=>{$('#profile-view-dialog').close();$('[data-profile-view="'+profileAction+'"]')?.focus();});
 function renderCities(){const p=profiles.find(x=>x.id===profileAction);if(!p)return;$('#cities-title').textContent='Города эксперта: '+p.name;const cities=p.cities||(p.city?[p.city]:[]);$('#cities-list').innerHTML=cities.map((c,i)=>'<div class="list-group-item">'+esc(c)+(i===0?' <span class="label label-success">По умолчанию</span>':'')+'</div>').join('')||'Города не назначены.';}
 $('#cities-close').addEventListener('click',()=>{$('#cities-dialog').close();$('[data-profile-cities="'+profileAction+'"]')?.focus();});
 $('#cities-form').addEventListener('submit',e=>{e.preventDefault();const city=$('#cities-input').value.trim();if(!city)return;const result=model.addCity(profileAction,city);$('#cities-message').textContent=result.error||'Город добавлен.';if(result.state){sync(result.state);renderCities();$('#cities-input').value='';}});
 let assignmentTrigger;
 $('#remove-profile-cancel').addEventListener('click',()=>{$('#remove-profile-dialog').close();assignmentTrigger?.focus();});
 $('#emergency-profile-open').addEventListener('click',()=>{$('#remove-profile-dialog').close();$('#emergency-profile-reason').value='';$('#emergency-profile-error').textContent='';$('#emergency-profile-dialog').showModal();$('#emergency-profile-reason').focus();});
 $('#emergency-profile-cancel').addEventListener('click',()=>{$('#emergency-profile-dialog').close();$('#remove-profile-dialog').showModal();$('#emergency-profile-open').focus();});
 $('#emergency-profile-form').addEventListener('submit',e=>{
  e.preventDefault();if(!e.currentTarget.reportValidity())return;
  const result=model.emergencyRemove(profileAction,$('#emergency-profile-reason').value);
  if(result.error){$('#emergency-profile-error').textContent=result.error;return;}
  sync(result.state);$('#emergency-profile-dialog').close();refillProfiles();renderProfiles();
  $('#profile-action-message').textContent='Доступ отозван. Консультация остановлена. Проверьте расчёт и будущие записи.';
  $('#profile-search').focus();
 });
 $('#remove-profile-open-bookings').addEventListener('click',()=>{
  const id=profileAction;$('#remove-profile-dialog').close();bookingContext={profile:id,from:'profiles'};
  $('#booking-profile').value=id;$('#booking-status').value='all';selected=null;nav('bookings');
 });
 const hasTransferConflict=result=>Boolean(result.conflicts.length||result.scheduleIssues.length);
 let transferSignature;
 function updateTransfer(){
  transferSignature=undefined;
  const target=$('#transfer-agent').value,button=$('#transfer-profile-confirm'),summary=$('#transfer-summary'),review=$('#transfer-review');
  summary.textContent='';review.replaceChildren();review.hidden=true;
  button.disabled=true;button.textContent='Передать анкету';
  if(!target)return;
  const result=model.inspectTransfer(profileAction,target);
  if(result.error||result.live){summary.textContent=result.error||'Передать анкету можно после завершения текущей консультации.';return;}
  transferSignature=result.signature;
  const conflict=hasTransferConflict(result);
  button.disabled=false;
  button.textContent=conflict?'Передать и открыть конфликты':'Передать анкету';
  summary.textContent=conflict?'Есть конфликт времени':result.activeEntries.length?'Время свободно у нового агента':'У анкеты нет открытых заявок и записей';
  if(!result.activeEntries.length)return;
  review.hidden=false;
  review.className=conflict?'transfer-review has-conflict':'transfer-review';
  const line=(label,detail)=>'<div><span>'+esc(label)+'</span><strong>'+esc(detail)+'</strong></div>';
  const timeAt=(date,time,length)=>dateText(date)+' · '+time+'–'+model.time(numeric(time)+length);
  const overlaps=result.conflicts.map(c=>line(c.proposed?'Предложенный перенос':'Передаваемая запись',name(profileAction)+' · '+c.client+' · '+timeAt(c.date,c.time,c.length))+
   line('Уже у нового агента',c.other.profile+' · '+c.other.client+' · '+timeAt(c.other.date,c.other.time,c.other.length))).join('');
  const nearest=(result.nearest||[]).map(b=>'<div><strong>Ближайшие свободные интервалы · '+esc(b.client)+'</strong><ul>'+b.options.map(t=>'<li>'+esc(timeAt(t.date,t.time,model.bookingLength(result.activeEntries.find(x=>x.id===b.id))))+' · бонус '+(t.shift===0?0:t.shift<=120?5:10)+' мин после согласия клиента</li>').join('')+'</ul></div>').join('');
  const outside=result.scheduleIssues.map(c=>line('Вне рабочего графика',c.client+' · '+timeAt(c.scheduleConflictOriginal?c.date:c.proposal.date,c.scheduleConflictOriginal?c.time:c.proposal.time,model.bookingLength(c)))).join('');
  review.innerHTML=conflict?overlaps+outside+nearest+'<p>Все будущие брони перейдут новому агенту с сохранением условий. При конфликте предложите ближайшие свободные интервалы. После согласия клиента: сдвиг на 1–120 минут в любую сторону — 5 бонусных минут, более 120 — 10, без сдвига — 0. Начисление разово, лимит клиента не расходуется.</p>':
   result.activeEntries.map(b=>line(statuses[model.visibleStatus(b)],b.client+' · '+timeAt(b.date,b.time,model.bookingLength(b)))).join('')+'<p>Время, цена и аванс сохранятся.</p>';
 }
 $('#transfer-agent').addEventListener('change',updateTransfer);
 $('#transfer-profile-confirm').addEventListener('click',()=>{
  const id=profileAction,profileName=name(id),result=model.transferProfile(id,$('#transfer-agent').value,transferSignature);
  if(result.error||result.changed){
   updateTransfer();
   $('#remove-profile-message').textContent=result.error||'Условия изменились. Проверьте новый результат и подтвердите передачу ещё раз.';
   return;
  }
  sync(result.state);delete profileDrafts[id];delete profileBaselines[id];$('#remove-profile-dialog').close();refillProfiles();renderAddOptions();renderProfiles();
  const q=new URLSearchParams(location.search),targetName=model.otherView?'saffettr':'Kristy';
  if(model.otherView)q.delete('demoAgent');else q.set('demoAgent','kristy');
  q.delete('booking');
  const conflicting=hasTransferConflict(result);
  if(conflicting)q.set('transfer',id);else q.delete('transfer');
  const target='partner.html?'+q.toString()+'#bookings:'+id;
  if(conflicting){location.assign(target);return;}
  $('#profile-action-message').innerHTML='Анкета '+esc(profileName)+' передана агенту '+esc(targetName)+'. <a href="'+esc(target)+'">Открыть записи агента</a>';
  $('#profile-action-message a').focus();
 });
 $('#remove-profile-confirm').addEventListener('click',()=>{
  const id=profileAction,profileName=name(id),result=model.removeProfile(id);
  if(result.error){sync();$('#remove-profile-message').textContent=result.error;const blocked=entries.some(entry=>entry.profile===id&&active(entry));$('#remove-profile-open-bookings').hidden=!blocked;$('#remove-profile-confirm').hidden=blocked;if(blocked)$('#remove-profile-open-bookings').focus();return;}
  sync(result.state);delete profileDrafts[id];delete profileBaselines[id];
  $('#remove-profile-dialog').close();refillProfiles();renderAddOptions();renderProfiles();
  const message=$('#profile-action-message');message.textContent='Назначение снято: '+profileName+'.';
  if(entries.some(entry=>entry.profile===id)){
   message.append(' История записей сохранена. ');
   const button=document.createElement('button');button.type='button';button.className='text-button';button.dataset.formerBookings=id;button.textContent='Открыть историю';message.appendChild(button);
  }
  $('#profile-search').focus();
 });
 function updateAgentPreview(){
  const record=model.getWeek(saved,selectedWeek),preview=$('#agent-calendar-preview');
  const unsaved=!model.same(draft,agentBaseline),proposed=record.pending||(!scheduleAdmin&&record.draft)||!record.approved;
  preview.hidden=!unsaved&&!proposed;
  preview.textContent=(unsaved?'Выделенная неделя показывает ещё не сохранённый вариант графика.':!scheduleAdmin&&record.draft&&record.pending?'Выделенная неделя показывает черновик; на согласовании остаётся ранее отправленный вариант.':record.pending?'Выделенная неделя показывает график, отправленный на согласование.':'Выделенная неделя показывает ещё не утверждённый график.')+' Остальные даты показывают утверждённое расписание.';
 }
 const scheduleMessage=(msg,error=false)=>{let box=$('#schedule-message');box.textContent=msg;box.classList.toggle('error',error);updateAgentPreview();};
 function dayAppearance(row,on){if(!row)return;row.classList.toggle('is-work',on);row.classList.toggle('is-off',!on);const state=row.querySelector('.day-state');if(state)state.textContent=on?'Рабочий':'Выходной';}
 function dayRow(d,i,profile=false){const prefix=profile?'p':'',label=esc(d.name);return '<div class="day-rule '+(d.enabled?'is-work':'is-off')+'"><label class="day-label"><input type="checkbox" data-'+prefix+'day="'+i+'" '+(d.enabled?'checked':'')+'> <span>'+label+'</span><span class="day-state">'+(d.enabled?'Рабочий':'Выходной')+'</span></label><label class="time-label">С<input aria-label="'+label+' с" class="form-control" type="time" data-'+prefix+'from="'+i+'" value="'+d.from+'" '+(!d.enabled?'disabled':'')+'></label><label class="time-label">До<input aria-label="'+label+' до" class="form-control" type="time" data-'+prefix+'to="'+i+'" value="'+d.to+'" '+(!d.enabled?'disabled':'')+'></label></div>';}
 function drawDays(){
  $('#agent-days').innerHTML=draft.days.map((d,i)=>dayRow(d,i)).join('');
 }
 function drawExceptions(){
  $('#exception-list').innerHTML=draft.exceptions.length?draft.exceptions.map((x,i)=>'<div class="exception-row"><span>'+dateText(x.date)+' · '+(x.kind==='closed'?'Выходной':x.from+'–'+x.to)+'</span><button type="button" class="btn btn-default btn-sm" data-remove-exception="'+i+'">Удалить</button></div>').join(''):'';
 }
 function weekLabel(week){
  const fmt=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'});
  return fmt.format(parse(week))+' — '+fmt.format(parse(add(week,6)));
 }
 function showWeekState(){
  const record=model.getWeek(saved,selectedWeek),select=$('#schedule-week'),first=model.weekOf(today());
  const weeks=Array.from({length:12},(_,i)=>add(first,i*7));
  if(!weeks.includes(selectedWeek))weeks.push(selectedWeek);weeks.sort();
  select.innerHTML=weeks.map(week=>'<option value="'+week+'">'+esc(weekLabel(week))+'</option>').join('');select.value=selectedWeek;
  const status=record.pending?'На согласовании':record.returned?'На доработке':!scheduleAdmin&&record.draft?'Черновик':record.approved?'Утверждён':'Не составлен';
  const badge=$('#schedule-status');badge.textContent=status;badge.className='schedule-badge'+(record.pending?' is-pending':record.returned?' is-returned':record.approved&&!record.draft?' is-approved':'');
  let description=record.pending?(record.approved?'До решения администратора действует ранее утверждённый график.':'Новые записи появятся после утверждения.'):
   record.returned?'Комментарий администратора: '+record.returned:!scheduleAdmin&&record.draft?(record.approved?'Черновик не меняет утверждённый график.':'Отправьте график администратору.'):
   record.approved?'График действует для новых записей этой недели.':'Составьте график и отправьте его на согласование.';
  if(record.approved&&!model.canRequest(saved,selectedWeek))description=(record.returned?'Комментарий администратора: '+record.returned+'. ':record.pending?'График на согласовании. ':record.draft?'Черновик сохранён. ':'График утверждён. ')+'Новые записи на эту неделю закрыты до повторного утверждения.';
  if(record.pending&&saved.approval.pauseActive&&record.pendingEpoch!==saved.approval.pauseEpoch)description+=' После остановки агенту нужно отправить график заново.';
  if(!scheduleAdmin&&!record.pending&&!record.draft&&!record.returned&&record.adminChanges?.length)description+=' Администратор изменил: '+record.adminChanges.join('; ')+'.';
  $('#schedule-status-detail').textContent=description;
  const paused=saved.approval.pauseActive,notice=$('#schedule-pause-state'),someOpen=Object.values(saved.approval.weeks).some(w=>w.approved&&w.approvedEpoch>=saved.approval.pauseEpoch);notice.hidden=!paused;
  notice.textContent=paused?(someOpen?'Запись открыта только на недели, утверждённые после остановки. На остальные недели она остаётся закрытой.':'Запись временно закрыта. После утверждения нового графика запись будет доступна на соответствующие недели. Существующие заявки и встречи сохранены.'):'';
  $('#schedule-pause-open').hidden=scheduleAdmin||(paused&&!someOpen);
  $('#schedule-pause-open').textContent=paused?'Снова закрыть все новые записи':'Временно закрыть запись';
  $('#schedule-submit').textContent=scheduleAdmin?'Утвердить график':'Отправить на согласование';
  $('#schedule-draft').hidden=scheduleAdmin;
  $('#schedule-return-open').hidden=!scheduleAdmin||!record.pending;
 }
 function loadWeek(){
  const record=model.getWeek(saved,selectedWeek);weekRevision=record.revision;
  agentBaseline=weekDraft(saved,selectedWeek);draft=clone(agentBaseline);renderSchedule();
 }
 function renderSchedule(){showWeekState();drawDays();drawExceptions();$('#agent-break-enabled').checked=draft.breakEnabled;$('#agent-break-from').value=draft.breakFrom;$('#agent-break-to').value=draft.breakTo;$('#agent-break-from').disabled=!draft.breakEnabled;$('#agent-break-to').disabled=!draft.breakEnabled;agentCalendar?.refresh();updateAgentPreview();renderSavedScheduleConflicts();}
 function conflictsFor(candidate){
  return model.scheduleConflicts(entries,candidate,null,null);
 }
 function conflictButtons(conflicts){
  return conflicts.map(b=>{
   const times=[];
   if(b.scheduleConflictOriginal)times.push(dateText(b.date)+' '+b.time);
   if(b.scheduleConflictProposal)times.push('Предложенное время: '+dateText(b.proposal.date)+' '+b.proposal.time);
   return '<button type="button" class="btn btn-default btn-sm conflict-link" data-conflict="'+b.id+'">'+esc(name(b.profile))+' · '+esc(b.client)+' · '+esc(times.join(' · '))+'</button>';
  }).join('');
 }
 const savedConflictButtons={};
 function renderSavedScheduleConflicts(){
  const prefix='saved-schedule';
  const box=$('#'+prefix+'-conflicts');
  if(!box)return;
  const conflicts=conflictsFor(saved);
  const buttons=conflictButtons(conflicts);
  box.hidden=!conflicts.length;
  if(buttons===savedConflictButtons[prefix])return;
  savedConflictButtons[prefix]=buttons;
  $('#'+prefix+'-conflict-message').textContent=conflicts.length?'Записи вне рабочего времени по сохранённому графику: '+conflicts.length+'. Откройте запись, чтобы решить конфликт.':'';
  $('#'+prefix+'-conflict-links').innerHTML=buttons;
 }
 $('#agent-days').addEventListener('change',e=>{
  const t=e.target,idx=Number(t.dataset.day??t.dataset.from??t.dataset.to);if(!Number.isInteger(idx))return;
  if(t.dataset.day!==undefined)draft.days[idx].enabled=t.checked;
  if(t.dataset.from!==undefined)draft.days[idx].from=t.value;
  if(t.dataset.to!==undefined)draft.days[idx].to=t.value;
  if(t.dataset.day!==undefined){$$('[data-from="'+idx+'"],[data-to="'+idx+'"]').forEach(input=>input.disabled=!t.checked);dayAppearance(t.closest('.day-rule'),t.checked);}
  scheduleMessage('Есть несохранённые изменения.');agentCalendar?.refresh();
 });
 ['agent-break-enabled','agent-break-from','agent-break-to'].forEach(id=>$('#'+id).addEventListener('change',()=>{
  draft.breakEnabled=$('#agent-break-enabled').checked;draft.breakFrom=$('#agent-break-from').value;draft.breakTo=$('#agent-break-to').value;
  $('#agent-break-from').disabled=!draft.breakEnabled;$('#agent-break-to').disabled=!draft.breakEnabled;scheduleMessage('Есть несохранённые изменения.');agentCalendar?.refresh();
 }));
 $('#exception-kind').addEventListener('change',()=>{let on=$('#exception-kind').value==='hours';$('#exception-from-label').hidden=!on;$('#exception-to-label').hidden=!on;});
 $('#exception-add').addEventListener('click',()=>{
  const date=$('#exception-date').value,kind=$('#exception-kind').value,from=$('#exception-from').value,to=$('#exception-to').value;
  if(!date)return scheduleMessage('Выберите дату.',true);
  if(model.weekOf(date)!==selectedWeek)return scheduleMessage('Выберите дату в указанной неделе.',true);
  if(draft.exceptions.some(x=>x.date===date))return scheduleMessage('Для этой даты изменение уже добавлено.',true);
  if(kind==='hours'&&(!from||!to||from>=to))return scheduleMessage('Проверьте время начала и окончания.',true);
  draft.exceptions.push({date,kind,from,to});drawExceptions();scheduleMessage('Изменение добавлено. Сохраните график.');agentCalendar?.refresh();
 });
 $('#exception-list').addEventListener('click',e=>{const x=e.target.closest('[data-remove-exception]');if(x){draft.exceptions.splice(Number(x.dataset.removeException),1);drawExceptions();scheduleMessage('Есть несохранённые изменения.');agentCalendar?.refresh();}});
 $('#schedule-week').addEventListener('change',e=>{
  const next=e.target.value;e.target.value=selectedWeek;
  requestScheduleLeave(()=>{selectedWeek=next;rememberWeek();sync();loadWeek();scheduleMessage('');},e.target);
 });
 $('#schedule-reset').addEventListener('click',()=>{sync();loadWeek();scheduleMessage('Изменения отменены.');});
 function validSchedule(){
  if(add(selectedWeek,6)<today()){scheduleMessage('Прошедшую неделю изменить нельзя.',true);return false;}
  if(draft.days.some(d=>d.enabled&&(!d.from||!d.to||d.from>=d.to))){scheduleMessage('Проверьте время начала и окончания рабочих дней.',true);return false;}
  if(draft.breakEnabled&&(!draft.breakFrom||!draft.breakTo||draft.breakFrom>=draft.breakTo)){scheduleMessage('Проверьте время перерыва.',true);return false;}
  return true;
 }
 function changeSchedule(action,comment=''){
  const result=model.changeWeek(selectedWeek,weekRevision,action,draft,comment);
  if(result.error){scheduleMessage(result.error,true);return false;}
  sync(result.state);loadWeek();
  scheduleMessage(({draft:'Черновик сохранён.',submit:'График отправлен администратору на согласование.',approve:'График утверждён.',return:'График возвращён на доработку.'})[action]);
  return true;
 }
 $('#schedule-draft').addEventListener('click',()=>{if(validSchedule())changeSchedule('draft');});
 $('#agent-schedule').addEventListener('submit',e=>{
  e.preventDefault();
  if(!validSchedule())return;
  if(!scheduleAdmin){changeSchedule('submit');return;}
  const affected=conflictsFor(draft).filter(item=>(item.scheduleConflictOriginal&&model.weekOf(item.date)===selectedWeek)||(item.scheduleConflictProposal&&item.proposal&&model.weekOf(item.proposal.date)===selectedWeek));
  $('#schedule-approve-copy').textContent='Неделя '+weekLabel(selectedWeek)+' После утверждения новое расписание будет доступно для записи.';
  $('#schedule-approve-conflicts').textContent=affected.length?'Заявок и встреч вне нового графика: '+affected.length+'. Они сохранятся; проверьте конфликт в записях.':'';
  const conflictList=$('#schedule-approve-list');conflictList.replaceChildren();conflictList.hidden=!affected.length;
  affected.forEach(item=>{
   const times=[];
   if(item.scheduleConflictOriginal&&model.weekOf(item.date)===selectedWeek)times.push(dateText(item.date)+' '+item.time);
   if(item.scheduleConflictProposal&&item.proposal&&model.weekOf(item.proposal.date)===selectedWeek)times.push('перенос: '+dateText(item.proposal.date)+' '+item.proposal.time);
   const line=document.createElement('li');line.textContent=name(item.profile)+' · '+item.client+' · '+times.join('; ');conflictList.appendChild(line);
  });
  $('#schedule-approve-error').textContent='';
  $('#schedule-approve-dialog').showModal();$('#schedule-approve-cancel').focus();
 });
 $('#schedule-approve-cancel').addEventListener('click',()=>$('#schedule-approve-dialog').close());
 $('#schedule-approve-confirm').addEventListener('click',()=>{if(changeSchedule('approve'))$('#schedule-approve-dialog').close();else $('#schedule-approve-error').textContent=$('#schedule-message').textContent;});
 $('#schedule-return-open').addEventListener('click',()=>{$('#schedule-return-reason').value='';$('#schedule-return-error').textContent='';$('#schedule-return-dialog').showModal();$('#schedule-return-reason').focus();});
 $('#schedule-return-cancel').addEventListener('click',()=>$('#schedule-return-dialog').close());
 $('#schedule-return-confirm').addEventListener('click',()=>{if(changeSchedule('return',$('#schedule-return-reason').value.trim()))$('#schedule-return-dialog').close();else $('#schedule-return-error').textContent=$('#schedule-message').textContent;});
 $('#schedule-pause-open').addEventListener('click',()=>{$('#schedule-pause-dialog').showModal();$('#schedule-pause-cancel').focus();});
 $('#schedule-pause-cancel').addEventListener('click',()=>$('#schedule-pause-dialog').close());
 $('#schedule-pause-confirm').addEventListener('click',()=>{const result=model.pauseBookings();sync(result.state);showWeekState();$('#schedule-pause-dialog').close();scheduleMessage('Новые записи закрыты. Администратор уведомлён.');});
 function refillProfiles(){
  const select=$('#booking-profile'),previous=select.value,former=[];
  for(const p of (data.formerProfiles||[]).slice().reverse()){
   const current=profiles.some(item=>item.id===p.id);
   const attributable=entries.some(entry=>entry.profile===p.id&&((p.assignment!=null&&entry.assignment===p.assignment)||(p.bookingIds||[]).includes(entry.id)));
   if(!current&&!former.some(old=>old.id===p.id)&&entries.some(entry=>entry.profile===p.id))former.push({...p,filterKey:p.id});
   else if(current&&attributable)former.push({...p,filterKey:'former-'+p.id+'-'+p.assignment});
  }
  select.innerHTML='<option value="all">Все анкеты</option>'+profiles.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+former.map(p=>'<option value="'+esc(p.filterKey)+'">'+esc(p.name)+' · ранее назначена'+(p.filterKey===p.id?'':' №'+esc(p.assignment))+'</option>').join('');
  select.value=[...select.options].some(option=>option.value===previous)?previous:'all';
 }
 refillProfiles();$('#booking-date').value=date;
 function profileMatches(b,p){
  if(p==='all'||p===b.profile)return true;
  const former=(data.formerProfiles||[]).find(item=>'former-'+item.id+'-'+item.assignment===p);
  return Boolean(former&&b.profile===former.id&&((former.assignment!=null&&b.assignment===former.assignment)||(former.bookingIds||[]).includes(b.id)));
 }
 function filtered(b){const p=$('#booking-profile').value,s=$('#booking-status').value;return profileMatches(b,p)&&(s==='all'||s===model.visibleStatus(b)||(s==='cancelled'&&b.state==='declined'));}
 function overlapConflict(b,date=b.date,time=b.time){return active(b)&&model.occupied(entries,date,numeric(time),b.id,model.bookingLength(b)).length>0;}
 const transferProfileId=new URLSearchParams(location.search).get('transfer');
 const conflictStatus=b=>model.bookingConflicts(data,b).length?'Пересечение записей':
  model.scheduleConflicts([b],saved,null,b.profile).length?'Вне рабочего графика':'';
 function refundText(b){
  if(b.refundStatus==='complete')return 'Возвращено на баланс: '+b.refundAmount+' кредитов';
  if(b.refundStatus==='processing')return 'На сверке. Сумма возврата пока не подтверждена';
  if(b.refundStatus==='none')return 'К возврату 0 кредитов';
  return '—';
 }
 function renderTransferConflicts(){
  const panel=$('#transfer-conflicts');
  const records=entries.filter(b=>b.transferConflict&&(!transferProfileId||b.profile===transferProfileId));
  panel.hidden=!records.length;
  if(!records.length){panel.replaceChildren();return;}
  const open=records.filter(conflictStatus).length;
  panel.classList.toggle('has-conflict',Boolean(open));
  panel.innerHTML='<strong>Конфликты после передачи'+(open?' · К разбору: '+open:'')+'</strong><ul>'+records.map(b=>{
   const state=conflictStatus(b)|| (b.state==='cancelled'?'Запись отменена · '+refundText(b):active(b)?'Пересечение устранено':statuses[model.visibleStatus(b)]);
   const due=conflictStatus(b)?' · '+b.transferConflict.responsible+' · эскалация до '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Minsk'}).format(b.transferConflict.dueAt):'';
   return '<li><button type="button" class="text-button" data-transfer-entry="'+b.id+'">'+esc(name(b.profile)+' · '+b.client+' · '+dateText(b.date)+' '+b.time)+'</button><br>'+esc(state+due)+'</li>';
  }).join('')+'</ul>';
 }
 function entry(b,privateView=false,hideTime=false,slot=null){
  const shownTime=slot?.time||b.time,shownDate=slot?.date||b.date;
  if(privateView)return '<div class="busy-entry">'+(hideTime?'':esc(shownTime)+' · ')+'Партнёр занят</div>';
  const status=model.visibleStatus(b);
  const hold=b.proposal?model.proposalDeadline(b):model.holdDescription(b);
  const profile=profiles.find(p=>p.id===b.profile),conflict=model.scheduleConflicts([b],saved,profile,b.profile)[0];
  const conflictText=(b.agentAbsenceId&&!b.agentAbsenceResolvedAt?' · Подтверждён невыход на смену — требуется замена':b.staffIssue?' · Агент недоступен — требуется замена':'')+(b.substituteAgent?' · Разовая подмена: '+esc(b.substituteAgent):'')+(conflict?(conflict.scheduleConflictOriginal&&conflict.scheduleConflictProposal?' · Конфликт обоих окон':conflict.scheduleConflictProposal?' · Конфликт предложенного времени':' · Конфликт графика'):'');
  const unassigned=active(b)&&!profiles.some(p=>p.id===b.profile)?' · Требуется назначить агента':'';
  return '<div class="entry"><button type="button" class="entry-btn" data-entry="'+b.id+'"><strong>'+esc(shownTime)+'</strong><span class="entry-main"><strong>'+esc(b.client)+' · '+esc(name(b.profile))+'</strong><span>'+esc(dateText(shownDate))+(slot?.proposed?' · Предложенное время':'')+(hold?' · '+esc(hold):'')+conflictText+unassigned+(overlapConflict(b,shownDate,shownTime)?' · Конфликт записей':'')+'</span></span><span class="status '+esc(status)+'">'+esc(statuses[status])+'</span></button></div>';
 }
 function renderBookings(){
  sync();
  renderBooking46Toolbar();
  renderAgentAbsenceSummary();
  refillProfiles();
  $('#booking-date').value=date;
  const filterProfile=$('#booking-profile').value;
  const profileBack=$('#booking-back-profile');profileBack.hidden=!bookingContext||Boolean(selected);profileBack.textContent='‹ К анкетам';
  ['pending','processing','confirmed'].forEach(s=>{$('#'+s+'-count').textContent=entries.filter(x=>model.visibleStatus(x)===s&&profileMatches(x,filterProfile)).length;});
  $$('.quick').forEach(b=>{const on=b.dataset.quick===$('#booking-status').value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  $$('[data-view]').forEach(b=>{const on=b.dataset.view===view;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  let list=entries.filter(filtered).sort((a,b)=>(a.state==='pending'?-1:0)-(b.state==='pending'?-1:0)||(a.state==='pending'&&b.state==='pending'?(a.deadlineAt||Infinity)-(b.deadlineAt||Infinity):0)||a.date.localeCompare(b.date)||a.time.localeCompare(b.time)),result=$('#booking-results'),profile=$('#booking-profile').value;
  $('#booking-date-label').hidden=view==='list';
  if(view==='list'){
   $('#booking-count').textContent='Найдено: '+list.length;
   result.innerHTML=list.length?list.map(b=>entry(b)).join(''):'<p class="empty">По выбранным условиям записей нет.</p>';
  }else{
   const begin=view==='day'?date:add(date,-((parse(date).getDay()+6)%7)),end=view==='day'?date:add(begin,6),inRange=list.filter(b=>(b.date>=begin&&b.date<=end)||(b.proposal?.holdsSlot&&b.proposal.date>=begin&&b.proposal.date<=end));
   $('#booking-count').textContent='Записей в периоде: '+inRange.length;
   $('#booking-period').textContent=view==='day'?dateText(date):dateText(begin)+' — '+dateText(end);
   if(view==='day'){
    const matching=model.calendarEvents(entries,date).filter(slot=>filtered(slot.booking));
    const rows=model.dayRows(data,date,profile);
    const lines=rows.map(({time,end,booking,label,proposed})=>{
     const slot={date,time,proposed};
     const content=booking?(filtered(booking)?entry(booking,false,false,slot):entry(booking,true,true,slot)):'<span class="slot-note">'+esc(label)+'</span>';
     return '<div class="timeline-row"><span class="timeline-time">'+time+(booking?'':'–'+end)+'</span><div>'+content+'</div></div>';
    });
    const history=matching.filter(slot=>!rows.some(row=>row.booking?.id===slot.booking.id&&Boolean(row.proposed)===slot.proposed)).map(slot=>entry(slot.booking,false,false,slot)).join('');
    result.innerHTML=(lines.join('')||'<p class="empty">У партнёра выходной.</p>')+history;
   }else{
    result.innerHTML=Array.from({length:7},(_,i)=>{
     let day=add(begin,i),all=model.calendarEvents(entries,day);
     let rows=all.map(slot=>filtered(slot.booking)?entry(slot.booking,false,false,slot):active(slot.booking)?entry(slot.booking,true,false,slot):'').join('');
     return '<div class="day-heading">'+esc(dateText(day))+'</div>'+(rows||'<p class="empty">Записей нет.</p>');
    }).join('');
   }
  }
  renderTransferConflicts();
  if(selected)renderDetail(entries.find(b=>b.id===selected));
 }

 function renderBooking46Toolbar(){
  if($('#booking46-toolbar'))return;
  const box=document.createElement('div');box.id='booking46-toolbar';box.className='proposal-note';
  box.innerHTML='<p><strong>Записи по утверждённому графику принимаются автоматически.</strong> В ручном режиме: ответ за 30 рабочих минут, напоминание на 15-й, администратор на 25-й. До согласия оплата недоступна.</p><p>Длительность 15 / 30 / 45 / 60 минут выбирает клиент. Шаг 15 минут, между записями 5 минут. За 10 минут до встречи удерживается одно место из общего лимита 0–5.</p><details><summary>Оплата и отмена</summary><p>Аванс по условиям записи или резерв всей суммы. После согласия на оплату — 30 минут. Без предоплаты запись сразу подтверждена. Предложение агента уже означает его согласие.</p><p>Отмена клиентом за 12 часов или в течение 30 минут после оплаты до начала — полный возврат. Позже удерживается 50% стандартного аванса, в том числе при резерве всей суммы. Без предоплаты удержаний нет.</p></details>'+(model.canAdminEdit()?'<label>Дата смены<input type="date" class="form-control" id="booking46-shift-date" value="'+esc(date)+'"></label> <label>Начало смены<input type="time" class="form-control" id="booking46-shift-from" value="09:00"></label> <label>Конец смены<input type="time" class="form-control" id="booking46-shift-to" value="18:00"></label> <label>Основание подтверждения<input type="text" class="form-control" id="booking46-shift-reason" placeholder="Причина отсутствия"></label> <button type="button" class="btn btn-default" data-b46="shift-absent">Подтвердить невыход</button>':'')+'<p id="booking46-message" role="status"></p>';
  $('#booking-workspace').before(box);
  if(model.adminRole()==='leader')box.insertAdjacentHTML('afterbegin','<p>Руководитель: только своя группа; правки — при наличии права. При ручном подборе замену назначает администратор. При неявке клиента действуют настройки бронирования.</p>');
 }

 function renderAgentAbsenceSummary(){
  let panel=$('#booking46-absence-summary');if(!panel){panel=document.createElement('section');panel.id='booking46-absence-summary';panel.className='transfer-review has-conflict';$('#booking-workspace').before(panel);}
  const summaries=model.agentAbsenceSummary(data);panel.hidden=!summaries.length;
  panel.innerHTML=summaries.map(shift=>'<h3>Подтверждён невыход агента на смену</h3><p><strong>'+esc(model.partnerName)+' · '+esc(dateText(shift.date))+' · '+esc(shift.from)+'–'+esc(shift.to)+'</strong></p><p>'+esc(shift.reason)+'</p><p>Новые записи закрыты в этом интервале по всем анкетам агента: '+shift.profiles.map(p=>esc(p.name)).join(', ')+'. Остальной график не изменился.</p><p>Встречи сохранены. Откройте запись, чтобы проверить подбор замены или предложить другое время.</p><h4>Затронутые встречи: '+shift.bookings.length+'</h4><ul>'+shift.bookings.map(b=>'<li><button type="button" class="text-button" data-entry="'+b.id+'">'+esc(name(b.profile))+' · '+esc(b.client)+' · '+esc(b.time+'–'+b.end)+'</button> — '+(b.substituteAgent?'разовая замена: '+esc(b.substituteAgent):b.state==='cancelled'?'отменена, возврат '+esc(b.refundAmount)+' кредитов':b.resolvedAt?'перенесена за пределы отсутствующей смены':'нужна замена')+'</li>').join('')+'</ul>').join('');
 }

 function booking46Detail(b){
  const stage=model.responseStage(data,b),reserve=model.reserveState(b),candidates=model.replacementCandidates(b);
  let html='<section id="booking46-case" class="proposal-note"><p>Длительность: '+model.bookingLength(b)+' мин · '+(b.confirmationMode==='manual'?'Ручное согласование':'Автоматическое принятие')+'</p>';
  const movePolicy=model.clientMovePolicy(b),paymentGuard=model.clientBookingProtection(b.clientId||'preview-client'),noShowGuard=model.noShowProtectionForClient(b.clientId||'preview-client');
  html+='<p>Переносы по инициативе клиента: '+movePolicy.used+' из '+movePolicy.limit+'. По вине сервиса лимит не расходуется.'+(movePolicy.lateLiability?' При будущей отмене сохраняется удержание '+movePolicy.lateLiability+' кредитов; за перенос списания нет.':'')+'</p>';
  if(paymentGuard.blocked)html+='<p class="text-warning">Новые заявки и принятие предложений недоступны до '+esc(new Date(paymentGuard.blockedUntil).toLocaleString('ru-RU'))+'. Текущие записи, оплата и чат доступны. Серия неоплат: '+paymentGuard.unpaidStreak+'.</p>';
  if(noShowGuard.pendingAppeal&&noShowGuard.active)html+='<p>Спорный случай исключён из счётчика. Ранее обязательный аванс сохраняется до '+esc(new Date(noShowGuard.retainedUntil).toLocaleString('ru-RU'))+' или решения в пользу клиента, без продления.</p>';
  html+='<p>Готовность клиента: '+(b.clientReadyAt?'зафиксирована запросом запуска из брони':'не подтверждена; открытие чата не является отметкой')+'.</p>';
  if(b.state==='confirmed'&&b.startRequest&&!b.serviceStartedAt&&!b.staffIssue&&b.agentAvailable!==false&&!scheduleAdmin)html+='<p>Клиент запросил запуск. Подтвердите готовность; время включится после согласия обеих сторон.</p><button type="button" class="btn btn-primary" data-b46="ready-start">Готов начать консультацию</button>';
  if(b.startRequest&&!b.serviceStartedAt)html+='<p>Время не идёт: ожидаем готовность и согласие обеих сторон. Первый ответ учитывается отдельно.</p>';
  if(b.agentDelayNoticeAt)html+='<p class="text-danger">Агент недоступен: администратор уведомлён на старте'+(b.agentDelayRepeatedAt?', уведомление повторено через '+model.readPolicy().delayEscalationMinutes+' минут':'')+'. Место клиента сохранено, санкций клиенту нет.</p>';
  if(b.startOutcome)html+='<p>Не начата: старт не подтверждён — место свободно. Неявка и пропуск оплаты не засчитаны. '+(b.startOutcome.reason==='proven-client-refusal'?'Доказанный явный отказ: условия поздней отмены, без отметки неявки.':'Весь аванс возвращён / резерв снят без автоматического удержания.')+' Удержано '+b.startOutcome.retainedAmount+'; возврат '+b.startOutcome.refundAmount+'.</p>';
  if(stage)html+='<p role="status">'+esc(stage)+'. Оплата после согласия.</p>';
  if(reserve)html+='<p>Удерживается 1 место из '+reserve.total+' общих мест для платных консультаций.</p>';
  if(b.state==='confirmed'&&(b.staffIssue||b.substituteAgent)){
   const automatic=model.replacementMode(b)==='auto';
   html+='<p><strong>Разовая замена агента</strong> · '+(automatic?'Автоматически':'Вручную')+'</p>';
   if(b.substituteAgent){
    html+='<p><strong>'+esc(b.substituteAgent)+'</strong> · '+(b.coverOpenedAt||!b.coverUntil?'Встреча открыта. Доступ только к этому диалогу.':'Приглашение до '+esc(new Date(b.coverUntil).toLocaleTimeString('ru-RU'))+' · ожидаем открытия встречи.')+'</p><p>Анкета, тариф и оплата сохранены. Ожидание бесплатно.</p>';
   }else{
    html+='<p>'+(b.agentAbsenceId?'Подтверждён невыход на смену.':'Агент не подключился вовремя.')+' '+(automatic?'Система подбирает замену к началу встречи.':'Решение принимает администратор.')+'</p>';
    if(candidates.length){
     if(model.adminRole()==='admin'&&!automatic)html+='<label>Свободный агент<select id="booking46-substitute" class="form-control"><option value="">Выберите агента</option>'+candidates.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+(c.known?' · уже работал с клиентом':'')+' · '+(c.native?'язык клиента':'перевод')+(c.stats?' · вовремя '+c.onTime+'% · '+c.reply+' с':'')+'</option>').join('')+'</select></label> <button type="button" class="btn btn-primary" data-b46="substitute">Назначить на эту встречу</button> ';
    }else html+='<p class="text-warning">Нет доступных агентов. Администратор уведомлён. Клиент может ждать бесплатно, перенести встречу или получить полный возврат.</p>';
   }
   if(model.adminRole()==='admin'&&automatic&&!b.coverOpenedAt&&b.staffIssue)html+=' <button type="button" class="btn btn-default" data-b46="manual-cover">Взять подбор на себя</button>';
   if(model.adminRole()==='admin'&&b.staffIssue&&!b.substituteAgent)html+='<button type="button" class="btn btn-default" data-b46="wait">Оставить в ожидании</button> <button type="button" class="btn btn-default" data-b46="refund">Отменить с полным возвратом</button><p>Для другого времени используйте «Предложить перенос».</p>';
  }
  if(b.transferBonusMinutes)html+='<p>Бонус за согласованный вынужденный перенос: '+b.transferBonusMinutes+' минут. Начислен разово.</p>';
  const review=b.noShowReview;
  if(b.state==='review'||review){
   const names={pending:'На проверке — неявка не доказана',confirmed:'Неявка клиента подтверждена',appealed:'Апелляция — случай пока не учитывается',reversed:'Неявка не подтверждена / решение отменено',expired:'Срок истёк — полный возврат'};
   html+='<h4>Результат встречи</h4><p><strong>'+esc(names[review?.status]||'На проверке')+'</strong></p><p>Начало: '+esc(b.date+' '+b.time)+'. Место освобождено. '+(review?.status==='pending'?'Срок первичной проверки — '+esc(b.policySnapshot?.reviewHours??24)+' ч от начала встречи.':review?.status==='appealed'?(review.supportOnly?'Обращение в поддержке.':'Обращение рассматривает администратор.'):review?.automatic?'Решение принято автоматически.':'')+'</p><p>Цена '+esc(b.acceptedPrice)+' × '+model.bookingLength(b)+' мин. Оплачено / зарезервировано: '+esc(b.advancePaid?b.advanceAmount:0)+'; стандартный аванс: '+model.standardNoShowAdvance(b)+' кредитов. Без предоплаты удержание равно нулю.</p>';
   if(review?.supportId)html+='<p>Обращение '+esc(review.supportId)+(review.note?' · '+esc(review.note):'')+'</p>';
   if(review?.appealNote)html+='<p>Апелляция клиента: '+esc(review.appealNote)+'</p>';
   if(['confirmed','reversed','expired'].includes(review?.status))html+='<p>Удержано: '+esc(review.retainedAmount||0)+'; возвращено / разблокировано: '+esc(review.refundAmount||0)+' кредитов. Подтверждение неявки и удержание — отдельные решения: подтверждённая неявка с 0% считается, оправданный случай — нет.</p>';
   if(review?.automatic)html+='<p>Решение принято автоматически. Это не состоявшаяся услуга и не оплаченная консультация.</p>';
   if(review?.supportOnly)html+='<p>Обращение в поддержку. Автоматическая очередь ручного разбора отключена; исход жалобы пока не определён.</p>';
   if(model.adminRole()==='admin'&&!review?.supportOnly&&model.readPolicy().noShowManualReview&&['pending','appealed'].includes(review?.status)){
    html+='<label>Результат проверки<select class="form-control" id="booking46-review-reason"><option value="">Выберите результат</option><option value="client-absent">Клиент не явился — подтверждено</option><option value="technical">Технический сбой — не считать</option><option value="client-present">Клиент был на встрече — не считать</option><option value="insufficient-evidence">Недостаточно доказательств — не считать</option></select></label><label>Причина решения<textarea class="form-control" id="booking46-review-note" rows="2" required></textarea></label><label>Удержать, % стандартного аванса<input class="form-control" id="booking46-review-percent" type="number" min="0" max="'+(b.policySnapshot?.noShowMaximumPercent??model.readPolicy().noShowMaximumPercent)+'" value="'+(review.status==='appealed'?Number(review.percent||0):(b.policySnapshot?.noShowPercent??model.readPolicy().noShowPercent))+'"'+' readonly'+'></label><p>Ставка зафиксирована при записи. При сбое, присутствии клиента или недостатке доказательств вернём всю сумму.</p><p><button type="button" class="btn btn-primary" data-b46="review">Сохранить решение с причиной</button>'+(model.reserveState(b)?' <button type="button" class="btn btn-default" data-b46="client-arrived">Клиент подключился — провести оставшееся время</button>':'')+'</p>';
   }
   if(model.adminRole()==='admin'&&model.readPolicy().noShowManualReview&&review?.status==='confirmed'&&!review.automatic)html+='<label>Причина отмены ошибочного решения<textarea class="form-control" id="booking46-reverse-note" rows="2" required></textarea></label><p><button type="button" class="btn btn-default" data-b46="reverse-no-show">Отменить решение и вернуть разницу</button></p>';
  }
  return html+'<p id="booking46-case-message" role="status"></p></section>';
 }
 root.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-b46]');if(!trigger)return;
  const action=trigger.dataset.b46,id=Number($('#booking-detail')?.dataset.bookingId);
  if(action==='substitute'&&!$('#booking46-substitute')?.value){
   const msg=$('#booking46-case-message')||$('#booking46-message');
   if(msg)msg.textContent='Сначала выберите свободного агента.';
   $('#booking46-substitute')?.focus();return;
  }
  const result=model.booking46Action(id,action,{date:$('#booking46-shift-date')?.value,from:$('#booking46-shift-from')?.value,to:$('#booking46-shift-to')?.value,agent:$('#booking46-substitute')?.value,reason:$('#booking46-review-reason')?.value,note:action==='shift-absent'?$('#booking46-shift-reason')?.value:action==='reverse-no-show'?$('#booking46-reverse-note')?.value:$('#booking46-review-note')?.value,percent:$('#booking46-review-percent')?.value});
  const message=$('#booking46-case-message')||$('#booking46-message');
  if(result.error){if(message)message.textContent=result.error;return;}
  sync(result.state);renderBookings();if(selected)renderDetail(entries.find(b=>b.id===selected));
  const notice=$('#booking46-case-message')||$('#booking46-message');if(notice)notice.textContent=action==='shift-absent'?'Затронутые подтверждённые встречи отмечены.':action==='substitute'?'Приглашение отправлено.':action==='wait'?'Встреча сохранена в ожидании.':'Решение сохранено.';
 });

 function renderDetail(b){
  if(!b)return;
  $('#booking-workspace').hidden=true;$('#booking-back-profile').hidden=true;const d=$('#booking-detail');d.hidden=false;d.dataset.bookingId=b.id;
  const buttons={confirm:'Подтвердить',decline:'Отклонить',cancel:'Отменить запись',withdraw:'Отозвать предложение',reschedule:'Предложить перенос','no-show':'Сообщить о неявке'};
  const approveException=scheduleAdmin&&b.proposal?.needsAdminApproval&&!b.proposal.adminApprovedAt?'<button type="button" class="btn btn-primary" data-action="approve-exception">Подтвердить перенос</button>':'';
  const actions=model.actions(b).map(action=>'<button type="button" class="btn btn-'+(action==='confirm'?'primary':'default')+'" data-action="'+action+'">'+buttons[action]+'</button>').join(' ')+approveException;
  const status=model.visibleStatus(b);
  const price=Number.isFinite(b.acceptedPrice)?'<div><span>Цена этой записи</span><strong>'+esc(b.acceptedPrice)+' кредитов / мин</strong></div>':'';
  const advance=Number.isFinite(b.advanceAmount)&&b.advancePaid?'<div><span>'+(b.prepaymentMode==='full'?'Заблокировано':'Аванс')+'</span><strong>'+esc(b.advanceAmount)+' кредитов</strong></div>':'';
  const proposed=active(b)&&b.proposal?'<div class="proposal-note"><p>Предложено: '+esc(dateText(b.proposal.date))+' · '+esc(b.proposal.time)+'. '+esc(model.proposalDescription(b))+'</p>'+((transferDemo||demoScenario==='schedule-exception')&&b.previewClient?'<a href="../client/index.html?scenario='+esc(demoScenario)+'#booking-'+(demoScenario==='schedule-exception'?'solara':'alisa')+'">Открыть предложение со стороны клиента</a>':'')+'</div>':'';
  const outcome=model.needsOutcomeCheck(b)?'<p class="proposal-note">Время встречи наступило. Проверьте состояние консультации в чате.</p>':'';
  const conflict=model.scheduleConflicts([b],saved,profiles.find(p=>p.id===b.profile),b.profile)[0];
  const scheduleConflict=conflict?'<p class="proposal-note">'+(conflict.scheduleConflictOriginal?'Исходное время вне рабочего графика. ':'')+(conflict.scheduleConflictProposal?'Предложенное время вне рабочего графика. ':'')+'Выберите действие, чтобы решить конфликт.</p>':'';
  const overlapping=[...new Map(model.bookingConflicts(data,b).map(w=>[w.booking.id,w])).values()];
  const doubleBooking=overlapping.length?'<section class="transfer-review has-conflict"><strong>Конфликт записей</strong><p>Две встречи пересекаются в графике агента '+esc(model.partnerName)+'. Записи и цены сохранены.</p><ul>'+overlapping.map(other=>'<li><button type="button" class="text-button" data-entry="'+other.booking.id+'">Открыть связанную запись: '+esc(name(other.booking.profile))+' · '+esc(other.booking.client)+' · '+esc(other.time+'–'+model.time(numeric(other.time)+other.length))+'</button></li>').join('')+'</ul><p>Сначала проверьте, можно ли провести обе встречи в обещанное время. Если это невозможно, предложите клиенту свободное время.</p></section>':'';
  const proposalOverlap=b.proposal&&overlapConflict(b,b.proposal.date,b.proposal.time)?'<p class="proposal-note">На предложенное время у партнёра есть другая запись.</p>':'';
  const clientSuggestion=b.proposal?.awaitAgent&&!(model.adminRole()==='leader'&&!model.canAdminEdit())?'<p class="proposal-note">Клиент выбрал другое время. <button class="btn btn-primary" data-move-answer="yes" data-move-id="'+esc(b.proposal.id)+'">Подтвердить перенос</button> <button class="btn btn-secondary" data-move-answer="no" data-move-id="'+esc(b.proposal.id)+'">Оставить прежнее время</button><span role="status"></span></p>':'';
  const unassigned=active(b)&&!profiles.some(p=>p.id===b.profile)?'<p class="proposal-note">По этой анкете нужно назначить агента и обеспечить встречу в согласованное время. При необходимости изменения времени свяжитесь с клиентом.</p>':'';
  const back=detailOrigin==='schedule'?'К графику':view==='list'?'К записям':'К календарю';
  d.innerHTML='<button type="button" class="text-button" data-back>‹ '+back+'</button><div class="detail-heading"><div><h3>'+esc(b.client)+'</h3><p>'+esc(name(b.profile))+' · '+esc(dateText(b.date))+' · '+esc(b.time)+'</p></div><span class="status '+esc(status)+'">'+esc(statuses[status])+'</span></div><div class="detail-grid"><div><span>Анкета</span><strong>'+esc(name(b.profile))+'</strong></div><div><span>Следующее действие</span><strong>'+esc(b.proposal?model.proposalDeadline(b):b.deadline)+'</strong></div><div><span>Окно в графике</span><strong>'+esc(b.time)+'–'+model.time(numeric(b.time)+model.bookingLength(b))+'</strong></div>'+price+advance+(b.refundStatus?'<div><span>Возврат</span><strong>'+esc(refundText(b))+'</strong></div>':'')+'</div>'+unassigned+scheduleConflict+doubleBooking+proposed+proposalOverlap+clientSuggestion+outcome+booking46Detail(b)+'<div class="form-row">'+actions+'</div><details><summary>История записи</summary><ul>'+b.history.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>';
 }
 function openEntry(id,origin='bookings'){
  selected=id;detailOrigin=origin;show('bookings');renderDetail(entries.find(b=>b.id===id));$('#booking-detail [data-back]').focus();
 }
 function closeDetail(){
  let old=selected;selected=null;$('#booking-detail').hidden=true;$('#booking-workspace').hidden=false;
  if(detailOrigin==='schedule'){
   const page=detailOrigin;detailOrigin='bookings';sync();show(page);
   if(page==='schedule'&&!model.same(draft,agentBaseline)){
    const conflicts=conflictsFor(draft);
    scheduleMessage(conflicts.length?'В черновике графика записи вне рабочего времени: '+conflicts.length+'. При сохранении графика время записей не изменится.':'Есть несохранённые изменения.');
   }
   const trigger=$('#page-'+page+' [data-conflict="'+old+'"]');
   if(trigger)trigger.focus();else focusPage();
   return;
  }
  renderBookings();let trigger=$('[data-entry="'+old+'"]');if(trigger)trigger.focus();else $('#booking-profile').focus();
 }
 function alternatives(b,date){sync();return model.alternatives(data,entries.find(item=>item.id===b.id),date);}
 function refreshAlternatives(b){const date=$('#alternative-date').value,slots=alternatives(b,date);if(date&&data.agent.approval?.pauseActive&&!model.canRequest(data.agent,date))$('#dialog-copy').textContent='Запись на эту неделю закрыта. Для разового переноса нужно подтверждение администратора и согласие клиента. Другие записи не откроются.';$('#alternative-time').innerHTML='<option value="">'+(slots.length?'Выберите время':'Нет свободного времени')+'</option>'+slots.map(t=>'<option value="'+t+'">'+t+'</option>').join('');$('#alternative-time').disabled=!slots.length;$('#dialog-submit').disabled=!slots.length;}
 $('#alternative-date').addEventListener('change',()=>{const b=entries.find(x=>x.id===selected);if(b)refreshAlternatives(b);});
 function openDialog(action){
  const b=entries.find(x=>x.id===selected);dialogAction=action;
  const isConfirm=action==='confirm',isMove=action==='reschedule',isWithdraw=action==='withdraw',isNoShow=action==='no-show',isException=action==='approve-exception',reason=$('#dialog-reason-label');reason.hidden=isConfirm||isWithdraw||isNoShow||isException;$('#dialog-reason').required=['cancel','decline'].includes(action);$('#dialog-reason').value='';
  $('#dialog-reason-caption').textContent=isMove?'Комментарий клиенту (необязательно)':'Причина';
  $('#dialog-error').textContent='';
  $('#dialog-alternative').hidden=!isMove;$('#alternative-date').required=isMove;$('#alternative-time').required=isMove;$('#dialog-submit').disabled=false;
  $('#dialog-title').textContent=isException?'Подтвердить разовый перенос':isConfirm?'Подтвердить заявку':action==='decline'?'Отклонить заявку':isMove?'Предложить другое время':isWithdraw?'Отозвать предложение':isNoShow?'Сообщить о возможной неявке':'Отменить запись';
  const hold=model.holdDescription(b),holdNote=hold?'Прежнее время удерживается. '+hold+'. ':'Прежнее время сохраняется, пока запись подтверждена. ';
  $('#dialog-copy').textContent=isException?((b.proposal?.acceptedAt?'Клиент согласился. Подтвердите перенос на ':'Подтвердите предложенное время: ')+dateText(b.proposal.date)+' · '+b.proposal.time+'. '+(b.proposal?.acceptedAt?'':'Перенос состоится после согласия клиента. ')+'Новые записи на эту неделю останутся закрыты.'):isConfirm?'Время останется за этой записью.':isMove?((b.date+'T'+b.time>model.now().slice(0,16)?'Оба времени будут удерживаться до ответа клиента или окончания срока.':'Новое время будет удерживаться до ответа клиента или окончания срока.')+(b.state==='pending'?' Предложение подтверждает вашу готовность на новое время.':'')):isWithdraw?holdNote:isNoShow?'Система сверит события встречи и условия записи.':action==='cancel'&&b.transferConflict&&conflictStatus(b)?'Отмена из-за конфликта. Неиспользованные кредиты вернутся на баланс клиента. Неясный результат передаётся на сверку.':'Время освободится после сохранения.'+(b.advancePaid?' Неиспользованные кредиты вернутся клиенту после проверки.':'');
  $('#dialog-submit').textContent=isException?'Подтвердить перенос':isConfirm?'Подтвердить':action==='decline'?'Отклонить':isMove?'Предложить время':isWithdraw?'Отозвать':isNoShow?'Сообщить о неявке':'Отменить запись';
  if(isMove){$('#alternative-date').min=today();$('#alternative-date').value=b.date<today()?today():b.date;refreshAlternatives(b);}
  $('#confirm-dialog').showModal();(isMove?$('#alternative-date'):reason.hidden?$('#dialog-cancel'):$('#dialog-reason')).focus();
 }
 $('#dialog-cancel').addEventListener('click',()=>{$('#confirm-dialog').close();$('#booking-detail [data-back]').focus();});
 $('#dialog-form').addEventListener('submit',e=>{
  e.preventDefault();if(!e.currentTarget.reportValidity())return;const b=entries.find(x=>x.id===selected),note=$('#dialog-reason').value.trim();
  const result=dialogAction==='approve-exception'?(scheduleAdmin?model.approveRescheduleException(b.id,b.proposal?.id):{error:'Это действие доступно администратору.'}):model.perform(b.id,dialogAction,{note,date:$('#alternative-date').value,time:$('#alternative-time').value});
  if(result.error){$('#dialog-error').textContent=result.error;if(dialogAction==='reschedule')refreshAlternatives(b);return;}
  sync(result.state);$('#confirm-dialog').close();renderBookings();$('#booking-detail [data-back]').focus();
 });
 root.addEventListener('click',e=>{
  const n=e.target.closest('[data-page]');
  if(n){
   e.preventDefault();
   const page=n.dataset.page;
   if(page==='schedule'&&location.hash==='#schedule'){
    if(selected&&detailOrigin==='schedule')closeDetail();
    return;
   }
   requestScheduleLeave(()=>{
    if(page==='bookings'){$('#booking-profile').value='all';$('#booking-status').value='all';bookingContext=null;}
    nav(page);
   },n);
   return;
  }
  const sort=e.target.closest('[data-profile-sort]');if(sort){profileSortDirection=profileSort===sort.dataset.profileSort?-profileSortDirection:1;profileSort=sort.dataset.profileSort;renderProfiles();return;}
  const city=e.target.closest('[data-profile-cities]');if(city){profileAction=city.dataset.profileCities;$('#cities-input').value='';$('#cities-message').textContent='';renderCities();$('#cities-dialog').showModal();return;}
  const pv=e.target.closest('[data-profile-view]');if(pv){profileAction=pv.dataset.profileView;$('#profile-view-name').textContent=name(profileAction);$('#profile-view-dialog').showModal();return;}
  const assignment=e.target.closest('[data-profile-remove],[data-profile-transfer]');if(assignment){
   sync();assignmentTrigger=assignment;
   const isTransfer=Boolean(assignment.dataset.profileTransfer);
   profileAction=assignment.dataset.profileTransfer||assignment.dataset.profileRemove;
   const blocked=entries.filter(entry=>entry.profile===profileAction&&active(entry));
   const live=model.hasLiveSession(data,profileAction);
   $('#remove-profile-title').textContent=(isTransfer?'Передать анкету: ':'Снять назначение: ')+name(profileAction)+'?';
   $('#remove-profile-copy').textContent=live?'По этой анкете идёт консультация. Изменить назначение можно после её завершения.':isTransfer?'Выберите агента, чтобы проверить время открытых записей.':'Снять назначение анкеты '+name(profileAction)+' с этого партнёра?'+(blocked.length?' У анкеты есть активные заявки или записи. Сначала назначьте другого агента.':'');
   $('#remove-profile-message').textContent='';$('#remove-profile-open-bookings').hidden=!blocked.length||isTransfer;
   $('#remove-profile-confirm').hidden=isTransfer||Boolean(blocked.length)||live;
   const canTransfer=(isTransfer||blocked.length)&&!live;
   $('#transfer-profile-options').hidden=!canTransfer;$('#transfer-profile-confirm').hidden=!canTransfer;
   $('#emergency-profile-open').hidden=!live||isTransfer;
   $('#transfer-agent').value='';updateTransfer();
   $('#remove-profile-dialog').showModal();(canTransfer?$('#transfer-agent'):$('#remove-profile-cancel')).focus();return;
  }
  const former=e.target.closest('[data-former-bookings]');if(former){bookingContext=null;$('#booking-profile').value=former.dataset.formerBookings;$('#booking-status').value='all';selected=null;nav('bookings');return;}
  const goto=e.target.closest('[data-goto]');if(goto){requestScheduleLeave(()=>nav(goto.dataset.goto),goto);return;}
  if(e.target.closest('#booking-back-profile')){const context=bookingContext;bookingContext=null;nav('profiles');if(context)$('[data-profile-bookings="'+context.profile+'"]')?.focus();return;}
  const pb=e.target.closest('[data-profile-bookings]');if(pb){requestScheduleLeave(()=>{bookingContext={profile:pb.dataset.profileBookings,from:'profiles'};$('#booking-profile').value=pb.dataset.profileBookings;$('#booking-status').value='all';selected=null;$('#booking-detail').hidden=true;$('#booking-workspace').hidden=false;nav('bookings');},pb);return;}
  const q=e.target.closest('[data-quick]');if(q){$('#booking-status').value=q.dataset.quick;view='list';selected=null;$('#booking-detail').hidden=true;$('#booking-workspace').hidden=false;renderBookings();return;}
  const v=e.target.closest('[data-view]');if(v){view=v.dataset.view;renderBookings();return;}
  const ent=e.target.closest('[data-entry],[data-transfer-entry]');if(ent){openEntry(Number(ent.dataset.entry||ent.dataset.transferEntry));return;}
  const c=e.target.closest('[data-conflict]');if(c){openEntry(Number(c.dataset.conflict),'schedule');return;}
  const move=e.target.closest('[data-move-answer]');
  if(move){
   const result=model.answerReschedule(selected,move.dataset.moveAnswer==='yes',move.dataset.moveId,null,true);
   if(result.error){move.parentElement.querySelector('[role="status"]').textContent=result.error;return;}
   sync(result.state);renderBookings();return;
  }
  if(e.target.closest('[data-back]')){closeDetail();return;}
  const action=e.target.closest('[data-action]');if(action){openDialog(action.dataset.action);return;}
 });
 $('#booking-date').addEventListener('change',e=>{if(e.target.value){date=e.target.value;renderBookings();}});
 function saveBookingFilter(){const value=$('#booking-profile').value;history.replaceState(history.state,'','#bookings'+(value==='all'?'':':'+value));}
 $('#booking-profile').addEventListener('change',()=>{saveBookingFilter();renderBookings();});$('#booking-status').addEventListener('change',renderBookings);
 $('#booking-reset').addEventListener('click',()=>{$('#booking-profile').value='all';$('#booking-status').value='all';saveBookingFilter();renderBookings();});
 function route(){
  const [page,id]=location.hash.slice(1).split(':');
  if(page==='bookings'){
   $('#booking-profile').value=[...$('#booking-profile').options].some(option=>option.value===id)?id:'all';
   selected=null;$('#booking-workspace').hidden=false;$('#booking-detail').hidden=true;
  }
  show(page||'bookings');
 }
 window.addEventListener('popstate',event=>{
  const position=event.state?.[historyKey];
  if(restoringHistory&&position===historyPosition){
   const {delta,target,trigger}=restoringHistory;restoringHistory=null;
   requestScheduleLeave(()=>{approvedHistory=target;history.go(delta);},trigger);
   return;
  }
  if(Number.isInteger(position)&&position!==historyPosition){
   if(leaveDialog&&position!==approvedHistory&&hasVisibleScheduleDraft()){
    // A traversal has already changed the URL. Restore its exact history entry
    // before prompting, then replay the traversal only if the user proceeds.
    const delta=position-historyPosition;
    restoringHistory={delta,target:position,trigger:document.activeElement};
    history.go(-delta);
    return;
   }
   historyPosition=position;approvedHistory=null;
  }
  route();focusPage();
 });
 root.addEventListener('click',e=>{
  const step=e.target.closest('[data-booking-step]');
  if(step){date=add(date,Number(step.dataset.bookingStep)*(view==='week'?7:1));renderBookings();}
  if(e.target.closest('[data-booking-today]')){date=today();renderBookings();}
 });
 const calendarState=s=>({mode:s.mode==='inherit'?'inherited':s.mode,days:s.days.map(d=>({enabled:d.enabled,start:d.from,end:d.to})),exceptions:s.exceptions.map(x=>({...x,start:x.from,end:x.to})),breakEnabled:s.breakEnabled,breakStart:s.breakFrom,breakEnd:s.breakTo});
 agentCalendar=window.initExpertScheduleCalendar($('#agent-calendar'),{
  getState:()=>calendarState(draft),getBookings:()=>model.calendarBookings(entries.filter(model.active)),sourceLabel:()=> 'График агента',breakLabel:'Перерыв',showUnapproved:true,isSelectedPeriod:day=>model.weekOf(day)===selectedWeek,
  getRule:day=>{const week=model.weekOf(day),rule=model.effective(week===selectedWeek?draft:saved,day),record=model.getWeek(saved,week),unapproved=week!==selectedWeek&&!record.approved;return {enabled:rule.enabled,start:rule.from,end:rule.to,unapproved,statusLabel:unapproved?'—':'Выходной',accessibleLabel:unapproved?'График не утверждён':undefined};},
  getException:day=>{const week=model.weekOf(day),s=week===selectedWeek?draft:model.getWeek(saved,week).approved;return s?.exceptions.find(x=>x.date===day);},
  selectDate:day=>{const week=model.weekOf(day);if(week===selectedWeek){$('#exception-date').value=day;return;}requestScheduleLeave(()=>{selectedWeek=week;rememberWeek();sync();loadWeek();$('#exception-date').value=day;},$('#schedule-week'));},
  editDate:()=>{$('#exception-date').scrollIntoView({block:'center'});$('#exception-date').focus();}
 });
 weekRevision=model.getWeek(saved,selectedWeek).revision;
 route();
 const bookingFromTransfer=Number(new URLSearchParams(location.search).get('booking'));
 if(['no-show','no-show-unclear','no-show-fallback'].includes(demoScenario)&&location.hash==='#bookings'&&!bookingFromTransfer&&entries.some(b=>b.id===4601))openEntry(4601);
 if(demoScenario==='repeat-no-show'&&location.hash==='#bookings'&&!bookingFromTransfer&&entries.some(b=>b.id===4610))openEntry(4610);
 if(demoScenario==='agent-delay'&&location.hash==='#bookings'&&!bookingFromTransfer&&entries.some(b=>b.id===4651))openEntry(4651);
 if(location.hash==='#bookings'&&bookingFromTransfer&&entries.some(b=>b.id===bookingFromTransfer))openEntry(bookingFromTransfer);
 window.addEventListener('beforeunload',event=>{
  const unsavedAgent=!model.same(draft,agentBaseline);
  if(unsavedAgent){event.preventDefault();event.returnValue='';}
 });
 model.watch(state=>{
  const cleanAgent=model.same(draft,agentBaseline);
  const agentChanged=!model.same(saved,state.agent);
  sync(state);renderAddOptions();
  agentCalendar?.refresh();
   if(cleanAgent){agentBaseline=weekDraft(saved,selectedWeek);draft=clone(agentBaseline);weekRevision=model.getWeek(saved,selectedWeek).revision;}
   if(!$('#page-schedule').hidden){
    if(cleanAgent&&agentChanged)renderSchedule();else renderSavedScheduleConflicts();
   }
  if(!$('#page-bookings').hidden&&!$('#confirm-dialog').open){renderBookings();if(selected&&entries.some(b=>b.id===selected))renderDetail(entries.find(b=>b.id===selected));}
  if(!$('#page-profiles').hidden)renderProfiles();
 });
})();
