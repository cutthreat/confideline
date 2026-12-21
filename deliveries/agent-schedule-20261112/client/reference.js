const root = document.querySelector('.client-reference');
const find = selector => root.querySelector(selector);
const model = window.BookingPreview;
const booking46Query = new URLSearchParams(location.search);
var booking46ArrivalState=null;
const booking46Policy=model.bookingPolicy();
const booking46Confirmation=booking46Policy.confirmationMode;
const booking46Prepayment=booking46Query.get('scenario')==='after-start'&&!booking46Query.has('prepayment')?'no':booking46Policy.prepaymentMode;
const booking46Protection = () => model.noShowProtectionForClient?.('preview-client') || {active:false,count:0,threshold:2,windowDays:30};
const booking46Options = () => {
 const original=movingBookingId?model.readForProfile(bookingProfile).entries.find(b=>b.id===movingBookingId):null;
 const requested=original?booking46Mode(original):booking46Prepayment;
 return {durationMinutes:Number(find('#booking-duration').value),confirmationMode:original?.confirmationMode||booking46Confirmation,prepaymentMode:!original&&requested==='no'&&booking46Protection().active?'advance':requested};
};
const booking46Duration = booking => Number(booking?.durationMinutes) || 30;
const booking46Mode = booking => booking?.prepaymentMode || booking?.policySnapshot?.prepaymentMode || (booking?.paymentMode === 'after-start' ? 'no' : 'advance');
const booking46Money = (price,duration,mode,policy=booking46Policy) => {const total=price*duration,advance=Math.round(price*model.bookingAdvance(duration,policy)*100)/100;return {total,advance,due:mode==='no'?0:mode==='full'?total:advance,late:mode==='no'?0:Math.floor(advance*(policy.lateCancelPercent??50))/100};};
const booking46Terms = 'Полный возврат при отмене за 12 часов или в первые 30 минут после оплаты до начала. Позже удерживается 50% обычного аванса, в том числе при полном резерве. Без предоплаты удержания нет.';
if (new URLSearchParams(location.search).get('scenario') === 'client-conflict') model.resetClientConflict();
const configScenario = new URLSearchParams(location.search).get('scenario') || '';
const configSuffix = /^[a-z0-9-]{1,40}$/.test(configScenario) ? '-' + configScenario : '';
let buttonSettings = {};
try { buttonSettings = JSON.parse(localStorage.getItem('confideline-integrated-settings-v2-catalog' + configSuffix)) || {}; } catch (_) {}
const {defaults, actionLabels, isValid} = window.CatalogActionLabels;
const cardActions = Object.fromEntries(Object.entries(defaults).map(([status, preset]) => {
  const action = buttonSettings['action-' + status] || preset.action;
  const savedLabel = buttonSettings['caption-' + status];
  return [status, {
    action,
    label: isValid(savedLabel) ? savedLabel.trim() : actionLabels[action] || preset.label,
    url: buttonSettings['link-' + status] || ''
  }];
}));
const actionIcons = {chat:'fa-comment-o',wait:'fa-bell-o',booking:'fa-calendar-o',link:'fa-external-link'};
const catalog = find('#catalog-grid');
for (const profile of window.CatalogFilterFixtures) {
  catalog.insertAdjacentHTML('beforeend', window.CatalogExpertCard.render(profile));
  const action = cardActions[profile.status];
  const original = catalog.lastElementChild.querySelector('[data-card-action="chat"]');
  if (!action || action.action === 'none') { original.remove(); continue; }
  const label = document.createElement('span'); label.dataset.actionLabel = ''; label.textContent = action.label; label.title = action.label;
  const icon = original.querySelector('i'); icon.className = 'fa ' + (actionIcons[action.action] || actionIcons.chat);
  original.replaceChildren(icon, label, original.querySelector('.sr-only'));
  if (action.action === 'chat') continue;
  if (action.action === 'link') {
    let safe=/^\/(?![\/\\])\S*$/.test(action.url);
    if(!safe){try{safe=['http:','https:'].includes(new URL(action.url).protocol);}catch(_){}}
    if(!safe){original.remove();continue;}
    original.removeAttribute('data-card-action'); original.href = action.url;
    original.rel = 'noopener noreferrer'; continue;
  }
  const button = document.createElement('button');
  button.type = 'button'; button.className = original.className;
  button.dataset.cardAction = 'chat'; button.dataset.open = action.action;
  button.dataset.profileId = profile.id; button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-controls',action.action);
  button.replaceChildren(...original.childNodes); original.replaceWith(button);
}
const setCardActionLabel = (dialog, label, profileId = null) => {
  const selector = '[data-open="' + dialog + '"]' + (profileId ? '[data-profile-id="' + profileId + '"]' : '') + ' [data-action-label]';
  const target = find(selector);
  if (target) { target.textContent = label; target.title = label; }
};
const bookingForm = find('#booking-form');
const monthTitle = find('#booking-month');
const previousMonth = find('#month-previous');
const nextMonth = find('#month-next');
const zone = find('#booking-zone');
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (localZone && !Array.from(zone.options).some(o=>o.value===localZone)) zone.add(new Option(localZone,localZone));
if (localZone) zone.value=localZone;
const dayList = find('#booking-days');
const timeList = find('#booking-times');
const calendarToday = new Intl.DateTimeFormat('sv-SE', {timeZone:zone.value, year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const calendarDateAt = date => new Date(date + 'T12:00:00Z');
const addCalendarDays = (date, days) => {
  const value = calendarDateAt(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};
const monthStart = calendarDateAt(calendarToday.slice(0, 7) + '-01');
const monthTitleFor = date => {
  const value = new Intl.DateTimeFormat('ru', {month:'long', year:'numeric', timeZone:'UTC'}).format(date);
  return value.charAt(0).toUpperCase() + value.slice(1);
};
const afterLastDay = addCalendarDays(calendarToday, Math.ceil(model.readPolicy().horizonDays) + 1);
const months = [];
for (let date = monthStart; date.toISOString().slice(0,10) < afterLastDay; date = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1,12))) {
  months.push([date.toISOString().slice(0,7), monthTitleFor(date)]);
}
const dates = [];
for (let day = calendarToday; day < afterLastDay; day = addCalendarDays(day, 1)) dates.push(day);
const subscriptions = new Map();
let waitProfile = 'vera';
const calendarDate = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC'});
let selectedDay = calendarToday;
let monthIndex = 0;
let selectedInstant = null;
let bookingProfile = 'alisa';
let currentBookingId = null;
let creatingBooking = false;
let movingBookingId = null;
let displayedQuote = null;
let slotIndex = new Map();
let trigger = null;

// The preview settings and the catalogue run on separate local ports. Only the
// explicitly defined mock channel flags are exchanged with the other preview.
const channelOrigin = location.origin;
const channelScenario = new URLSearchParams(location.search).get('scenario') || '';
const channelQuery = /^[a-z0-9-]{1,40}$/.test(channelScenario) ? '?scenario=' + encodeURIComponent(channelScenario) : '';
const channelFrame = document.createElement('iframe');
channelFrame.hidden = true;
channelFrame.title = 'Настройки уведомлений';
channelFrame.src = '../settings-mockup/channel-bridge.html' + channelQuery;
document.body.append(channelFrame);
let frameReady = false;
let channelRequest = 0;
const pendingChannelRequests = new Map();
channelFrame.addEventListener('load', () => { frameReady = true; });
window.addEventListener('message', event => {
  if (event.origin !== channelOrigin || event.source !== channelFrame.contentWindow || event.data?.type !== 'availability-channels') return;
  const pending = pendingChannelRequests.get(event.data.requestId);
  if (!pending) return;
  pendingChannelRequests.delete(event.data.requestId);
  clearTimeout(pending.timeout);
  pending.resolve(event.data.error ? null : event.data);
});
function getChannels() {
  return new Promise(resolve => {
    const requestId = ++channelRequest;
    const timeout = setTimeout(() => { pendingChannelRequests.delete(requestId); resolve(null); }, 2500);
    pendingChannelRequests.set(requestId, {resolve, timeout});
    const send = () => channelFrame.contentWindow.postMessage({type: 'get-availability-channels', requestId}, channelOrigin);
    if (frameReady) send(); else channelFrame.addEventListener('load', send, {once: true});
  });
}
find('#wait-settings').href += channelQuery;
find('#wait-active-settings').href += channelQuery;

const local = (instant, options) => new Intl.DateTimeFormat('ru', {timeZone: zone.value, ...options}).format(instant);
const timeLabel = instant => local(instant, {hour: '2-digit', minute: '2-digit'});
const dateLabel = instant => local(instant, {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
const zoneLabel = () => zone.selectedOptions[0].textContent;
const slotsForDay = day => slotIndex.get(day) || [];
const dateInZone = (instant, timeZone) => new Intl.DateTimeFormat('sv-SE', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).format(instant);
const bookingInstant = booking => new Date(booking.date + 'T' + booking.time + ':00+03:00');
const creditWord = value => { const n=Number(value); if(!Number.isInteger(n))return 'кредита'; const last=Math.abs(n)%100; if(last>=11&&last<=14)return 'кредитов'; return last%10===1?'кредит':last%10>=2&&last%10<=4?'кредита':'кредитов'; };
const ownBookings = (state, profileId) => state.entries.filter(item => item.previewClient && item.profile === profileId && (model.active(item)||Boolean(item.noShowReview||item.noShowDecision||item.startOutcome)));
const ownBooking = (state, profileId) => { const records=ownBookings(state,profileId); return currentBookingId === null ? records[0] : records.find(item=>item.id===currentBookingId); };
function updateCardLabels(state) {
  if(Number.isFinite(state.previewBalance))find('#user-balance-in-header').textContent=state.previewBalance.toFixed(2);
  for (const button of root.querySelectorAll('[data-open="booking"][data-profile-id]')) {
    const profileState = model.readForProfile(button.dataset.profileId);
    const profile = profileState.profiles.find(item => item.id === button.dataset.profileId);
    button.hidden = !profile;
    const fixture=window.CatalogFilterFixtures.find(item=>item.id===button.dataset.profileId);
    setCardActionLabel('booking', cardActions[fixture?.status]?.label || actionLabels.booking, button.dataset.profileId);
  }
}
function buildSlots() {
  const state = model.readForProfile(bookingProfile);
  slotIndex = new Map();
  updateCardLabels(state);
  if (!state.profiles.some(item => item.id === bookingProfile)) return;
  const end = Date.parse(afterLastDay + 'T23:59:00+03:00');
  const options=booking46Options(), length=options.durationMinutes;
  const replyAt = options.confirmationMode==='manual' ? model.deadline(state.agent, Date.now(), end) : Date.now();
  if (!replyAt) return;
  for (let date = addCalendarDays(calendarToday, -1); date <= afterLastDay; date = addCalendarDays(date, 1)) {
    const rule = model.effective(state.agent, date);
    const step=15;
    for (let start = Math.ceil(model.minutes(rule.from) / step) * step;
         rule.enabled && start + length <= model.minutes(rule.to); start += step) {
      const value = model.time(start);
      const instant = new Date(date + 'T' + value + ':00+03:00');
      const stages=(options.prepaymentMode==='no'?0:30)+10;
      const earliest=Math.max(Date.now()+30*60000,replyAt+stages*60000);
      if (+instant < earliest || +instant > Date.now()+14*86400000 || !model.canRequest(state.agent,date) || model.availability(state.agent,null,date,start,length) || model.occupied(state.entries,date,start,movingBookingId,length).length) continue;
      if(model.bookingEligibility?.(state.agent,date,start,options)?.error)continue;
      const localDay = dateInZone(instant, zone.value);
      if (localDay < calendarToday || localDay >= afterLastDay) continue;
      if (!slotIndex.has(localDay)) slotIndex.set(localDay, []);
      slotIndex.get(localDay).push(instant.toISOString());
    }
  }
}

function choice(label, name, value, checked) {
  const wrapper = document.createElement('label');
  wrapper.className = 'choice';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = name;
  input.value = value;
  input.checked = checked;
  const caption = document.createElement('span');
  caption.textContent = label;
  wrapper.append(input, caption);
  return wrapper;
}

function renderDays(focusDay) {
  const [month, title] = months[monthIndex];
  const start = new Date(month + '-01T12:00:00Z');
  const [year, monthNumber] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const leading = (start.getUTCDay() + 6) % 7;
  monthTitle.textContent = title;
  previousMonth.setAttribute('aria-disabled', String(monthIndex === 0));
  nextMonth.setAttribute('aria-disabled', String(monthIndex === months.length - 1));
  dayList.replaceChildren();
  for (let index = 0; index < leading + count; index += 7) {
    const row = document.createElement('tr');
    for (let column = 0; column < 7; column++) {
      const day = index + column - leading + 1;
      const cell = document.createElement('td');
      if (day >= 1 && day <= count) {
        const date = month + '-' + String(day).padStart(2, '0');
        const past = date < calendarToday;
        const available = !past && slotsForDay(date).length > 0;
        const button = document.createElement('button');
        button.type = 'button';
        button.disabled = past;
        button.className = 'calendar-day';
        button.dataset.date = date;
        button.dataset.available = String(available);
        button.setAttribute('aria-pressed', String(date === selectedDay));
        const status = past ? 'дата прошла' : available ? 'есть свободное время' : 'свободного времени нет';
        button.setAttribute('aria-label', calendarDate.format(new Date(date + 'T12:00:00Z')) + ', ' + status);
        button.tabIndex = date === selectedDay ? 0 : -1;
        button.textContent = String(day);
        cell.append(button);
      }
      row.append(cell);
    }
    dayList.append(row);
  }
  if (focusDay) dayList.querySelector('[data-date="' + focusDay + '"]')?.focus();
}

function renderTimes() {
  timeList.replaceChildren();
  const slots = slotsForDay(selectedDay);
  const unavailable = Boolean(selectedInstant && !slots.includes(selectedInstant));
  if (unavailable) {
    const previous=choice(timeLabel(new Date(selectedInstant))+' · недоступно','slot',selectedInstant,true);
    previous.querySelector('input').disabled=true;
    timeList.append(previous);
  }
  for (const value of slots) {
    const instant = new Date(value);
    timeList.append(choice(timeLabel(instant), 'slot', value, value === selectedInstant));
  }
  const empty = find('#booking-empty');
  empty.hidden = slots.length !== 0 && !unavailable;
  empty.textContent = unavailable ? 'Выбранное время больше недоступно. Выберите другое.' : slots.length ? '' : 'В этот день свободного времени нет. Выберите другой день.';
  updateBookingReview();
}

function updateBookingReview() {
  const available=Boolean(selectedInstant&&slotsForDay(selectedDay).includes(selectedInstant));
  bookingForm.querySelector('[type=submit]').disabled = !available;
  find('#booking-summary').textContent = selectedInstant
    ? dateLabel(new Date(selectedInstant)) + ' · ' + zoneLabel() + (available?'':' · время недоступно')
    : 'Выберите дату и время.';
  updateBooking46Quote();
  updateBooking46R5Protection();
}

function showBooking() {
  const state = model.readForProfile(bookingProfile);
  const profile = state.profiles.find(item => item.id === bookingProfile);
  const records = ownBookings(state, bookingProfile);
  if (!creatingBooking && records.length > 1 && currentBookingId == null) {
    find('#booking-title').textContent = 'Ваши записи';
    find('#booking-profile-name').textContent = profile?.name || 'Эксперт';
    find('#booking-unavailable').hidden = true;
    bookingForm.hidden = true; find('#booking-result').hidden = true;
    const list=find('#booking-list-items'); list.replaceChildren();
    records.slice().sort((x,y)=>bookingInstant(x)-bookingInstant(y)).forEach(record=>{
      const button=document.createElement('button');
      button.type='button'; button.className='btn btn-default';
      const label=document.createElement('span'); label.textContent=dateLabel(bookingInstant(record))+' · '+record.acceptedPrice+' '+creditWord(record.acceptedPrice)+'/мин · '+({pending:'Ожидает подтверждения',processing:'Ожидает оплаты',confirmed:'Подтверждена'}[record.state] || model.labels[record.state]);
      const arrow=document.createElement('span'); arrow.setAttribute('aria-hidden','true'); arrow.textContent='›';
      button.append(label,arrow);
      button.addEventListener('click',()=>{currentBookingId=record.id;showBooking();find('#booking-result h3').focus();});
      list.append(button);
    });
    find('#booking-list').hidden=false; find('#booking-list [data-new-booking]').hidden=model.readPolicy().paidCapacity===0; return;
  }
  find('#booking-list').hidden=true;
  const booking = creatingBooking ? null : (ownBooking(state, bookingProfile) || state.entries.find(item=>item.previewClient&&item.profile===bookingProfile&&item.state==='cancelled'&&(item.id===currentBookingId||item.transferConflict)));
  const missingSelected = !creatingBooking && currentBookingId !== null && !booking;
  if (missingSelected) { find('#booking-list').hidden=true; bookingForm.hidden=true; find('#booking-result').hidden=true; find('#booking-unavailable-copy').textContent='Запись изменилась. Откройте актуальный список.'; find('#booking-stale-list').hidden=false; find('#booking-unavailable').hidden=false; return; }
  currentBookingId = booking?.id ?? null;
  movingBookingId = null;
  find('#booking-duration').disabled=false;
  find('#booking46-action-status').textContent='';
  find('#booking-unavailable-copy').textContent='Запись на платную консультацию сейчас недоступна.'; find('#booking-stale-list').hidden=true;
  const unavailable = !booking && model.readPolicy().paidCapacity === 0;
  find('#booking-unavailable').hidden = !unavailable;
  if (unavailable) { bookingForm.hidden = true; find('#booking-result').hidden = true; find('#booking-title').textContent = 'Запись на консультацию'; find('#booking-profile-name').textContent = profile?.name || 'Эксперт'; return; }
  find('#booking-title').textContent = booking ? 'Ваша запись' : 'Забронировать время';
  find('#booking-profile-name').textContent = profile?.name || 'Эксперт';
  find('#booking-price').textContent = (profile?.price ?? 10) + ' ' + creditWord(profile?.price ?? 10) + '/мин';
  const policy=booking?.policySnapshot || model.readPolicy();
  const paymentMode=booking?.paymentMode || policy.paymentMode || state.paymentMode;
  find('#booking-cancel-terms').textContent=booking46Terms;
  find('#booking46-no-show-terms').textContent=booking46NoShowTerms(policy);
  find('#booking46-policy-copy').textContent=booking46Terms+' '+booking46NoShowTerms(policy);
  const effectivePrepayment=booking46Options().prepaymentMode;
  find('#booking-confirmation-terms').textContent=booking46Confirmation==='manual'?'Агент отвечает за 30 рабочих минут. До согласия оплаты нет. '+(effectivePrepayment==='no'?'Предоплата не требуется.':'После согласия на оплату даётся 30 минут.'):'Время уже согласовано по графику. '+(effectivePrepayment==='no'?'Предоплата не требуется.':'Завершите оформление в течение 30 минут. После этого встреча будет подтверждена.');
  if (!booking) displayedQuote = {price:profile?.price ?? 10, mode:paymentMode, prepaymentMode:booking46Options().prepaymentMode, policy:JSON.stringify(policy)};
  bookingForm.hidden = Boolean(booking);
  find('#booking-form-back').hidden = !creatingBooking || !records.length;
  find('#booking-result [data-new-booking]').hidden = model.readPolicy().paidCapacity===0;
  find('#booking-result').hidden = !booking;
  find('#booking-delay-options').hidden = !booking?.delayed || booking.state!=='confirmed';
  find('#booking-delay-move').hidden = policy.rescheduleMode==='disabled';
  find('#booking-delay-move').textContent = policy.rescheduleMode==='manual'?'Обратиться в поддержку':'Выбрать другое время';
  find('#booking-delay-cancel-confirm').hidden = true;
  find('#booking-form [type=submit]').textContent = booking46Confirmation==='manual'?'Отправить заявку':effectivePrepayment==='no'?'Подтвердить запись':'Перейти к оплате';
  const proposal = booking?.proposal;
  find('#booking-proposal').hidden = !proposal;
  if (proposal) {
    const time = bookingInstant(proposal);
    find('#booking-proposal-time').textContent = dateLabel(time) + ' · ' + zoneLabel() +
      (proposal.needsAdminApproval && !proposal.adminApprovedAt
        ? '. После вашего согласия новое время будет подтверждено дополнительно. До подтверждения действует прежнее время. Цена и аванс сохранятся.'
        : '. До вашего согласия действует прежнее время. Цена и аванс сохранятся.');
    for (const button of root.querySelectorAll('[data-booking-answer]')) {button.disabled = Boolean(proposal.acceptedAt||proposal.awaitAgent);button.hidden=!!proposal.awaitAgent;}
    if(proposal.awaitAgent)find('#booking-proposal-time').textContent=dateLabel(time)+' · '+zoneLabel()+'. Ждём ответа агента до '+dateLabel(new Date(proposal.expiresAt))+'. До подтверждения действует прежнее время.';
    if (proposal.acceptedAt) find('#booking-proposal-time').textContent = dateLabel(time) + ' · Время уточняется.';
  }
  if (booking) {
    find('#booking-result h3').textContent = booking.delayed ? 'Начало встречи задерживается' : ({pending:'Ожидает подтверждения', processing:booking.prepaymentMode==='full'?'Ожидает резервирования кредитов':'Ожидает оплаты', confirmed:'Запись подтверждена',cancelled:'Встреча отменена'})[booking.state] || model.labels[booking.state];
    find('#booking-result-time').textContent = (profile?.name || 'Эксперт') + ' · ' + dateLabel(bookingInstant(booking)) + ' · ' + zoneLabel();
    find('#booking-result-due').textContent = booking.state === 'pending' ? 'Ответ до ' + dateLabel(new Date(booking.deadlineAt)) + '.' : booking.state==='cancelled' ? (booking.refundStatus==='complete'?'На ваш баланс возвращено '+booking.refundAmount+' '+creditWord(booking.refundAmount)+'.':booking.refundStatus==='processing'?'Возврат неиспользованного аванса в обработке.':'Дополнительных списаний нет.') : booking.deadline;
    if(booking.state==='confirmed'&&booking.substituteAgent)find('#booking-result-due').textContent=booking.coverOpenedAt?'К встрече подключился другой консультант. Цена и диалог сохранены. Вы можете отказаться без потерь.':'Подключаем другого консультанта. Ожидание бесплатно. Вы можете перенести или отменить встречу без потерь.';
    else if(booking.state==='confirmed'&&booking.staffIssue)find('#booking-result-due').textContent='Ищем свободного консультанта. Ожидание бесплатно. Доступны перенос или полный возврат.';
    find('#booking-result-price').textContent = booking.acceptedPrice + ' ' + creditWord(booking.acceptedPrice) + ' за минуту.' + (booking.advancePaid && Number.isFinite(booking.advanceAmount) ? ' Аванс: ' + booking.advanceAmount + ' ' + creditWord(booking.advanceAmount) + '.' : '');
    find('#booking-cancel-request').hidden = booking.state !== 'pending';
    find('#booking-back-list').hidden = records.length < 2;
    find('#booking-start-confirm').hidden = true; find('#booking-result-actions').hidden = false;
    find('#booking-start-request').hidden = true;
    find('#booking-start-status').textContent = booking.startRequest ? 'Запрос отправлен. Платное время начнётся после подтверждения эксперта.' : '';
    if(booking.delayed) find('#booking-delay-message').textContent = booking.clientChoice==='wait' ? 'Вы решили подождать. Сообщим, когда эксперт сможет начать. Время ожидания не оплачивается.' : booking.proposal?.awaitAgent ? 'Ваше предложение отправлено. Сообщим, когда время будет подтверждено. Прежняя цена сохранится.' : (policy.rescheduleMode==='disabled'?'Эксперт сможет подключиться позже. Вы можете подождать или отменить встречу. Время ожидания не оплачивается.':policy.rescheduleMode==='manual'?'Эксперт сможет подключиться позже. Вы можете подождать, обратиться в поддержку или отменить встречу. Время ожидания не оплачивается.':'Эксперт сможет подключиться позже. Вы можете подождать, выбрать другое время или отменить встречу. Время ожидания не оплачивается; цена останется прежней.');
    updateBooking46Result(booking);
  } else {
    buildSlots();
    if (!slotsForDay(selectedDay).length) {
      selectedDay = dates.find(day => day.startsWith(months[monthIndex][0]) && slotsForDay(day).length) || dates.find(day => slotsForDay(day).length) || calendarToday;
      monthIndex = Math.max(0, months.findIndex(([month]) => selectedDay.startsWith(month)));
    }
    renderDays();
    renderTimes();
  }
}
let channelRender = 0;
async function showWait(cancelled = false) {
  const renderId = ++channelRender;
  const subscription = subscriptions.get(waitProfile);
  const profile = window.CatalogFilterFixtures.find(item=>item.id===waitProfile);
  find('#wait-profile-name').textContent = profile?.name || 'Эксперт';
  find('#wait-title').textContent = profile?.status === 'offline' ? 'Уведомить, когда появится онлайн?' : 'Уведомить, когда освободится?';
  find('#wait-form').hidden = subscription || cancelled;
  find('#wait-active').hidden = !subscription;
  find('#wait-cancelled').hidden = !cancelled;
  find('#wait-until').textContent = subscription ? 'Подписка действует до ' + dateLabel(subscription.deadline) + ' · ' + zoneLabel() + '.' : '';
  setCardActionLabel('wait', cardActions[profile?.status]?.label || 'Уведомить меня', waitProfile);
  if (cancelled) return;
  const confirm = find('#wait-confirm');
  confirm.hidden = false; confirm.disabled = true;
  find('#wait-settings').hidden = true;
  find('#wait-active-settings').hidden = true;
  find('#wait-description').textContent = 'Проверяем доступные способы уведомления…';
  find('#wait-channel-message').textContent = '';
  find('#wait-active-channel-message').textContent = '';
  if(profile?.status==='online' && !subscription){find('#wait-description').textContent='Эксперт уже доступен. Вы можете написать ему в чат.';confirm.hidden=true;return;}
  const channels = await getChannels();
  if (renderId !== channelRender) return;
  if (!channels) {
    find(subscription ? '#wait-active-channel-message' : '#wait-channel-message').textContent = 'Не удалось проверить настройки уведомлений. Закройте окно и попробуйте ещё раз.';
    find('#wait-description').textContent = '';
  } else if (!channels.allowed.length) {
    find(subscription ? '#wait-active-channel-message' : '#wait-channel-message').textContent = subscription
      ? 'Доставка временно недоступна. Ожидание сохранится до указанного срока.'
      : 'Уведомления сейчас недоступны.';
    find('#wait-description').textContent = '';
  } else if (!channels.selected.length) {
    find(subscription ? '#wait-active-channel-message' : '#wait-channel-message').textContent = subscription
      ? 'Доставка временно недоступна. Включите способ уведомления до окончания ожидания.'
      : 'Выберите способ уведомления в настройках, затем подтвердите ожидание.';
    find(subscription ? '#wait-active-settings' : '#wait-settings').hidden = false;
    find('#wait-description').textContent = '';
  } else {
    find('#wait-description').textContent = 'Сообщим, когда эксперт снова будет доступен. Ожидание действует ' + model.readPolicy().waitingDays + ' дней.';
    if (!subscription) confirm.disabled = false;
  }
}

function openBookingFor(button) {
  trigger = button;
  bookingProfile = button.dataset.profileId; selectedInstant = null; currentBookingId = null; movingBookingId = null; creatingBooking = false;
  find('#booking-error').hidden = true;
  find('#booking-proposal-message').hidden = true;
  showBooking();
  find('#booking').showModal();
  find('#booking .modal-title').focus();
}
find('#booking-back-list').addEventListener('click',()=>{currentBookingId=null;creatingBooking=false;showBooking();find('#booking-list-title').focus();});
find('#booking-stale-list').addEventListener('click',()=>{currentBookingId=null;creatingBooking=false;showBooking();find('#booking-title').focus();});
root.querySelectorAll('[data-new-booking]').forEach(button=>button.addEventListener('click',()=>{creatingBooking=true;currentBookingId=null;selectedInstant=null;showBooking();find('#booking-month').focus();}));
find('#booking-form-back').addEventListener('click',()=>{creatingBooking=false;currentBookingId=null;showBooking();find('#booking-title').focus();});
find('#booking-start-request').addEventListener('click',()=>{
  const booking=ownBooking(model.readForProfile(bookingProfile),bookingProfile); if(!booking)return;
  const early=bookingInstant(booking).getTime()>Date.now();
  find('#booking-start-confirm-copy').textContent=early?'Предложить эксперту начать раньше? Пока он не подтвердит, платное время не идёт. Цена и аванс сохраняются по выбранной записи.':'Отправить запрос эксперту? Платное время начнётся после его подтверждения по условиям выбранной записи.';
  find('#booking-start-confirm').hidden=false;find('#booking-result-actions').hidden=true;find('#booking-start-request').hidden=true;find('#booking-start-back').focus();
});
find('#booking-start-back').addEventListener('click',()=>{find('#booking-start-confirm').hidden=true;find('#booking-result-actions').hidden=false;find('#booking-start-request').hidden=false;find('#booking-start-request').focus();});
find('#booking-start-confirm-button').addEventListener('click',()=>{
  const result=model.requestBookedStart(currentBookingId,bookingProfile);
  if(result.error){find('#booking-start-status').textContent=result.error;return;}
  showBooking();find('#booking-start-status').focus();
});
for (const button of root.querySelectorAll('[data-booking-answer]')) button.addEventListener('click', () => {
  const booking = ownBooking(model.readForProfile(bookingProfile), bookingProfile);
  if (!booking?.proposal) return;
  const accept = button.dataset.bookingAnswer === 'accept';
  const result = model.answerReschedule(booking.id, accept, booking.proposal.id, bookingProfile);
  showBooking();
  const notice = find('#booking-proposal-message');
  notice.hidden = false;
  notice.textContent = result.error || (result.deferred ? 'Согласие принято. Уточняем новое время.' :
    accept ? 'Время записи изменено.' : 'Прежнее время сохранено.');
  find('#booking-result h3').focus();
});
root.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', event => {
  event.stopPropagation();
  trigger = button;
  if (button.dataset.open === 'booking') { openBookingFor(button); return; }
  const dialog = find('#wait');
  waitProfile = button.dataset.profileId; showWait();
  dialog.showModal();
  dialog.querySelector('.modal-title').focus();
}));
root.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('close', () => {
  if (!root.querySelector('dialog[open]')) trigger?.focus();
}));
root.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
find('#wait-booking').addEventListener('click', event => {
  event.preventDefault();
  bookingProfile = trigger?.dataset.profileId || 'vera';
  selectedInstant = null;
  currentBookingId = null;
  movingBookingId = null;
  find('#booking-error').hidden = true;
  find('#wait').close();
  showBooking();
  find('#booking').showModal();
  find('#booking .modal-title').focus();
});

function stepMonth(offset) {
  const target = monthIndex + offset;
  if (!months[target]) return;
  monthIndex = target;
  const [month] = months[monthIndex];
  selectedDay = dates.find(date => date.startsWith(month) && slotsForDay(date).length) || month + '-01';
  selectedInstant = null;
  renderDays();
  renderTimes();
}
previousMonth.addEventListener('click', () => stepMonth(-1));
nextMonth.addEventListener('click', () => stepMonth(1));
dayList.addEventListener('click', event => {
  const date = event.target.closest('[data-date]')?.dataset.date;
  if (!date || date < calendarToday) return;
  selectedDay = date;
  selectedInstant = null;
  renderDays(date);
  renderTimes();
});
dayList.addEventListener('keydown', event => {
  const button = event.target.closest('[data-date]');
  const offset = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[event.key];
  if (!button || offset === undefined) return;
  event.preventDefault();
  const target = new Date(button.dataset.date + 'T12:00:00Z');
  target.setUTCDate(target.getUTCDate() + offset);
  const date = target.toISOString().slice(0, 10);
  const next = dayList.querySelector('[data-date="' + date + '"]');
  if (!next || next.disabled) return;
  dayList.querySelector('[tabindex="0"]').tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});
zone.addEventListener('change', () => {
  const chosen = selectedInstant;
  buildSlots();
  if (chosen) {
    const newDay = dateInZone(new Date(chosen), zone.value);
    if (dates.includes(newDay)) {
      selectedDay = newDay;
      selectedInstant = chosen;
      monthIndex = Math.max(0, months.findIndex(([month]) => newDay.startsWith(month)));
    }
  }
  renderDays();
  renderTimes();
  if (currentBookingId && !movingBookingId) showBooking();
});
timeList.addEventListener('change', event => {
  selectedInstant = event.target.value;
  updateBookingReview();
});
bookingForm.addEventListener('submit', event => {
  event.preventDefault();
  if(movingBookingId && selectedInstant){
    const stamp=model.now(new Date(selectedInstant).getTime());
    const result=model.clientDelayAction(movingBookingId,'reschedule',{date:stamp.slice(0,10),time:stamp.slice(11,16)},bookingProfile);
    if(result.error){find('#booking-error').textContent=result.error;find('#booking-error').hidden=false;buildSlots();renderDays();renderTimes();return;}
    movingBookingId=null;find('#booking-error').hidden=true;showBooking();find('#booking-result h3').focus();return;
  }
  if (!selectedInstant || currentBookingId) return;
  if(model.clientBookingProtection?.().blocked){updateBooking46R5Protection();return;}
  const current = model.readForProfile(bookingProfile);
  const profile = current.profiles.find(item => item.id === bookingProfile);
  const policy = model.readPolicy(), paymentMode = policy.paymentMode || current.paymentMode;
  if (profile && ((profile.price ?? 10) !== displayedQuote.price || paymentMode !== displayedQuote.mode || booking46Options().prepaymentMode !== displayedQuote.prepaymentMode || JSON.stringify(policy) !== displayedQuote.policy)) {
    find('#booking-error').textContent = 'Цена или условия оплаты изменились. Проверьте их перед отправкой заявки.';
    find('#booking-error').hidden = false;
    displayedQuote = {price:profile.price ?? 10, mode:paymentMode, prepaymentMode:booking46Options().prepaymentMode, policy:JSON.stringify(policy)};
    find('#booking-price').textContent = displayedQuote.price + ' кредитов/мин';
    updateBooking46Quote();
    return;
  }
  const stamp = model.now(new Date(selectedInstant).getTime());
  const result = model.requestBooking(bookingProfile, stamp.slice(0,10), stamp.slice(11,16), booking46Options());
  if (result.error) {
    const error = find('#booking-error');
    error.textContent = result.error;
    error.hidden = false;
    buildSlots(); renderDays(); renderTimes();
    return;
  }
  find('#booking-error').hidden = true;
  creatingBooking = false; currentBookingId = result.booking.id;
  updateCardLabels(result.state);
  showBooking();
  find('#booking-result h3').focus();
});
find('#booking-cancel-request').addEventListener('click', () => {
  if (!currentBookingId) return;
  const result = model.cancelOwnRequest(currentBookingId,bookingProfile);
  if (result.error) { showBooking(); return; }
  currentBookingId = null;
  selectedInstant = null;
  updateCardLabels(result.state);
  find('#booking').close();
});
find('#booking-delay-wait').addEventListener('click',()=>{
  const result=model.clientDelayAction(currentBookingId,'wait',{},bookingProfile);
  if(!result.error)showBooking();else find('#booking-delay-message').textContent=result.error;
});
find('#booking-delay-move').addEventListener('click',()=>{
  const booking=model.readForProfile(bookingProfile).entries.find(item=>item.id===currentBookingId);
  const rescheduleMode=booking?.policySnapshot?.rescheduleMode || model.readPolicy().rescheduleMode;
  if(model.clientMovePolicy?.(booking)?.remaining===0){find('#booking46-action-status').textContent='Лимит переносов исчерпан. Можно оставить запись или отменить её по действующим условиям.';return;}
  if(rescheduleMode!=='consent'){find('#booking-delay-message').textContent='Чтобы изменить время, обратитесь в поддержку.';return;}
  movingBookingId=currentBookingId;selectedInstant=null;
  find('#booking-duration').value=String(booking46Duration(booking));find('#booking-duration').disabled=true;
  find('#booking-title').textContent='Выберите другое время';
  find('#booking-result').hidden=true;bookingForm.hidden=false;
  find('#booking-price').textContent=(booking?.acceptedPrice??0)+' кредитов/мин';
  find('#booking-payment').textContent=booking?.advancePaid?'предоплата сохранится':'оплата по прежним условиям';
  find('#booking-form [type=submit]').textContent=booking.confirmationMode==='manual'?'Предложить время':'Подтвердить перенос';
  buildSlots();renderDays();renderTimes();find('#booking-title').focus();
});
find('#booking-delay-cancel').addEventListener('click',()=>{
  const b=model.readForProfile(bookingProfile).entries.find(x=>x.id===currentBookingId);
  find('#booking-delay-options').hidden=true;find('#booking-delay-cancel-confirm').hidden=false;
  find('#booking-delay-cancel-copy').textContent=b?.advancePaid?'Отменить встречу? Неиспользованный аванс вернётся на ваш баланс.':'Отменить встречу? Дополнительных списаний не будет.';
  find('#booking-delay-cancel-back').focus();
});
find('#booking-delay-cancel-back').addEventListener('click',()=>{showBooking();find('#booking-delay-cancel').focus();});
find('#booking-delay-cancel-confirm-button').addEventListener('click',()=>{
  const result=model.clientDelayAction(currentBookingId,'cancel',{},bookingProfile);
  if(result.error){find('#booking-delay-cancel-copy').textContent=result.error;return;}
  showBooking();updateCardLabels(result.state);find('#booking-result h3').focus();
});
model.watch(state => {
  updateCardLabels(state);
  if (find('#booking').open) {
    if (currentBookingId && !movingBookingId) showBooking();
    else { buildSlots(); renderDays(); renderTimes(); }
  }
});
updateCardLabels(model.read());
if(configScenario==='schedule-exception'&&location.hash==='#booking-solara'){openBookingFor({dataset:{profileId:'solara'},focus(){}});}
if (['transfer-conflict','transfer-multiple'].includes(configScenario) && location.hash === '#booking-alisa') {
  const button = find('[data-open="booking"][data-profile-id="alisa"]');
  if (button) openBookingFor(button);
}

find('#wait-confirm').addEventListener('click', async () => {
  find('#wait-confirm').disabled = true;
  const channels = await getChannels();
  if (!channels || !channels.allowed.length || !channels.selected.length) { showWait(); return; }
  subscriptions.set(waitProfile,{deadline:new Date(Date.now() + model.readPolicy().waitingDays * 24 * 60 * 60 * 1000)});
  showWait();
  find('#wait-active [data-close]').focus();
});
window.addEventListener('focus', () => { if (find('#wait').open) showWait(); });
find('#wait-cancel').addEventListener('click', () => {
  subscriptions.delete(waitProfile);
  showWait(true);
  find('#wait-cancelled [data-close]').focus();
});

const navToggle = find('.reference-nav-toggle');
navToggle.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'false';
  navToggle.setAttribute('aria-expanded', String(expanded));
  find('#header-navigation').classList.toggle('show', expanded);
});


// The existing booking dialog stays the owner of navigation, focus and shared records.
// These controls expose independent confirmation/payment variants without changing the catalogue shell.
function updateBooking46Quote(){
 const state=model.readForProfile(bookingProfile),profile=state.profiles.find(p=>p.id===bookingProfile);
 const price=movingBookingId?(state.entries.find(b=>b.id===movingBookingId)?.acceptedPrice??10):(profile?.price??10);
 const options=booking46Options();if(movingBookingId)options.prepaymentMode=booking46Mode(state.entries.find(b=>b.id===movingBookingId));const money=booking46Money(price,options.durationMinutes,options.prepaymentMode,(movingBookingId&&state.entries.find(b=>b.id===movingBookingId)?.policySnapshot)||booking46Policy);
 find('#booking-price').textContent=options.durationMinutes+' мин × '+price+' кредитов/мин = '+money.total+' кредитов';
 updateBooking46Protection(options,money);
 find('#booking-payment').textContent=options.prepaymentMode==='no'?'Без предоплаты. Оплата фактического времени в чате.':options.prepaymentMode==='full'?'Резерв '+money.due+' кредитов после согласия. Не списывается повторно.':'Аванс '+money.due+' кредитов. Сумма входит в стоимость консультации.';
}
function updateBooking46Protection(options,money){
 const protection=booking46Protection(),notice=find('#booking46-protection');
 notice.hidden=!protection.active||Boolean(movingBookingId);
 if(notice.hidden)return;
 if(protection.pendingAppeal){notice.textContent='Отметка обжалована и временно не учитывается. Уже обязательный аванс для новых записей сохраняется до решения либо '+(protection.retainedUntil?dateLabel(new Date(protection.retainedUntil)):'прежнего срока окончания')+'. При решении в вашу пользу требование снимется, если подтверждённых случаев станет меньше порога. Действующие записи не меняются; второй платёж за аванс не нужен.';return;}
 const expires=protection.expiresAt?' Правило действует до '+dateLabel(new Date(protection.expiresAt))+', пока в последних '+protection.windowDays+' днях остаются минимум '+protection.threshold+' подтверждённые неявки.':'';
 notice.textContent='Подтверждённых неявок по всем вашим анкетам за последние '+protection.windowDays+' дней: '+protection.count+'. Для новых записей без предоплаты требуется аванс по условиям записи. '+(booking46Prepayment==='no'?'В этой записи аванс '+money.advance+' кредитов. ':'Выбранные аванс или полный резерв сохраняются. ')+expires+' Оплатите в течение 30 минут после согласия. Аванс входит в стоимость, второго платежа за него нет. Действующие записи не меняются. Оспоренные до решения случаи временно не учитываются; уже обязательный аванс сохраняется до решения либо прежней даты окончания. Технические сбои, задержки агента и проверки без решения за 24 часа от начала не учитываются.';
}
function updateBooking46Result(booking){
 const mode=booking46Mode(booking),duration=booking46Duration(booking),money=booking46Money(booking.acceptedPrice??10,duration,mode,booking.policySnapshot);
 find('#booking-result-time').textContent += ' · '+duration+' мин';
 find('#booking-result-price').textContent=duration+' мин × '+booking.acceptedPrice+' кредитов/мин = '+money.total+' кредитов. '+(mode==='no'?'Без предоплаты.':booking.advancePaid?(mode==='full'?'Заблокировано ':'Внесено ')+(booking.advanceAmount??money.due)+' кредитов. Сумма зачтётся в оплату фактического времени.':(mode==='full'?'К резервированию ':'Аванс ')+money.due+' кредитов.');
 if(booking.state==='pending')find('#booking-result-due').textContent='Агент отвечает в течение 30 рабочих минут'+(booking.deadlineAt?' — до '+dateLabel(new Date(booking.deadlineAt)):'')+'. До согласия оплаты нет.';
 if(booking.state==='processing')find('#booking-result-due').textContent=(mode==='full'?'Зарезервируйте кредиты в течение 30 минут':'Внесите аванс в течение 30 минут')+(booking.holdUntil?' — до '+dateLabel(new Date(booking.holdUntil)):'')+'. Если не завершить оформление, время освободится.';
 find('#booking46-policy-copy').textContent=booking46Terms+' '+booking46NoShowTerms(booking.policySnapshot||model.bookingPolicy());
 find('#booking46-pay').hidden=booking.state!=='processing'||Boolean(booking.advancePaid)||mode==='no';
 find('#booking46-pay').textContent=(mode==='full'?'Зарезервировать ':'Внести ')+money.due+' кредитов';
 find('#booking46-cancel').hidden=!['processing','confirmed'].includes(booking.state);
 find('#booking46-reschedule').hidden=booking.state!=='confirmed'||(booking.policySnapshot?.rescheduleMode==='disabled');
 find('#booking46-chat').hidden=booking.state!=='confirmed';
 const chat=new URL('../chat-v2/index.html',location.href);chat.searchParams.set('booking',booking.id);chat.searchParams.set('scenario',configScenario||'booking46');
 chat.searchParams.set('confirmation',booking.confirmationMode==='manual'?'agent':'instant');chat.searchParams.set('prepayment',mode);chat.searchParams.set('duration',duration);chat.searchParams.set('test','1');chat.searchParams.set('time','reserve');
 find('#booking46-chat').href=chat.pathname+chat.search;
 find('#booking46-cancel-confirm').hidden=true;
 if(booking.delayed||booking.transferConflict)find('#booking-start-status').textContent='Ожидание бесплатно. Можно выбрать новое время или отменить встречу без удержания.';
 else if(booking.state==='confirmed')find('#booking-start-status').textContent='Откройте чат и согласуйте начало вручную. Время ожидания не оплачивается. За 5 минут до конца — предупреждение; вы сможете выбрать доступное продление.';
 updateBooking46NoShow(booking);
 updateBooking46R5Record(booking);
 updateBooking46Arrival(booking);
}
find('#booking-duration').addEventListener('change',()=>{selectedInstant=null;buildSlots();renderDays();renderTimes();});
find('#booking46-confirmation').value=booking46Confirmation==='manual'?'agent':'instant';
find('#booking46-prepayment').value=booking46Prepayment;
find('#booking46-example-open').addEventListener('click',()=>{const url=new URL(location.href);url.searchParams.set('confirmation',find('#booking46-confirmation').value);url.searchParams.set('prepayment',find('#booking46-prepayment').value);url.hash='booking-'+bookingProfile;location.assign(url);});
find('#booking46-pay').addEventListener('click',()=>{
 const button=find('#booking46-pay');button.disabled=true;
 const result=model.clientPayBooking?.(currentBookingId,bookingProfile)||{error:'Оплата этого примера временно недоступна.'};
 showBooking();find('#booking46-action-status').textContent=result.error||(result.booking?.prepaymentMode==='full'?'Кредиты зарезервированы. После встречи остаток снова будет доступен.':'Аванс зачтётся в оплату консультации.');button.disabled=false;
});
find('#booking46-cancel').addEventListener('click',()=>{
 const booking=model.readForProfile(bookingProfile).entries.find(b=>b.id===currentBookingId);if(!booking)return;
 const money=booking46Money(booking.acceptedPrice??10,booking46Duration(booking),booking46Mode(booking),booking.policySnapshot),paid=booking.advancePaid?(Number(booking.advanceAmount)||0):0,at=Date.now(),start=+bookingInstant(booking);
 const full=booking.serviceNotProvided||booking.delayed||booking.staffIssue||booking.transferConflict||start-at>=(booking.policySnapshot?.fullRefundHours??12)*3600000||(start>at&&Number.isFinite(booking.paidAt)&&at-booking.paidAt<=(booking.policySnapshot?.latePaymentGraceMinutes??30)*60000);
 const liability=model.clientMovePolicy?.(booking)?.lateLiability||booking.lateCancelLiability||0;
 const withheld=liability>0?Math.min(paid,liability):full?0:Math.min(paid,money.late);
 find('#booking46-refund-copy').textContent='Отменить запись? Вернётся '+Math.max(0,paid-withheld)+' кредитов; удержание '+withheld+' кредитов. '+booking46Terms;
 find('#booking46-cancel-confirm').hidden=false;find('#booking46-cancel-back').focus();
});
find('#booking46-cancel-back').addEventListener('click',()=>{find('#booking46-cancel-confirm').hidden=true;find('#booking46-cancel').focus();});
find('#booking46-cancel-yes').addEventListener('click',()=>{const booking=model.readForProfile(bookingProfile).entries.find(b=>b.id===currentBookingId);const result=(booking?.delayed?model.clientDelayAction(currentBookingId,'cancel',{},bookingProfile):model.clientCancelBooking?.(currentBookingId,bookingProfile))||{error:'Отмена этого примера временно недоступна.'};showBooking();find('#booking46-action-status').textContent=result.error||'Запись отменена. Время освобождено; расчёт возврата сохранён.';});
find('#booking46-reschedule').addEventListener('click',()=>{find('#booking-delay-move').click();find('#booking-summary').textContent='Прежняя запись действует до согласия на новое время. Цена, оплата и правила отмены сохраняются.';});
if(location.hash.startsWith('#booking-')&&!find('#booking').open){const profileId=location.hash.slice(9);if(model.readForProfile(profileId).profiles.some(p=>p.id===profileId))openBookingFor(find('[data-open="booking"][data-profile-id="'+profileId+'"]')||{dataset:{profileId},focus(){}});}

if(configScenario!=='arrival'&&(booking46Query.has('confirmation')||booking46Query.has('prepayment'))&&location.hash.startsWith('#booking-')){creatingBooking=true;currentBookingId=null;showBooking();}

function booking46NoShowTerms(policy=model.bookingPolicy()){
 const percent=Math.min(policy.noShowPercent??50,policy.noShowMaximumPercent??policy.noShowMaxPercent??100);
 const automatic=policy.noShowAuto!==false&&policy.noShowAuto!==0;
 const manual=policy.noShowManualReview!==false&&policy.noShowManualReview!==0;
 const wait=policy.noShowMinutes??10, hours=policy.reviewHours??24;
 const autoText=automatic?'Если вы не запросите начало и не перейдёте к пополнению из записи за '+wait+' мин., а эксперт и чат будут доступны, запись закроется автоматически. ':manual?'Если вы не запросите начало и не перейдёте к пополнению из записи за '+wait+' мин., обстоятельства проверит администратор. ':'Через '+wait+' мин. ожидания закроем встречу без удержания и отметки. ';
 const charge=automatic||manual?'При подтверждённой неявке удержим '+percent+'% обычного аванса. Без предоплаты списаний нет. ':'';
 const doubtful=manual?'При спорных данных и отсутствии решения за '+hours+' ч с начала встречи вернём всё. ':automatic?'При спорных данных вернём всё сразу. ':'';
 return autoText+charge+doubtful+'При сбое связи на сайте или задержке эксперта неявка не засчитывается. Решение можно оспорить через поддержку.';
}
function updateBooking46NoShow(booking){
 const review=booking.noShowReview||booking.noShowDecision;
 find('#booking46-no-show').hidden=!review;
 find('#booking46-policy-copy').hidden=Boolean(review);
 find('#booking46-support').hidden=true;
 find('#booking46-appeal-status').textContent='';
 if(!review)return;
 const status=review.status||'pending',pending=status==='pending',appealed=status==='appealed',automatic=Boolean(review.automatic||review.source==='automatic'),supportOnly=Boolean(review.supportOnly),resumed=booking.state==='confirmed'&&status==='reversed';
 const reason={ 'client-absent':'Клиент не подключился. Доступность агента, работа связи и отсутствие услуги подтверждены.',technical:'Подтверждён технический сбой: неявка клиента исключена.', 'agent-absent':'Агент отсутствовал: неявка клиента исключена.',deadline:'За 24 часа от начала встречи не получено решения.', 'client-present':'Участие клиента подтверждено.', 'insufficient-evidence':'Недостаточно данных для подтверждения неявки.', 'manual-disabled':'Недостаточно данных для удержания: полный возврат без отметки неявки.' }[review.reason]||'Данные встречи неоднозначны: требуется уточнить участие клиента и работу связи.';
 const titles={pending:'Обстоятельства встречи на проверке',confirmed:automatic?'Встреча отменена — неявка подтверждена автоматически':'Встреча отменена — неявка подтверждена',appealed:supportOnly?'Обращение передано в поддержку':'Решение оспорено — повторная проверка',reversed:resumed?'Вы подключились — встреча доступна':'Встреча отменена — полный возврат',expired:'Проверка завершена — полный возврат'};
 find('#booking-result h3').textContent=titles[status]||'Результат проверки';
 find('#booking46-no-show-title').textContent='Причина и расчёт';
 find('#booking-result-due').textContent=pending?'Удержание пока не назначено. Проверка до '+dateLabel(new Date(booking.reviewDeadlineAt||(+bookingInstant(booking)+24*3600000)))+'.':appealed?(supportOnly?'Обращение рассматривает поддержка. Автоматической передачи администратору нет.':'Ваше пояснение принято для повторной проверки. До нового решения случай не учитывается как подтверждённая неявка.'):(automatic?'Рассчитано автоматически. ':'')+(review.decidedAt?'Решение от '+dateLabel(new Date(review.decidedAt))+'.':'Расчёт сохранён.');
 find('#booking46-no-show-reason').textContent=reason+(review.note?' '+review.note:'');
 const money=booking46Money(booking.acceptedPrice??10,booking46Duration(booking),'advance',booking.policySnapshot);
 const paid=booking.advancePaid?(Number(booking.advanceAmount)||0):0;
 const held=Number.isFinite(review.retainedAmount)?review.retainedAmount:Number(booking.retainedAmount)||0;
 const returned=Number.isFinite(review.refundAmount)?review.refundAmount:Number(booking.refundAmount)||0;
 find('#booking46-no-show-money').textContent='Стоимость встречи '+money.total+' кредитов. Обычный аванс '+money.advance+' кредитов. '+(pending?'До решения удержание не назначено. '+(paid?'По внесённой сумме '+paid+' кредитов ожидается расчёт.':'Предоплата не вносилась.'):'Удержано '+held+' кредитов'+(held?' из обычного аванса':'')+'; освобождено или возвращено '+returned+' кредитов.'+(paid?'':' Без предоплаты удержание — 0.'));
 find('#booking-result-price').textContent=paid?'Внесено или зарезервировано '+paid+' кредитов.':'Предоплата не вносилась.';
 find('#booking46-no-show-status').textContent=pending?'Если за '+(booking.policySnapshot?.reviewHours??24)+' ч от начала проверка не завершится, вся внесённая сумма вернётся, отметки неявки не будет.':appealed?'Случай временно не учитывается до нового решения. Уже обязательный аванс сохраняется до решения либо прежней даты окончания. Предыдущий расчёт сохранён.':status==='confirmed'?'Случай учитывается с даты встречи. При обжаловании отметка временно не учитывается; уже обязательный аванс сохраняется до решения либо прежнего срока.':'Случай не учитывается как подтверждённая неявка. Решение можно оспорить через поддержку.';
 find('#booking46-support-link').textContent='Обращение '+(review.supportId||'по записи №'+booking.id)+' в поддержку';
 find('#booking46-support-context').textContent='Запись №'+booking.id+' · '+(review.supportId?'обращение '+review.supportId:'проверка встречи')+'. '+reason;
 find('#booking46-support-title').textContent='Обращение '+(review.supportId||'по записи №'+booking.id);
 const canAppeal=['confirmed','reversed','expired'].includes(status)&&!review.appealedAt;
 find('#booking46-appeal-open').hidden=!canAppeal;
 find('#booking46-appeal-form').hidden=!canAppeal;
 find('#booking46-appeal-note').value=review.appealNote||'';
 find('#booking-start-status').textContent='Эта запись закрыта без проведения консультации. Платное время не начислялось.';
 if(pending)find('#booking-start-status').textContent='Встреча не начата. Платное время не начислялось.';
 if(resumed)find('#booking-start-status').textContent='Откройте чат и согласуйте начало вручную. Оплачивается фактическое время; ожидание бесплатно.';
 if(appealed)find('#booking46-appeal-status').textContent=supportOnly?'Пояснение принято поддержкой. Автоматической передачи администратору нет.':'Пояснение принято для повторной проверки.';
}
function openBooking46Support(event){
 event?.preventDefault();find('#booking46-support').hidden=false;find('#booking46-support-title').focus();
}
find('#booking46-support-link').addEventListener('click',openBooking46Support);
find('#booking46-appeal-open').addEventListener('click',event=>{openBooking46Support(event);find('#booking46-appeal-note').focus();});
find('#booking46-support-close').addEventListener('click',()=>{find('#booking46-support').hidden=true;find('#booking46-support-link').focus();});
find('#booking46-appeal-form').addEventListener('submit',event=>{
 event.preventDefault();const note=find('#booking46-appeal-note').value.trim();
 if(!note){find('#booking46-appeal-note').setCustomValidity('Добавьте пояснение для повторной проверки.');find('#booking46-appeal-note').reportValidity();return;}
 const result=model.clientAppealNoShow?.(currentBookingId,bookingProfile,{note})||{error:'Повторная проверка этого примера временно недоступна.'};
 if(!result.error)showBooking();find('#booking46-support').hidden=false;find('#booking46-appeal-status').textContent=result.error||(result.booking?.noShowReview?.supportOnly?'Обращение принято поддержкой. Автоматической передачи администратору нет.':'Пояснение принято для повторной проверки. Случай не учитывается до нового решения.');
});
find('#booking46-appeal-note').addEventListener('input',()=>find('#booking46-appeal-note').setCustomValidity(''));

function updateBooking46R5Protection(){
 const protection=model.clientBookingProtection?.()||{blocked:false};
 const notice=find('#booking46-r5-protection');notice.hidden=!protection.blocked;
 if(protection.blocked){notice.textContent='Вы пропустили срок оплаты трёх записей подряд. Новые записи недоступны до '+dateLabel(new Date(protection.blockedUntil))+'. Действующие встречи можно переносить.';if(!movingBookingId)bookingForm.querySelector('[type=submit]').disabled=true;}
}
function updateBooking46R5Record(booking){
 if(booking.startOutcome?.status==='closed'){find('#booking-result h3').textContent='Не начата';find('#booking-result-due').textContent=booking.startOutcome.reason==='proven-client-refusal'?'Зафиксирован явный отказ. Удержано '+(booking.startOutcome.retainedAmount??booking.retainedAmount??0)+' кредитов; возвращено или освобождено '+(booking.startOutcome.refundAmount??booking.refundAmount??0)+'. Неявки и пропуска оплаты нет.':'Аванс возвращён или резерв снят. Календарь и платное место освобождены; неявки и пропуска оплаты нет.';}

 if(booking.clientReadyAt)find('#booking46-action-status').textContent='Вы на месте с '+dateLabel(new Date(booking.clientReadyAt))+(booking.serviceStartedAt?'.':'. Оплата ещё не началась.');
 const policy=model.clientMovePolicy?.(booking),notice=find('#booking46-r5-record');notice.hidden=!policy;
 if(policy){notice.textContent=policy.serviceExempt?'Перенос по инициативе сервиса не расходует ваш лимит.':'Переносы по вашей инициативе: '+policy.used+' из '+policy.limit+'. '+(policy.remaining?'Осталось '+policy.remaining+'.':'Лимит исчерпан. Можно оставить запись или отменить её по действующим условиям.')+(policy.lateLiability?' При отмене сохраняется ранее возникшее удержание '+policy.lateLiability+' кредитов, даже после переноса.':policy.remaining?' Прежняя запись действует до согласия на новое время.':'');if(policy.remaining===0)find('#booking46-reschedule').disabled=true;else find('#booking46-reschedule').disabled=false;}
}
function booking46ArrivalNew(){const funds=new URLSearchParams(location.search).get('funds'),low=['low','40','50','70'].includes(funds);const state={trial:low?0:3,rate:10,kind:['agent','both','client'].includes(booking46Query.get('arrivalCase'))?booking46Query.get('arrivalCase'):'ontime',ready:false,readyAt:null,chatOpened:false,closed:false,clientAgreed:false,agentAgreed:false,started:false,paused:false,finished:false,elapsed:0,current:0,extension:0,compensation:false,schedule:'free',balance:low?(Number(funds)||70):300,otherChat:false,remainder:false,serviceDelayed:false,needsTopup:false,message:'',payStage:'',pack:0,pauseEnd:null,pauseSeconds:booking46PauseSeconds()};
 const step=new URLSearchParams(location.search).get('step');
 if(step==='extend')Object.assign(state,{trial:0,current:25,elapsed:25,readyAt:0,ready:true,agentAgreed:true,clientAgreed:true,started:true,balance:600,schedule:'booking',message:'Консультация идёт.'});
 if(low&&['active','empty','last'].includes(step)){
  const spent=step==='empty'?7:step==='last'?28:2;
  Object.assign(state,{current:spent,elapsed:spent,readyAt:0,ready:true,agentAgreed:true,clientAgreed:true,started:true,balance:step==='last'?290:70,message:'Консультация идёт.'});
  if(spent===7){booking46PauseForPayment(state,30);state.message='Средства закончились. Списания остановлены.';}
 }
 return state;
}
function booking46ArrivalPlan(state){
 const delays={ontime:[0,0],client:[5,0],agent:[0,7],both:[5,10]},[expectedClient,agent]=delays[state.kind]||delays.ontime,client=Math.max(expectedClient,state.readyAt??0);
 const start=Math.max(client,agent),duration=30-client,desiredEnd=start+duration;
 const rules=model.readPolicy();
 const limit=state.schedule==='covered'?Infinity:state.schedule==='busy'?30:state.schedule==='break'?40:state.schedule==='booking'?60-Math.max(5,rules.paidCapacity===1?rules.reserveMinutes:0):Infinity;
 const compensationNeeded=desiredEnd>30,compensated=compensationNeeded&&state.compensation&&desiredEnd<=limit;
 const end=(compensated?desiredEnd:30)+state.extension;
 return {client,agent,start,duration,desiredEnd,end,limit,compensationNeeded,compensated,minutes:Math.max(0,end-start),cost:Math.max(0,end-start-state.trial)*state.rate,compensationBlocked:compensationNeeded&&(!state.compensation||desiredEnd>limit)};
}
function booking46Extensions(state,plan,booking){
 const left=plan.end-state.current;
 if(!state.started||state.paused||state.closed||state.finished||state.payStage||left<=0||left>5)return [];
 const policy=model.readPolicy();
 if(!policy.paidCapacity)return [];
 return [5,10,15,30].filter(n=>plan.end+n<=plan.limit);
}
function booking46ArrivalClock(minute){return model.time(15*60+minute);}
function booking46Budget(s,plan,available){
 const billed=Math.max(0,s.elapsed-s.trial)*s.rate;
 const credits=Math.max(0,available-billed);
 const left=Math.max(0,plan.end-Math.max(plan.start,s.current));
 const trial=Math.min(left,Math.max(0,s.trial-s.elapsed));
 const paidMinutes=Math.min(left-trial,Math.floor(credits/s.rate));
 return {billed,credits,left,trial,paidMinutes,playable:trial+paidMinutes,shortfall:Math.max(0,(left-trial)*s.rate-credits)};
}
function booking46PauseSeconds(){
 try{
  const settings=JSON.parse(localStorage.getItem('confideline-integrated-settings-v2-chat')||'{}');
  const value=Number(settings['Settings[paidSessionManualPauseSeconds]']);
  if(Number.isSafeInteger(value)&&value>0)return Math.min(300,value);
 }catch{}
 return 300;
}
function booking46Deadline(seconds){
 const sec=seconds%60;
 return booking46ArrivalClock(Math.floor(seconds/60))+(sec?':'+String(sec).padStart(2,'0'):'');
}
function booking46PauseForPayment(s,end){
 s.paused=true;
 if(s.pauseEnd==null)s.pauseEnd=Math.min(end*60,s.current*60+s.pauseSeconds);
}
function booking46Packs(){return [100,250,500];}
function booking46Pay(id){return find('#booking46-pay-'+id);}
function booking46PaymentView(s,plan,b,need){
 const ended=s.finished||s.closed;
 const choosing=s.payStage==='choose',checkout=s.payStage==='checkout',pending=s.payStage==='pending';
 const rec=booking46Packs().find(n=>n>=need);
 const showPause=s.pauseEnd!=null&&!ended;
 const timer=booking46Pay('timer');
 timer.hidden=!showPause;
 timer.textContent=showPause?'Списания на паузе. Продолжите до '+booking46Deadline(s.pauseEnd)+'. Место сохранено.':'';
 booking46Pay('box').hidden=!s.payStage;
 booking46Pay('choose').hidden=!choosing;
 booking46Pay('charge').hidden=!checkout;
 booking46Pay('pending').hidden=!pending;
 booking46Pay('title').textContent=choosing?'Выберите пакет':checkout?'Оплата пакета · '+s.pack+' кредитов':'Платёж проверяется · '+s.pack+' кредитов';
 if(choosing){
  const select=booking46Pay('packages');
  for(const opt of select.options){
   const n=Number(opt.value);
   const minutes=Math.min(b.left,Math.floor((b.credits+n)/s.rate)+b.trial);
   opt.textContent=n+' кредитов · '+minutes+' мин'+(rec===n?' · рекомендуем':'');
  }
  select.value=String(s.pack);
  const after=s.pack-need;
  booking46Pay('info').textContent=(s.needsTopup?'С учётом продления':'До конца записи')+' не хватает '+need+' кредитов. '+(after>=0?'После использования всего времени останется '+after+' кредитов.':'До полной суммы останется '+(-after)+' кредитов.');
 }
 if(pending)booking46Pay('pending-info').textContent=ended?'Сеанс закрыт. После подтверждения кредиты останутся на балансе.':'Вы в том же чате. Повторять платёж не нужно. Учитываем только уже доступные минуты.';
}
function booking46Payment(s,plan,b,action){
 const inactive=s.finished||s.closed;
 if(action==='topup'&&!inactive&&!s.payStage){
  const need=Math.max(0,(b.left-b.trial+(s.needsTopup||0))*s.rate-b.credits);
  if(!need)return;
  s.pack=booking46Packs().find(n=>n>=need)||booking46Packs().at(-1);
  s.payStage='choose';
  s.message=s.started&&!s.paused?'Разговор продолжается до перехода к оплате.':'Выберите пакет кредитов.';
 }else if(action==='back'&&s.payStage==='choose'){
  s.payStage='';s.message='Вы вернулись в чат.';
 }else if(action==='checkout'&&s.payStage==='choose'&&!inactive){
  if(s.started)booking46PauseForPayment(s,plan.end);
  s.payStage='checkout';s.message='Ожидаем оплату. Списаний за разговор нет.';
 }else if(action==='pending'&&s.payStage==='checkout'){
  s.payStage='pending';s.message='Ожидаем подтверждение платежа.';
 }else if(['reject','cancel'].includes(action)&&['checkout','pending'].includes(s.payStage)){
  s.payStage='';s.message=(action==='reject'?'Платёж отклонён.':'Оплата отменена.')+' Баланс не изменился.'+(inactive?' Встреча закрыта.':s.paused&&b.playable?' Чтобы вернуться к разговору, нажмите «Продолжить».':'');
 }else if(action==='paid'&&['checkout','pending'].includes(s.payStage)){
  const n=s.pack;
  s.payStage='';s.pack=0;s.balance+=n;s.needsTopup=false;
  const balance=find('#booking46-arrival-balance');
  if(!Array.from(balance.options).some(o=>o.value===String(s.balance)))balance.add(new Option(s.balance+' кредитов',String(s.balance)));
  s.message='Зачислено '+n+' кредитов. '+(inactive?'Встреча завершена. Кредиты остаются на балансе.':s.started?(s.paused?'Нажмите «Продолжить», чтобы возобновить разговор.':'Вы в том же чате.'):'Вы вернулись к записи. Консультация не запущена.');
 }
}
function updateBooking46Arrival(booking){
 const section=find('#booking46-arrival');section.hidden=configScenario!=='arrival';if(section.hidden)return;
 if(!booking46ArrivalState||(booking46ArrivalState.bookingId&&booking46ArrivalState.bookingId!==booking.id))booking46ArrivalState=booking46ArrivalNew();booking46ArrivalState.bookingId=booking.id;
 const state=booking46ArrivalState,plan=booking46ArrivalPlan(state),prepaid=booking.advancePaid?(Number(booking.advanceAmount)||0):0,available=state.balance+prepaid;
 find('#booking46-chat').hidden=true;

 find('#booking-result h3').textContent=state.closed?(state.outcome==='not-started'?'Не начата':'Встреча закрыта'):state.finished?'Встреча завершена':'Ваша встреча';
 if(state.closed||state.finished){find('#booking46-cancel').hidden=true;find('#booking46-reschedule').hidden=true;}
 find('#booking46-arrival-status').textContent=state.message||(state.started?(state.paused?'Консультация на паузе.':'Консультация идёт.'):'')||(state.ready?'Вы на месте с '+booking46ArrivalClock(state.readyAt)+'. Ожидание бесплатно.':state.chatOpened?'Чат открыт. Явка пока не отмечена.':'Явка пока не отмечена.');
 find('#booking46-arrival-plan').textContent='Клиент: '+booking46ArrivalClock(plan.client)+', агент: '+booking46ArrivalClock(plan.agent)+'. После согласования доступно '+plan.minutes+' мин с '+booking46ArrivalClock(plan.start)+' до '+booking46ArrivalClock(plan.end)+'.'+(plan.compensationNeeded?' Полная компенсация задержки агента: '+plan.duration+' минут до '+booking46ArrivalClock(plan.desiredEnd)+', только по согласию и свободному графику.':'');
 find('#booking46-arrival-alternatives').hidden=state.started||state.closed||!plan.compensationBlocked&&!state.serviceDelayed;
 const {billed,credits,left,trial,paidMinutes,playable,shortfall}=booking46Budget(state,plan,available);
 const amount=Math.max(0,(left-trial+(state.needsTopup||0))*state.rate-credits);
 const hint=find('#booking46-arrival-funds');
 hint.hidden=state.closed||state.finished;
 find('#booking46-arrival-balance').value=String(state.balance);
 hint.textContent='Доступно '+playable+' из '+left+' мин. '+(trial?'Пробные — '+trial+' мин. По тарифу — '+paidMinutes+' мин. ':'')+'Тариф — '+state.rate+' кредитов/мин. Остаток — '+credits+' кредитов. '+(prepaid?'Включён остаток предоплаты. ':'')+(shortfall?'До конца встречи не хватает '+shortfall+' кредитов. '+(playable&&!state.started?(!shortfall||paidMinutes>=(model.readPolicy().minimumPaidBookingStartMinutes??5)?'Можно начать сейчас и пополнить в чате.':'Для начала нужно '+(model.readPolicy().minimumPaidBookingStartMinutes??5)+' оплаченных минут с учётом аванса. Проба отдельно.'):!playable?(state.started?'Для продолжения пополните баланс.':'Чтобы начать, пополните баланс.'):''):'Средств достаточно.');
 const startButton=find('#booking46-arrival-agree');
 startButton.textContent=state.clientAgreed?'Вы согласились начать':shortfall&&playable?'Начать на '+playable+' '+(playable%10===1&&playable!==11?'минуту':[2,3,4].includes(playable%10)&&![12,13,14].includes(playable)?'минуты':'минут'):'Начать на '+playable+' минут';
 const belowMinimum=!state.started&&(!playable||(shortfall>0&&paidMinutes<(model.readPolicy().minimumPaidBookingStartMinutes??5)));
 for(const id of ['agree','agent-agree','first-reply'])find('#booking46-arrival-'+id).hidden=state.started||belowMinimum;
 find('#booking46-arrival-balance').closest('label').hidden=state.started;
 const topUp=find('#booking46-arrival-topup');
 topUp.textContent=state.needsTopup?'Выбрать пакет для продления':state.started?'Выбрать пакет':'Пополнить и начать';
 booking46PaymentView(state,plan,{credits,left,trial},amount);
 find('#booking46-arrival-billing').textContent=(state.started?'Обе стороны подключены. ':'Оплата не началась. ')+'Сейчас '+booking46ArrivalClock(state.current)+'. Фактическое время '+state.elapsed+' мин, пробных '+Math.min(state.trial,state.elapsed)+', платных '+Math.max(0,state.elapsed-state.trial)+'. Итого '+billed+' кредитов. '+(prepaid?'Из внесённых средств зачтётся '+Math.min(prepaid,billed)+', дополнительная оплата '+Math.max(0,billed-prepaid)+' кредитов.':'')+(state.finished?' Осталось на балансе '+credits+' кредитов.':'')+' Ожидание и паузы не оплачиваются. Конец '+booking46ArrivalClock(plan.end)+' не сдвигается автоматически.';
 find('#booking46-arrival-warning').textContent=state.started&&!state.finished&&plan.end-state.current<=5?'До конца '+Math.max(0,plan.end-state.current)+' мин. Без продления оплата остановится в срок.':state.clientAgreed&&!state.started?'Ожидаем подключение обеих сторон и готовность агента. На подтверждение готовности — '+(model.readPolicy().agentWaitMinutes??2)+' мин. Осталось '+Math.max(0,(model.readPolicy().agentWaitMinutes??2)-(state.current-state.agreedAt))+' мин. Ожидание бесплатно.':'';
 const afterStart=state.started||state.closed||state.finished;
 for(const id of ['booking46-r5-record','booking46-policy-copy','booking-start-status','booking-result-due','booking-result-price']){
  const node=find('#'+id);
  if(node)node.hidden=afterStart;
 }
 if(state.started&&!state.finished)find('#booking-result h3').textContent=state.paused?'Консультация на паузе':'Консультация идёт';
 find('#booking46-before-reply').hidden=afterStart;
 find('#booking46-before-arrival').hidden=afterStart||state.ready;
 find('#booking46-arrival-plan').hidden=afterStart;
 find('#booking46-arrival-chat').parentElement.hidden=afterStart;
 find('#booking46-arrival-compensation').closest('.booking46-arrival-controls').hidden=afterStart;
 find('#booking46-arrival-balance').closest('.booking46-arrival-controls').hidden=afterStart;
 find('#booking46-arrival-title').textContent='Встреча 15:00–'+booking46ArrivalClock(plan.end);
 const inactive=state.closed||state.finished, paying=['checkout','pending'].includes(state.payStage);
 find('#booking46-arrival-chat').disabled=inactive||state.started;
 find('#booking46-arrival-compensation').disabled=inactive||state.started;
 find('#booking46-arrival-case').value=state.kind;find('#booking46-arrival-schedule').value=state.schedule;find('#booking46-arrival-schedule').disabled=inactive||state.started;
 find('#booking46-arrival-clock').disabled=inactive||state.ready;
 find('#booking46-arrival-agree').disabled=inactive||paying||state.clientAgreed||state.started;
 find('#booking46-arrival-agent-agree').disabled=inactive||paying||!state.clientAgreed||state.agentAgreed||state.current<plan.agent||state.serviceDelayed;
 find('#booking46-arrival-first-reply').disabled=inactive||paying||!state.clientAgreed||!state.agentAgreed||state.started||state.otherChat||!playable||state.current<plan.agent||state.serviceDelayed;
 find('#booking46-arrival-minute').disabled=inactive;
 find('#booking46-arrival-pause').hidden=inactive||!state.started;
 find('#booking46-arrival-finish').hidden=inactive||!state.started;
 find('#booking46-arrival-refuse').hidden=afterStart;
 find('#booking46-arrival-no-start').hidden=afterStart;
 const selectExtension=find('#booking46-arrival-extension'),before=selectExtension.value;
 const choices=booking46Extensions(state,plan,booking);
 selectExtension.closest('.booking46-arrival-controls').hidden=!choices.length;
 selectExtension.replaceChildren(...choices.map(n=>new Option('+'+n+' мин · до '+booking46ArrivalClock(plan.end+n)+' · '+n*state.rate+' кредитов',String(n))));
 if(choices.includes(Number(before)))selectExtension.value=before;
 find('#booking46-arrival-pause').disabled=inactive||paying||!state.started||!playable;
 find('#booking46-arrival-pause').textContent=state.paused?'Продолжить':'Пауза';
 find('#booking46-arrival-finish').disabled=inactive||!state.started;
 find('#booking46-arrival-extend').disabled=inactive||paying||!state.started||state.paused;
 find('#booking46-arrival-no-start').disabled=inactive||state.started;find('#booking46-arrival-refuse').disabled=inactive||state.started;
 topUp.hidden=inactive||!amount||!!state.payStage;
 find('#booking46-arrival-balance').disabled=inactive||state.started||state.clientAgreed||!!state.payStage;find('#booking46-arrival-other-chat').disabled=state.started;
 if(inactive||state.started){find('#booking46-cancel').hidden=true;find('#booking46-reschedule').hidden=true;}
 if(!inactive&&!state.started){find('#booking46-cancel').hidden=false;find('#booking46-reschedule').hidden=booking.policySnapshot?.rescheduleMode==='disabled';}
}
function booking46ArrivalRender(){const booking=model.readForProfile(bookingProfile).entries.find(b=>b.id===currentBookingId);if(booking)updateBooking46Arrival(booking);}
function booking46ArrivalEvent(action){
 const s=booking46ArrivalState||(booking46ArrivalState=booking46ArrivalNew()),plan=booking46ArrivalPlan(s),booking=model.readForProfile(bookingProfile).entries.find(b=>b.id===currentBookingId);
 const available=s.balance+(booking?.advancePaid?(Number(booking.advanceAmount)||0):0);const budget=booking46Budget(s,plan,available);s.message='';
 if(action==='chat'){s.chatOpened=true;s.message='Чат открыт. Запрос начала или «Пополнить и начать» отметит явку; оплата требует отдельного согласия.';}
 if(['topup','back','checkout','paid','cancel','pending'].includes(action))booking46Payment(s,plan,budget,action);
 if(['agree','topup'].includes(action)&&!s.ready&&!s.closed&&!s.started){const at=Math.max(s.current,Number(find('#booking46-arrival-clock').value));if(at>10&&!plan.compensationNeeded&&plan.agent<=s.current&&!s.serviceDelayed){s.closed=true;s.message='Ожидание закончилось.';}else{s.ready=true;s.readyAt=at;s.current=at;}}
 if(action==='agree'){if(s.clientAgreed||s.closed||s.started)return;else if(plan.compensationBlocked&&!s.remainder){s.message='Выберите компенсацию по согласию или оставшееся время, перенос либо возврат.';}else if(s.serviceDelayed){s.message='Сначала выберите, как продолжить после задержки сервиса.';}else if(s.otherChat)s.message='Сначала завершите другую платную консультацию.';else if(!budget.playable||(budget.shortfall&&budget.paidMinutes<(model.readPolicy().minimumPaidBookingStartMinutes??5)))s.message='Для начала нужно '+(model.readPolicy().minimumPaidBookingStartMinutes??5)+' оплаченных минут с учётом аванса либо полное покрытие встречи. Пробные минуты учитываются отдельно. Пополните баланс.';else{s.clientAgreed=true;s.agreedAt=s.current;s.message='Ваше согласие получено. Ждём готовность агента и подключение обеих сторон; оплата пока не началась.';}}
 if(action==='agent-agree'&&s.clientAgreed&&!s.serviceDelayed&&s.current>=plan.agent){s.agentAgreed=true;s.message='Агент согласен. Ожидаем подключение обеих сторон.';}
 if(action==='first-reply'){if(s.started||s.finished)return;if(!s.ready||!s.clientAgreed||!s.agentAgreed||s.otherChat||!budget.playable||(budget.shortfall&&budget.paidMinutes<(model.readPolicy().minimumPaidBookingStartMinutes??5))||s.current<plan.agent||s.closed||s.serviceDelayed)s.message='Начало недоступно: отправьте запрос начала; нужны готовность агента, согласие клиента, подключение сторон и средства. Другая платная консультация должна быть завершена.';else{s.started=true;s.current=Math.max(s.current,plan.start);s.message='Обе стороны подключены, агент готов, согласие клиента получено. Начался отсчёт консультации.';}}
 if(action==='minute'&&!s.closed&&!s.finished){
  if(s.started&&!s.paused&&budget.playable)s.elapsed++;
  s.current=Math.min(plan.end,s.current+1);
  if(s.started&&s.current<plan.end&&!booking46Budget(s,plan,available).playable&&s.pauseEnd==null){
   booking46PauseForPayment(s,plan.end);s.needsTopup=false;
   s.message='Средства закончились. Списания остановлены.';
  }
  if(!s.started&&s.clientAgreed&&!s.agentAgreed&&s.current-s.agreedAt>=(model.readPolicy().agentWaitMinutes??2)){s.serviceDelayed=true;s.clientAgreed=false;s.message='Агент не подтвердил готовность за 2 минуты. Ожидание бесплатно; неявка клиента исключена. Выберите замену, перенос или полный возврат.';}
  const serviceAvailable=s.current>=plan.agent&&!plan.compensationNeeded&&!s.serviceDelayed&&!s.otherChat;
  if(!s.ready&&!s.started&&serviceAvailable&&s.current===5)s.message='Напоминание: встреча доступна. Подтвердите начало.';
  if(!s.ready&&!s.started&&serviceAvailable&&s.current>=10){s.closed=true;s.message='Неявка: услуга была доступна, запрос начала не получен. Решение можно оспорить.';}
  if(s.ready&&!s.clientAgreed&&!s.started&&!s.serviceDelayed&&s.current>=10&&serviceAvailable&&!['pending','checkout'].includes(s.payStage)){
   s.closed=true;s.outcome='not-started';s.message='Не начата. Аванс возвращён или резерв снят. Время и место освобождены без неявки и удержания.';
  }
  if(s.pauseEnd!=null&&s.current*60>=s.pauseEnd){
   s.finished=true;s.message=(s.pauseEnd===plan.end*60?'Время встречи закончилось.':'Пауза закончилась в '+booking46Deadline(s.pauseEnd)+'.')+' Место освобождено. Пауза не оплачивается.';
  }else if(s.current>=plan.end){
   s.finished=s.started;s.closed=!s.started;s.message=s.started?'Время встречи закончилось. Оплачивается только фактическое время.':'Время встречи истекло без запуска. Платное время не начислялось.';
  }
 }
 if(action==='pause'&&s.started&&!s.finished){
  if(!budget.playable||['checkout','pending'].includes(s.payStage))return;
  if(s.paused){s.paused=false;s.pauseEnd=null;s.message='Разговор продолжается в том же чате.';}
  else{booking46PauseForPayment(s,plan.end);s.message='Пауза. Назначенный конец не переносится.';}
 }
 if(action==='finish'&&s.started&&!s.finished){s.finished=true;s.message='Консультация завершена. Учтено только использованное время.';}
 if(action==='extend'){
  const minutes=Number(find('#booking46-arrival-extension').value),candidate=plan.end+minutes,cost=budget.billed+(budget.left-budget.trial+minutes)*s.rate;
  s.needsTopup=false;
  if(!booking46Extensions(s,plan,booking).includes(minutes))s.message='Продление недоступно. Время встречи не изменилось.';
  else if(cost>available){s.needsTopup=minutes;s.message='Для продления недостаточно средств. После пополнения подтвердите продление отдельно.';}
  else{s.extension+=minutes;s.message='Вы продлили встречу до '+booking46ArrivalClock(candidate)+'. Тариф прежний.';}
 }
 if(action==='no-start'){if(s.started||s.closed)return;s.closed=true;s.outcome='not-started';s.message=s.ready?'Не начата. Аванс возвращён или резерв снят, время и платное место освобождены. Неявки и пропуска оплаты нет. Удержания нет: явного отказа не было.':'Запрос начала не получен. Возможность неявки определяется по доступности услуги; эта кнопка сама не назначает удержание.';}
 if(action==='refuse'){if(s.started||s.closed)return;s.outcome='not-started';const serviceDelay=plan.agent>plan.client||s.serviceDelayed,paid=booking?.advancePaid?(Number(booking.advanceAmount)||0):0,held=serviceDelay?0:Math.min(paid,30);s.closed=true;s.message='Вы явно отказались от встречи. '+(serviceDelay?'При задержке сервиса санкций нет.':'Удержание по поздней отмене '+held+' кредитов.')+' Оплата консультации не начиналась.';}
 if(s.finished||s.closed){if(s.payStage==='choose')s.payStage='';if(s.payStage==='checkout')s.payStage='pending';}
 booking46ArrivalRender();
}
for(const [id,action] of [['back','back'],['checkout','checkout'],['paid','paid'],['wait','pending'],['cancel','cancel'],['confirm','paid'],['reject','reject']]){
 booking46Pay(id).addEventListener('click',()=>booking46ArrivalEvent(action));
}
booking46Pay('packages').addEventListener('change',event=>{booking46ArrivalState.pack=Number(event.target.value);booking46ArrivalRender();});
for(const action of ['chat','topup','agree','agent-agree','first-reply','minute','pause','finish','extend','no-start','refuse'])find('#booking46-arrival-'+action).addEventListener('click',()=>booking46ArrivalEvent(action));
find('#booking46-arrival-reset').addEventListener('click',()=>{booking46ArrivalState=booking46ArrivalNew();Object.assign(booking46ArrivalState,{ready:false,readyAt:null,started:false,clientAgreed:false,agentAgreed:false,elapsed:0,current:0,pauseEnd:null,paused:false,schedule:'free',message:'',balance:booking46ArrivalState.balance});find('#booking46-service-move').hidden=true;find('#booking46-arrival-case').value='ontime';find('#booking46-arrival-clock').value='0';find('#booking46-arrival-compensation').checked=false;find('#booking46-arrival-schedule').value='free';find('#booking46-arrival-balance').value=String(booking46ArrivalState.balance);find('#booking46-arrival-other-chat').checked=false;booking46ArrivalRender();});
find('#booking46-arrival-case').addEventListener('change',event=>{find('#booking46-arrival-reset').click();booking46ArrivalState.kind=event.target.value;find('#booking46-arrival-clock').value=['client','both'].includes(event.target.value)?'5':'0';find('#booking46-arrival-compensation').checked=false;booking46ArrivalRender();});
for(const [id,key,kind] of [['compensation','compensation','check'],['schedule','schedule','value'],['balance','balance','number'],['other-chat','otherChat','check']])find('#booking46-arrival-'+id).addEventListener('change',event=>{const state=booking46ArrivalState||(booking46ArrivalState=booking46ArrivalNew());if(state.started||(state.clientAgreed&&key==="balance")){state.message='После начала можно продлить встречу на доступное время.';event.target.value=state[key];event.target.checked=Boolean(state[key]);}else state[key]=kind==='check'?event.target.checked:kind==='number'?Number(event.target.value):event.target.value;booking46ArrivalRender();});
root.querySelectorAll('[data-arrival-choice]').forEach(button=>button.addEventListener('click',()=>{const state=booking46ArrivalState,choice=button.dataset.arrivalChoice;if(choice==='remainder'){state.remainder=true;state.serviceDelayed=false;state.clientAgreed=false;state.agentAgreed=false;state.message='Выбрано оставшееся время до 15:30. Согласуйте начало; ожидание не оплачивается.';}else if(choice==='replace'){state.serviceDelayed=false;state.remainder=true;state.clientAgreed=false;state.agentAgreed=false;state.kind='ontime';state.message='Вы согласились на другого консультанта в том же чате. Тариф, аванс и остальные условия сохранены. Подтвердите начало отдельно.';}else if(choice==='move'){find('#booking46-service-move').hidden=false;state.message='Выберите ближайшее доступное время и подтвердите согласие. До этого встреча не изменена.';}else{state.closed=true;state.message='Встреча закрыта. Полный возврат внесённых средств без санкций за задержку сервиса.';}booking46ArrivalRender();}));


find('#booking46-service-move-confirm').addEventListener('click',()=>{const s=booking46ArrivalState;if(!s||s.started||s.closed)return;const shift=Number(find('#booking46-service-shift').value),bonus=shift===0?0:Math.abs(shift)<=120?5:10;s.closed=true;s.moveShift=shift;s.moveBonus=bonus;s.serviceMove={start:shift,end:shift+30,durationMinutes:30,bonusMinutes:bonus,clientConsent:true};s.message='Перенос согласован на '+booking46ArrivalClock(shift)+'–'+booking46ArrivalClock(s.serviceMove.end)+'. '+(bonus?'Из 30 минут '+bonus+' бесплатных. При полной встрече оплачиваются '+(30-bonus)+' минут по тарифу записи. ':'Время не менялось, бонус не начислен. ')+'Внесённые средства сохранены. Лимит переносов не расходуется.';find('#booking46-service-move').hidden=true;booking46ArrivalRender();});
