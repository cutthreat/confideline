const root = document.querySelector('.client-reference');
const find = selector => root.querySelector(selector);
const model = window.BookingPreview;
const booking46Query = new URLSearchParams(location.search);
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
const ownBookings = (state, profileId) => state.entries.filter(item => item.previewClient && item.profile === profileId && (model.active(item)||Boolean(item.noShowReview||item.noShowDecision)));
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
    for (const button of root.querySelectorAll('[data-booking-answer]')) button.disabled = Boolean(proposal.acceptedAt);
    if (proposal.acceptedAt) find('#booking-proposal-time').textContent = dateLabel(time) + ' · Время уточняется.';
  }
  if (booking) {
    find('#booking-result h3').textContent = booking.delayed ? 'Начало встречи задерживается' : ({pending:'Ожидает подтверждения', processing:booking.prepaymentMode==='full'?'Ожидает резервирования кредитов':'Ожидает оплаты', confirmed:'Запись подтверждена',cancelled:'Встреча отменена'})[booking.state] || model.labels[booking.state];
    find('#booking-result-time').textContent = (profile?.name || 'Эксперт') + ' · ' + dateLabel(bookingInstant(booking)) + ' · ' + zoneLabel();
    find('#booking-result-due').textContent = booking.state === 'pending' ? 'Ответ до ' + dateLabel(new Date(booking.deadlineAt)) + '.' : booking.state==='cancelled' ? (booking.refundStatus==='complete'?'На ваш баланс возвращено '+booking.refundAmount+' '+creditWord(booking.refundAmount)+'.':booking.refundStatus==='processing'?'Возврат неиспользованного аванса в обработке.':'Дополнительных списаний нет.') : booking.deadline;
    find('#booking-result-price').textContent = booking.acceptedPrice + ' ' + creditWord(booking.acceptedPrice) + ' за минуту.' + (booking.advancePaid && Number.isFinite(booking.advanceAmount) ? ' Аванс: ' + booking.advanceAmount + ' ' + creditWord(booking.advanceAmount) + '.' : '');
    find('#booking-cancel-request').hidden = booking.state !== 'pending';
    find('#booking-back-list').hidden = records.length < 2;
    find('#booking-start-confirm').hidden = true; find('#booking-result-actions').hidden = false;
    find('#booking-start-request').hidden = true;
    find('#booking-start-status').textContent = booking.startRequest ? 'Запрос отправлен. Платное время начнётся после подтверждения эксперта.' : '';
    if(booking.delayed) find('#booking-delay-message').textContent = booking.clientChoice==='wait' ? 'Вы решили подождать. Сообщим, когда эксперт сможет начать. Время ожидания не оплачивается.' : booking.clientSuggestion ? 'Ваше предложение отправлено. Сообщим, когда время будет подтверждено. Прежняя цена сохранится.' : (policy.rescheduleMode==='disabled'?'Эксперт сможет подключиться позже. Вы можете подождать или отменить встречу. Время ожидания не оплачивается.':policy.rescheduleMode==='manual'?'Эксперт сможет подключиться позже. Вы можете подождать, обратиться в поддержку или отменить встречу. Время ожидания не оплачивается.':'Эксперт сможет подключиться позже. Вы можете подождать, выбрать другое время или отменить встречу. Время ожидания не оплачивается; цена останется прежней.');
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
  if(rescheduleMode!=='consent'){find('#booking-delay-message').textContent='Чтобы изменить время, обратитесь в поддержку.';return;}
  movingBookingId=currentBookingId;selectedInstant=null;
  find('#booking-duration').value=String(booking46Duration(booking));find('#booking-duration').disabled=true;
  find('#booking-title').textContent='Выберите другое время';
  find('#booking-result').hidden=true;bookingForm.hidden=false;
  find('#booking-price').textContent=(booking?.acceptedPrice??0)+' кредитов/мин';
  find('#booking-payment').textContent=booking?.advancePaid?'предоплата сохранится':'оплата по прежним условиям';
  find('#booking-form [type=submit]').textContent='Предложить время';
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
 const options=booking46Options();if(movingBookingId)options.prepaymentMode=booking46Mode(state.entries.find(b=>b.id===movingBookingId));const money=booking46Money(price,options.durationMinutes,options.prepaymentMode);
 find('#booking-price').textContent=options.durationMinutes+' мин × '+price+' кредитов/мин = '+money.total+' кредитов';
 updateBooking46Protection(options,money);
 find('#booking-payment').textContent=options.prepaymentMode==='no'?'Без предоплаты. Оплата фактического времени в чате.':options.prepaymentMode==='full'?'Резерв '+money.due+' кредитов после согласия. Не списывается повторно.':'Аванс '+money.due+' кредитов. Сумма входит в стоимость консультации.';
}
function updateBooking46Protection(options,money){
 const protection=booking46Protection(),notice=find('#booking46-protection');
 notice.hidden=!protection.active||Boolean(movingBookingId);
 if(notice.hidden)return;
 const expires=protection.expiresAt?' Правило действует до '+dateLabel(new Date(protection.expiresAt))+', пока в последних '+protection.windowDays+' днях остаются минимум '+protection.threshold+' подтверждённые неявки.':'';
 notice.textContent='Подтверждённых неявок по всем вашим анкетам за последние '+protection.windowDays+' дней: '+protection.count+'. Для новых записей без предоплаты необходим обычный аванс 20% (минимум 3 минуты, не выше стоимости встречи). '+(booking46Prepayment==='no'?'В этой записи аванс '+money.advance+' кредитов. ':'Выбранные аванс или полный резерв сохраняются. ')+expires+' Оплатите в течение 30 минут после согласия. Аванс входит в стоимость, второго платежа за него нет. Действующие записи не меняются. Оспоренные до решения случаи, технические сбои, задержки агента и проверки без решения за 24 часа от начала не учитываются.';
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
 else if(booking.state==='confirmed')find('#booking-start-status').textContent='Откройте чат и согласуйте начало вручную. Время ожидания не оплачивается. За 5 минут до конца — предупреждение; продление по согласию при свободном времени.';
 updateBooking46NoShow(booking);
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
 const withheld=full?0:Math.min(paid,money.late);
 find('#booking46-refund-copy').textContent='Отменить запись? Вернётся '+Math.max(0,paid-withheld)+' кредитов; удержание '+withheld+' кредитов. '+booking46Terms;
 find('#booking46-cancel-confirm').hidden=false;find('#booking46-cancel-back').focus();
});
find('#booking46-cancel-back').addEventListener('click',()=>{find('#booking46-cancel-confirm').hidden=true;find('#booking46-cancel').focus();});
find('#booking46-cancel-yes').addEventListener('click',()=>{const booking=model.readForProfile(bookingProfile).entries.find(b=>b.id===currentBookingId);const result=(booking?.delayed?model.clientDelayAction(currentBookingId,'cancel',{},bookingProfile):model.clientCancelBooking?.(currentBookingId,bookingProfile))||{error:'Отмена этого примера временно недоступна.'};showBooking();find('#booking46-action-status').textContent=result.error||'Запись отменена. Время освобождено; расчёт возврата сохранён.';});
find('#booking46-reschedule').addEventListener('click',()=>{find('#booking-delay-move').click();find('#booking-summary').textContent='Прежняя запись действует до согласия на новое время. Цена, оплата и правила отмены сохраняются.';});
if(location.hash.startsWith('#booking-')&&!find('#booking').open){const profileId=location.hash.slice(9);if(model.readForProfile(profileId).profiles.some(p=>p.id===profileId))openBookingFor(find('[data-open="booking"][data-profile-id="'+profileId+'"]')||{dataset:{profileId},focus(){}});}

if((booking46Query.has('confirmation')||booking46Query.has('prepayment'))&&location.hash.startsWith('#booking-')){creatingBooking=true;currentBookingId=null;showBooking();}

function booking46NoShowTerms(policy=model.bookingPolicy()){
 const percent=Math.min(policy.noShowPercent??50,policy.noShowMaximumPercent??policy.noShowMaxPercent??100);
 const automatic=policy.noShowAuto!==false&&policy.noShowAuto!==0;
 const manual=policy.noShowManualReview!==false&&policy.noShowManualReview!==0;
 const wait=policy.noShowMinutes??10, hours=policy.reviewHours??24;
 const autoText=automatic?'Если вы не подключитесь за '+wait+' мин., а эксперт и чат будут доступны, запись закроется автоматически. ':manual?'Если вы не подключитесь за '+wait+' мин., обстоятельства проверит администратор. ':'Через '+wait+' мин. ожидания закроем встречу без удержания и отметки. ';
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
 find('#booking46-no-show-status').textContent=pending?'Если за '+(booking.policySnapshot?.reviewHours??24)+' ч от начала проверка не завершится, вся внесённая сумма вернётся, отметки неявки не будет.':appealed?'Случай не учитывается как подтверждённая неявка до нового решения. Предыдущий расчёт сохранён до результата рассмотрения.':status==='confirmed'?'Случай учитывается с даты встречи. При обжаловании отметку временно снимем.':'Случай не учитывается как подтверждённая неявка. Решение можно оспорить через поддержку.';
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
