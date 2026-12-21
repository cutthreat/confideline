(() => {
 'use strict';

 const scenario = new URLSearchParams(location.search).get('scenario') || 'default';
 const transferScenario = ['transfer-free','transfer-conflict','transfer-multiple'].includes(scenario);
 const bookingProtectionScenario=['late-move','unpaid-block','agent-delay','arrival'].includes(scenario);
 const noShowScenario=['no-show','no-show-unclear','no-show-fallback','repeat-no-show'].includes(scenario);
 const coverExample=scenario==='agent-delay'?new URLSearchParams(location.search).get('cover'):'';
 const key = coverExample?'booking46-cover-'+coverExample:scenario==='agent-absent'?'confideline-booking46-r6-agent-absent':(bookingProtectionScenario||scenario==='repeat-no-show')?'confideline-booking46-r5-'+scenario+(scenario==='arrival'?'-sample-'+Math.floor((Date.now()+10800000)/86400000):''):(noShowScenario?'confideline-booking46-r4-'+scenario:'confideline-shared-agent-schedule-20261112-v3' + (transferScenario ? '-' + scenario + '-v1' : ['active-session','client-conflict','two-bookings','schedule-exception','no-show','repeat-no-show'].includes(scenario) ? '-' + scenario + '-20261113b' : ''));
 const partnerSample = scenario.startsWith('partner195');
 const noProfiles = scenario.startsWith('partner-moderator');
 const otherView = new URLSearchParams(location.search).get('demoAgent') === 'kristy';
 const primaryExpertId = partnerSample ? 'auroravale' : 'anna';
 const expertId = otherView ? 'solara' : primaryExpertId;
 const partnerName = otherView ? 'Kristy' : 'saffettr';
 const settingsScenario = new URLSearchParams(location.search).get('scenario') || '';
 const settingsSuffix = /^[a-z0-9-]{1,40}$/.test(settingsScenario) ? '-' + settingsScenario : '';
 function bookingAdvance(duration,policy={}) {
  const cfg=policy||{};
  const minutes=Number(cfg.advanceMinutes??3);
  const portion=cfg.advanceUnit==='minutes'?minutes:Math.max(minutes,duration*Number(cfg.advancePercent??20)/100);
  return Math.min(duration,portion);
 }
 function readPolicy() {
  let raw={};try {const shared=(noShowScenario||bookingProtectionScenario||scenario==='agent-absent')?JSON.parse(localStorage.getItem('confideline-integrated-settings-v2-chat'))||{}:{};raw={...shared,...(JSON.parse(localStorage.getItem('confideline-integrated-settings-v2-chat'+settingsSuffix))||{})};} catch (_) {}
  const number=(key,fallback,min=1,max=Number.MAX_SAFE_INTEGER)=>{
   if(raw[key]==null||String(raw[key]).trim()==='')return fallback;
   const value=Number(raw[key]);return Number.isFinite(value)&&value>=min&&value<=max?value:fallback;
  };
  const params=new URLSearchParams(location.search);
  const approval=params.get('confirmation')||raw.confirmationMode;
  const funding=params.get('prepayment')||raw.paymentMode||'advance';
  return {extensions:raw.offerExtension===false?[]:[5,10,15,30].filter(n=>raw['extension'+n]!==false),replacementMode:raw.replacementMode==='manual'?'manual':'auto',clientMoveLimit:number('clientMoveLimit',2,0),unpaidLimit:number('unpaidLimit',3,1),unpaidBlockHours:number('unpaidBlockHours',24,1),delayEscalationMinutes:number('delayEscalationMinutes',5,0),minimumPaidBookingStartMinutes:number('minimumPaidBookingStartMinutes',5,1,60),agentWaitMinutes:number('agentWaitMinutes',2,0.1,30),agentWaitSeconds:number('agentWaitMinutes',2,0.1,30)*60,firstReplySeconds:number('firstReplySeconds',120,0),advancePercent:number('advancePercent',20,1,100),advanceUnit:raw.advanceUnit==='minutes'?'minutes':'percent',minimumLeadMinutes:number('minimumLeadMinutes',30,0),paidCapacity:number('paidCapacity',1,0,5),reserveMinutes:number('reserveMinutes',10,0),slotMinutes:number('slotMinutes',30),stepMinutes:number('stepMinutes',15),horizonDays:number('horizonDays',14),
   responseHours:0.5,beforeHours:0,waitingDays:number('waitingDays',7),
   advanceMinutes:number('advanceMinutes',3,1,60),paymentDeadlineMinutes:number('paymentDeadlineMinutes',30),
   fullRefundHours:number('fullRefundHours',12,0),lateCancelPercent:number('lateCancelPercent',50,0,100),
   latePaymentGraceMinutes:number('latePaymentGraceMinutes',30,0),noShowMinutes:number('noShowMinutes',10,0),
   noShowAuto:number('noShowAuto',1,0,1),noShowManualReview:scenario==='no-show-fallback'?0:number('noShowManualReview',1,0,1),noShowPercent:number('noShowPercent',50,0,100),noShowMaximumPercent:number('noShowMaximumPercent',100,0,100),noShowMaxPercent:number('noShowMaximumPercent',100,0,100),noShowReminderMinutes:number('noShowReminderMinutes',5,0),noShowProtection:number('noShowProtection',1,0,1),noShowThreshold:number('noShowThreshold',2,1),noShowWindowDays:number('noShowWindowDays',30,1),reviewHours:number('reviewHours',24),rescheduleHours:number('rescheduleHours',24),
   agentReminderMinutes:15,adminEscalationMinutes:25,bufferMinutes:5,confirmationMode:['agent','manual'].includes(approval)?'manual':'auto',prepaymentMode:['no','none','start'].includes(funding)?'no':funding==='full'?'full':'advance',responseAlertHours:number('responseAlertHours',24),
   conflictEscalationMinutes:number('conflictEscalationMinutes',60),
   paymentReviewMinutes:number('paymentReviewMinutes',60),reminderFirstHours:number('reminderFirstHours',24),clientThird:number('clientThird',10,0),agentFirst:number('agentFirst',30,0),agentSecond:number('agentSecond',10,0),
   reminderSecondMinutes:number('reminderSecondMinutes',60),agentNoticeMinutes:number('agentNoticeMinutes',5),
   lateCancelMode:['percent','full','manual'].includes(raw.lateCancelMode)?raw.lateCancelMode:'percent',
   rescheduleMode:['consent','manual','disabled'].includes(raw.rescheduleMode)?raw.rescheduleMode:'consent',
   paymentMode:raw.paymentMode==='start'?'after-start':raw.paymentMode==='confirm'?'after-confirmation':null};
 }
 let slotLength = readPolicy().slotMinutes;
 const weekdays = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
 const labels = {pending:'Нужен ответ', processing:'Ожидает оплаты', confirmed:'Подтверждена', declined:'Отклонена', cancelled:'Отменена', expired:'Истекла', review:'Возможная неявка', completed:'Завершена'};
 const clock = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Minsk', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'});
 const displayDateTime = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Minsk', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit', second:'2-digit'});
 const displayDeadline = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Minsk', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});
 const now = (at = Date.now()) => clock.format(new Date(at)).replace(' ', 'T');
 const today = () => now().slice(0, 10);
 const parse = date => new Date(date + 'T12:00:00');
 const addDays = (date, days) => {
  const d = parse(date);
  d.setDate(d.getDate() + days);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
 };
 const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
 const time = value => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
 const atTime = (date, value) => Date.parse(date + 'T' + value + ':00+03:00');
 const clone = value => JSON.parse(JSON.stringify(value));
 const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
 const active = booking => ['pending', 'processing', 'confirmed'].includes(booking.state);
 const visibleStatus = booking => booking.startOutcome?.status==='closed'?'not-started':active(booking) && booking.proposal ? (booking.proposal.acceptedAt ? (booking.proposal.needsAdminApproval && !booking.proposal.adminApprovedAt ? 'admin-confirmation' : 'accepted-conflict') : 'proposal') : booking.state;
 const holdDescription = booking => ['pending','processing'].includes(booking.state) ? booking.deadline : '';
 const proposalDeadline = booking => booking.proposal?.holdsSlot
  ? (booking.proposal.acceptedAt ? (booking.proposal.needsAdminApproval && !booking.proposal.adminApprovedAt ? 'Подтверждение администратора до ' : 'Разрешить конфликт до ') : booking.proposal.awaitAgent?'Ответ агента до ':'Ответ клиента до ') + displayDeadline.format(booking.proposal.expiresAt)
  : '';
 const proposalDescription = booking => booking.proposal?.holdsSlot
  ? (booking.proposal.acceptedAt
     ? (booking.proposal.needsAdminApproval && !booking.proposal.adminApprovedAt ? 'Клиент согласовал перенос; ожидается подтверждение администратора до ' : 'Клиент согласовал перенос. Новое время применится, если конфликт устранить до ')
     : booking.proposal.awaitAgent?'Ожидается ответ агента до ':(atTime(booking.date,booking.time) > Date.now() ? 'Оба времени удерживаются до ответа клиента или до ' : 'Новое время удерживается до ответа клиента или до ')) + displayDeadline.format(booking.proposal.expiresAt) + '.'
  : 'Ожидается ответ клиента.';
 const needsOutcomeCheck = booking => booking.state === 'confirmed' && atTime(booking.date,booking.time) <= Date.now();
 labels['not-started']='Не начата';
 labels.proposal = 'Ожидает ответа клиента';
 labels['accepted-conflict'] = 'Перенос согласован · есть конфликт';
 labels['admin-confirmation'] = 'Ожидает подтверждения администратора';
 const overlaps = (a,b,c,d) => a < d && c < b;
 const nextWork = date => {
  while ([0,6].includes(parse(date).getDay())) date = addDays(date,1);
  return date;
 };
 const defaultInterests = () => partnerSample ? [
  {client:'Мария Л.',profile:'auroravale',profileName:'Aurora Veil',at:'10:15'},
  {client:'Алексей В.',profile:'aurora',profileName:'Aurora Wilson',at:'11:10'}
 ] : noProfiles ? [] : [
  {client:'Мария Л.',profile:'anna',profileName:'Анна Веста',at:'10:15'},
  {client:'Алексей В.',profile:'talia',profileName:'Talia',at:'11:10'}
 ];

 // Each approved week is a separate snapshot; an unfinished proposal never
 // changes the schedule used by the booking preview.
 const weekOf = date => addDays(date,-((parse(date).getDay()+6)%7));
 const plainSchedule = agent => Object.fromEntries(['days','exceptions','breakEnabled','breakFrom','breakTo'].map(k=>[k,clone(agent[k])]));
 function ensureApproval(agent) {
  if(agent.approval)return false;
  const weeks={}, first=weekOf(today());
  // These are illustrative approved weeks for the existing demo data.
  for(let i=0;i<5;i++)weeks[addDays(first,i*7)]={approved:plainSchedule(agent),approvedEpoch:0,pending:null,draft:null,revision:1};
  agent.approval={weeks,pauseEpoch:0,pauseActive:false,notice:''};return true;
 }
 function approvedFor(agent,date) {
  if(!agent.approval)return agent;
  return agent.approval.weeks[weekOf(date)]?.approved || null;
 }
 function canRequest(agent,date,start=null,length=slotLength) {
  if(start!=null&&confirmedAbsence(agent,date,start,length))return false;
  if(start==null){const rule=effective(agent,date);if(rule.enabled&&confirmedAbsence(agent,date,minutes(rule.from),minutes(rule.to)-minutes(rule.from),true))return false;}
  if(agent.absentDates?.includes(date))return false;
  if(!agent.approval)return true;
  const a=agent.approval,w=a.weeks[weekOf(date)];
  return Boolean(w?.approved&&(!a.pauseActive||w.approvedEpoch>=a.pauseEpoch));
 }
 function effective(schedule, date, fallback) {
  if(schedule.approval){
   const approved=approvedFor(schedule,date);
   return approved ? effective(approved,date,fallback) : {enabled:false,from:'00:00',to:'00:00'};
  }
  const exception = schedule.exceptions.find(item => item.date === date);
  if (exception) return {...exception, enabled:exception.kind === 'hours'};
  if (fallback) return effective(fallback, date);
  return schedule.days[(parse(date).getDay() + 6) % 7];
 }
 function inHours(rule, start, length = slotLength) {
  return rule.enabled && start >= minutes(rule.from) && start + length <= minutes(rule.to);
 }
 function inBreak(schedule, start, length = slotLength) {
  return schedule.breakEnabled && overlaps(start, start + length, minutes(schedule.breakFrom), minutes(schedule.breakTo));
 }
 function availability(agent, profile, date, start, length=slotLength) {
  if(confirmedAbsence(agent,date,start,length))return 'Подтверждён невыход агента: запись на эту смену закрыта по всем его анкетам';
  if (!inHours(effective(agent,date),start,length)) return 'Вне графика агента';
  if (inBreak(approvedFor(agent,date)||agent,start,length)) return 'Перерыв агента';
  // One schedule belongs to the agent; profiles do not have separate hours.
  return '';
 }
 function deadline(agent, requestedAt, meetingAt, workMinutes=30) {
  const policy=readPolicy(),limit = meetingAt - policy.beforeHours * 60 * 60 * 1000;
  let remaining = workMinutes;
  for (let at = Math.ceil(requestedAt / 60000) * 60000; at < limit; at += 60000) {
   const stamp = now(at);
   const date = stamp.slice(0,10);
   const minute = minutes(stamp.slice(11,16));
   if (!confirmedAbsence(agent,date,minute,1) && inHours(effective(agent,date),minute,1) && !inBreak(approvedFor(agent,date)||agent,minute,1) && --remaining === 0) return at + 60000;
  }
  return null;
 }
 function seed() {
  const agent = {
   days:weekdays.map((name,i) => ({name, enabled:i < 5, from:'09:00', to:'18:00'})),
   exceptions:[], breakEnabled:false, breakFrom:'13:00', breakTo:'14:00'
  };
  const initialProfiles = partnerSample ? [
   {id:'auroravale',name:'Aurora Veil',username:'AuroraVale',assignment:25,userId:30,city:'Ванкувер - Канада',created:'28 окт. 2026 г.',photo:'https://hugs-project.s3.amazonaws.com/content/photos/1/thumb_0drzKfN_MhDYZEDcY40Wbc3CniK2b5zN.webp',mode:'inherit'},
   {id:'aurora',name:'Aurora Wilson',username:'Aurora',assignment:26,userId:28,city:'Торонто - Канада',created:'28 окт. 2026 г.',photo:'https://hugs-project.s3.amazonaws.com/content/photos/1/thumb_nvDaYgCR7wRspQ9SWvM2s36_IfG_yGW8.webp',mode:'inherit'},
   {id:'zorya',name:'Zorya Dawnlight',username:'ZoryaDawnlight',assignment:27,userId:53,city:'Нью-Йорк - Соединенные Штаты',created:'28 окт. 2026 г.',photo:'https://hugs-project.s3.amazonaws.com/content/photos/1/thumb_Mz7cAq_7xjRdVF5V509Yg8FbC_TqoFCf.webp',mode:'inherit'},
   {id:'asha',name:'Asha Iyengar',username:'Asha',assignment:28,userId:41,city:'Бангалор - Индия',created:'9 нояб. 2026 г.',photo:'https://hugs-project.s3.amazonaws.com/content/photos/1/thumb_f6kp27GXt_Jaq5FM-QwvvJSXGs51xU9E.webp',mode:'inherit'}
  ] : noProfiles ? [] : [
   {id:primaryExpertId, name:'Анна Веста', mode:'inherit'},
   {id:'talia', name:'Talia', mode:'inherit'},
   {id:'stella', name:'Stella', mode:'inherit'},
   {id:'alisa', name:'Алиса Берг', mode:'inherit', price:10},
   {id:'vera', name:'Вера Ланская', mode:'inherit', price:30}
  ];
  const profiles = initialProfiles.map(profile => ({...profile}));
  const firstDate = nextWork(addDays(today(), 5));
  const nextDate = nextWork(addDays(firstDate, 1));
  const received = Date.now();
  const due = deadline(agent, received, atTime(firstDate,'10:00'));
  const holdUntil = received + 25 * 60 * 1000;
  const entries = [
   {id:1,client:'Мария Л.',profile:primaryExpertId,date:firstDate,time:'10:00',state:'pending',deadlineAt:due,deadline:'Ответить до '+displayDeadline.format(due),history:['Заявка получена. Окно удержано.']},
   {id:2,client:'Алексей В.',profile:'talia',date:firstDate,time:'11:00',state:'confirmed',deadline:'Встреча подтверждена',history:['Заявка подтверждена.']},
   {id:3,client:'Ирина С.',profile:'stella',date:firstDate,time:'15:00',state:'processing',holdUntil,deadline:'Оформление до '+displayDateTime.format(holdUntil),history:['Агент подтвердил заявку.']},
   {id:4,client:'Павел К.',profile:primaryExpertId,date:nextDate,time:'14:00',state:'confirmed',deadline:'Встреча подтверждена',history:['Заявка подтверждена.']},
   {id:5,client:'Олег К.',profile:primaryExpertId,date:addDays(today(),-1),time:'10:00',state:'review',deadline:'Ожидает проверки',history:['Возможная неявка передана на проверку.']},
   {id:6,client:'Нина Т.',profile:primaryExpertId,date:addDays(today(),-2),time:'14:00',state:'expired',deadline:'Срок оформления истёк',history:['Срок оформления истёк. Окно освобождено.']},
   {id:7,client:'Павел Р.',profile:primaryExpertId,date:addDays(today(),-3),time:'11:00',state:'completed',deadline:'Консультация завершена',history:['Консультация завершена.']},
   {id:8,client:'Кирилл Т.',profile:primaryExpertId,date:addDays(today(),-1),time:'12:00',state:'confirmed',deadline:'Ожидание превысило 10 минут',noShowEligible:true,history:['Встреча подтверждена. Агент ожидает клиента.']}
  ];
  if (partnerSample) entries.forEach(b=>{if(b.profile==='talia')b.profile='aurora';if(b.profile==='stella')b.profile='zorya';});
  entries.forEach(booking=>{const profile=profiles.find(item=>item.id===booking.profile);if(profile?.assignment)booking.assignment=profile.assignment;});
  if (noProfiles) entries.length=0;
  const paymentMode = scenario === 'after-start' ? 'after-start' : 'after-confirmation';
  if (paymentMode === 'after-start') {
   const existing = entries.find(item => item.id === 3);
   existing.state = 'confirmed';
   existing.deadline = 'Встреча подтверждена';
   delete existing.holdUntil;
  }
  entries.forEach(booking=>{
   booking.paymentMode=paymentMode;
   booking.acceptedPrice=profiles.find(profile=>profile.id===booking.profile)?.price??10;
   if(booking.state==='confirmed')booking.advancePaid=paymentMode==='after-confirmation';
   booking.prepaymentMode=paymentMode==='after-start'?'no':'advance';
   booking.advanceAmount=booking.prepaymentMode==='no'?0:Math.round(bookingAdvance(booking.durationMinutes??30,booking.policySnapshot||readPolicy())*booking.acceptedPrice*100)/100;
   if(['confirmed','processing'].includes(booking.state))booking.agentAcceptedAt=received;
  });
  const interests = defaultInterests().map(item=>({...item,date:today()}));
  const otherProfile={id:'solara',name:'Solara Ortiz',username:'SolaraOrtiz',userId:103,assignment:16};
  const otherAgent={agent:clone(agent),profiles:[otherProfile],entries:[{id:101,client:'Анна Д.',profile:'solara',assignment:16,date:firstDate,time:scenario==='default'?'14:00':'11:00',state:'confirmed',advancePaid:true,paymentMode:'after-confirmation',acceptedPrice:10,deadline:'Встреча подтверждена',history:['Заявка подтверждена.']}],interests:[],firstDate,paymentMode:'after-confirmation'};
  if (scenario === 'schedule-exception') { otherAgent.entries[0].client='Анна С.'; otherAgent.entries[0].previewClient=true; }
  if (transferScenario) {
   entries.push({id:9,client:'Мария Л.',profile:'alisa',date:firstDate,time:'09:30',state:'confirmed',acceptedPrice:12,advancePaid:true,advanceAmount:72,paymentMode:'after-confirmation',deadline:'Встреча подтверждена',history:['Заявка подтверждена.'],previewClient:true});
   otherAgent.entries[0].time=scenario==='transfer-free'?'11:00':'09:30';
   if(scenario==='transfer-multiple'){
    const first=entries[entries.length-1];
    first.policySnapshot={...readPolicy(),slotMinutes:60};
    otherAgent.entries[0].time='10:00';
    entries.push({...clone(first),id:10,time:'11:00',client:'Ирина С.',policySnapshot:readPolicy(),previewClient:false});
    otherAgent.entries.push({...clone(otherAgent.entries[0]),id:102,time:'11:00',client:'Ольга К.'});
   }
  }
  let liveSession = null;
  if (scenario === 'active-session') {
   liveSession = {profile:'alisa', status:'active', active:true, provider:'partner195'};
   entries.push({id:10,client:'Мария Л.',profile:'alisa',date:nextDate,time:'12:00',state:'confirmed',deadline:'Встреча подтверждена',history:['Встреча подтверждена.'],paymentMode:'after-confirmation',acceptedPrice:12,advancePaid:true});
  }
  if (scenario === 'client-conflict') entries.push({id:9,client:'Анна С.',profile:'alisa',date:today(),time:now().slice(11,16),state:'confirmed',deadline:'Встреча подтверждена',history:['Встреча подтверждена.'],paymentMode:'after-confirmation',acceptedPrice:10,advancePaid:true,advanceAmount:60,previewClient:true,delayed:true});
  if (scenario === 'two-bookings') {
   entries.push({id:110,client:'Анна С.',profile:'alisa',date:firstDate,time:'12:00',state:'confirmed',deadline:'Встреча подтверждена',history:['Встреча подтверждена.'],paymentMode:'after-confirmation',acceptedPrice:12,advancePaid:true,advanceAmount:72,previewClient:true,policySnapshot:readPolicy()});
   entries.push({id:111,client:'Анна С.',profile:'alisa',date:nextDate,time:'16:00',state:'confirmed',deadline:'Встреча подтверждена',history:['Встреча подтверждена.'],paymentMode:'after-confirmation',acceptedPrice:18,advancePaid:true,advanceAmount:108,previewClient:true,policySnapshot:readPolicy()});
  }

  if(noShowScenario){
   entries.length=0;otherAgent.entries.length=0;
   const stamp=now(Date.now()-15*60000),policySnapshot={...readPolicy(),slotMinutes:30};
   if(scenario==='no-show-fallback')policySnapshot.noShowManualReview=0;
   if(scenario.startsWith('no-show'))entries.push({id:4601,client:'Анна С.',clientId:'preview-client',profile:'alisa',date:stamp.slice(0,10),time:stamp.slice(11,16),durationMinutes:30,state:'confirmed',previewClient:true,confirmationMode:'auto',prepaymentMode:'full',paymentMode:'after-confirmation',acceptedPrice:10,advanceAmount:300,advancePaid:true,paidAt:Date.now()-3600000,agentAcceptedAt:Date.now()-7200000,agentAvailable:true,agentReadyEntireWindow:scenario==='no-show',serviceAvailable:true,clientConnectionChecked:true,contradictoryEvidence:scenario!=='no-show',clientPresent:false,serviceProvided:false,policySnapshot,deadline:'Встреча началась 15 минут назад',history:['Сумма 300 кредитов зарезервирована. Агент доступен, клиент не подключился, услуга не начата.']});
   else [5,15].forEach((days,index)=>{const when=now(Date.now()-days*86400000);const decision={status:'confirmed',reason:'client-absent',note:'Администратор сверил доступность агента и отсутствие клиента и услуги.',decidedAt:atTime(when.slice(0,10),'12:00')+2*3600000,retainedAmount:index?0:30,refundAmount:index?0:270,percent:index?0:50,supportId:'NS-'+(4610+index)};entries.push({id:4610+index,client:'Анна С.',clientId:'preview-client',profile:index?'talia':'alisa',date:when.slice(0,10),time:'12:00',durationMinutes:30,state:'cancelled',previewClient:true,prepaymentMode:index?'no':'full',advancePaid:!index,advanceAmount:index?0:300,noShowRefundedAmount:index?0:270,retainedAmount:index?0:30,refundAmount:index?0:270,refundStatus:index?'none':'complete',acceptedPrice:10,policySnapshot,noShowReview:decision,noShowDecision:decision,history:[index?'Неявка клиента подтверждена. Удержание 0: предоплаты не было.':'Неявка подтверждена. Из резерва 300 удержано 30 (50% стандартного аванса 60), возвращено 270.']});});
  }

  if(bookingProtectionScenario){
   entries.length=0;otherAgent.entries.length=0;
   const stamp=now(Date.now()-6*60000),policySnapshot={...readPolicy(),slotMinutes:30};
   const record={id:4651,client:'Анна С.',clientId:'preview-client',profile:'alisa',date:today(),time:scenario==='agent-delay'?stamp.slice(11,16):'15:00',durationMinutes:30,state:'confirmed',previewClient:true,confirmationMode:'auto',prepaymentMode:scenario==='arrival'?'no':'full',paymentMode:'after-confirmation',acceptedPrice:10,advanceAmount:scenario==='arrival'?0:300,advancePaid:scenario!=='arrival',paidAt:Date.now()-7200000,agentAcceptedAt:Date.now()-7200000,clientReadyAt:null,policySnapshot,deadline:'Встреча подтверждена',history:['Встреча 30 минут по 10 кредитов в минуту.']};
   if(scenario==='arrival')record.date=addDays(today(),1);
   if(scenario==='late-move'){record.date=nextWork(addDays(today(),3));record.time='14:00';record.clientMoveCount=2;record.lateCancelLiability=30;record.history.push('Два переноса клиента успешно выполнены. Поздний перенос сохранил обязательство 30 кредитов при будущей отмене; за перенос ничего не списано.');}
   if(scenario==='agent-delay'){
    if(coverExample)record.policySnapshot.replacementMode=coverExample==='manual'?'manual':'auto';
    const base={online:true,allowed:true,qualified:true,connected:true,free:true,native:true,load:0,capacity:1,samples:25};
    record.coverTeam=coverExample==='empty'?[]:[
     {...base,id:'Kristy',known:true,onTime:96,reply:24,idle:20,openSeconds:coverExample==='retry'?60:4},
     {...base,id:'Sofia',onTime:92,reply:29,idle:12},
     {...base,id:'Elena',onTime:100,reply:13,idle:18,busy:true}];
    record.date=stamp.slice(0,10);record.agentAvailable=false;record.clientReadyAt=atTime(record.date,record.time)-60000;record.delayed=true;record.staffIssue=true;record.serviceFault=true;record.agentAbsentReason='Агент не подключился';otherAgent.agent.exceptions.push({date:record.date,kind:'hours',from:'00:00',to:'24:00'});}
   if(scenario==='unpaid-block'){
    for(let index=0;index<3;index++){const at=Date.now()-(3-index)*3600000;entries.push({...clone(record),id:4660+index,profile:index===1?'talia':'alisa',state:'expired',advancePaid:false,paidAt:null,holdUntil:at,unpaidExpiration:{at,responsible:'client'},history:['Подтверждённый клиенту срок оплаты истёк без платежа; сбоя не было.']});}
   }else entries.push(record);
  }

  if(scenario==='agent-absent'){
   entries.length=0;otherAgent.entries.length=0;
   const date=nextWork(addDays(today(),1)),policySnapshot={...readPolicy(),slotMinutes:30},shift={id:'absence-46-confirmed',date,from:'13:00',to:'17:00',confirmedAt:Date.now(),confirmed:true,reason:'Администратор подтвердил невыход на смену 13:00–17:00; связь с агентом не установлена.'};
   agent.exceptions.push({date,kind:'hours',from:'09:00',to:'21:00'});otherAgent.agent.exceptions.push({date,kind:'hours',from:'09:00',to:'21:00'});agent.absentShifts=[shift];
   [['alisa','14:00','Анна С.'],['talia','15:00','Мария Л.'],['stella','19:00','Ирина С.']].forEach(([profile,time,client],index)=>entries.push({id:4680+index,client,clientId:index?'client-'+index:'preview-client',profile,date,time,durationMinutes:30,state:'confirmed',previewClient:index===0,confirmationMode:'auto',prepaymentMode:'full',acceptedPrice:10,advanceAmount:300,advancePaid:true,paidAt:Date.now()-7200000,agentAcceptedAt:Date.now()-7200000,policySnapshot,deadline:'Встреча подтверждена',history:['Встреча была создана до подтверждения невыхода агента. Время и оплата сохранены.']}));
   markAbsenceBookings({agent,entries},shift,Date.now());
  }
  return {agent, profiles, entries, interests, firstDate:scenario==='agent-absent'?agent.absentShifts[0].date:firstDate, paymentMode, otherAgent, liveSession,...(bookingProtectionScenario?{previewBalance:scenario==='arrival'?0:700}:scenario.startsWith('no-show')?{previewBalance:700}:scenario==='repeat-no-show'?{previewBalance:970}:{})};
 }

 let fallback;
 function readRoot() {
  let state;try { state = JSON.parse(localStorage.getItem(key)); } catch {}
  return state || fallback;
 }
 function writeRoot(state) {
  fallback=state;try { localStorage.setItem(key,JSON.stringify(state)); } catch {}
 }
 function write(state) {
  settleAcceptedProposals(state,Date.now());
  if (!otherView) return writeRoot(state);
  const root=readRoot()||seed();root.otherAgent=state;writeRoot(root);
 }
 const originalHoldUntil = booking => booking.state === 'pending' ? booking.deadlineAt : booking.state === 'processing' ? booking.holdUntil : null;
 function expire(booking, at) {
  if(booking.agentAbsenceId&&!booking.agentAbsenceResolvedAt&&booking.staffIssue&&active(booking))return false;
  const due=originalHoldUntil(booking);
  if(due&&at>=due){
   if(booking.state==='processing'&&booking.paymentResponsibility==='client'&&!booking.paymentUncertain&&!booking.paymentPending&&!booking.paymentTechnicalFailure&&!booking.serviceFault&&!booking.thirdPartyFault&&!booking.advancePaid)booking.unpaidExpiration??={at:due,responsible:'client'};
   booking.deadline=booking.state==='pending'?'Срок ответа истёк':'Срок оформления истёк';
   booking.state='expired';
   booking.history.push(booking.deadline+(booking.proposal?.holdsSlot?'. Оба окна освобождены.':'. Окно освобождено.'));
   booking.proposal=null;
   return true;
  }
  if(booking.proposal&&!booking.proposal.holdsSlot){
   booking.proposal=null;
   booking.history.push('Прежнее предложение без удержания закрыто. Исходное время не изменилось.');
   return true;
  }
  if(booking.proposal?.expiresAt&&at>=booking.proposal.expiresAt){
   booking.proposal=null;
   booking.history.push('Срок предложения переноса истёк. Исходное время не изменилось.');
   return true;
  }
  return false;
 }
 function read() {
  slotLength=readPolicy().slotMinutes;
  let root=readRoot();
  if (!root) {root=seed();writeRoot(root);}
  if (!root.otherAgent) {root.otherAgent=seed().otherAgent;writeRoot(root);}
  const state=otherView?root.otherAgent:root;
  const at = Date.now();
  let changed = false;
  if(ensureApproval(root.agent))changed=true;
  if(ensureApproval(root.otherAgent.agent))changed=true;
  const records=[...root.entries,...root.otherAgent.entries],used=new Set();
  let nextId=Math.max(0,...records.map(b=>Number(b.id)||0));
  for(const booking of records){
   if(booking.state==='processing'&&!booking.agentAcceptedAt){booking.agentAcceptedAt=at;changed=true;}
   if(booking.state==='pending'&&!booking.requestedAt){booking.requestedAt=at;booking.confirmationMode='manual';changed=true;}
   if(!booking.policySnapshot?.slotMinutes){
    booking.policySnapshot={...booking.policySnapshot,slotMinutes:30};
    changed=true;
   }
   if(used.has(booking.id)){
    const previous=booking.id;
    booking.id=++nextId;
    const owner=root.entries.includes(booking)?root:root.otherAgent;
    for(const profile of owner.formerProfiles||[]){
     if(profile.id===booking.profile&&profile.assignment===booking.assignment)
      profile.bookingIds=(profile.bookingIds||[]).map(id=>id===previous?booking.id:id);
    }
    changed=true;
   }
   used.add(booking.id);
  }
  for(const owner of [root,root.otherAgent])for(const b of owner.entries){
   if(b.state==='confirmed'&&!b.serviceStartedAt&&b.clientReadyAt&&b.clientStartConsentAt&&b.agentReadyAt&&b.agentStartConsentAt&&b.agentAvailable!==false&&b.serviceAvailable!==false&&!b.staffIssue&&at>=atTime(b.date,b.time)&&bookingStartFunding(owner,b,{at}).allowed&&!anotherPaidConsultation(owner,b)){
    b.serviceStartedAt=at;b.sessionSeatActive=true;b.paidSessionActive=true;b.startRequest={state:'confirmed',sessionState:'active',requestedAt:b.startConfirmedAt};b.history.push('Сервер включил время: обе стороны готовы и согласны.');changed=true;
   }
  }
  for(const owner of [root,root.otherAgent])for(const booking of owner.entries){if(reconcileNoShow(owner,booking,at))changed=true;if(expire(booking,at))changed=true;}
  for(const b of records){
   if(b.state!=='confirmed'||startedService(b)||!b.clientReadyAt)continue;
   const due=Math.max(atTime(b.date,b.time),b.clientReadyAt)+(b.policySnapshot?.agentWaitMinutes??readPolicy().agentWaitMinutes)*60000;
   b.agentReadyDeadlineAt=due;
   if(b.agentReadyAt||at<due||b.staffIssue)continue;
   b.staffIssue=true;b.agentAvailable=false;b.serviceFault=true;b.delayed=true;
   b.history.push('Агент не готов в течение '+(b.policySnapshot?.agentWaitMinutes??readPolicy().agentWaitMinutes)+' мин. от начала встречи или готовности клиента. Требуется подмена; ожидание бесплатно.');changed=true;
  }
  const queue=records.filter(b=>b.staffIssue||b.substituteAgent).sort((x,y)=>atTime(x.date,x.time)-atTime(y.date,y.time)||Number(!!y.clientReadyAt)-Number(!!x.clientReadyAt)||Number(!!y.advancePaid)-Number(!!x.advancePaid)||(x.agentAcceptedAt||0)-(y.agentAcceptedAt||0)||x.id-y.id);
  for(const b of queue)if(routeCover(b,root,root.otherAgent.entries.includes(b),at))changed=true;
  if (changed) { settleAcceptedProposals(state,at); writeRoot(root); }
  return state;
 }
 function readForProfile(profileId) {
  const state=read();
  if(state.profiles.some(profile=>profile.id===profileId))return state;
  const root=readRoot()||seed(), alternative=otherView?root:root.otherAgent;
  return alternative?.profiles?.some(profile=>profile.id===profileId)?alternative:state;
 }
 function writeForProfile(state,profileId) {
  const root=readRoot()||seed();
  if(!otherView && root.otherAgent?.profiles?.some(profile=>profile.id===profileId)){
   root.otherAgent=state;return writeRoot(root);
  }
  if(otherView && root.profiles.some(profile=>profile.id===profileId))return writeRoot(state);
  return write(state);
 }
 function watch(listener) {
  let signature = JSON.stringify(read());
  const refresh = () => {
   const state = read(), next = JSON.stringify(state);
   if (next === signature) return;
   signature = next;
   listener(state);
  };
  window.addEventListener('storage', event => { if (event.key === key) refresh(); });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.setInterval(refresh, 1000);
 }
 const bookingLength=booking=>booking.durationMinutes??booking.policySnapshot?.slotMinutes??slotLength;
 function heldWindows(booking){
  const length=bookingLength(booking);
  const windows=[{date:booking.date,time:booking.time,length,proposed:false}];
  if(booking.proposal?.holdsSlot)windows.push({date:booking.proposal.date,time:booking.proposal.time,length,proposed:true});
  return windows;
 }
 function overlappingWindows(entries,date,start,ignoreId,length=slotLength){
  return entries.filter(b=>b.id!==ignoreId&&active(b)&&!b.unassigned).flatMap(booking=>
   heldWindows(booking).filter(w=>w.date===date&&overlaps(start,start+length+5,minutes(w.time),minutes(w.time)+w.length+5))
    .map(w=>({...w,booking})));
 }
 function occupied(entries,date,start,ignoreId,length=slotLength){
  return [...new Set(overlappingWindows(entries,date,start,ignoreId,length).map(w=>w.booking))];
 }
 function bookingConflicts(state,booking){
  if(!active(booking))return [];
  return heldWindows(booking).flatMap(w=>overlappingWindows(state.entries,w.date,minutes(w.time),booking.id,w.length));
 }
 function alternatives(state,booking,date) {
  if (!booking || !date || !active(booking) || date < today()) return [];
  const exceptional = Boolean(state.agent.approval?.pauseActive && !canRequest(state.agent,date));
  const rule = exceptional ? {enabled:true,from:'00:00',to:'24:00'} : effective(state.agent,date);
  const profile = state.profiles.find(item => item.id === booking.profile);
  if (!profile) return [];
  const slots = [];
  const length=bookingLength(booking),step=readPolicy().stepMinutes;
  for (let start = Math.ceil(minutes(rule.from)/step)*step; rule.enabled && start + length <= minutes(rule.to); start += step) {
   const value = time(start);
   if (atTime(date,value) <= Date.now() || (date === booking.date && value === booking.time)) continue;
   if ((!exceptional && availability(state.agent,profile,date,start,length)) || occupied(state.entries,date,start,booking.id,length).length||substitutionConflict(state,date,start,booking.id,length)) continue;
   slots.push(value);
  }
  return slots;
 }
 function dayRows(state, date, profileId) {
  const rule = effective(state.agent,date);
  const profile = state.profiles.find(item => item.id === profileId);
  const rows = [];
  const holds=state.entries.filter(active).flatMap(booking=>heldWindows(booking).filter(w=>w.date===date));
  const starts=[...(rule.enabled?[minutes(rule.from)]:[]),...holds.map(w=>minutes(w.time))];
  const ends=[...(rule.enabled?[minutes(rule.to)]:[]),...holds.map(w=>minutes(w.time)+w.length)];
  if(!starts.length)return rows;
  for (let start = Math.floor(Math.min(...starts)/slotLength)*slotLength; start < Math.max(...ends); start += slotLength) {
   const bookings = occupied(state.entries,date,start);
   if(!bookings.length&&!inHours(rule,start,slotLength))continue;
   const label = bookings.length ? '' : availability(state.agent,profile,date,start) || 'Нет записей';
   const previous = rows.at(-1);
   if (!bookings.length && previous?.label === label) previous.end = time(start + slotLength);
   else if (!bookings.length) rows.push({time:time(start),end:time(start + slotLength),label});
   else for (const booking of bookings) {
    const original=booking.date===date&&overlaps(start,start+slotLength,minutes(booking.time),minutes(booking.time)+bookingLength(booking));
    rows.push({time:time(start),end:time(start + slotLength),booking,proposed:!original});
   }
  }
  return rows;
 }
 function calendarEvents(entries,date) {
  return entries.flatMap(booking=>{
   const result=[];
   if (booking.date===date) result.push({booking,date,time:booking.time,proposed:false});
   if (active(booking)&&booking.proposal?.holdsSlot&&booking.proposal.date===date)
    result.push({booking,date,time:booking.proposal.time,proposed:true});
   return result;
  }).sort((a,b)=>a.time.localeCompare(b.time));
 }
 function calendarBookings(entries) {
  return entries.flatMap(booking=>active(booking)&&booking.proposal?.holdsSlot
   ? [booking,{...booking,date:booking.proposal.date,time:booking.proposal.time,proposedSlot:true}]
   : [booking]);
 }
 function scheduleConflicts(entries,agent,profile,profileId) {
  return entries.filter(booking=>active(booking)&&(!profileId||booking.profile===profileId)).flatMap(booking=>{
   const conflictsAt=(date,time)=>atTime(date,time)>Date.now()&&Boolean(availability(agent,profile,date,minutes(time),bookingLength(booking)));
   const original=conflictsAt(booking.date,booking.time);
   const proposed=Boolean(booking.proposal?.holdsSlot&&conflictsAt(booking.proposal.date,booking.proposal.time));
   return original||proposed?[{...booking,scheduleConflictOriginal:original,scheduleConflictProposal:proposed}]:[];
  });
 }
 function actions(booking) {
  if (!active(booking)) return [];
  const meetingAt = atTime(booking.date,booking.time);
  if (meetingAt <= Date.now()) {
   if (booking.state !== 'confirmed') return [];
   const result = noShowEligible(read(),booking,Date.now()) ? ['no-show'] : [];
   if (!booking.proposal?.acceptedAt && (booking.proposal || (booking.policySnapshot?.rescheduleMode ?? readPolicy().rescheduleMode)==='consent')) result.push(booking.proposal ? 'withdraw' : 'reschedule');
   if(booking.transferConflict&&!booking.transferConflict.resolvedAt)result.push('cancel');
   return result;
  }
  const result = booking.state === 'pending' ? ['confirm','decline'] : ['cancel'];
  if (booking.proposal && booking.state === 'pending') result.shift();
  if (booking.proposal?.acceptedAt) return result;
  return booking.proposal ? [...result,'withdraw'] : (booking.policySnapshot?.rescheduleMode ?? readPolicy().rescheduleMode)==='consent' ? [...result,'reschedule'] : result;
 }
 function confirmRequest(booking,at,paymentMode){
  booking.agentAcceptedAt=at;
  booking.paymentMode??=paymentMode;
  booking.paymentResponsibility??='client';
  booking.prepaymentMode??=booking.paymentMode==='after-start'?'no':'advance';
  booking.state=booking.prepaymentMode==='no'?'confirmed':'processing';
  booking.holdUntil=booking.state==='processing'?at+(booking.policySnapshot?.paymentDeadlineMinutes??30)*60000:null;
  booking.advanceMinutes=booking.prepaymentMode==='full'?bookingLength(booking):bookingAdvance(bookingLength(booking),booking.policySnapshot);
  booking.advanceAmount=booking.prepaymentMode==='no'?0:Math.round((booking.acceptedPrice??10)*booking.advanceMinutes*100)/100;
  booking.deadline=booking.holdUntil?'Оформление до '+displayDateTime.format(booking.holdUntil):'Встреча подтверждена';
 }
 function perform(id, action, values = {}) {
  if(adminRole()==='leader'&&!canAdminEdit())return {error:'Нет права изменять записи этой группы.'};
  const state = read();
  const booking = state.entries.find(item => item.id === id);
  if (!booking || !actions(booking).includes(action)) return {error:'Состояние записи изменилось. Проверьте доступные действия.'};
  const {date,time:proposedTime,note = ''} = values;
  if (['decline','cancel'].includes(action) && !note.trim()) return {error:'Укажите причину.'};
  if (action === 'confirm') {
   const profile = state.profiles.find(item => item.id === booking.profile);
   if (!profile) return {error:'Анкета больше не назначена. Проверьте запись и назначение.'};
   // A previously submitted request remains actionable after a schedule change.
   // Its held time must still be free of another appointment.
   if(!booking.substituteAgent&&confirmedAbsence(state.agent,booking.date,minutes(booking.time),bookingLength(booking)))return {error:'Подтверждён невыход агента на эту смену. Запись сохранена для подбора замены.'};
   if (occupied(state.entries,booking.date,minutes(booking.time),id,bookingLength(booking)).length) return {error:'Интервал больше недоступен.'};
  }
  if (action === 'reschedule' && !alternatives(state,booking,date).includes(proposedTime)) return {error:'Это время больше недоступно. Выберите другое.'};
  const at = Date.now();
  if (expire(booking,at)) {
   write(state);
   return {error:booking.deadline+'. Окно освобождено.'};
  }
  if (action === 'confirm') {
   confirmRequest(booking,at,state.paymentMode);
   booking.history.push('Агент подтвердил заявку.');
  } else if (action === 'decline' || action === 'cancel') {
   const platformConflict=action==='cancel'&&booking.transferConflict&&
    (bookingConflicts(state,booking).length||scheduleConflicts([booking],state.agent,null,booking.profile).length||(!booking.transferConflict.resolvedAt&&at>=atTime(booking.date,booking.time)));
   if(action==='cancel'){
    if(platformConflict&&hasLiveSession(state,booking.profile))return {error:'Сначала завершите консультацию и проверьте расчёт.'};
    if(!booking.paymentUncertain&&booking.advancePaid&&Number.isFinite(booking.advanceAmount)&&((at<atTime(booking.date,booking.time)&&!hasLiveSession(state,booking.profile))||booking.serviceNotProvided||Number.isFinite(booking.paidServiceCredits))){
     const remainder=Math.max(0,Math.round((booking.advanceAmount-(booking.paidServiceCredits??0))*100)/100);
     booking.refundStatus=remainder?'complete':'none';
     booking.refundAmount=remainder;
     if(booking.previewClient)state.previewBalance=Math.round(((state.previewBalance||0)+remainder)*100)/100;
    }else{
     booking.refundStatus=booking.advancePaid||booking.paymentUncertain?'processing':'none';
    }
   }
   booking.state = action === 'decline' ? 'declined' : 'cancelled';
   booking.deadline = '—';
   booking.proposal = null;
   booking.history.push((action === 'decline' ? 'Заявка отклонена. ' : 'Запись отменена. ') + note.trim());
  } else if (action === 'reschedule') {
   const originalDeadline=originalHoldUntil(booking);
   if(booking.state!=='confirmed'&&!Number.isFinite(originalDeadline))return {error:'Срок исходного удержания неизвестен. Проверьте заявку.'};
   const originalStart=atTime(booking.date,booking.time);
   const expiresAt=Math.min(at+(booking.policySnapshot?.rescheduleHours ?? readPolicy().rescheduleHours)*60*60*1000,originalDeadline??Infinity,originalStart>at?originalStart:Infinity,atTime(date,proposedTime)-((booking.policySnapshot?.reserveMinutes??10)+(booking.state!=='confirmed'&&booking.prepaymentMode!=='no'?(booking.policySnapshot?.paymentDeadlineMinutes??30):0))*60000);
   if(expiresAt<=at)return {error:'Для оформления переноса не остаётся времени. Выберите более позднее начало.'};
   if(expiresAt<=at)return {error:'Срок предложения уже истёк. Выберите другое окно.'};
   state.nextProposalId=(state.nextProposalId||0)+1;
   const needsAdminApproval=Boolean(state.agent.approval?.pauseActive && !canRequest(state.agent,date));
   booking.agentAcceptedAt=at;
   booking.proposal={initiator:booking.clientSuggestion?.initiator==='client'?'client':'service',clientRequestedAt:booking.clientSuggestion?.requestedAt,serviceFault:serviceFaultFor(booking),id:(otherView?'kristy':'partner195')+'-proposal-'+state.nextProposalId,date,time:proposedTime,holdsSlot:true,expiresAt,needsAdminApproval};
   if(needsAdminApproval)booking.history.push('Разовый перенос на закрытую неделю ожидает подтверждения администратора.');
   booking.history.push('Предложено время: ' + date + ' ' + proposedTime + (note ? '. ' + note : ''));
  } else if (action === 'withdraw') {
   booking.proposal = null;
   booking.history.push('Предложение переноса отозвано.');
  } else if (action === 'no-show') {
   reconcileNoShow(state,booking,at);
  }
  write(state);
  return {state};
 }
 function applyAcceptedReschedule(booking,at,paymentMode) {
  const shift=Math.abs(atTime(booking.proposal.date,booking.proposal.time)-atTime(booking.date,booking.time))/60000;
  if((booking.proposal.serviceFault||serviceFaultFor(booking))&&shift>0&&!booking.transferBonusAwardedAt){booking.transferBonusMinutes=shift<=120?5:10;booking.transferBonusAwardedAt=at;booking.history.push('Согласованный вынужденный перенос: начислено '+booking.transferBonusMinutes+' бонусных минут разово, без расходования лимита переносов.');}
  const clientMove=booking.proposal?.initiator==='client'&&!booking.proposal.serviceFault&&!serviceFaultFor(booking);
  if(clientMove){booking.clientMoveCount=(booking.clientMoveCount||0)+1;if(isLateClientChange(booking,booking.proposal.clientRequestedAt||at))booking.lateCancelLiability=Math.max(booking.lateCancelLiability||0,lateCancelAmount(booking));}
  if(booking.proposal?.serviceFault||serviceFaultFor(booking)){booking.lateCancelLiability=0;booking.serviceFaultWaiver=true;}
  booking.clientSuggestion=null;
  if(booking.agentAbsenceId){booking.agentAbsenceResolvedAt=at;booking.staffIssue=false;booking.agentAvailable=true;if(booking.state==='processing')booking.holdUntil=at+readPolicy().paymentDeadlineMinutes*60000;}
  if(booking.substituteAgent)clearCover(booking);
  Object.assign(booking,{delayed:false,agentAvailable:true,staffIssue:false,clientReadyAt:null,serviceFault:false,clientChoice:null,skippedCover:[],startRequest:null,agentReadyDeadlineAt:null,startConfirmedAt:null,clientStartConsentAt:null,agentReadyAt:null,agentStartConsentAt:null,agentDelayNoticeAt:null,agentDelayRepeatedAt:null});
  booking.date=booking.proposal.date;
  booking.time=booking.proposal.time;
  if(booking.transferConflict)booking.transferConflict.resolvedAt=at;
  if(booking.state==='pending')confirmRequest(booking,at,paymentMode);
  booking.history.push(booking.proposal.acceptedAt
   ? 'Конфликт устранён. Согласованный перенос применён.'
   : 'Клиент согласовал перенос. Время записи изменено.');
  booking.proposal=null;
 }
 function settleAcceptedProposals(state,at) {
  for(const booking of state.entries){
   const proposal=booking.proposal;
   if(!active(booking)||!proposal?.acceptedAt||at>=proposal.expiresAt||(proposal.needsAdminApproval&&!proposal.adminApprovedAt))continue;
   const due=originalHoldUntil(booking);
   if(due&&at>=due)continue;
   const profile=state.profiles.find(item=>item.id===booking.profile);
   const start=minutes(proposal.time);
   if(!profile||confirmedAbsence(state.agent,proposal.date,start,bookingLength(booking))||occupied(state.entries,proposal.date,start,booking.id,bookingLength(booking)).length)continue;
   applyAcceptedReschedule(booking,at,state.paymentMode);
  }
 }
 function answerReschedule(id,accepted,proposalId,profileId,fromAgent=false) {
  const state=profileId?readForProfile(profileId):read();
  const save=()=>profileId?writeForProfile(state,profileId):write(state);
  const booking=state.entries.find(item=>item.id===id&&(!profileId||item.profile===profileId));
  if (!booking || !active(booking) || !booking.proposal?.holdsSlot) return {error:'Предложение переноса уже недоступно.'};
  const at=Date.now();
  if(expire(booking,at)){save();return {error:'Срок предложения переноса истёк.'};}
  if (!proposalId || booking.proposal.id!==proposalId) return {error:'Предложение изменилось. Откройте актуальное время и подтвердите его отдельно.'};
  const proposal=booking.proposal;
  if(!!proposal.awaitAgent!==fromAgent||fromAgent&&adminRole()==='leader'&&!canAdminEdit())return {error:'Проверьте, кто должен подтвердить время.'};
  if(startedService(booking))return {error:'Запуск уже подтверждён. Перенос недоступен.'};
  if(proposal.acceptedAt)return accepted ? {state,deferred:true} : {error:'Клиент уже согласовал перенос.'};
  if (accepted) {
   const guard=clientBookingProtection(booking.clientId||'preview-client');if(guard.blocked&&booking.state!=='confirmed'&&!proposal.serviceFault)return {error:'До окончания ограничения нельзя принимать новое предложение времени.',protection:guard};
   if(proposal.initiator==='client'&&!proposal.serviceFault&&clientMovePolicy(booking).remaining<=0)return {error:'Лимит переносов по просьбе клиента исчерпан.'};
   const profile=state.profiles.find(item=>item.id===booking.profile);
   const start=minutes(proposal.time);
   if(confirmedAbsence(state.agent,proposal.date,start,bookingLength(booking)))return {error:'Предложенный интервал закрыт: подтверждён невыход агента на смену. Исходная запись сохранена.'};
   if(!profile)return {error:'Предложенное время сейчас недоступно. Передайте конфликт ответственному.'};
   const occupiedByAnother=occupied(state.entries,proposal.date,start,booking.id,bookingLength(booking)).length>0;
   if(occupiedByAnother&&proposal.transferConflict){
    proposal.acceptedAt=at;
    booking.history.push('Клиент согласовал перенос. Новое время пока занято другой записью агента.');
    save();return {state,deferred:true};
   }
   if(proposal.awaitAgent&&(availability(state.agent,null,proposal.date,start,bookingLength(booking))||substitutionConflict(state,proposal.date,start,booking.id,bookingLength(booking))))return {error:'Время больше недоступно. Прежняя запись сохранена.'};
   if(occupiedByAnother)
    return {error:'Предложенное время сейчас недоступно. Передайте конфликт ответственному.'};
   if(proposal.needsAdminApproval&&!proposal.adminApprovedAt){
    proposal.acceptedAt=at;booking.history.push('Клиент согласовал перенос. Ожидается подтверждение администратора.');
    save();return {state,deferred:true};
   }
   applyAcceptedReschedule(booking,at,state.paymentMode);
  } else {
   booking.history.push((fromAgent?'Агент':'Клиент')+' отклонил перенос. Исходная запись сохранена.');
   booking.proposal=null;
  }
  save();return {state};
 }
 function approveRescheduleException(id,proposalId){
  if(!canAdminEdit())return {error:'Нет права подтверждать исключение для этой группы.'};
  const state=read(),booking=state.entries.find(item=>item.id===id);
  if(!booking||!active(booking)||!booking.proposal?.needsAdminApproval||booking.proposal.id!==proposalId)return {error:'Предложение изменилось. Откройте запись ещё раз.'};
  const at=Date.now();
  if(expire(booking,at)){write(state);return {error:'Срок предложения переноса истёк.'};}
  const proposal=booking.proposal;
  if(confirmedAbsence(state.agent,proposal.date,minutes(proposal.time),bookingLength(booking)))return {error:'Нельзя подтвердить время внутри смены с подтверждённым невыходом агента.'};
  if(proposal.adminApprovedAt)return {error:'Перенос уже подтверждён администратором.'};
  if(occupied(state.entries,proposal.date,minutes(proposal.time),booking.id,bookingLength(booking)).length)return {error:'Время уже занято другой записью. Разрешите конфликт.'};
  proposal.adminApprovedAt=at;booking.history.push('Администратор подтвердил разовый перенос. Неделя остаётся закрытой для новых записей.');
  if(proposal.acceptedAt)applyAcceptedReschedule(booking,at,state.paymentMode);
  write(state);return {state};
 }
 function getWeek(agent,week){
  return agent.approval.weeks[week]||{approved:null,approvedEpoch:-1,pending:null,draft:null,revision:0};
 }
 function changeWeek(week,revision,action,candidate,comment=''){
  if(['approve','return'].includes(action)&&!canAdminEdit())return {error:'Нет права изменять график этой группы.'};
  const state=read(),a=state.agent.approval,previous=getWeek(state.agent,week);
  if(previous.revision!==revision)return {error:'График этой недели изменился. Откройте актуальную версию.'};
  const item=clone(previous);
  if(action==='draft')item.draft=plainSchedule(candidate);
  if(action==='submit'){
   item.pending=plainSchedule(candidate);item.pendingEpoch=a.pauseEpoch;item.draft=null;item.returned='';
   a.notice='График отправлен администратору на согласование.';
  }
  if(action==='return'){
   if(!item.pending)return {error:'Заявка на согласование уже рассмотрена.'};
   item.draft=item.draft||clone(item.pending);item.pending=null;item.returned=String(comment||'Пожалуйста, уточните график.');
   a.notice='График возвращён агенту на доработку.';
  }
  if(action==='approve'){
   if(a.pauseActive&&(!item.pending||item.pendingEpoch!==a.pauseEpoch))return {error:'После остановки агенту нужно заново отправить график на согласование.'};
   const source=item.pending||item.approved,changes=[];
   const describe=day=>day.enabled?day.from+'–'+day.to:'выходной';
   if(source){
    candidate.days.forEach((day,i)=>{if(describe(day)!==describe(source.days[i]))changes.push(day.name+': '+describe(source.days[i])+' → '+describe(day));});
    if(!same([candidate.breakEnabled,candidate.breakFrom,candidate.breakTo],[source.breakEnabled,source.breakFrom,source.breakTo]))changes.push('изменён перерыв');
    if(!same(candidate.exceptions,source.exceptions))changes.push('изменены отдельные дни');
   }
   item.adminChanges=changes;
   item.approved=plainSchedule(candidate);item.approvedEpoch=a.pauseEpoch;item.pending=null;item.returned='';
   a.notice='График утверждён. Агент увидит принятое расписание.';
  }
  item.revision++;a.weeks[week]=item;write(state);return {state};
 }
 function pauseBookings(){
  const state=read(),a=state.agent.approval;
  a.pauseEpoch++;a.pauseActive=true;a.notice='Новые записи закрыты. Администратору отправлено уведомление.';
  write(state);return {state};
 }
 function saveSchedule(candidate, baseline, profileId) {
  if (profileId) return {error:'Расписание задаётся только в графике агента.'};
  const state = read();
  const current = state.agent;
  const schedulePart = value => Object.fromEntries(['days','exceptions','breakEnabled','breakFrom','breakTo'].map(key=>[key,value[key]]));
  if (!same(schedulePart(current), schedulePart(baseline))) return {error:'График изменился в другой карточке. Загрузите сохранённую версию перед повторным редактированием.'};
  const conflicts = scheduleConflicts(state.entries,candidate,null,null);
  if (!same(schedulePart(current), schedulePart(candidate))) state.agent = clone(candidate);
  write(state);
  return conflicts.length ? {state, conflicts} : {state};
 }
 function addProfile(profile) {
  const state=read();if(state.profiles.some(p=>p.id===profile.id||(profile.userId!=null&&p.userId===profile.userId)))return {error:'Анкета уже назначена.'};
  const id=Math.max(0,...state.profiles.map(p=>p.assignment||0),...(state.formerProfiles||[]).map(p=>p.assignment||0))+1;
  const createdIso=today(),created=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'}).format(parse(createdIso));
  const previous=(state.formerProfiles||[]).slice().reverse().find(p=>p.id===profile.id);
  const restoredPrice=previous?.price===undefined?{}:{price:previous.price};
  state.profiles.push({...profile,...restoredPrice,assignment:id,previewOnly:true,created,createdIso});
  state.entries.filter(b=>b.profile===profile.id&&b.unassigned&&active(b)).forEach(b=>{b.unassigned=false;b.assignment=id;b.history.push('Анкета вновь назначена агенту.');});
  write(state);return {state};
 }
 function removeProfile(id) {
  const state=read();
  const profile=state.profiles.find(p=>p.id===id);
  if(!profile)return {error:'Анкета уже не назначена. Обновите список.'};
  if(hasLiveSession(state,id))return {error:'По этой анкете идёт консультация. Снимите назначение после её завершения.'};
  if(state.entries.some(b=>b.profile===id&&active(b)))return {error:'У анкеты есть активные заявки или записи. Сначала рассмотрите их.'};
  state.formerProfiles ||= [];
  const former=state.formerProfiles.filter(item=>item.id===id);
  const attributed=new Set(former.flatMap(item=>item.bookingIds||[]));
  const ambiguous=former.some(item=>!Array.isArray(item.bookingIds));
  const bookingIds=state.entries.filter(item=>item.profile===id&&((item.assignment!=null&&item.assignment===profile.assignment)||
   (item.assignment==null&&!ambiguous&&!attributed.has(item.id)))).map(item=>item.id);
  state.formerProfiles.push({...clone(profile),bookingIds});
  state.profiles=state.profiles.filter(p=>p.id!==id);write(state);return {state};
 }
 function inspectTransfer(id,targetId) {
  read();
  const root=readRoot(),state=otherView?root?.otherAgent:root,target=otherView?root:root?.otherAgent;
  const profile=state?.profiles.find(p=>p.id===id),validTarget=otherView?targetId==='partner195':targetId==='kristy';
  if(!validTarget||!profile||!target)return {error:'Выберите доступного агента и анкету.'};
  if(target.profiles.some(p=>p.id===id))return {error:'Анкета уже назначена выбранному агенту.'};
  const at=Date.now();
  const current=list=>list.map(b=>{const copy=clone(b);expire(copy,at);return copy;});
  const activeEntries=current(state.entries).filter(b=>b.profile===id&&active(b));
  const targetEntries=current(target.entries);
  const targetName=id=>target.profiles.find(p=>p.id===id)?.name||'Анкета';
  const conflicts=activeEntries.flatMap(b=>heldWindows(b).flatMap(t=>
   overlappingWindows(targetEntries,t.date,minutes(t.time),undefined,t.length).map(other=>({
    id:b.id,client:b.client,...t,
    other:{id:other.booking.id,client:other.booking.client,profile:targetName(other.booking.profile),
     date:other.date,time:other.time,length:other.length,proposed:other.proposed}
   }))));
  const scheduleIssues=scheduleConflicts(activeEntries,target.agent,profile,id);
  const live=hasLiveSession(state,id)||activeEntries.some(startedService);
  const previewTarget={...target,profiles:[...target.profiles,profile]};
  const nearest=activeEntries.filter(b=>conflicts.some(c=>c.id===b.id)||scheduleIssues.some(c=>c.id===b.id)).map(b=>({id:b.id,client:b.client,options:Array.from({length:8},(_,day)=>addDays(b.date,day)).flatMap(date=>alternatives(previewTarget,b,date).map(time=>({date,time,shift:Math.abs(atTime(date,time)-atTime(b.date,b.time))/60000}))).sort((a,b)=>a.shift-b.shift||a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).slice(0,3)}));
  const signature=JSON.stringify({targetId,assignment:profile.assignment,activeEntries,conflicts,scheduleIssues,live});
  return {activeEntries,conflicts,scheduleIssues,live,signature,nearest};
 }
 function transferProfile(id,targetId,signature) {
  const check=inspectTransfer(id,targetId);if(check.error)return check;
  if(check.live)return {error:'Передать анкету можно после завершения текущей консультации.'};
  if(check.signature!==signature)return {changed:true};
  const root=readRoot(),state=otherView?root.otherAgent:root,target=otherView?root:root.otherAgent,profile=state.profiles.find(p=>p.id===id);
  if(!profile||target.profiles.some(p=>p.id===id))return {error:'Назначение изменилось. Обновите список.'};
  const newAssignment=Math.max(0,...target.profiles.map(p=>p.assignment||0))+1;
  const at=Date.now();
  for(const agent of [state,target])agent.entries.forEach(b=>expire(b,at));
  const moved=state.entries.filter(b=>b.profile===id&&active(b));
  const historical=state.entries.filter(b=>b.profile===id&&!active(b)).map(b=>b.id);
  state.formerProfiles ||= [];
  state.formerProfiles.push({...clone(profile),bookingIds:historical});
  state.profiles=state.profiles.filter(p=>p.id!==id);
  state.entries=state.entries.filter(b=>!(b.profile===id&&active(b)));
  target.profiles.push({...clone(profile),assignment:newAssignment});
  target.interests ||= [];
  target.interests.push(...(state.interests||[]).filter(item=>item.profile===id));
  state.interests=(state.interests||[]).filter(item=>item.profile!==id);
  for(const booking of moved){
   const received={...clone(booking),assignment:newAssignment,history:[...booking.history,'Анкета и запись переданы другому агенту.']};
   if(received.proposal&&check.conflicts.some(conflict=>conflict.id===booking.id&&conflict.proposed))received.proposal.transferConflict=true;
   if(check.conflicts.some(c=>c.id===booking.id)||check.scheduleIssues.some(c=>c.id===booking.id)){
    const next=Math.min(at+readPolicy().conflictEscalationMinutes*60000,atTime(booking.date,booking.time));
    received.transferConflict={responsible:'Администратор',dueAt:Math.max(at,next)};
   }
   target.entries.push(received);
  }
  state.audit ||= [];
  state.audit.push({event:'profile-transfer',profile:id,from:partnerName,to:otherView?'saffettr':'Kristy',at,bookings:moved.map(b=>b.id)});
  settleAcceptedProposals(state,at);
  settleAcceptedProposals(target,at);
  writeRoot(root);return {state,conflicts:check.conflicts,scheduleIssues:check.scheduleIssues};
 }
 function hasLiveSession(state,id) {
  const session=state.liveSession;
  return Boolean(session && session.profile===id && (session.active || ['active','trial','paused','reconnecting'].includes(session.status)));
 }
 function emergencyRemove(id,reason) {
  const state=read(),profile=state.profiles.find(p=>p.id===id);
  if(!profile || !hasLiveSession(state,id))return {error:'Состояние консультации изменилось. Проверьте анкету.'};
  if(!reason.trim())return {error:'Укажите причину срочного отзыва доступа.'};
  const session=state.liveSession;
  session.active=false;session.status='stopped';session.stoppedAt=Date.now();session.reason=reason.trim();
  state.formerProfiles ||= [];
  state.formerProfiles.push({...clone(profile),bookingIds:state.entries.filter(b=>b.profile===id).map(b=>b.id)});
  state.profiles=state.profiles.filter(p=>p.id!==id);
  state.entries.filter(b=>b.profile===id&&active(b)).forEach(b=>{b.unassigned=true;b.history.push('Назначение снято. Запись сохранена для рассмотрения.');});
  state.audit ||= [];state.audit.push({event:'emergency-unassignment',profile:id,provider:session.provider,at:session.stoppedAt,reason:session.reason,financialStatus:'review'});
  write(state);return {state};
 }
 const demoUrl=new URL(location.href);
 if((transferScenario||scenario==='two-bookings'||scenario==='schedule-exception')&&demoUrl.searchParams.get('reset')==='1'){
  writeRoot(seed());
  demoUrl.searchParams.delete('reset');
  history.replaceState(history.state,'',demoUrl);
 }
 function resetClientConflict() { if(scenario==='client-conflict') writeRoot(seed()); }
 function clientDelayAction(id,action,values={},profileId=null) {
  const state=profileId?readForProfile(profileId):read(),booking=state.entries.find(b=>b.id===id&&b.previewClient&&(action==='reschedule'||b.delayed)&&b.state==='confirmed');
  if(!booking)return {error:'Состояние встречи изменилось. Откройте запись ещё раз.'};
  if(action==='wait') {booking.clientChoice='wait';booking.clientSuggestion=null;booking.history.push('Клиент выбрал ожидание.');}
  else if(action==='reschedule') {
   const fault=serviceFaultFor(booking);if(!fault&&clientMovePolicy(booking).remaining<=0)return {error:'Лимит переносов по просьбе клиента исчерпан.'};
   if((booking.policySnapshot?.rescheduleMode ?? readPolicy().rescheduleMode)!=='consent') return {error:'Изменение времени доступно через поддержку.'};
   const {date,time:next}=values,profile=state.profiles.find(p=>p.id===booking.profile);
   if(!profile||!date||!next||atTime(date,next)<=Date.now()||availability(state.agent,null,date,minutes(next),bookingLength(booking))||occupied(state.entries,date,minutes(next),booking.id,bookingLength(booking)).length||substitutionConflict(state,date,minutes(next),booking.id,bookingLength(booking)))return {error:'Это время уже недоступно. Выберите другое.'};
   const at=Date.now(),start=atTime(booking.date,booking.time),target=atTime(date,next),policy={...readPolicy(),...booking.policySnapshot};
   if(startedService(booking)||booking.paymentUncertain||booking.proposal?.acceptedAt||!Number.isFinite(target)||target===start||target<=at+policy.reserveMinutes*60000||confirmedAbsence(state.agent,date,minutes(next),bookingLength(booking)))return {error:'Выберите другое свободное время до начала консультации.'};
   // Ограничение новых заявок не мешает перенести действующую встречу.
   const expiresAt=Math.min(at+policy.rescheduleHours*3600000,start>at?start:Infinity,target-policy.reserveMinutes*60000);
   if(!Number.isFinite(expiresAt)||expiresAt<=at)return {error:'Не остаётся времени на подтверждение.'};
   const awaitAgent=booking.confirmationMode==='manual';
   state.nextProposalId=(state.nextProposalId||0)+1;
   booking.proposal={id:'client-'+booking.id+'-'+state.nextProposalId,initiator:'client',clientRequestedAt:at,serviceFault:fault,date,time:next,holdsSlot:true,expiresAt,awaitAgent};
   booking.clientChoice='reschedule';booking.clientSuggestion=null;booking.history.push('Клиент выбрал время: '+date+' '+next+'.');
   if(!awaitAgent)applyAcceptedReschedule(booking,at,state.paymentMode);
  } else if(action==='cancel') {
   booking.state='cancelled';booking.clientChoice='cancel';booking.delayed=false;booking.clientSuggestion=null;booking.proposal=null;
   if(booking.advancePaid && Number.isFinite(booking.advanceAmount)){
    booking.refundStatus='complete';booking.refundAmount=booking.advanceAmount;
    state.previewBalance=(state.previewBalance||0)+booking.refundAmount;
   }else booking.refundStatus=booking.advancePaid?'processing':'none';
   booking.history.push('Клиент отменил задержанную встречу.');
  } else return {error:'Выберите действие.'};
  if(profileId)writeForProfile(state,profileId);else write(state);return {state,booking};
 }
 function addCity(id,city) {const state=read(),p=state.profiles.find(item=>item.id===id);if(!p)return {error:'Анкета не найдена.'};p.cities ||= p.city?[p.city]:[];if(p.cities.includes(city))return {error:'Город уже добавлен.'};p.cities.push(city);p.city ||= city;write(state);return {state};}
 function savePrice(profileId, value) {
  const state=read(), profile=state.profiles.find(item=>item.id===profileId)||(state.formerProfiles||[]).slice().reverse().find(item=>item.id===profileId), price=String(value).trim()===''?null:Number(value);
  if (!profile) return {error:'Анкета не найдена.'};
  if (price!==null&&(!Number.isFinite(price)||price<0)) return {error:'Укажите неотрицательную цену или оставьте поле пустым.'};
  profile.price=price;write(state);return {state};
 }
 function requestBooking(profileId, date, value, options={}) {
  const bookingGuard=clientBookingProtection(options.clientId||'preview-client');if(bookingGuard.blocked)return {error:'Новые заявки временно недоступны после трёх истекших сроков оплаты. До '+displayDeadline.format(bookingGuard.blockedUntil),protection:bookingGuard};
  if (readPolicy().paidCapacity === 0) return {error:'Запись на платную консультацию сейчас недоступна.'};
  const state=readForProfile(profileId), profile=state.profiles.find(item=>item.id===profileId);
  if(!profile) return {error:'Эксперт не назначен агенту. Выберите другую анкету.'};
  const policyOptions=readPolicy();options={prepaymentMode:policyOptions.prepaymentMode,...options,confirmationMode:policyOptions.confirmationMode};
  const durationMinutes=Number(options.durationMinutes||30), confirmationMode=['manual','agent'].includes(options.confirmationMode)?'manual':'auto';
  let prepaymentMode=['no','none'].includes(options.prepaymentMode)?'no':options.prepaymentMode==='full'?'full':'advance';
  const requestedPrepaymentMode=prepaymentMode,protection=noShowProtectionForClient(options.clientId||'preview-client');
  if(prepaymentMode==='no'&&protection.active)prepaymentMode='advance';
  const start=minutes(value), meeting=atTime(date,value), due=deadline(state.agent,Date.now(),meeting);
  const eligible=bookingEligibility(state.agent,date,start,{durationMinutes,confirmationMode,prepaymentMode});
  if(eligible.error||!Number.isFinite(meeting)||meeting<=Date.now()||(confirmationMode==='manual'&&!due)||!canRequest(state.agent,date,start,durationMinutes)||availability(state.agent,null,date,start,durationMinutes)||occupied(state.entries,date,start,null,durationMinutes).length||substitutionConflict(state,date,start,null,durationMinutes))
   return {error:'Это время уже недоступно. Выберите другое.'};
  const policySnapshot={...readPolicy(),confirmationMode,prepaymentMode,slotMinutes:durationMinutes};
  const root=readRoot();
  const owned=[...root.entries,...root.otherAgent.entries].filter(row=>row.previewClient&&active(row));
  if(owned.some(row=>row.state==='pending'||row.state==='processing'))return {error:'Сначала завершите или отмените открытую заявку.'};
  if(owned.length>=3)return {error:'У вас уже три активные записи. Откройте свои записи, чтобы изменить время.'};
  if(owned.some(row=>row.date===date&&minutes(row.time)<start+durationMinutes&&minutes(row.time)+bookingLength(row)>start))return {error:'На это время у вас уже есть встреча.'};
  const booking={id:Math.max(0,...[...root.entries,...root.otherAgent.entries].map(item=>Number(item.id)||0))+1, client:'Анна С.',
   profile:profileId,clientId:options.clientId||'preview-client',requestedPrepaymentMode,noShowProtectionApplied:requestedPrepaymentMode==='no'&&prepaymentMode==='advance',date,time:value,durationMinutes,confirmationMode,prepaymentMode,requestedAt:Date.now(),state:'pending',deadlineAt:due,deadline:'Ответить до '+displayDeadline.format(due||Date.now()),
   history:['Заявка получена. Окно удержано.'],paymentMode:policySnapshot.paymentMode||state.paymentMode,policySnapshot,acceptedPrice:profile.price??10,previewClient:true};
  if(confirmationMode==='auto'){confirmRequest(booking,Date.now(),state.paymentMode);booking.history.push('Автоматически принято по утверждённому графику.');}
  state.entries.push(booking); writeForProfile(state,profileId); return {state,booking};
 }
 function requestBookedStart(id, profileId) {
  const arrival=clientMarkReady(id,profileId);if(arrival.error)return arrival;
  const {state,booking}=arrival;
  if(readPolicy().paidCapacity===0)return {error:'Платная консультация сейчас недоступна.',booking};
  if(anotherPaidConsultation(state,booking))return {error:'У вас уже идёт другая платная консультация. Завершите её перед началом этой.',booking};
  if(!booking.startRequest){booking.startRequest={state:'pending',early:atTime(booking.date,booking.time)>Date.now(),requestedAt:Date.now()};booking.history.push('Клиент запросил начало консультации. Явка зафиксирована; время пока не идёт.');writeForProfile(state,profileId);}
  return {state,booking};
 }
 function cancelOwnRequest(id,profileId=null) {
  const state=profileId?readForProfile(profileId):read(), booking=state.entries.find(item=>item.id===id&&item.previewClient&&item.state==='pending');
  if(!booking)return {error:'Заявка уже изменилась. Обновите страницу.'};
  booking.state='cancelled';booking.deadline='Заявка отменена';booking.history.push('Клиент отменил заявку. Окно освобождено.');
  if(profileId)writeForProfile(state,profileId);else write(state);return {state};
 }

 function bookingEligibility(agent,date,start,options={}) {
  const duration=Number(options.durationMinutes||30),at=Date.now(),meeting=atTime(date,time(start));
  if(![15,30,45,60].includes(duration)||start%15)return {error:'Выберите длительность 15, 30, 45 или 60 минут и время с шагом 15 минут.'};
  const manual=['manual','agent'].includes(options.confirmationMode),paid=!['no','none'].includes(options.prepaymentMode);
  const rules=readPolicy(),remaining=rules.reserveMinutes+(paid?rules.paymentDeadlineMinutes:0);
  const lead=Math.max(rules.minimumLeadMinutes,remaining+(manual?30:0));
  if(meeting-at<lead*60000)return {error:'До начала недостаточно времени для согласования, оплаты и подготовки.'};
  if(manual){const due=deadline(agent,at,meeting);if(!due||due+remaining*60000>meeting)return {error:'Не остаётся 30 рабочих минут для ответа и времени на оформление.'};}
  return {};
 }
 function clientPayBooking(id,profileId) {
  const state=readForProfile(profileId),b=state.entries.find(b=>b.id===Number(id)&&b.profile===profileId);
  if(!b||b.state!=='processing'||b.proposal||!b.agentAcceptedAt)return {error:'Сначала дождитесь согласия агента.'};
  if(b.agentAbsenceId&&!b.agentAbsenceResolvedAt&&b.staffIssue)return {error:'Подтверждён невыход агента. Идёт подбор замены.'};
  if(!b.holdUntil||b.holdUntil<=Date.now())return {error:'Срок оплаты истёк.'};
  const amount=b.advanceAmount||0;
  if(Number.isFinite(state.previewBalance)&&state.previewBalance<amount)return {error:'Недостаточно средств на балансе.'};
  if(Number.isFinite(state.previewBalance))state.previewBalance=Math.round((state.previewBalance-amount)*100)/100;
  b.advancePaid=true;b.paidAt=Date.now();b.paymentSucceededAt=b.paidAt;b.state='confirmed';b.holdUntil=null;b.deadline='Встреча подтверждена';b.history.push((b.prepaymentMode==='full'?'Зарезервировано ':'Клиент внёс ')+amount+' кредитов. Встреча подтверждена.');writeForProfile(state,profileId);return {state,booking:b};
 }
 function clientCancelBooking(id,profileId) {
  const state=readForProfile(profileId),b=state.entries.find(b=>b.id===Number(id)&&b.profile===profileId);
  if(!b||!active(b))return {error:'Запись уже изменилась.'};
  const at=Date.now(),meeting=atTime(b.date,b.time),paid=b.advancePaid?(b.advanceAmount||0):0;
  const full=b.serviceNotProvided||b.delayed||b.staffIssue||b.transferConflict||meeting-at>=(b.policySnapshot?.fullRefundHours??12)*3600000||(at<meeting&&b.paidAt&&at-b.paidAt<=(b.policySnapshot?.latePaymentGraceMinutes??30)*60000);
  const standard=bookingAdvance(bookingLength(b),b.policySnapshot)*(b.acceptedPrice||0),held=serviceFaultFor(b)||b.serviceFaultWaiver?0:Math.min(paid,Math.max(b.lateCancelLiability||0,full?0:Math.floor(standard*(b.policySnapshot?.lateCancelPercent??50))/100));
  b.refundAmount=Math.round((paid-held)*100)/100;b.retainedAmount=Math.round(held*100)/100;b.refundStatus=paid?'complete':'none';b.state='cancelled';b.proposal=null;b.deadline='Отменена клиентом';
  if(Number.isFinite(state.previewBalance))state.previewBalance=Math.round((state.previewBalance+b.refundAmount)*100)/100;
  b.history.push('Отмена клиентом. Возврат '+b.refundAmount+'; удержано '+b.retainedAmount+' кредитов.');writeForProfile(state,profileId);return {state,booking:b};
 }
 function adminRole(){const q=new URLSearchParams(location.search);return q.get('scheduleView')==='agent'?'agent':q.get('role')==='leader'?'leader':'admin';}
 function canAdminEdit(){const q=new URLSearchParams(location.search);return adminRole()==='admin'||(adminRole()==='leader'&&q.get('group')!=='other'&&q.get('canEdit')==='1');}
 function booking46Action(id,action,values={}){
  const state=read(),b=state.entries.find(b=>b.id===Number(id)),at=Date.now();
  if(action==='ready-start'){if(adminRole()!=='agent'||!b)return {error:'Готовность подтверждает агент своей встречи.'};return agentConfirmBookedStart(b.id,b.profile);}
  if(!canAdminEdit())return {error:'Изменения доступны администратору или руководителю своей группы с правом правки.'};
  if(action==='shift-absent'){
   if(adminRole()!=='admin')return {error:'Подтверждённый невыход на смену фиксирует администратор.'};
   const absentDate=values.date||today();if(!/^\d{4}-\d{2}-\d{2}$/.test(absentDate))return {error:'Выберите дату смены.'};
   const rule=effective(state.agent,absentDate),from=values.from||rule.from,to=values.to||rule.to;
   if(!/^\d{2}:\d{2}$/.test(from)||!/^\d{2}:\d{2}$/.test(to)||minutes(from)>=minutes(to)||minutes(to)>1440)return {error:'Укажите начало и конец затронутой смены.'};
   const shift={id:'absence-'+absentDate+'-'+from+'-'+to,date:absentDate,from,to,confirmed:true,confirmedAt:at,reason:values.note?.trim()||'Администратор подтвердил невыход на указанную смену.'};
   state.agent.absentShifts||=[];if(!state.agent.absentShifts.some(item=>item.id===shift.id&&!item.releasedAt))state.agent.absentShifts.push(shift);
   markAbsenceBookings(state,shift,at);
  }else if(!b)return {error:'Запись не найдена.'};
  else if(action==='manual-cover'){
   if(adminRole()!=='admin'||!b.staffIssue||b.coverOpenedAt||startedService(b)||b.state!=='confirmed')return {error:'Проверьте статус встречи и право назначения.'};
   if(b.substituteAgent)clearCover(b);
   b.manualTakeover=true;b.history.push('Администратор взял подбор на себя.');
  }else if(action==='substitute'){
   if(adminRole()!=='admin'||replacementMode(b)!=='manual')return {error:'Ручное назначение доступно администратору в ручном режиме.'};
   const candidate=replacementCandidates(b).find(x=>x.id===values.agent);
   if(!candidate)return {error:'Агент или встреча уже недоступны. Обновите список.'};
   inviteCover(b,candidate,at,true);
  }else if(action==='wait'){if(!b.staffIssue)return {error:'Ожидание уже не требуется.'};b.history.push('Администратор оставил встречу в ожидании подмены.');}
  else if(action==='client-arrived'){
   const result=markNoShowArrival(state,b,at);if(result.error)return result;
  }else if(action==='refund'){
   if(b.state==='review'||b.noShowReview)return {error:'Укажите результат и причину в разборе неявки.'};
   if(!b.staffIssue)return {error:'Основание для полного возврата изменилось.'};
   b.refundAmount=b.advancePaid?(b.advanceAmount||0):0;b.refundStatus=b.advancePaid?'complete':'none';b.state='cancelled';b.staffIssue=false;b.deadline='Отменена с полным возвратом';b.history.push(b.deadline);
   if(Number.isFinite(state.previewBalance))state.previewBalance+=b.refundAmount;
  }else if(['review','reverse-no-show'].includes(action)){
   const result=decideNoShow(state,b,action,values,at);if(result.error)return result;
  }else return {error:'Неизвестное действие.'};
  write(state);return {state,booking:b};
 }


 const money=value=>Math.round(Math.max(0,Number(value)||0)*100)/100;
 function standardNoShowAdvance(b){return money(bookingAdvance(bookingLength(b),b.policySnapshot||{})*(b.acceptedPrice||0));}
 function noShowPaidAmount(b){return b.prepaymentMode!=='no'&&b.advancePaid?money(b.advanceAmount):0;}
 function noShowEligible(state,b,at){
  const started=atTime(b.date,b.time),policy={...readPolicy(),...b.policySnapshot};
  const live=state.liveSession&&state.liveSession.profile===b.profile&&state.liveSession.active;
  return b.state==='confirmed'&&!b.noShowReview&&!b.clientReadyAt&&at>=started+policy.noShowMinutes*60000&&!b.serviceStartedAt&&!b.serviceProvided&&!b.serviceCompletedAt&&!(b.paidServiceCredits>0)&&!live;
 }
 function finishNoShowAutomatic(state,b,at,reason,percent,note){
  const retained=reason==='client-absent'?Math.min(noShowPaidAmount(b),Math.floor(standardNoShowAdvance(b)*percent+1e-8)/100):0;
  const settled=settleNoShowMoney(state,b,retained);if(settled.error)return false;
  b.noShowReview={...(b.noShowReview||{}),...settled,status:reason==='client-absent'?'confirmed':'reversed',reason,note,percent:reason==='client-absent'?percent:0,automatic:true,source:'automatic',decidedAt:at,supportId:'NS-'+b.id};b.noShowDecision=b.noShowReview;b.state='cancelled';b.proposal=null;b.deadline=reason==='client-absent'?'Неявка подтверждена автоматически':'Неявка не засчитана — полный возврат';b.history.push(b.deadline+': '+note);return true;
 }
 function startNoShowReview(b,at){
  b.state='review';b.reviewAt=at;b.reviewDeadlineAt=atTime(b.date,b.time)+(b.policySnapshot?.reviewHours??readPolicy().reviewHours)*3600000;b.proposal=null;
  b.noShowReview={status:'pending',reason:'',note:'',retainedAmount:0,refundAmount:0,supportId:'NS-'+b.id,openedAt:at};
  b.deadline='Возможная неявка — проверка до '+displayDeadline.format(b.reviewDeadlineAt);b.history.push('Данные требуют проверки. Неявка пока не доказана, удержания нет. Место освобождено.');
 }
 function settleNoShowMoney(state,b,retained){
  const paid=noShowPaidAmount(b),already=money(b.noShowRefundedAmount??(b.refundStatus==='complete'?b.refundAmount:0));
  retained=money(retained);if(retained>money(paid-already))return {error:'Уже возвращённые средства повторно удержать нельзя. Проверьте прежнее решение.'};
  const refund=money(paid-retained),delta=money(refund-already);
  if(delta&&Number.isFinite(state.previewBalance))state.previewBalance=money(state.previewBalance+delta);
  b.noShowRefundedAmount=refund;b.retainedAmount=retained;b.refundAmount=refund;b.refundStatus=paid?'complete':'none';b.reserveReleasedAt??=Date.now();
  return {retainedAmount:retained,refundAmount:refund,returnedDifference:delta};
 }
 function reconcileNoShow(state,b,at){
  let changed=false;
  const attendance=reconcileAttendance(state,b,at);if(attendance.stop)return attendance.changed;changed=attendance.changed;
  const current=readPolicy(),policy={...current,...b.policySnapshot,noShowManualReview:current.noShowManualReview},started=atTime(b.date,b.time);
  if(b.state==='confirmed'&&!b.noShowReview&&!b.clientPresent&&!b.clientJoinedAt&&b.agentAvailable!==false&&b.serviceAvailable!==false&&!b.technicalFailure&&!b.staffIssue&&policy.noShowReminderMinutes<policy.noShowMinutes&&!b.serviceStartedAt&&!b.serviceProvided&&at>=started+policy.noShowReminderMinutes*60000&&!b.noShowReminderAt){b.noShowReminderAt=started+policy.noShowReminderMinutes*60000;b.history.push('Напоминание клиенту через '+policy.noShowReminderMinutes+' мин. от начала встречи.');changed=true;}
  if(noShowEligible(state,b,at)){
   const excluded=b.technicalFailure===true||b.serviceAvailable===false||b.agentAvailable===false||b.staffIssue===true||state.agent.absentDates?.includes(b.date)||b.clientPresent===true||Boolean(b.clientJoinedAt);
   const proven=b.agentAvailable===true&&b.agentReadyEntireWindow===true&&b.serviceAvailable===true&&b.clientConnectionChecked===true&&b.clientPresent===false&&!b.clientJoinedAt&&!b.contradictoryEvidence;
   if(excluded)finishNoShowAutomatic(state,b,at,b.clientPresent||b.clientJoinedAt?'client-present':'technical',0,'Доказаны обстоятельства, исключающие вину клиента.');
   else if(proven&&policy.noShowAuto)finishNoShowAutomatic(state,b,at,'client-absent',Math.min(policy.noShowPercent,policy.noShowMaximumPercent),'Агент готов всё окно, услуга доступна, подключений и старта услуги не было.');
   else if(policy.noShowManualReview)startNoShowReview(b,at);
   else finishNoShowAutomatic(state,b,at,'insufficient-evidence',0,'Ручной разбор отключён; автоматическое доказательство отсутствует.');
   changed=true;
  }
  if(b.noShowReview?.status==='pending'&&!policy.noShowManualReview){finishNoShowAutomatic(state,b,at,'insufficient-evidence',0,'Ручной разбор отключён — полный возврат без отметки.');changed=true;}

  if(b.noShowReview?.status==='appealed'&&!policy.noShowManualReview&&!b.noShowReview.supportOnly){b.noShowReview.supportOnly=true;b.noShowDecision=b.noShowReview;b.state='cancelled';changed=true;}
  if(b.state==='review'||['pending','appealed'].includes(b.noShowReview?.status)){
   const deadline=atTime(b.date,b.time)+(b.policySnapshot?.reviewHours??readPolicy().reviewHours)*3600000;
   if(b.reviewDeadlineAt!==deadline){b.reviewDeadlineAt=deadline;changed=true;}
   if(!b.noShowReview){b.noShowReview={status:'pending',reason:'',note:'',retainedAmount:0,refundAmount:0,supportId:'NS-'+b.id};changed=true;}
   if(b.noShowReview.status==='pending'&&at>=deadline){
    const settled=settleNoShowMoney(state,b,0);b.noShowReview={...b.noShowReview,...settled,status:'expired',reason:'deadline',note:'Срок проверки истёк: полный возврат, неявка не засчитана.',expiredAt:at};b.noShowDecision=b.noShowReview;b.state='cancelled';b.deadline='24 часа от начала без решения — полный возврат';b.history.push(b.deadline);changed=true;
   }
  }
  return changed;
 }
 function decideNoShow(state,b,action,values,at){
  if(adminRole()!=='admin')return {error:'Неявку и апелляцию рассматривает только администратор.'};
  if(!values.note?.trim())return {error:'Укажите причину и результат проверки.'};
  if(action==='reverse-no-show'){
   if(!readPolicy().noShowManualReview||b.noShowReview?.supportOnly)return {error:'Разбор отключён. Обращение остаётся в поддержке.'};
   if(!['confirmed','appealed'].includes(b.noShowReview?.status))return {error:'Нет решения о неявке для отмены.'};
   const settled=settleNoShowMoney(state,b,0);if(settled.error)return settled;
   b.noShowReview={...b.noShowReview,...settled,status:'reversed',reason:'insufficient-evidence',note:values.note.trim(),reversedAt:at};b.noShowDecision=b.noShowReview;b.state='cancelled';b.deadline='Ошибочное решение отменено';b.history.push('Администратор отменил решение о неявке: '+values.note+'. Возвращена разница '+settled.returnedDifference+' кредитов.');return {};
  }
  if(b.noShowReview?.supportOnly||!readPolicy().noShowManualReview)return {error:'Обращение рассматривается поддержкой, автоматическая очередь разбора отключена.'};
  if(!['pending','appealed'].includes(b.noShowReview?.status)||(b.noShowReview.status==='pending'&&at>=b.reviewDeadlineAt))return {error:'Проверка уже закрыта или срок истёк.'};
  const reason=values.reason,percent=b.noShowReview.status==='appealed'?Number(b.noShowReview.percent??0):Number(b.policySnapshot?.noShowPercent??readPolicy().noShowPercent);
  if(!['client-absent','technical','client-present','insufficient-evidence'].includes(reason)||!Number.isFinite(percent)||percent<0||percent>(b.policySnapshot?.noShowMaximumPercent??readPolicy().noShowMaximumPercent))return {error:'Выберите результат и удержание от 0 до 100% стандартного аванса.'};
  const retained=reason==='client-absent'?Math.min(noShowPaidAmount(b),Math.floor(standardNoShowAdvance(b)*percent+1e-8)/100):0;
  const settled=settleNoShowMoney(state,b,retained);if(settled.error)return settled;
  b.noShowReview={...b.noShowReview,...settled,status:reason==='client-absent'?'confirmed':'reversed',reason,automatic:false,source:'manual',note:values.note.trim(),decidedAt:at,percent:reason==='client-absent'?percent:0};b.noShowDecision=b.noShowReview;b.state='cancelled';b.deadline=reason==='client-absent'?'Неявка подтверждена администратором':'Неявка не подтверждена — полный возврат';b.history.push(b.deadline+': '+values.note+'. Удержано '+retained+' кредитов из стандартного аванса '+standardNoShowAdvance(b)+'.');return {};
 }

 function markNoShowArrival(state,b,at){
  if(adminRole()!=='admin')return {error:'Подключение в ходе проверки отмечает администратор.'};
  if(b.state!=='review'||b.noShowReview?.status!=='pending'||at>=atTime(b.date,b.time)+bookingLength(b)*60000||b.agentAvailable!==true)return {error:'Встреча уже закрыта или время записи закончилось.'};
  b.clientPresent=true;b.clientJoinedAt=at;b.noShowReview={...b.noShowReview,status:'reversed',reason:'client-present',note:'Клиент подключился; встречу можно провести в оставшееся время.',decidedAt:at};b.noShowDecision=b.noShowReview;b.state='confirmed';b.deadline='Клиент подключился — доступно оставшееся время встречи';b.history.push(b.deadline);return {};
 }

 function clientAppealNoShow(id,profileId,values={}){
  const state=readForProfile(profileId),b=state.entries.find(b=>b.id===Number(id)&&b.profile===profileId&&b.previewClient);
  if(!b||!['confirmed','reversed','expired'].includes(b.noShowReview?.status)||b.noShowReview.appealedAt)return {error:'Нет подтверждённого решения для апелляции.'};
  if(!values.note?.trim())return {error:'Укажите, почему вы оспариваете решение.'};
  const previousProtection=noShowProtectionForClient(b.clientId||'preview-client');if(previousProtection.active)b.noShowProtectionHoldUntil=previousProtection.expiresAt;
  b.noShowReview={...b.noShowReview,status:'appealed',supportOnly:!Boolean(readPolicy().noShowManualReview),appealedAt:Date.now(),appealNote:values.note.trim()};b.noShowDecision=b.noShowReview;b.state=b.noShowReview.supportOnly?'cancelled':'review';b.history.push('Клиент подал апелляцию: '+values.note+'. До решения апелляции случай не учитывается в защите бронирования.');reconcileNoShow(state,b,Date.now());writeForProfile(state,profileId);return {state,booking:b};
 }
 function noShowProtectionForClient(clientId='preview-client'){
  read();const root=readRoot(),policy=readPolicy(),at=Date.now(),from=at-policy.noShowWindowDays*86400000;
  const cases=[...(root?.entries||[]),...(root?.otherAgent?.entries||[])].filter(b=>(b.clientId||(b.previewClient?'preview-client':b.client))===clientId&&b.noShowReview?.status==='confirmed'&&b.noShowReview.reason==='client-absent'&&atTime(b.date,b.time)>from&&atTime(b.date,b.time)<=at);
  const count=cases.length,expiry=cases.map(b=>atTime(b.date,b.time)+policy.noShowWindowDays*86400000).sort((a,b)=>b-a),expiresAt=count>=policy.noShowThreshold?expiry[policy.noShowThreshold-1]:null;
  const disputes=[...(root?.entries||[]),...(root?.otherAgent?.entries||[])].filter(b=>(b.clientId||(b.previewClient?'preview-client':b.client))===clientId&&b.noShowReview?.status==='appealed'),retainedUntil=Math.max(0,...disputes.map(b=>b.noShowProtectionHoldUntil||0));
  return {active:Boolean(policy.noShowProtection)&&(count>=policy.noShowThreshold||retainedUntil>at),count,threshold:policy.noShowThreshold,windowDays:policy.noShowWindowDays,expiresAt:Math.max(expiresAt||0,retainedUntil>at?retainedUntil:0)||null,pendingAppeal:disputes.length>0,retainedUntil:retainedUntil>at?retainedUntil:null};
 }



 function confirmedAbsence(agent,date,start,length=slotLength,mustCover=false){
  const shifts=(agent.absentShifts||[]).filter(s=>s.confirmed&&!s.releasedAt&&s.date===date);
  if(agent.absentDates?.includes(date))shifts.push({id:'legacy-'+date,date,from:'00:00',to:'24:00',confirmed:true,reason:'Подтверждён невыход на смену.'});
  return shifts.find(s=>mustCover?minutes(s.from)<=start&&minutes(s.to)>=start+length:overlaps(start,start+length,minutes(s.from),minutes(s.to)))||null;
 }
 function markAbsenceBookings(state,shift,at){
  for(const b of state.entries){if(!active(b))continue;
   const original=b.date===shift.date&&overlaps(minutes(b.time),minutes(b.time)+bookingLength(b),minutes(shift.from),minutes(shift.to));
   const proposed=b.proposal?.date===shift.date&&overlaps(minutes(b.proposal.time),minutes(b.proposal.time)+bookingLength(b),minutes(shift.from),minutes(shift.to));
   if(original&&!b.substituteAgent){b.agentAbsenceId=shift.id;b.agentAbsenceOriginal??={date:b.date,time:b.time,durationMinutes:bookingLength(b)};b.agentAvailable=false;b.staffIssue=true;b.serviceFault=true;b.paymentPausedDueAbsence=true;b.history.push('Подтверждён невыход агента '+shift.date+' '+shift.from+'–'+shift.to+'. Существующая запись сохранена. Клиент не теряет оплату.');}
   if(proposed){b.proposal.absenceBlocked=true;b.history.push('Предложенное время попало в смену с подтверждённым невыходом. Принять его нельзя; исходная запись сохранена.');}
  }
 }
 function agentAbsenceSummary(state=read()){
  return (state.agent.absentShifts||[]).filter(s=>s.confirmed&&!s.releasedAt).map(s=>({...s,profiles:state.profiles.map(p=>({id:p.id,name:p.name})),bookings:state.entries.filter(b=>b.agentAbsenceId===s.id||(active(b)&&b.date===s.date&&overlaps(minutes(b.time),minutes(b.time)+bookingLength(b),minutes(s.from),minutes(s.to)))).map(b=>({id:b.id,profile:b.profile,client:b.client,date:b.date,time:b.time,end:time(minutes(b.time)+bookingLength(b)),original:b.agentAbsenceOriginal||null,resolvedAt:b.agentAbsenceResolvedAt||null,refundAmount:b.refundAmount||0,substituteAgent:b.substituteAgent||null,state:b.state}))}));
 }

 function serviceFaultFor(b){return Boolean(b.serviceFault||b.serviceNotProvided||b.delayed||b.staffIssue||b.transferConflict||b.technicalFailure||b.thirdPartyFault);}
 function lateCancelAmount(b){return money(standardNoShowAdvance(b)*(b.policySnapshot?.lateCancelPercent??50)/100);}
 function isLateClientChange(b,at){return atTime(b.date,b.time)-at<(b.policySnapshot?.fullRefundHours??12)*3600000&&!(at<atTime(b.date,b.time)&&b.paidAt&&at-b.paidAt<=(b.policySnapshot?.latePaymentGraceMinutes??30)*60000);}
 function clientMovePolicy(b){const limit=b.policySnapshot?.clientMoveLimit??readPolicy().clientMoveLimit,used=b.clientMoveCount||0;return {used,limit,remaining:serviceFaultFor(b)?limit:Math.max(0,limit-used),serviceExempt:serviceFaultFor(b),lateLiability:serviceFaultFor(b)?0:b.lateCancelLiability||0};}
 function clientBookingProtection(clientId='preview-client'){
  read();const root=readRoot(),policy=readPolicy(),at=Date.now(),events=[];
  for(const b of [...(root?.entries||[]),...(root?.otherAgent?.entries||[])]){
   if((b.clientId||(b.previewClient?'preview-client':b.client))!==clientId)continue;
   if(b.unpaidExpiration?.responsible==='client'&&!b.paymentUncertain&&!b.paymentPending&&!b.paymentTechnicalFailure&&!b.thirdPartyFault&&!b.serviceFault)events.push({at:b.unpaidExpiration.at,type:'unpaid'});
   if(b.paymentSucceededAt||(b.advancePaid&&b.paidAt))events.push({at:b.paymentSucceededAt||b.paidAt,type:'paid'});
  }
  events.sort((a,b)=>a.at-b.at||(a.type==='paid'?1:-1));let unpaidStreak=0,blockedUntil=null;
  for(const e of events){if(blockedUntil&&e.at>=blockedUntil){blockedUntil=null;unpaidStreak=0;}if(e.type==='paid'){unpaidStreak=0;blockedUntil=null;}else if(!blockedUntil){unpaidStreak++;if(unpaidStreak>=policy.unpaidLimit)blockedUntil=e.at+policy.unpaidBlockHours*3600000;}}
  if(blockedUntil&&at>=blockedUntil){blockedUntil=null;unpaidStreak=0;}
  return {blocked:Boolean(blockedUntil&&at<blockedUntil),blockedUntil,unpaidStreak,limit:policy.unpaidLimit,blockHours:policy.unpaidBlockHours};
 }
 function clientMarkReady(id,profileId){
  let root=readRoot();if(!root){read();root=readRoot();}const state=root.profiles.some(p=>p.id===profileId)?root:root.otherAgent,b=state.entries.find(b=>b.id===Number(id)&&b.profile===profileId&&b.previewClient),at=Date.now();
  if(!b||b.state!=='confirmed'||!b.serviceStartedAt&&!b.trialStartedAt&&at>atTime(b.date,b.time)+(b.policySnapshot?.noShowMinutes??readPolicy().noShowMinutes)*60000)return {error:'Окно отметки готовности закрыто.'};
  if(!b.clientReadyAt){b.clientReadyAt=at;b.clientPresent=true;b.clientJoinedAt=at;if(b.agentAvailable===false){b.staffIssue=true;b.serviceFault=true;b.delayed=true;}b.history.push('Клиент запросил запуск из брони: явка зафиксирована до проверки оплаты и доступности. Обычное открытие чата не является явкой.');writeForProfile(state,profileId);}return {state,booking:b};
 }

 function availablePaidMinutes(state,b){
  const rate=Number(b.acceptedPrice??10);
  const credits=Number(state.previewBalance??0)+(b.advancePaid?Number(b.advanceAmount||0):0)-Number(b.paidServiceCredits||0);
  return rate>0?Math.max(0,credits/rate):Infinity;
 }
 function bookingStartFunding(state,b,options={}){
  const at=options.at??Date.now(),policy={...readPolicy(),...b.policySnapshot};
  const remainingMinutes=Math.max(0,Math.min(bookingLength(b),Number(b.remainingSessionMinutes??((atTime(b.date,b.time)+bookingLength(b)*60000-at)/60000))));
  const paid=availablePaidMinutes(state,b),trial=Math.max(0,Number(options.trialMinutes??b.remainingTrialMinutes??b.trialMinutesRemaining??0));
  const resuming=Boolean(b.serviceStartedAt||options.resume||(b.trialStartedAt&&trial>0));
  const requiredPaidMinutes=resuming?0:Math.min(policy.minimumPaidBookingStartMinutes,remainingMinutes);
  return {availablePaidMinutes:paid,availableTrialMinutes:trial,requiredPaidMinutes,remainingMinutes,resuming,allowed:remainingMinutes>0&&(resuming?paid>0||trial>0:paid+1e-9>=requiredPaidMinutes)};
 }
 function clientConfirmBookedStart(id,profileId,options={}){
  const arrival=clientMarkReady(id,profileId);if(arrival.error)return arrival;
  const {state,booking:b}=arrival,at=Date.now();
  if(anotherPaidConsultation(state,b))return {error:'У вас уже идёт другая платная консультация.',booking:b};
  const funding=bookingStartFunding(state,b,options);
  if(!funding.allowed)return {error:funding.remainingMinutes<=0?'Время записи закончилось.':funding.resuming?'Для возобновления нужны оставшиеся оплаченные или пробные минуты. Повторный минимум для старта не требуется.':'Для старта нужно '+Number(funding.requiredPaidMinutes.toFixed(2))+' оплаченных минут с учётом аванса. Пробные минуты считаются отдельно.',booking:b,funding};
  b.startConfirmedAt??=at;b.clientStartConsentAt??=at;
  const ready=b.agentReadyAt&&b.agentStartConsentAt&&b.agentAvailable!==false&&b.serviceAvailable!==false&&!b.staffIssue&&at>=atTime(b.date,b.time);
  if(ready){b.serviceStartedAt??=at;b.sessionSeatActive=true;b.paidSessionActive=true;b.startRequest={state:'confirmed',sessionState:'active',requestedAt:at};b.history.push('Сервер включил время после готовности и согласия обеих сторон. Первый ответ — только метрика.');}
  else {b.startRequest={state:'confirmed',sessionState:'awaiting-agent-ready',requestedAt:at};b.history.push('Согласие клиента получено. Ожидание готовности и согласия агента бесплатно.');}
  writeForProfile(state,profileId);return {state,booking:b};
 }
 function agentConfirmBookedStart(id,profileId){
  const state=readForProfile(profileId),b=state.entries.find(x=>x.id===Number(id)&&x.profile===profileId&&x.state==='confirmed');
  if(!b||b.agentAvailable===false||b.staffIssue)return {error:'Агент сейчас недоступен.'};
  b.agentReadyAt??=Date.now();b.agentStartConsentAt??=Date.now();writeForProfile(state,profileId);
  return b.clientStartConsentAt?clientConfirmBookedStart(id,profileId):{state,booking:b};
 }
 function anotherPaidConsultation(state,b){
  const root=readRoot(),others=[...(root?.entries||[]),...(root?.otherAgent?.entries||[])];
  if(others.some(x=>x.id!==b.id&&(x.clientId||(x.previewClient?'preview-client':x.client))===(b.clientId||(b.previewClient?'preview-client':b.client))&&(x.paidSessionActive||x.state==='confirmed'&&(x.serviceStartedAt||x.sessionSeatActive)&&!x.serviceCompletedAt)))return true;
  return [root,root?.otherAgent].some(owner=>owner?.liveSession?.active&&owner.liveSession.profile!==b.profile&&(owner.liveSession.clientId||'preview-client')===(b.clientId||'preview-client'));
 }
 function reconcileAttendance(state,b,at){
  if(b.state!=='confirmed'||b.noShowReview||b.serviceStartedAt||b.serviceProvided)return {stop:false,changed:false};
  const start=atTime(b.date,b.time),policy={...readPolicy(),...b.policySnapshot};if(at<start)return {stop:false,changed:false};
  if(b.substituteAgent&&b.coverUntil&&!b.coverOpenedAt)return {stop:true,changed:false};
  if(b.agentAvailable===false||(!b.substituteAgent&&confirmedAbsence(state.agent,b.date,minutes(b.time),bookingLength(b)))){
   let changed=false;b.serviceFault=true;b.delayed=true;b.staffIssue=true;
   if(!b.agentDelayNoticeAt){b.agentDelayNoticeAt=start;b.history.push('Агент недоступен: администратор уведомлён с начала встречи. Клиент не виноват, место сохранено.');changed=true;}
   if(at>=start+policy.delayEscalationMinutes*60000&&!b.agentDelayRepeatedAt){b.agentDelayRepeatedAt=start+policy.delayEscalationMinutes*60000;b.history.push('Повторное уведомление администратору через '+policy.delayEscalationMinutes+' минут. Нужна разовая подмена.');changed=true;}
   return {stop:true,changed};
  }
  if(serviceFaultFor(b)&&b.delayed&&!b.startConfirmedAt)return {stop:true,changed:false};
  if(b.clientReadyAt&&b.clientReadyAt<=start+policy.noShowMinutes*60000){
   if(at>=start+policy.noShowMinutes*60000&&!b.startConfirmedAt){
    const culpable=b.clientStartRefused===true&&b.refusalProven===true&&!serviceFaultFor(b),settled=settleNoShowMoney(state,b,culpable?Math.min(noShowPaidAmount(b),lateCancelAmount(b)):0);
    b.startOutcome={...settled,status:'closed',reason:culpable?'proven-client-refusal':'start-not-confirmed',explicitRefusal:culpable,countsAsNoShow:false,at};b.state='cancelled';b.deadline='Не начата — старт не подтверждён, место свободно';b.history.push(b.deadline+(culpable?'. Доказанный явный отказ: удержание по правилам поздней отмены, не штраф за неявку.':'. Весь аванс возвращён / резерв снят, без автоматического удержания.')+' Неявка и пропуск оплаты не засчитываются.');return {stop:true,changed:true};
   }
   return {stop:true,changed:false};
  }
  return {stop:false,changed:false};
 }

 function substitutionConflict(state,date,start,ignoreId,length){
  const root=readRoot();if(!root)return false;
  const target=(state.profiles||[]).some(p=>(root.otherAgent?.profiles||[]).some(q=>q.id===p.id))?'Kristy':'saffettr';
  return [...root.entries,...root.otherAgent.entries].some(b=>b.id!==ignoreId&&b.substituteAgent===target&&active(b)&&b.date===date&&overlaps(start,start+length+5,minutes(b.time),minutes(b.time)+bookingLength(b)+5));
 }

 function replacementMode(b){return !b.manualTakeover&&b.policySnapshot?.replacementMode==='auto'?'auto':'manual';}
 function startedService(b){return !!(b.serviceStartedAt||b.serviceProvided||b.trialStartedAt||b.noShowReview||b.sessionSeatActive);}
 function replacementCandidates(b,root=readRoot(),reverse=otherView){
  if(!root||readPolicy().paidCapacity===0||!b?.staffIssue||b.state!=='confirmed'||startedService(b)||b.substituteAgent||b.paymentUncertain||b.personalOnly&&!b.replacementConsent)return [];
  const at=minutes(b.time),len=bookingLength(b),target=reverse?root:root.otherAgent,profileAgent=reverse?'saffettr':'Kristy';
  const held=[...root.entries,...root.otherAgent.entries];
  // Synthetic shift and response metrics are used only by the isolated preview.
  const team=b.coverTeam||[{id:profileAgent,online:true,allowed:true,qualified:true,native:true,connected:true,free:true,load:0,capacity:1,samples:0,idle:10}];
  const pool=team.filter(c=>{
   if(!c.allowed||!c.qualified||!c.online||!c.connected||!c.free||c.busy||(!c.native&&!c.translated)||c.load>=c.capacity||b.skippedCover?.includes(c.id))return false;
   if(c.id===profileAgent&&(!target||target.agent.absentDates?.includes(b.date)||availability(target.agent,null,b.date,at,len)||occupied(target.entries,b.date,at,null,len).length||target.liveSession?.active))return false;
   return !occupied(held.filter(x=>x.substituteAgent===c.id),b.date,at,b.id,len).length;
  });
  const group=c=>[c.load,!!c.known,!!c.native].join('-');
  return pool.map(c=>({...c,name:c.id,stats:pool.filter(p=>group(p)===group(c)).every(p=>p.samples>=10&&Number.isFinite(p.onTime)&&Number.isFinite(p.reply))}))
    .sort((x,y)=>x.load-y.load||Number(!!y.known)-Number(!!x.known)||Number(!!y.native)-Number(!!x.native)||(x.stats?(y.onTime-x.onTime||x.reply-y.reply):0)||y.idle-x.idle||x.id.localeCompare(y.id));
 }
 function inviteCover(b,c,at,manual){
  b.coverInviteAt=at;b.coverUntil=at+30000;b.substituteAgent=c.id;b.coverKey=b.date+' '+b.time;b.coverBy=manual?'Администратор':'Система';b.coverOpenedAt=null;b.agentAvailable=false;
  b.history.push(b.coverBy+': приглашение на одну встречу — '+c.id+'. На открытие 30 секунд. Условия сохранены.');
 }
 function clearCover(b){
  b.coverLast=b.substituteAgent;b.substituteAgent=null;b.coverUntil=null;b.coverOpenedAt=null;b.coverInviteAt=null;b.coverKey=null;
 }
 function routeCover(b,root,reverse,at){
  if(!b.staffIssue&&!b.substituteAgent)return false;
  if(b.state==='confirmed'&&b.staffIssue&&!startedService(b)&&at>=atTime(b.date,b.time)+bookingLength(b)*60000&&!b.proposal&&!b.paymentUncertain){
   if(b.substituteAgent)clearCover(b);
   const owner=reverse?root.otherAgent:root;
   b.staffIssue=false;b.state='cancelled';b.refundAmount=b.advancePaid?(b.advanceAmount||0):0;b.refundStatus='complete';
   if(Number.isFinite(owner.previewBalance))owner.previewBalance+=b.refundAmount;
   b.deadline='Встреча не состоялась. Вся сумма возвращена или разблокирована.';b.history.push(b.deadline);return true;
  }
  if(b.state!=='confirmed'||b.coverKey&&b.coverKey!==b.date+' '+b.time){
   if(!b.substituteAgent)return false;
   clearCover(b);b.history.push('Временный доступ закрыт.');return true;
  }
  if(startedService(b))return false;
  let changed=false;
  if(b.substituteAgent){
   if(!b.coverUntil)return false;
   const c=b.coverTeam?.find(x=>x.id===b.substituteAgent);
   const eligible=replacementCandidates({...b,staffIssue:true,substituteAgent:null},root,reverse).some(p=>p.id===b.substituteAgent);
   if(b.coverOpenedAt&&eligible)return false;
   const open=b.coverInviteAt+(c?.openSeconds??4)*1000;
   if(eligible&&at>=open&&open<b.coverUntil){
    b.coverOpenedAt=open;b.substituteAcceptedAt=open;b.agentAbsenceResolvedAt=open;b.agentAvailable=true;b.staffIssue=false;
    b.history.push(b.substituteAgent+' открыл встречу. Доступ только к этому диалогу. Ожидание бесплатно.');return true;
   }
   if(at<b.coverUntil&&eligible)return false;
   (b.skippedCover??=[]).push(b.substituteAgent);
   b.history.push(b.substituteAgent+': приглашение отозвано. Временный доступ закрыт.');clearCover(b);b.staffIssue=true;b.agentAvailable=false;changed=true;
  }
  const start=atTime(b.date,b.time);
  if(!b.staffIssue||replacementMode(b)!=='auto'||at<start-(b.agentAvailable===false?86400000:0)||at>=start+bookingLength(b)*60000)return changed;
  const c=replacementCandidates(b,root,reverse)[0];
  if(!c)return changed;
  inviteCover(b,c,at,false);return true;
 }
 function responseStage(state,b){if(b.state!=='pending')return '';const start=b.requestedAt||Date.now(),meeting=atTime(b.date,b.time),at=Date.now();const escalation=deadline(state.agent,start,meeting,25),reminder=deadline(state.agent,start,meeting,15);return escalation&&at>=escalation?'25 рабочих минут: заявка передана администратору':reminder&&at>=reminder?'15 рабочих минут: напоминание агенту':'Ответ агента — до 30 рабочих минут';}
 function reserveState(b){const until=atTime(b.date,b.time),at=Date.now(),holding=b.state==='confirmed'&&!b.noShowReview&&!b.serviceStartedAt&&!b.trialStartedAt;return holding&&((until-at<=10*60000&&until+bookingLength(b)*60000>at)||(b.delayed&&serviceFaultFor(b)&&b.clientReadyAt&&at>=until))?{places:1,total:readPolicy().paidCapacity}:null;}

 function link(page, hash) {
  const scenario = new URLSearchParams(location.search).get('scenario');
  const query=new URLSearchParams();if(scenario)query.set('scenario',scenario);if(otherView)query.set('demoAgent','kristy');
  return page + (query.toString()?'?'+query.toString():'') + '#' + hash;
 }
 window.BookingPreview = {bookingStartFunding,agentConfirmBookedStart,availablePaidMinutes,confirmedAbsence,agentAbsenceSummary,clientConfirmBookedStart,clientMarkReady,clientBookingProtection,clientMovePolicy,clientAppealNoShow,noShowProtectionForClient,standardNoShowAdvance,bookingPolicy:readPolicy,bookingAdvance,responseStage,bookingEligibility,clientPayBooking,clientCancelBooking,booking46Action,replacementMode,replacementCandidates,adminRole,canAdminEdit,reserveState,expertId,partnerName,otherView,get slotLength(){return slotLength;},labels,now,today,addDays,minutes,time,clone,same,active,bookingLength,bookingConflicts,visibleStatus,holdDescription,proposalDeadline,proposalDescription,needsOutcomeCheck,effective,availability,occupied,alternatives,dayRows,calendarEvents,calendarBookings,scheduleConflicts,actions,read,readPolicy,readForProfile,watch,perform,answerReschedule,approveRescheduleException,saveSchedule,savePrice,addProfile,removeProfile,hasLiveSession,emergencyRemove,clientDelayAction,resetClientConflict,inspectTransfer,transferProfile,addCity,defaultInterests,deadline,requestBooking,requestBookedStart,cancelOwnRequest,canRequest,weekOf,getWeek,changeWeek,pauseBookings,plainSchedule,link};
})();
