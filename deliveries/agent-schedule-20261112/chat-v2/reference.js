const reference = document.querySelector('.chat-v2-reference');
const find = selector => reference.querySelector(selector);
find('.demo-bar').hidden = new URLSearchParams(location.search).get('test') !== '1';
const workspace = find('.chat-layout');
const tabs = [...reference.querySelectorAll('[role="tab"]')];
const mobileLayout = window.matchMedia('(max-width: 600px)');
const bookingAlert = find('#next-booking-alert');
const chatList = find('.chat-list');
const messages = find('.messages');
const draft = find('#draft-message');
const demoTime = find('#demo-time');
const previewTime = new URLSearchParams(location.search).get('time');
if (['cover','funds-checkout','funds-expired','short-funds','funds-paused','funds-resumed','absent','await-reply','reply-paused','client-busy','delay','both-late','trial-bill','extension-blocked','early','reserve','ready','released','ongoing','starting','due','multiple','none','paused','ending','ended','extended','no-show-reminder','no-show-unclear','no-show-fallback','no-show','no-show-confirmed','no-show-disputed','no-show-expired'].includes(previewTime)) demoTime.value = previewTime;
let reserveLead=10, nsRules={};
try {
 const savedPolicy=JSON.parse(localStorage.getItem('confideline-integrated-settings-v2-chat')||'{}');
 nsRules=savedPolicy||{};
 if (Number.isInteger(Number(savedPolicy.paidCapacity)) && savedPolicy.paidCapacity>=0 && savedPolicy.paidCapacity<=5) find('#capacity-limit').value=String(savedPolicy.paidCapacity);
 if (Number.isInteger(Number(savedPolicy.reserveMinutes)) && savedPolicy.reserveMinutes>=0) reserveLead=Number(savedPolicy.reserveMinutes);
 if (['instant','agent'].includes(savedPolicy.confirmationMode)) find('#demo-confirmation').value=savedPolicy.confirmationMode;
 if (['none','advance','full'].includes(savedPolicy.paymentMode)) find('#demo-prepayment').value=savedPolicy.paymentMode;
} catch {}
const policyParams = new URLSearchParams(location.search);
if (['instant','agent'].includes(policyParams.get('confirmation'))) find('#demo-confirmation').value=policyParams.get('confirmation');
if (['none','no','advance','full'].includes(policyParams.get('prepayment'))) find('#demo-prepayment').value=policyParams.get('prepayment') === 'no' ? 'none' : policyParams.get('prepayment');
let importedBooking = null;
try {
  const requested = policyParams.get('booking');
  if (requested && /^\d+$/.test(requested)) {
    const shared = JSON.parse(localStorage.getItem('confideline-shared-agent-schedule-20261112-v3') || '{}');
    const candidates = [...(shared.entries || []), ...(shared.otherAgent?.entries || [])];
    importedBooking = candidates.find(item => String(item.id) === requested) || null;
  }
} catch {}
const demoError = find('#demo-error');
const initialThread = 'mikhail-vera';
const threads = new Map([
  [initialThread, {
    profile: 'Вера Ланская', client: 'Михаил К.', number: 83,
    history: [
      {text: 'Здравствуйте! Хочу обсудить один вопрос.', time: '14:49'},
      {text: 'Здравствуйте, Михаил. Расскажите, пожалуйста, подробнее.', time: '14:49', outgoing: true},
      {text: 'Спасибо. Хочу обсудить ещё один вопрос.', time: '14:49'},
    ],
  }],
  ['lidia-vera', {
    profile: 'Вера Ланская', client: 'Лидия М.', number: 96,
    history: [
      {text: 'Здравствуйте! Когда вам будет удобно поговорить?', time: '14:35'},
    ],
  }],
  ['lidia-alisa', {
    profile: 'Алиса Берг', client: 'Лидия М.', history: [], ping: true, pingTime: '14:46',
  }],
  ['pavel-alisa', {
    profile: 'Алиса Берг', client: 'Павел Н.', history: [], ping: true, pingTime: '14:50',
  }],
]);
const bookings = new Map();
const bookingStages = [
  {status: 'Ожидает подтверждения', action: 'Павел отправил заявку', at: '14:54'},
  {status: 'Ожидает оплаты', action: 'Агент подтвердил заявку', at: '14:55'},
  {status: 'Подтверждена', action: 'Клиент оплатил заявку', at: '14:56'},
  {status: 'Перенесена по согласию клиента', action: 'Клиент согласился на перенос', at: '14:57'},
  {status: 'Отменена', action: 'Отменить учебную запись', at: '14:58'},
];
const clockLabel = () => ({cover:'15:00','funds-checkout':'15:02','funds-expired':fundsDeadline(7),'short-funds':'15:00','funds-paused':'15:07','funds-resumed':'15:10','absent':'15:00','await-reply':'15:00','reply-paused':'15:02','client-busy':'15:00','delay':'15:05','both-late':'15:10','trial-bill':'15:30','extension-blocked':'15:25',early: '14:49', reserve:'14:50', ready:'15:00', released:'15:30', ongoing: '14:55', starting: '14:58', due: '15:00', multiple: '14:55', none: '15:00', paused:'14:55', ending:'15:25', ended:'15:30', extended:'15:30', 'no-show-reminder':'15:05','no-show-unclear':'15:10','no-show-fallback':'15:10','no-show':'15:10', 'no-show-confirmed':'15:10', 'no-show-disputed':'15:20', 'no-show-expired':'15:00'}[demoTime.value]);
let activeThread = initialThread;
let nextConversation = 101;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fundsLimit(){
 const n=Number(nsRules['Settings[paidSessionManualPauseSeconds]']);
 return Number.isSafeInteger(n)&&n>0?n:300;
}
function fundsDeadline(min){
 const s=Math.min(1800,min*60+fundsLimit());
 return '15:'+String(Math.floor(s/60)).padStart(2,'0')+(s%60?':'+String(s%60).padStart(2,'0'):'');
}
function isLive(id) {
  return id === initialThread && ['short-funds','funds-checkout','funds-paused','funds-resumed','ongoing','starting','due','multiple','none','paused','ending','extended'].includes(demoTime.value);
}

function placeAlert() {
  if (mobileLayout.matches && workspace.dataset.mobile === 'list') chatList.prepend(bookingAlert);
  else messages.before(bookingAlert);
}

function selectTab(tab, moveFocus = false) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  }
  if (moveFocus) tab.focus();
}

function openList(tabId) {
  workspace.dataset.mobile = 'list';
  placeAlert();
  selectTab(find(tabId), true);
}

function showConversation() {
  workspace.dataset.mobile = 'conversation';
  placeAlert();
}

function openThread(id) {
  activeThread = id;
  showConversation();
  renderConversation();
  renderLists();
  find('#conversation-title').focus();
}

function renderLists() {
  const chatRows = find('#chat-rows');
  const pingRows = find('#ping-rows');
  const waiting = [...threads].filter(([, thread]) => !thread.number && thread.ping);
  chatRows.replaceChildren();
  pingRows.replaceChildren();
  for (const [id, thread] of [...threads].filter(([, item]) => item.number).sort((a, b) => (b[1].lastActivity || 0) - (a[1].lastActivity || 0))) {
    const button = element('button', '', 'conversation-row');
    button.type = 'button';
    if (id === activeThread) button.setAttribute('aria-current', 'true');
    button.dataset.thread = id;
    const avatar = element('span', thread.client[0], 'avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const details = element('span');
    const lastMessage = thread.history.at(-1);
    const preview = lastMessage?.kind === 'system' ? 'Системное событие · ' + lastMessage.text : lastMessage?.text;
    details.append(element('strong', thread.client + ' · ' + thread.profile), element('small', preview));
    if (isLive(id)) details.append(element('span', 'Live', 'pill'));
    button.append(avatar, details, element('time', lastMessage?.time));
    chatRows.append(button);
  }
  for (const [id, thread] of waiting) {
    const button = element('button', '', 'conversation-row');
    button.type = 'button';
    button.dataset.thread = id;
    button.setAttribute('aria-label', 'Открыть диалог: ' + thread.client + ' · ' + thread.profile);
    const avatar = element('span', thread.client[0], 'avatar violet');
    avatar.setAttribute('aria-hidden', 'true');
    if (id === activeThread) button.setAttribute('aria-current', 'true');
    const details = element('span');
    details.append(element('strong', thread.client), element('small', 'Новый Ping'));
    button.append(avatar, details, element('time', thread.pingTime));
    pingRows.append(button);
  }
  find('#ping-empty').hidden = waiting.length !== 0;
}

function renderConversation() {
  const thread = threads.get(activeThread);
  find('#profile-initial').hidden = !thread;
  find('.session').hidden = !thread;
  find('.compose').hidden = !thread;
  if (!thread) {
    find('#conversation-title').textContent = 'Выберите разговор';
    find('#conversation-number').textContent = '';
    find('#related-booking').hidden = true;
    messages.replaceChildren(element('p', 'Выберите разговор.', 'empty'));
    return;
  }
  find('#profile-initial').textContent = thread.profile[0];
  find('#conversation-title').textContent = thread.profile + ' → ' + thread.client;
  find('#conversation-number').textContent = thread.number ? 'Разговор № ' + thread.number : 'Новый диалог';
  find('#session-label').textContent = isLive(activeThread) ? (demoTime.value === 'paused' ? 'Платная консультация · пауза' : 'Платная консультация') : 'Обычный чат';
  const booking = bookings.get(activeThread);
  const relatedBooking = find('#related-booking');
  relatedBooking.hidden = !booking && !policyParams.has('booking');
  if (booking) relatedBooking.textContent = 'Запись № ' + booking.number + ' · ' + (booking.status || bookingStages[booking.stage].status) + ' · Управление в разделе «Записи»';
  if (!booking && policyParams.has('booking')) {
    const id = policyParams.get('booking').slice(0,40);
    const duration = importedBooking?.durationMinutes || policyParams.get('duration');
    const state = importedBooking ? ({pending:'Ожидает согласия агента',processing:'Ожидает оплаты',confirmed:'Подтверждена'}[importedBooking.state] || 'Откройте запись для текущего статуса') : 'Откройте запись для текущего статуса';
    relatedBooking.textContent = 'Открыта запись № ' + id + (['15','30','45','60'].includes(String(duration)) ? ' · ' + duration + ' минут' : '') + ' · ' + state + ' · Управление в разделе «Записи»';
  }
  draft.value = thread.draft || '';
  find('#send-error').textContent = '';
  find('#send-status').textContent = '';
  draft.removeAttribute('aria-invalid');
  messages.replaceChildren();
  if (!thread.history.length) {
    messages.append(element('p', 'В этом диалоге пока нет сообщений.', 'empty'));
    return;
  }
  messages.append(element('div', '11.11.2026', 'day'));
  for (const message of thread.history) {
    if (message.kind === 'system') {
      const event = element('p', '', 'event system-event');
      event.append(element('span', 'Системное событие', 'system-label'), element('span', message.text), element('time', ' ' + message.time));
      messages.append(event);
      continue;
    }
    const bubble = element('article', '', message.outgoing ? 'bubble outgoing' : 'bubble');
    bubble.append(element('p', message.text), element('time', message.time));
    messages.append(bubble);
  }
  if (isLive(activeThread)) messages.append(element('p', '▶ Платная консультация началась', 'event'));
  messages.scrollTop = messages.scrollHeight;
}

for (const tab of tabs) {
  tab.addEventListener('click', () => openList('#' + tab.id));
  tab.addEventListener('keydown', event => {
    const index = tabs.indexOf(tab);
    const destination = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    selectTab(tabs[destination], true);
  });
}

chatList.addEventListener('click', event => {
  const button = event.target.closest('[data-thread]');
  if (button) openThread(button.dataset.thread);
});

find('#open-chats').addEventListener('click', () => openList('#tab-chats'));
find('#open-pings').addEventListener('click', () => openList('#tab-pings'));
draft.addEventListener('input', () => {
  threads.get(activeThread).draft = draft.value;
  find('#send-error').textContent = '';
  draft.removeAttribute('aria-invalid');
});
find('.compose').addEventListener('submit', event => {
  event.preventDefault();
  const text = draft.value.trim();
  const error = find('#send-error');
  if (!text) {
    draft.setAttribute('aria-invalid', 'true');
    error.textContent = 'Введите сообщение.';
    draft.focus();
    return;
  }
  if (demoError.checked) {
    demoError.checked = false;
    error.textContent = 'Сообщение не отправлено. Попробуйте ещё раз.';
    return;
  }
  const thread = threads.get(activeThread);
  const inPing = !thread.number && thread.ping;
  thread.history.push({text, time: clockLabel(), outgoing: true});
  thread.lastActivity = Date.now();
  thread.draft = '';
  renderLists();
  renderConversation();
  selectTab(find(inPing ? '#tab-pings' : '#tab-chats'));
  find('#send-status').textContent = 'Сообщение отправлено.';
  draft.focus();
});

function promoteToChat(thread) {
  if (thread.number) return;
  thread.number = nextConversation++;
  thread.ping = false;
}

find('#demo-no-thread').addEventListener('click', () => {
  activeThread = null;
  renderLists();
  renderConversation();
  find('#demo-feedback').textContent = 'Беседа не выбрана.';
});

find('#demo-client-reply').addEventListener('click', event => {
  const id = 'pavel-alisa';
  const thread = threads.get(id);
  promoteToChat(thread);
  thread.history.push({text:'Здравствуйте! Да, хочу поговорить.', time:clockLabel()});
  thread.lastActivity = Date.now();
  event.currentTarget.disabled = true;
  selectTab(find('#tab-chats'));
  openThread(id);
  find('#demo-feedback').textContent = 'Павел ответил. Разговор находится во вкладке «Чаты».';
});

find('#demo-booking').addEventListener('click', event => {
  const id = 'pavel-alisa';
  const thread = threads.get(id);
  const previous = bookings.get(id);
  const manual = find('#demo-confirmation').value === 'agent' && !find('#demo-agent-offer').checked;
  const money = find('#demo-prepayment').value;
  let stage = previous ? previous.stage + 1 : 0;
  if (previous?.stage === 0 && !manual) stage = money === 'none' ? 3 : 2;
  if (previous?.stage === 1 && money === 'none') stage = 3;
  const configured = bookingStages[stage];
  if (!configured) return;
  const step = {...configured};
  if (stage === 0) step.status = manual ? 'Ожидает согласия агента · 30 рабочих минут' : money === 'none' ? 'Подтверждена · без предоплаты' : 'Ожидает оплаты · 30 минут';
  if (stage === 1) step.status = money === 'none' ? 'Подтверждена · без предоплаты' : 'Ожидает оплаты · 30 минут';
  if (stage === 2) step.status = money === 'none' ? 'Подтверждена · оплата при старте' : money === 'full' ? 'Подтверждена · полная сумма зарезервирована' : 'Подтверждена · аванс оплачен';
  const moved = stage >= 3;
  const booking = {number: 302, date: moved ? '19 ноября' : '18 ноября', time: moved ? '16:00' : '15:00', end: moved ? '16:30' : '15:30', zone: 'Минск', stage, status:step.status};
  bookings.set(id, booking);
  promoteToChat(thread);
  const interval = booking.time + '–' + booking.end;
  const lastStage = stage === bookingStages.length - 1;
  const text = 'Запись № ' + booking.number + ' · ' + step.status + '. ' + booking.date + ', ' + booking.time + ' (' + booking.zone + '). '
    + (lastStage ? 'Интервал в графике освобождён: ' : 'Плановый интервал в графике: ') + interval + '.' + (stage === 0 ? (manual ? ' До согласия нет списания. Напомнить агенту через 15, администратору через 25 рабочих минут; ночь и перерывы исключены.' : ' Согласие агента уже есть. ' + (money === 'none' ? 'Предоплата не требуется.' : 'Оплатить в течение 30 минут.')) : '');
  thread.history.push({text, time: step.at, kind: 'system'});
  thread.lastActivity = Date.now();
  event.currentTarget.disabled = lastStage;
  event.currentTarget.textContent = stage === 0 ? (manual ? 'Агент подтвердил заявку' : money === 'none' ? 'Клиент согласился на перенос' : 'Клиент оплатил заявку') : stage === 1 && money === 'none' ? 'Клиент согласился на перенос' : bookingStages[stage + 1]?.action || 'Учебная запись отменена';
  selectTab(find('#tab-chats'));
  openThread(id);
  find('#demo-feedback').textContent = text;
});

let cover46=null;
function showCover46(limit,wait){
  const update=()=>{
    bookingAlert.replaceChildren();
    const txt=(tag,s)=>bookingAlert.append(element(tag,s));
    if(!limit){txt('strong','Платный чат отключён');return;}
    if(!cover46){
      cover46={until:Date.now()+30000,phase:'invite'};
      cover46.timer=setInterval(()=>{if(cover46?.phase==='invite')tick()},500);
    }
    const c=cover46;
    const btn=(parent,title,fn)=>{
      const el=element('button',title,'btn btn-default');el.type='button';
      el.addEventListener('click',fn);parent.append(el);return el;
    };
    const end=reason=>{
      if(cover46!==c)return;
      clearInterval(c.timer);clearTimeout(c.wait);clearTimeout(c.client);
      if(c.box){c.box.close();c.box.remove();c.box=null}
      c.phase='closed';c.result=reason;update();
    };
    function tick(){
      if(cover46!==c||c.phase!=='invite')return;
      if(Date.now()>=c.until){end('Срок приглашения истёк. Доступ закрыт.');return;}
      const timer=bookingAlert.querySelector('time');
      if(timer)timer.textContent='На открытие '+Math.ceil((c.until-Date.now())/1000)+' с';
    }
    if(c.phase==='closed'){
      txt('strong',c.result);
      if(!c.done)txt('span',nsRules.replacementMode==='manual'?'Администратор получил уведомление.':'Система ищет следующего агента.');
      btn(bookingAlert,'Повторить пример',()=>{cover46=null;update()});return;
    }
    if(c.phase!=='invite'){txt('strong','Встреча открыта · временный доступ');return;}
    txt('strong','Замена на одну встречу · 15:00–15:30');
    txt('span','Итальянский · отношения');txt('time','');tick();
    if(c.phase!=='invite')return;
    btn(bookingAlert,'Открыть встречу',()=>{
      if(Date.now()>=c.until||c.phase!=='invite'||cover46!==c){tick();return;}
      clearInterval(c.timer);c.phase='waiting';update();
      const box=c.box=document.createElement('dialog');box.className='cover46';box.setAttribute('aria-label','Консультация по записи');
      box.addEventListener('cancel',e=>e.preventDefault());reference.append(box);
      const title=element('h2','Анна С. · Алиса Берг');
      const status=element('p','Ждём подтверждения клиента. Время ожидания бесплатно.');status.setAttribute('role','status');
      const msg=element('p','Анна · перевод с итальянского\nХотела бы обсудить, как начать разговор с партнёром.','bubble');
      box.append(title,element('p','15:00–15:30 · Только эта встреча · 10 кредитов/мин'),msg,status);box.showModal();
      const fallback=()=>end('Запуск остановлен. Списаний нет. Доступ закрыт.');
      c.client=setTimeout(()=>{
        if(c.phase!=='waiting'||cover46!==c)return;
        status.textContent='Клиент согласен на замену и готов начать. Ожидание бесплатно.';
        btn(box,'Подтвердить готовность',e=>{
          e.currentTarget.remove();c.phase='ready';c.deadline=Date.now()+wait*1000;
          c.wait=setTimeout(fallback,wait*1000);
          status.textContent='До первого ответа списаний нет. На ответ '+wait+' с.';
          const area=element('textarea','');area.setAttribute('aria-label','Ответ клиенту');area.placeholder='Ответ клиенту';box.append(area);area.focus();
          const send=btn(box,'Отправить',()=>{
            if(!area.value.trim()||c.phase==='closed')return;
            if(c.phase==='ready'&&Date.now()>=c.deadline){fallback();return}
            if(c.phase==='ready'){
              clearTimeout(c.wait);c.phase='live';status.textContent='Консультация началась с первого ответа. Передача другому агенту закрыта.';
              btn(box,'Завершить встречу',()=>{c.done=true;end('Встреча завершена. Временный доступ закрыт.');});
            }
            area.before(element('p',area.value.trim(),'bubble'));area.value='';send.disabled=true;area.focus();
          });
          send.disabled=true;area.addEventListener('input',()=>send.disabled=!area.value.trim());
        });
      },1500);
    });
  };
  update();
}
function renderDemoTime() {
  const resume=demoTime.querySelector('option[value="funds-resumed"]');
  if(resume)resume.disabled=fundsLimit()<=180;
  if(demoTime.value==='funds-resumed'&&fundsLimit()<=180)demoTime.value='funds-expired';
  const activeElement = document.activeElement;
  renderLists();
  if (!activeElement?.isConnected) find('[aria-selected="true"]').focus();
  renderConversation();
  const state = demoTime.value;
  const limit = Number(find('#capacity-limit').value);
  const busy = Number(isLive(initialThread));
  const available = Math.max(0,limit-busy);
  const due = state === 'due' || state === 'ready';
  const minutes = {early:11, reserve:10, ongoing:5, starting:2, multiple:5, paused:5}[state];
  bookingAlert.replaceChildren();
  const act=(title,fn,root=bookingAlert)=>{
    const btn=element('button',title,'btn btn-default');
    btn.type='button';btn.addEventListener('click',fn);root.append(btn);
  };
  const jump=(label,key)=>act(label,()=>{demoTime.value=key;renderDemoTime()});
  const secs=Number(nsRules.firstReplySeconds||120);
  const wait=secs%60===0?secs/60+' мин':secs+' с';
  if(state==='cover'){showCover46(limit,secs);return;}
  if(cover46){clearInterval(cover46.timer);clearTimeout(cover46.wait);clearTimeout(cover46.client);cover46.box?.remove();cover46=null;}
  const cases={
    'absent':['Запись на эту смену закрыта','Подтверждён невыход агента. Предложения на это время недоступны по всем его анкетам. Существующие встречи сохранены для администратора.'],
    'await-reply':['Клиент на месте · ждёт первого ответа','Запуск подтверждён. Занято одно место. Пока агент не ответил, пробные минуты сохранены и списаний нет.'],
    'short-funds':['Встреча до 15:30','Отсчёт начался с первого ответа. Клиент может пополнить баланс прямо в чате.'],
    'funds-checkout':['Клиент перешёл к оплате · пауза до '+fundsDeadline(2),'Прошло 2 платные минуты. Место сохранено. Ждём, пока клиент продолжит разговор. Время паузы не оплачивается.'],
    'funds-paused':['Пауза на пополнение до '+fundsDeadline(7),'Прошло 7 платных минут. Списания остановлены, одно место занято. Клиент сам возобновит разговор. Повторный переход к оплате не меняет срок.'],
    'funds-expired':['Место освобождено в '+fundsDeadline(7),'Клиент не возобновил разговор. В расчёте 7 платных минут. Позднее зачисление не возобновляет сеанс.'],
    'funds-resumed':['Встреча продолжается до 15:30','Клиент пополнил баланс и продолжил разговор. Осталось 20 минут. За три минуты паузы списаний нет.'],
    'reply-paused':['Пауза · ответа нет '+wait,'Запуск остановлен. Замену подбирает система или назначает администратор. Клиент может ждать, перенести встречу или отказаться с полным возвратом. Списано 0.'],
    'delay':['Клиент ждёт с 15:00 · агент занят','У клиента приоритет. Ожидание бесплатно. Предыдущий разговор продолжается. Администратор получил сигнал о задержке. Замена на одну встречу — автоматически или по решению администратора, в зависимости от настроек записи.'],
    'both-late':['Клиент пришёл в 15:05 · ответ в 15:10','При свободном графике предложите 25 минут до 15:35. Если продлить окно нельзя, согласуйте остаток, перенос или полный возврат до начала услуги.'],
    'client-busy':['У клиента уже есть платная консультация','Второй запуск недоступен, в том числе во время пробы, паузы или восстановления связи. Клиент может закончить текущий разговор и вернуться к записи.'],
    'trial-bill':['30 минут · 3 пробные · 27 платных','27 × 10 = 270 кредитов. '+({none:'С баланса списано 270.',full:'Из резерва 300 освобождено 30.'}[find('#demo-prepayment').value]||'Аванс 60 зачтён. Доплата 210 кредитов.')],
    'extension-blocked':['Продлить нельзя · следующая запись','В 15:30 платная часть завершится. Перерыв и место следующего клиента сохраняем. Списаний за продление нет.']
  };
  if(cases[state]){
    const [title,note]=cases[state];
    bookingAlert.append(element('strong',title),element('span',note));
    if(state==='short-funds'){find('#session-label').textContent='Консультация до 15:30';jump('Клиент перешёл к оплате','funds-checkout');jump('Средства закончились','funds-paused');}
    if(state==='funds-checkout')find('#session-label').textContent='Пауза до '+fundsDeadline(2);
    if(state==='funds-expired')find('#session-label').textContent='Встреча завершена';
    if(state==='funds-paused'){
     find('#session-label').textContent='Пауза до '+fundsDeadline(7);
     if(fundsLimit()>180)jump('Клиент пополнил и продолжил','funds-resumed');
     jump('Время паузы истекло','funds-expired');
    }
    if(state==='funds-resumed')find('#session-label').textContent='Консультация · осталось 20 мин';
    if(state==='await-reply')jump('Нет ответа '+wait,'reply-paused');
    if(state==='absent'){const a=element('a','Затронутые встречи');a.href='../admin/partner.html?scenario=agent-absent#bookings';bookingAlert.append(a)}
    if(state==='delay'){const a=element('a','Открыть запись');a.href='../admin/partner.html?scenario=agent-delay#bookings';bookingAlert.append(a)}
    if(state==='reply-paused'||state==='await-reply')find('#session-label').textContent=state==='reply-paused'?'Пауза · списано 0':'До первого ответа · списано 0';
    return;
  }

  if (state.startsWith('no-show')) {
    const payment=find('#demo-prepayment').value;
    const rate=Math.min(Number(nsRules.noShowPercent??50),Number(nsRules.noShowMaximumPercent??100));
    const auto=Number(nsRules.noShowAuto??1)===1, manual=Number(nsRules.noShowManualReview??1)===1;
    const hours=Number(nsRules.reviewHours||24);
    const paid=payment==='full'?300:payment==='advance'?60:0;
    const kept=paid?Math.floor(60*rate+1e-8)/100:0;
    const result=paid?'Удержано '+kept+' из '+paid+' кредитов ('+rate+'% аванса 60). Снова доступно '+(paid-kept)+'.':'Предоплаты не было. Списано 0.';
    const refund=(paid?'Все '+paid+' кредитов снова доступны. ':'Списаний нет. ')+'Неявка не засчитана.';
    const view=state==='no-show'?auto?'no-show-confirmed':manual?'no-show-unclear':'no-show-fallback':state;
    const details={
      'no-show-reminder':['Клиенту отправлено напоминание','Ждём отметку «Я на месте». Место сохранено, оплата не началась.'],
      'no-show-confirmed':['Клиент не явился · закрыто автоматически','Агент был готов, чат доступен. '+result],
      'no-show-unclear':['На проверке у администратора','До решения удержания и отметки нет. Если за '+hours+' ч с начала нет решения, возвращаем всю сумму.'],
      'no-show-fallback':['Закрыто без удержания','Ручной разбор выключен. '+refund],
      'no-show-disputed':['Клиент оспорил решение', (manual?'Спор передан администратору. ':'Обращение в поддержке. ')+'Случай исключён из подсчёта. Уже введённый аванс сохраняется до решения в пределах исходного срока.'],
      'no-show-expired':['Срок первичного разбора истёк','Прошло '+hours+' ч с начала встречи. '+refund]
    };
    const [title,description]=details[view];
    bookingAlert.append(element('strong',title),element('span',description));
    if(view!=='no-show-reminder')bookingAlert.append(element('span','Резерв места снят.'));
    return;
  }

  if (['ending','ended','extended'].includes(state)) {
    const headline = state==='ending'?'До конца записи 5 минут':state==='extended'?'Клиент продлил встречу до 15:40':'Платная часть записи завершена';
    const note = state==='ending'?'Клиент видит доступное время и стоимость. Без его подтверждения оплата прекратится в 15:30.':state==='extended'?'Добавлено 10 минут по текущему тарифу. Проба и аванс повторно не применяются.':'В 15:30 оплата остановлена. Обычная переписка доступна.';
    bookingAlert.append(element('strong',headline),element('span',note));
    return;
  }
  if (!limit) {
    bookingAlert.append(element('strong','Платные консультации отключены'),element('span','Новые платные старты отключены. Действующие чужие чаты, включая паузу, не прерываются. Обычная переписка доступна.'));
    return;
  }
  if (state === 'none') return;
  if (state === 'released') {
    bookingAlert.append(element('strong','Окно записи закончилось'),element('span','Резерв снят. Итог зависит от подключения клиента и доступности чата. Само окончание времени не подтверждает неявку.'));
    return;
  }
  const beforeReserve = minutes>reserveLead;
  const remaining = Math.max(0,limit-busy-(state==='multiple'?2:1));
  const label = beforeReserve ? 'Резерв начнётся за '+reserveLead+' мин. до встречи' :
    due ? (busy>=limit?'Начало встречи задерживается':'Время встречи наступило') :
    'До встречи '+minutes+(minutes===2?' минуты':' минут');
  const note = beforeReserve ? 'Сейчас свободно мест: '+available+'. Нельзя продлить разговор за счёт последнего места для брони.' :
    (busy>=limit?'Первое свободное место — по записи. Ожидание бесплатно. Действующие чужие чаты, включая паузу, не прерываются.':
     (due?'Откройте запись для начала. ':'Место по записи сохранено. ')+
     (remaining ? 'Для других клиентов доступно мест: '+remaining : 'Новые платные чаты без записи недоступны.'));
  bookingAlert.append(element('strong',label),element('span','Сегодня, 15:00 · Алиса Берг · клиент Анна Р.'),element('span',note));
  if (state==='paused') bookingAlert.append(element('span','Пауза чужого чата сохраняется; принудительного завершения нет.'));
  if (state==='multiple') bookingAlert.append(element('span','Ещё 1 пересекающаяся запись. Проверьте обе встречи.'));
  const link=element('a','Открыть журнал записей');
  link.href='../admin/partner.html?demoAgent=kristy&scheduleView=agent#bookings';
  bookingAlert.append(link);
}
find('#capacity-limit').addEventListener('change',renderDemoTime);
mobileLayout.addEventListener('change', placeAlert);
demoTime.addEventListener('change', renderDemoTime);
window.addEventListener('pageshow', renderDemoTime);

for (const control of ['#demo-confirmation','#demo-prepayment','#demo-agent-offer']) find(control).addEventListener('change', () => {
  find('#demo-booking').disabled=false;
  find('#demo-booking').textContent='Павел отправил заявку';
  bookings.delete('pavel-alisa');
  renderDemoTime();
  find('#demo-feedback').textContent='Выбран новый пример условий. Существующие события переписки сохранены.';
});
