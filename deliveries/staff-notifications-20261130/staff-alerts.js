(function () {
  'use strict';

  const query = new URLSearchParams(location.search);
  const english = query.get('lang') === 'en';
  const qaMode = ['127.0.0.1', 'localhost'].includes(location.hostname) && query.get('qa') === '1';
  const t = (ru, en) => english ? en : ru;
  const label = pair => t(...pair);
  const root = document.getElementById('staff-alerts');
  const panel = document.getElementById('staff-panel');
  const dialog = document.getElementById('staff-dialog');
  const feedback = document.getElementById('staff-feedback');
  const tabButtons = [...root.querySelectorAll('[data-tab]')];
  const demoBots = {
    primary: { token: 'demo-maktaro-notifications', username: '@maktaro_staff_alerts_bot' },
    alternate: { token: 'demo-maktaro-alternate', username: '@maktaro_support_alerts_bot' },
  };

  const channels = {
    site: ['Колокольчик', 'In-app'],
    mail: ['Почта', 'Email'],
    telegram: ['Telegram', 'Telegram'],
  };
  const channelIcons = { site: 'bell-o', mail: 'envelope-o', telegram: 'paper-plane-o' };
  const roles = {
    agent: ['Агент назначенной анкеты', 'Agent assigned to the profile'],
    queue: ['Дежурный очереди', 'Queue operator on duty'],
    support: ['Ответственный сотрудник поддержки', 'Assigned support operator'],
    admin: ['Дежурный администратор', 'Administrator on duty'],
    payment: ['Ответственный за сеанс', 'Session owner'],
    authorized: ['Уполномоченный сотрудник', 'Authorized staff member'],
    reserve: ['Резервный дежурный', 'Backup on duty'],
  };

  const systemRoleTitles = {
    admin: 'Administrator role',
    agent: 'Agent role',
    support: 'Support role',
  };

  const staff = [
    { id: 'admin', name: ['Марина Волкова', 'Marina Volkova'], role: 'admin', duties: ['admin', 'authorized'] },
    { id: 'agent', name: ['Денис Крылов', 'Denis Krylov'], role: 'agent', duties: ['agent', 'payment'] },
    { id: 'support', name: ['Анна Соколова', 'Anna Sokolova'], role: 'support', duties: ['support', 'queue'] },
    { id: 'reserve', name: ['Олег Смирнов', 'Oleg Smirnov'], role: 'admin', duties: ['reserve'] },
  ].map(person => ({ ...person, binding: 'none', checked: false }));

  if (['127.0.0.1', 'localhost'].includes(location.hostname) && query.get('staff') === '100') {
    const names = [
      ['Алексей', 'Alexey'], ['Иван', 'Ivan'], ['Михаил', 'Mikhail'], ['Артём', 'Artem'],
      ['Павел', 'Pavel'], ['Никита', 'Nikita'], ['Виктор', 'Viktor'], ['Роман', 'Roman'],
    ];
    const surnames = [
      ['Орлов', 'Orlov'], ['Мельников', 'Melnikov'], ['Зайцев', 'Zaytsev'], ['Кузнецов', 'Kuznetsov'],
      ['Попов', 'Popov'], ['Морозов', 'Morozov'], ['Лебедев', 'Lebedev'], ['Васильев', 'Vasilyev'],
      ['Новиков', 'Novikov'], ['Семёнов', 'Semyonov'], ['Волков', 'Volkov'], ['Егоров', 'Egorov'],
    ];
    const staffRoles = ['agent', 'agent', 'support', 'agent', 'agent', 'support', 'agent', 'admin'];
    const additionalStaff = surnames.flatMap(([ruSurname, enSurname], group) =>
      names.map(([ruName, enName], offset) => ({
        id: 'staff-' + (group * names.length + offset + 5),
        name: [ruName + ' ' + ruSurname, enName + ' ' + enSurname],
        role: staffRoles[offset], duties: [], binding: 'none', checked: false,
      })));
    staff.push(...additionalStaff);
  }

  const events = [
    { id: 'waiting', name: ['Клиент ждёт обычного ответа', 'Client is waiting for a reply'], trigger: ['Клиент написал в обычном диалоге и ждёт ответа агента.', 'A client message in a regular conversation is awaiting an agent reply.'], target: 'agent', secondary: '', allowed: ['agent', 'queue'], next: 'queue', deadline: 'event' },
    { id: 'unassigned', name: ['Нет ответственного', 'No assignee'], trigger: ['Диалог или обращение ожидает назначения.', 'A conversation or ticket needs an assignee.'], target: 'queue', secondary: '', allowed: ['queue', 'support', 'admin'], next: '', deadline: 'off' },
    { id: 'support', name: ['Нарушен срок ответа поддержки', 'Support response is overdue'], trigger: ['Истёк срок ответа по открытому тикету.', 'An open ticket passed its response deadline.'], target: 'support', secondary: 'queue', allowed: ['support', 'queue', 'admin'], next: '', deadline: 'off', paused: true },
    { id: 'payment', name: ['Сбой платной консультации', 'Paid session interrupted'], trigger: ['Подтверждён сбой начатой консультации, который требует вмешательства.', 'An active consultation has a confirmed issue that needs intervention.'], target: 'admin', secondary: 'payment', allowed: ['admin', 'payment', 'agent'], next: 'reserve', deadline: 'manual' },
    { id: 'escalated', name: ['Обращение эскалировано', 'Ticket escalated'], trigger: ['Назначен сотрудник для решения вопроса.', 'A staff member has been assigned to handle the escalation.'], target: 'authorized', secondary: '', allowed: ['authorized', 'admin'], next: '', deadline: 'off', paused: true },
  ];

  const rules = Object.fromEntries(events.map(event => [event.id, {
    recipient: event.target, secondary: event.secondary,
    channels: event.id === 'payment' ? ['site', 'mail', 'telegram'] : ['site'],
    deadline: event.deadline, minutes: '', repeat: '',
    reserve: event.next,
    escalation: event.id === 'payment' ? ['site', 'telegram'] : ['site'],
    priority: event.id === 'payment' ? 'critical' : event.id === 'support' ? 'high' : 'normal',
    enabled: false,
  }]));

  const state = {
    tab: 'rules',
    connected: false,
    bot: '',
    editingToken: false,
    channelFilter: '',
    deliveryFilter: '',
    catalogSection: 'work',
    catalogQuery: '',
    serial: 0,
    active: null,
    attempts: [],
    signals: new Map(),
    duty: { admin: 'admin', reserve: 'reserve' },
    staffQuery: '',
    staffRole: '',
    staffPage: 1,
  };
  let returnFocus = null;

  const icon = name => '<i class="fa fa-' + name + ' staff-icon" aria-hidden="true"></i>';
  const btn = (text, action, value = '', kind = 'default', glyph = '') =>
    '<button type="button" class="btn btn-' + kind + ' staff-btn" data-action="' + action +
    (value ? '" data-value="' + value : '') + '">' + (glyph ? icon(glyph) : '') + text + '</button>';
  const pill = (text, kind = '') => '<span class="staff-pill ' + kind + '">' + text + '</span>';
  const help = text => '<span class="staff-muted">' + text + '</span>';
  const option = (key, text, selected) =>
    '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + text + '</option>';
  const select = (id, title, options, attrs = '') =>
    '<div class="staff-field"><label for="' + id + '">' + title + '</label><select class="form-control" id="' +
    id + '" name="' + id + '" ' + attrs + '>' + options + '</select></div>';
  const input = (id, title, value = '', type = 'text', attrs = '') =>
    '<div class="staff-field"><label for="' + id + '">' + title + '</label><input class="form-control" id="' +
    id + '" name="' + id + '" type="' + type + '" value="' + value + '" ' + attrs + '></div>';
  const heading = (title, hint = '', actions = '') =>
    '<div class="staff-panel-head"><div><h2>' + title + '</h2>' + (hint ? '<p>' + hint + '</p>' : '') +
    '</div>' + (actions ? '<div class="staff-command">' + actions + '</div>' : '') + '</div>';
  const notice = (text, kind = '') => '<p class="staff-feature-note ' + kind + '">' + text + '</p>';
  const table = (name, columns, body, extra = '') =>
    '<div class="staff-table-frame" role="region" aria-label="' + name + '" tabindex="0"><table class="table staff-table ' +
    extra + '"><thead><tr>' + columns.map(col => '<th scope="col">' + col + '</th>').join('') +
    '</tr></thead><tbody>' + body + '</tbody></table></div>';
  const cell = (title, body, cls = '') => '<td class="' + cls + '"' + (title ? ' data-label="' + title + '"' : '') +
    '>' + body + '</td>';
  const channelList = list => '<div class="staff-pills">' + list.map(key =>
    pill(icon(channelIcons[key]) + label(channels[key]), 'channel')).join('') + '</div>';
  const staffById = id => staff.find(person => person.id === id);
  const routeName = value => value.startsWith('person-') ?
    label(staffById(value.slice(7)).name) : label(roles[value]);
  const originalPersonFor = value => value?.startsWith('person-') ?
    staffById(value.slice(7)) : staff.find(person => person.duties.includes(value));
  const personFor = value => Object.hasOwn(state.duty, value) ?
    staffById(state.duty[value]) : originalPersonFor(value);
  const peopleFor = values => [...new Map(values.filter(Boolean).map(personFor).filter(Boolean).map(p => [p.id, p])).values()];
  function recipientRoleTitles(values) {
    const names = values.map(originalPersonFor).filter(Boolean).map(person => systemRoleTitles[person.role]);
    return [...new Set(names)].join(' · ') || '—';
  }

  const eventById = id => events.find(event => event.id === id);
  const validMinutes = value => Number.isSafeInteger(Number(value)) && Number(value) > 0;
  const scheduleReady = rule => rule.deadline === 'manual' && validMinutes(rule.minutes);
  const savedOn = () => new Intl.DateTimeFormat(english ? 'en-GB' : 'ru-RU', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Minsk',
  }).format(new Date());

  function shell() {
    document.documentElement.lang = english ? 'en' : 'ru';
    if (english) {
      document.title = 'Staff notifications — Confideline';
      document.querySelectorAll('[data-en]').forEach(el => { el.textContent = el.dataset.en; });
      document.querySelectorAll('[data-en-label]').forEach(el => el.setAttribute('aria-label', el.dataset.enLabel));
      document.querySelectorAll('[data-en-placeholder]').forEach(el => { el.placeholder = el.dataset.enPlaceholder; });
    }
    const menu = [
      ['cog', 'Главное', 'Dashboard'],
      ['', 'Содержимое', 'Content'],
      ['user-circle-o', 'Мой аккаунт', 'My account', true], ['users', 'Пользователи', 'Users', true],
      ['credit-card', 'Финансы', 'Finance', true], ['star-o', 'Отзывы', 'Reviews', true],
      ['hand-paper-o', 'Поддержка', 'Support', true], ['line-chart', 'Аналитика', 'Analytics', true],
      ['users', 'Группы', 'Groups'], ['envelope', 'Диалоги', 'Conversations', true],
      ['database', 'Содержимое', 'Content', true],
      ['', 'Модерация', 'Moderation'],
      ['photo', 'Фотографии', 'Photos'], ['envelope', 'Сообщения', 'Messages'],
      ['check-circle', 'Верификации', 'Verifications'],
      ['', 'Система', 'System'],
    ];
    const settings = [
      ['cog', 'Общие настройки', 'General settings'], ['comments-o', 'Настройки чата', 'Chat settings'],
      ['shield', 'Правила цензуры', 'Contact rules'], ['credit-card', 'Платежи и тарифы', 'Payments and plans'],
      ['envelope-o', 'Шаблоны писем', 'Email templates'],
      ['bell-o', 'Уведомления сотрудников', 'Staff notifications', true],
      ['file', 'Страницы', 'Pages'], ['globe', 'Языки', 'Languages'], ['cog', 'Админ панель', 'Admin panel'],
      ['cog', 'Настройка ролей', 'Role settings'], ['cog', 'HTML-макропеременные', 'HTML variables'],
      ['cog', 'Настройка темы', 'Theme settings'], ['file-code-o', 'Темы', 'Themes'],
      ['globe', 'SEO (переводы)', 'SEO translations'], ['vcard', 'Поля профиля', 'Profile fields'],
      ['code', 'Плагины', 'Plugins'], ['gift', 'Подарки', 'Gifts'],
    ];
    const navText = (glyph, ru, en, children) =>
      '<i class="fa fa-' + glyph + '" aria-hidden="true"></i> <span>' + t(ru, en) + '</span>' +
      (children ? '<span class="pull-right-container"><i class="fa fa-angle-left pull-right" aria-hidden="true"></i></span>' : '');
    document.getElementById('shell-navigation').innerHTML = menu.map(([glyph, ru, en, children]) =>
      glyph ? '<li><a>' + navText(glyph, ru, en, children) + '</a></li>' : '<li class="header">' + t(ru, en) + '</li>'
    ).join('') + '<li class="active"><a>' + navText('cog', 'Настройки', 'Settings', true) +
      '</a><ul class="treeview-menu" id="settings-preview-menu">' + settings.map(([glyph, ru, en, current]) =>
        '<li' + (current ? ' class="active"' : '') + '><a' + (current ? ' href="#rules" aria-current="page"' : '') +
        '>' + navText(glyph, ru, en, false) + '</a></li>').join('') + '</ul></li><li><a>' +
      navText('wrench', 'Обслуживание', 'Maintenance', true) + '</a></li>';

    const toggle = document.getElementById('shell-toggle');
    const wide = matchMedia('(min-width: 768px)');
    const sidebar = document.querySelector('#admin-menu .sidebar');
    document.getElementById('settings-preview-menu').style.display = 'block';
    const updateExpanded = () => {
      toggle.setAttribute('aria-expanded', String(wide.matches ?
        !document.body.classList.contains('sidebar-collapse') : document.body.classList.contains('sidebar-open')));
      sidebar.style.maxHeight = wide.matches ? 'calc(100vh - 50px)' : 'calc(100vh - 100px)';
      sidebar.style.overflowY = 'auto';
    };
    toggle.addEventListener('click', event => {
      event.preventDefault();
      document.body.classList.toggle(wide.matches ? 'sidebar-collapse' : 'sidebar-open');
      updateExpanded();
    });
    toggle.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        toggle.click();
      }
    });
    wide.addEventListener('change', () => {
      document.body.classList.remove('sidebar-open', 'sidebar-collapse');
      updateExpanded();
    });
    document.querySelector('#settings-preview-menu [aria-current="page"]').addEventListener('click', event => {
      event.preventDefault();
      document.body.classList.remove('sidebar-open');
      updateExpanded();
      show('rules', true);
    });
    updateExpanded();
  }

  function telegramIssue(rule) {
    const immediate = rule.channels.includes('telegram');
    const delayed = rule.deadline !== 'off' && rule.escalation.includes('telegram');
    if (!immediate && !delayed) return '';
    if (!state.connected) return 'connection';
    const required = [
      ...(immediate ? peopleFor([rule.recipient, rule.secondary]) : []),
      ...(delayed ? peopleFor([rule.reserve]) : []),
    ];
    return required.some(person => person.binding !== 'verified') ? 'binding' : '';
  }

  function ruleStatus(event, rule) {
    if (event.paused) return pill(t('Пауза', 'On hold'), 'warn');
    if (!rule.enabled) return pill(t('Черновик', 'Draft'));
    const issue = telegramIssue(rule);
    const note = issue === 'connection' ? t('Telegram отключён', 'Telegram disconnected') :
      issue === 'binding' ? t('Telegram: требуется привязка', 'Telegram: linking required') : '';
    return pill(t('Включено', 'Enabled'), 'good') + (note ? help(note) : '');
  }

  function escalationText(rule) {
    if (rule.deadline === 'off') return '<span class="staff-dim">' + t('Без эскалации', 'No escalation') + '</span>';
    const when = rule.deadline === 'event' ? t('Срок события не задан', 'Event deadline unset') :
      rule.minutes ? t('Через ' + rule.minutes + ' мин', 'After ' + rule.minutes + ' min') :
        t('Срок не задан', 'Delay unset');
    return '<strong>' + (rule.reserve ? routeName(rule.reserve) : t('Назначьте резерв', 'Choose a backup')) + '</strong>' + help(when);
  }

  function renderRules() {
    const cols = [t('Событие', 'Event'), t('Кому', 'Recipients'), t('Сразу', 'Immediately'),
      t('Если не принято в работу', 'If not acknowledged'), t('Состояние', 'Status'), t('Действие', 'Action')];
    const rows = events.map(event => {
      const r = rules[event.id];
      return '<tr>' +
        cell('', '<strong>' + label(event.name) + '</strong>' + help(label(event.trigger))) +
        cell(cols[1], recipientRoleTitles([r.recipient, r.secondary])) +
        cell(cols[2], channelList(r.channels)) +
        cell(cols[3], escalationText(r)) +
        cell(cols[4], ruleStatus(event, r)) +
        cell('', btn(t('Настроить', 'Configure'), 'edit-rule', event.id), 'staff-rule-action') + '</tr>';
    }).join('');
    const connection = state.connected ? pill(t('Telegram подключён', 'Telegram connected'), 'good') :
      btn(t('Подключить Telegram', 'Connect Telegram'), 'tab', 'channels', 'default', 'paper-plane-o');
    return heading(t('Правила отправки', 'Notification rules'), '', connection) +
      table(cols[0], cols, rows, 'staff-rule-table');
  }

  const catalogSections = {
    work: {
      title: ['Рабочие сигналы', 'Staff alerts'],
      columns: [['Кому', 'Recipients'], ['Состояние', 'Status']],
    },
    preferences: {
      title: ['Личные уведомления', 'Personal notifications'],
      columns: [],
      href: 'https://confideline.com/ru/settings/notifications',
      link: ['Настройки уведомлений', 'Notification settings'],
    },
    mail: {
      title: ['Почтовые события', 'Email events'],
      columns: [['Шаблоны', 'Templates']],
      href: 'https://confideline.com/ru/admin/email-template/index',
      link: ['Шаблоны писем', 'Email templates'],
    },
    modules: {
      title: ['Чат, поддержка и модерация', 'Chat, Support and moderation'],
      columns: [['Кто получает', 'Recipient'], ['Где отображается', 'Where it appears']],
      href: 'https://confideline.com/ru/admin/settings/chat',
      link: ['Настройки чата', 'Chat settings'],
    },
  };

  function catalogRows(section) {
    if (section === 'work') {
      return events.map(event => {
        const rule = rules[event.id];
        const recipients = recipientRoleTitles([rule.recipient, rule.secondary]);
        return {
          name: label(event.name), detail: label(event.trigger), values: [recipients],
          action: '<div class="staff-catalog-action">' + ruleStatus(event, rule) +
            btn(t('Настроить', 'Configure'), 'edit-rule', event.id) + '</div>',
        };
      });
    }
    if (section === 'preferences') {
      return staffNoticeCatalog.preferences.map(name => ({ name: label(name), values: [] }));
    }
    if (section === 'mail') {
      return staffNoticeCatalog.mail.map(([ru, en, templateCount]) => ({
        name: t(ru, en), values: [templateCount ? String(templateCount) : t('Без шаблона', 'No template')],
      }));
    }
    return staffNoticeCatalog.modules.map(([name, who, surface]) => ({
      name: label(name), values: [label(who), label(surface)],
    }));
  }

  function catalogResults() {
    const normalize = text => text.toLowerCase().replaceAll('ё', 'е').trim();
    const entries = catalogRows(state.catalogSection);
    const queryText = normalize(state.catalogQuery);
    const filtered = entries.filter(row => normalize([row.name, row.detail, ...row.values].filter(Boolean).join(' ')).includes(queryText));
    const count = t('Показано ' + filtered.length + ' из ' + entries.length, 'Showing ' + filtered.length + ' of ' + entries.length);
    const cols = [t('Событие', 'Event'), ...catalogSections[state.catalogSection].columns.map(label)];
    const body = filtered.map(row => '<tr>' +
      cell('', '<strong>' + row.name + '</strong>' + (row.detail ? help(row.detail) : '')) +
      row.values.map((value, index) => cell(cols[index + 1], value)).join('') +
      (row.action ? cell(cols[cols.length - 1], row.action) : '') + '</tr>').join('');
    return { count, body: body ? table(cols[0], cols, body, 'staff-catalog-table') :
      '<div class="staff-empty">' + t('Совпадений нет.', 'No matching events.') + '</div>' };
  }

  function renderCatalog() {
    const section = catalogSections[state.catalogSection];
    const results = catalogResults();
    const sections = Object.entries(catalogSections).map(([key, item]) =>
      option(key, label(item.title), state.catalogSection)).join('');
    const navigation = section.href ?
      '<a class="staff-link" href="' + section.href + '" target="_blank" rel="noopener noreferrer">' + label(section.link) + '</a>' : '';
    return heading(t('Каталог событий', 'Event catalog'), '', navigation) +
      '<div class="staff-log-filters staff-catalog-filters">' +
      select('catalog-section', t('Раздел', 'Section'), sections) +
      input('catalog-query', t('Найти в разделе', 'Search this section'), '', 'search') +
      '</div><p class="staff-catalog-count" id="catalog-count" role="status">' + results.count + '</p>' +
      '<div id="catalog-results">' + results.body + '</div>';
  }

  function renderChannels() {
    const demoControls = qaMode ? '<div class="staff-command">' +
      btn(t('Подставить демотокен', 'Fill demo token'), 'demo-token') +
      (state.bot ? btn(t('Демотокен другого бота', 'Demo token for a different bot'), 'other-demo-token') : '') +
      '</div>' : '';
    const tokenForm = '<form id="telegram-form"><div class="staff-inline">' +
      input('bot-token', t('Токен Telegram-бота', 'Telegram bot token'), '', 'password',
        'autocomplete="new-password" autocapitalize="none" spellcheck="false" placeholder="' +
        t('Токен из BotFather', 'Token from BotFather') + '"') +
      '<div class="staff-command"><button type="submit" class="btn btn-primary staff-btn">' +
      t('Проверить и подключить', 'Verify and connect') + '</button>' +
      (state.connected ? btn(t('Отмена', 'Cancel'), 'cancel-token') : '') + '</div></div>' +
      demoControls + '<p class="staff-form-error" id="bot-error" role="alert" hidden></p></form>';
    const botDetails = state.connected ? '<dl class="staff-details"><div><dt>' + t('Бот', 'Bot') +
      '</dt><dd>' + demoBots[state.bot].username + '</dd></div><div><dt>' + t('Личные привязки', 'Personal connections') +
      '</dt><dd>' + staff.filter(p => p.binding === 'verified').length + ' / ' + staff.length + '</dd></div></dl>' : '';
    const botActions = state.connected && !state.editingToken ?
      '<div class="staff-command">' + btn(t('Настроить получателей', 'Manage recipients'), 'tab', 'recipients', 'primary') +
        btn(t('Заменить токен', 'Replace token'), 'replace-token') + btn(t('Отключить', 'Disconnect'), 'confirm-disconnect') + '</div>' : '';
    return heading(t('Каналы доставки', 'Delivery channels')) +
      '<div class="staff-settings"><section class="staff-outline"><div class="staff-card-head staff-command"><h3>' +
      icon('paper-plane-o') + ' ' + t('Telegram-бот', 'Telegram bot') + '</h3>' +
      (state.connected ? pill(t('Подключён', 'Connected'), 'good') : pill(t('Не подключён', 'Not connected'))) +
      '</div><div class="staff-card-body">' + botDetails + botActions + (!state.connected || state.editingToken ? tokenForm : '') +
      '</div></section><section class="staff-outline">' +
      '<div class="staff-channel-row">' + icon('bell-o') + '<div><strong>' + t('Внутренние уведомления', 'In-app notifications') +
      '</strong><p class="staff-muted">' + t('Основной канал для всех включённых правил.', 'The primary channel for every enabled rule.') + '</p></div></div>' +
      '<div class="staff-channel-row">' + icon('envelope-o') + '<div><strong>' + label(channels.mail) +
      '</strong><p class="staff-muted">' + t('Уведомления приходят на рабочий адрес сотрудника.', 'Alerts go to the staff member’s work address.') +
      '</p></div></div></section></div>';
  }

  function renderStaffResults() {
    const pageSize = 20;
    const query = state.staffQuery.trim().toLocaleLowerCase();
    const matched = staff.filter(person =>
      (!state.staffRole || person.role === state.staffRole) &&
      label(person.name).toLocaleLowerCase().includes(query));
    const lastPage = Math.max(1, Math.ceil(matched.length / pageSize));
    state.staffPage = Math.min(state.staffPage, lastPage);
    const first = (state.staffPage - 1) * pageSize;
    const current = matched.slice(first, first + pageSize);
    const cols = [t('Сотрудник', 'Staff member'), t('Роль', 'Role'), 'Telegram', t('Проверка', 'Delivery check'), t('Действия', 'Actions')];
    const rows = current.map(person => {
      const verified = person.binding === 'verified';
      const pending = person.binding === 'pending';
      const expired = person.binding === 'expired';
      const relink = person.binding === 'relink';
      const actions = !state.connected ? '<span class="staff-dim">—</span>' : verified ?
        '<div class="staff-command">' + btn(t('Проверить доставку', 'Test delivery'), 'test-recipient', person.id) +
        btn(t('Отвязать', 'Unlink'), 'confirm-unlink', person.id) + '</div>' :
        btn(pending ? t('Открыть привязку', 'Open pairing') :
          expired ? t('Выдать новую ссылку', 'Issue a new link') : t('Привязать', 'Link'), 'open-binding', person.id);
      const binding = verified ? pill(t('Привязан', 'Linked'), 'good') +
        (!state.connected ? help(t('Доставка приостановлена', 'Delivery paused')) : '') :
        pending ? pill(t('Ждёт подтверждения', 'Awaiting confirmation'), 'warn') :
        expired ? pill(t('Ссылка истекла', 'Link expired'), 'warn') :
        relink ? pill(t('Нужна перепривязка', 'Link again'), 'warn') : pill(t('Нет привязки', 'Not linked'));
      return '<tr>' + cell('', '<strong>' + label(person.name) + '</strong>') +
        cell(cols[1], systemRoleTitles[person.role]) + cell(cols[2], binding) +
        cell(cols[3], person.checked ? t('Тест принят каналом', 'Test accepted by channel') : '—') +
        cell('', actions, 'staff-mobile-actions') + '</tr>';
    }).join('');
    const footer = '<div class="staff-list-footer"><span class="staff-muted" role="status">' +
      (matched.length ? t('Показано ', 'Showing ') + (first + 1) + '–' + (first + current.length) +
        t(' из ', ' of ') + matched.length : t('Сотрудники не найдены', 'No staff found')) + '</span>' +
      (lastPage > 1 ? '<nav class="staff-command" aria-label="' + t('Страницы списка сотрудников', 'Staff list pages') + '">' +
        (state.staffPage > 1 ? btn(t('Назад', 'Previous'), 'staff-page', state.staffPage - 1) : '') +
        '<span class="staff-muted">' + state.staffPage + ' / ' + lastPage + '</span>' +
        (state.staffPage < lastPage ? btn(t('Далее', 'Next'), 'staff-page', state.staffPage + 1) : '') + '</nav>' : '') +
      '</div>';
    return footer + (current.length ? table(t('Список сотрудников', 'Staff list'), cols, rows, 'staff-recipient-table') : '');
  }

  function refreshStaffResults() {
    document.getElementById('staff-list-results').innerHTML = renderStaffResults();
  }

  function renderRecipients() {
    const roleOptions = option('', t('Все роли', 'All roles'), state.staffRole) +
      Object.entries(systemRoleTitles).map(([key, title]) => option(key, title, state.staffRole)).join('');
    return heading(t('Сотрудники', 'Staff'), '',
      state.connected ? '' : btn(t('Подключить Telegram', 'Connect Telegram'), 'tab', 'channels', 'default', 'paper-plane-o')) +
      '<div class="staff-log-filters staff-catalog-filters">' +
      input('staff-name-query', t('Поиск сотрудника', 'Search staff'), '', 'search') +
      select('staff-system-role', t('Роль', 'Role'), roleOptions) + '</div>' +
      '<div id="staff-list-results" tabindex="-1">' + renderStaffResults() + '</div>';
  }

  function renderDuty() {
    const columns = [t('Назначение', 'Assignment'), t('Сотрудник', 'Staff member'), t('Роль', 'Role')];
    const rows = Object.keys(state.duty).map(position => {
      const person = personFor(position);
      return '<tr>' + cell(columns[0], label(roles[position])) +
        cell(columns[1], person ? label(person.name) : t('Не назначен', 'Unassigned')) +
        cell(columns[2], systemRoleTitles.admin) + '</tr>';
    }).join('');
    return heading(t('Дежурство', 'On-call shift'), '',
      btn(t('Изменить дежурство', 'Edit shift'), 'edit-duty')) +
      table(t('Состав дежурства', 'On-call assignments'), columns, rows);
  }

  const deliveryLabels = {
    queued: ['В очереди', 'Queued'],
    accepted: ['Принято каналом', 'Accepted by channel'],
    failed: ['Ошибка доставки', 'Delivery error'],
    unknown: ['Исход неизвестен', 'Outcome unknown'],
    skipped: ['Не отправлено', 'Not sent'],
  };
  const deliveryKinds = { queued: 'warn', accepted: 'good', failed: 'bad', unknown: 'warn' };
  const reaction = signal => {
    if (!signal) return ['—', ''];
    if (signal.status === 'ack') return [t('Принято в работу', 'Acknowledged'), 'good'];
    if (signal.status === 'closed') return [t('Закрыто', 'Closed'), ''];
    if (signal.event === 'payment' && !acknowledgers(signal).length) {
      return [t('Нет доступного исполнителя', 'No available assignee'), 'warn'];
    }
    if (signal.escalated) return [t('Передано резерву', 'Escalated to backup'), 'warn'];
    if (!signal.eligible.length) return [t('Нет доступных получателей', 'No available recipients'), 'warn'];
    return [t('Ждёт реакции', 'Awaiting acknowledgement'), 'warn'];
  };

  function signoff(signal) {
    if (!signal?.acceptedBy) return '';
    return help(label(staff.find(person => person.id === signal.acceptedBy).name) + ' · ' + signal.acceptedAt);
  }

  function renderJournal() {
    const cols = [t('Время', 'Time'), t('Событие', 'Event'), t('Получатель', 'Recipient'), t('Канал', 'Channel'),
      t('Доставка', 'Delivery'), t('Реакция', 'Acknowledgement')];
    const results = state.attempts.filter(item => (!state.channelFilter || item.channel === state.channelFilter) &&
      (!state.deliveryFilter || item.result === state.deliveryFilter));
    const rows = results.map(item => {
      const signal = state.signals.get(item.signalId);
      const [react, kind] = reaction(signal);
      const read = signal?.readBy === item.personId && item.channel === 'site' && item.result === 'accepted' ?
        help(t('Открыто на сайте', 'Opened in the site')) : '';
      const reference = item.signalId ? ' · #' + item.signalId : '';
      return '<tr>' + cell(cols[0], item.time, 'staff-compact') +
        cell('', '<strong>' + item.title + '</strong>' + help(item.phase + reference)) +
        cell(cols[2], item.person) + cell(cols[3], label(channels[item.channel])) +
        cell(cols[4], pill(label(deliveryLabels[item.result]), deliveryKinds[item.result] || '') +
          read +
          (item.reason ? help(item.reason) : '')) +
        cell(cols[5], react === '—' ? react : pill(react, kind) + signoff(signal)) + '</tr>';
    }).join('');
    const current = state.active;
    const activeTest = current && current.status === 'waiting';
    const filters = '<div class="staff-log-filters">' + select('log-channel', t('Канал', 'Channel'),
      option('', t('Все каналы', 'All channels'), state.channelFilter) +
      Object.entries(channels).map(([key, name]) => option(key, label(name), state.channelFilter)).join('')) +
      select('log-result', t('Доставка', 'Delivery'), option('', t('Все результаты', 'All results'), state.deliveryFilter) +
        Object.entries(deliveryLabels).map(([key, name]) => option(key, label(name), state.deliveryFilter)).join('')) +
      (state.channelFilter || state.deliveryFilter ? btn(t('Сбросить фильтры', 'Clear filters'), 'clear-log-filters') : '') + '</div>';
    const actions = qaMode && !activeTest ? btn(t('Проверить сценарий', 'Test a scenario'), 'open-scenario', '', 'primary', 'flask') : '';
    const testPanel = qaMode && current ? '<div class="staff-active-test"><strong>' + t('Проверка правила', 'Rule test') +
      ' #' + current.id + ' · ' + label(eventById(current.event).name) + '</strong><p>' + pill(...reaction(current)) + '</p>' +
      signoff(current) +
      (activeTest ? '<div class="staff-command">' +
        (acknowledgers(current).length > 0 ? btn(t('Смоделировать принятие', 'Simulate acknowledgement'), 'ack', '', 'primary') : '') +
        (current.eligible.length > 0 && !current.readBy ? btn(t('Смоделировать прочтение', 'Simulate opening'), 'read') : '') +
        (current.failure === 'mail' && !current.mailRestored && hasFailedMail(current.id) ?
          btn(t('Смоделировать восстановление почты', 'Simulate mail recovery'), 'recover-mail') : '') +
        (scheduleReady(current.rule) && current.rule.repeat && !current.repeated && !current.escalated ?
          btn(t('Смоделировать повтор', 'Simulate repeat'), 'repeat') : '') +
        (scheduleReady(current.rule) && current.rule.reserve && !current.escalated ?
          btn(t('Смоделировать просрочку', 'Simulate missed deadline'), 'overdue') : '') +
        btn(t('Закрыть тест', 'Close test'), 'close-test') + '</div>' +
        (current.rule.deadline !== 'off' && !scheduleReady(current.rule) ?
          '<p class="staff-muted">' + t('Для проверки передачи резерву задайте срок в правиле и запустите новый тест.',
            'Set a delay in the rule and start a new test to check escalation.') + '</p>' : '') :
        '<p class="staff-muted">' + t('Повторы и эскалация остановлены.', 'Repeats and escalation have stopped.') + '</p>' +
        (current.status === 'ack' ? '<div class="staff-command">' + btn(t('Закрыть тест', 'Close test'), 'close-test') + '</div>' : '')
      ) + '</div>' : '';
    return heading(t('Журнал уведомлений', 'Notification log'), '', actions) +
      testPanel + filters + (results.length ? table(t('Попытки доставки', 'Delivery attempts'), cols, rows, 'staff-log-table') :
        '<div class="staff-empty">' + (state.attempts.length ? t('По выбранным фильтрам записей нет.', 'No entries match these filters.') :
          t('Записей пока нет.', 'No entries yet.')) + '</div>');
  }

  function show(name = state.tab, focus = false) {
    const renderers = { rules: renderRules, catalog: renderCatalog, channels: renderChannels,
      recipients: renderRecipients, duty: renderDuty, journal: renderJournal };
    if (!Object.hasOwn(renderers, name)) return;
    const previous = panel.contains(document.activeElement) ? document.activeElement : null;
    state.tab = name;
    panel.innerHTML = renderers[name]();
    if (name === 'catalog') document.getElementById('catalog-query').value = state.catalogQuery;
    if (name === 'recipients') document.getElementById('staff-name-query').value = state.staffQuery;
    panel.setAttribute('aria-labelledby', 'tab-' + name);
    tabButtons.forEach(button => {
      const active = button.dataset.tab === name;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });
    if (!focus && previous) {
      const replacement = previous.id ? document.getElementById(previous.id) :
        previous.dataset.action ? [...panel.querySelectorAll('[data-action]')].find(control =>
          control.dataset.action === previous.dataset.action && control.dataset.value === previous.dataset.value) : null;
      (replacement || panel).focus({ preventScroll: true });
    }
  }

  function notify(text) {
    feedback.hidden = false;
    feedback.textContent = text;
  }

  function openDialog(title, body, actions, hint = '', formId = '') {
    returnFocus = document.activeElement;
    const before = formId ? '<form id="' + formId + '" novalidate>' : '';
    dialog.innerHTML = before + '<div class="staff-dialog-head"><div><h2 class="staff-dialog-title" id="staff-dialog-title">' +
      title + '</h2>' + (hint ? '<p class="staff-muted">' + hint + '</p>' : '') + '</div>' +
      '<button class="staff-dialog-close" type="button" data-action="close-dialog" aria-label="' + t('Закрыть окно', 'Close dialog') + '">×</button></div>' +
      '<div class="staff-dialog-body">' + body + '<p class="staff-form-error" id="staff-form-error" role="alert" hidden></p></div>' +
      '<div class="staff-dialog-footer">' + actions + '</div>' + (formId ? '</form>' : '');
    dialog.showModal();
  }

  dialog.addEventListener('close', () => {
    const target = returnFocus?.isConnected ? returnFocus : root.querySelector('[aria-selected="true"]');
    target?.focus();
  });

  const cancel = () => btn(t('Отмена', 'Cancel'), 'close-dialog');
  const submit = text => '<button type="submit" class="btn btn-primary staff-btn">' + text + '</button>';
  const optionCheck = (name, key, text, isChecked, disabled = false) =>
    '<label class="staff-option' + (disabled ? ' disabled' : '') + '"><input type="checkbox" name="' + name + '" value="' + key +
    '"' + (isChecked ? ' checked' : '') + (disabled ? ' disabled' : '') + '>' + text + '</label>';
  const channelChecks = (name, list) => '<div class="staff-options">' + Object.keys(channels).map(key =>
    optionCheck(name, key, icon(channelIcons[key]) + label(channels[key]), list.includes(key), key === 'site')).join('') + '</div>';

  function openDuty() {
    const administrators = staff.filter(person => person.role === 'admin');
    const dutyFields = Object.entries(state.duty).map(([position, assignedId]) => {
      const options = option('', t('Не назначен', 'Unassigned'), assignedId) +
        administrators.map(person => option(person.id, label(person.name), assignedId)).join('');
      return select('duty-' + position, label(roles[position]), options);
    }).join('');
    openDialog(t('Дежурство', 'On-call shift'), '<div class="staff-grid-2">' + dutyFields + '</div>',
      cancel() + submit(t('Сохранить', 'Save')), '', 'duty-form');
  }

  function saveDuty(form) {
    const values = new FormData(form);
    const admin = values.get('duty-admin');
    const reserve = values.get('duty-reserve');
    if (admin && admin === reserve) {
      showError(t('Выберите другого дежурного для резерва.', 'Choose a different backup.'), 'duty-reserve');
      return;
    }
    state.duty = { admin, reserve };
    dialog.close();
    show();
    notify(t('Состав дежурства сохранён.', 'On-call assignments saved.'));
  }

  function roleOptions(event, selected, allowEmpty = false) {
    const eligible = staff.filter(person => person.duties.some(duty => event.allowed.includes(duty)));
    return (allowEmpty ? option('', t('Без дополнительного получателя', 'No second recipient'), selected) : '') +
      '<optgroup label="' + t('По назначению', 'By assignment') + '">' + event.allowed.map(key => option(key, label(roles[key]), selected)).join('') +
      '</optgroup><optgroup label="' + t('Сотрудники', 'Staff members') + '">' +
      eligible.map(person => option('person-' + person.id, label(person.name), selected)).join('') + '</optgroup>';
  }

  function openRule(id) {
    const event = eventById(id);
    const rule = rules[id];
    const paidIncident = id === 'payment';
    const backupOptions = paidIncident ? ['reserve'] : ['reserve', 'queue', 'admin'];
    const reserveOptions = backupOptions.map(key => option(key, label(roles[key]), rule.reserve)).join('');
    const deadlineOptions = (paidIncident ? '' : option('off', t('Без эскалации', 'No escalation'), rule.deadline)) +
      option('manual', t('По времени ожидания реакции', 'After an acknowledgement delay'), rule.deadline) +
      (id === 'waiting' ? option('event', t('По сроку события', 'At the event deadline'), rule.deadline) : '');
    const firstRecipients = paidIncident ? option('admin', label(roles.admin), rule.recipient) :
      roleOptions(event, rule.recipient);
    const coverageHint = paidIncident ? help(t('При отсутствии дежурного администратора сигнал сразу получит резервный.',
      'If the administrator on duty is unavailable, the backup receives the alert immediately.')) : '';
    const gateNotice = event.paused ? notice(t('Отправка по этому событию недоступна. Настройки можно сохранить.',
      'Delivery is unavailable for this event. You can save its settings.'), 'warn') : '';
    const body = '<fieldset class="staff-rule-part"><legend>' + t('Получатели', 'Recipients') + '</legend><div class="staff-grid-2">' +
      select('recipient', paidIncident ? t('Кто принимает в работу', 'Who acknowledges') :
        t('Первый получатель', 'First recipient'), firstRecipients) +
      select('secondary', paidIncident ? t('Кого уведомить', 'Who else to notify') :
        t('Дополнительный получатель', 'Second recipient'), paidIncident ?
        option('payment', label(roles.payment), rule.secondary) : roleOptions(event, rule.secondary, true)) +
      '</div>' + coverageHint + '</fieldset><fieldset class="staff-rule-part"><legend>' + t('Каналы сразу после события', 'Channels when the event occurs') +
      '</legend>' + channelChecks('first-channel', rule.channels) + '</fieldset>' +
      '<fieldset class="staff-rule-part"><legend>' + t('Повтор и эскалация', 'Repeat and escalation') +
      '</legend><div class="staff-grid-2">' +
      select('deadline', t('Если сотрудник не принял сигнал', 'If the event is not acknowledged'), deadlineOptions) +
      select('priority', t('Приоритет', 'Priority'), option('normal', t('Обычный', 'Normal'), rule.priority) +
        option('high', t('Высокий', 'High'), rule.priority) + option('critical', t('Критический', 'Critical'), rule.priority)) +
      '</div><div id="escalation-fields" class="staff-escalate"' + (rule.deadline === 'off' ? ' hidden' : '') + '>' +
      '<div class="staff-grid-2">' + select('reserve', t('Передать', 'Send to'), reserveOptions) +
      '<div id="minutes-field"' + (rule.deadline !== 'manual' ? ' hidden' : '') + '>' +
      input('minutes', t('До передачи резерву, мин', 'Escalation delay, min'), rule.minutes, 'number', 'min="1" inputmode="numeric"') +
      '</div>' + input('repeat-minutes', t('До повтора, мин', 'Reminder delay, min'), rule.repeat, 'number',
        'min="1" inputmode="numeric" placeholder="' + t('По желанию', 'Optional') + '"') +
      '</div><p class="staff-muted staff-escalate">' + t('Время считается от создания сигнала. При подтверждении или закрытии отсчёт прекращается.',
        'Timing starts when the alert is created and stops when it is acknowledged or closed.') + '</p>' +
      channelChecks('reserve-channel', rule.escalation) + '</div></fieldset>' + gateNotice +
      (event.paused ? '' : '<div class="staff-options">' +
        optionCheck('enable-rule', 'yes', t('Включить правило', 'Enable this rule'), rule.enabled) + '</div>');
    openDialog(label(event.name), body, cancel() + submit(t('Сохранить', 'Save')), label(event.trigger), 'rule-form');
    dialog.querySelector('form').dataset.event = id;
  }

  function showError(message, field) {
    const error = dialog.querySelector('#staff-form-error');
    error.hidden = false;
    error.textContent = message;
    if (field) {
      const el = dialog.querySelector('#' + field);
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', 'staff-form-error');
      el.focus();
    }
  }

  function saveRule(form) {
    const event = eventById(form.dataset.event);
    const values = new FormData(form);
    const deadline = values.get('deadline');
    const enabled = !event.paused && values.has('enable-rule');
    const minutes = form.elements.minutes.value;
    const repeat = form.elements['repeat-minutes'].value;
    const first = ['site', ...values.getAll('first-channel')];
    const escalation = ['site', ...values.getAll('reserve-channel')];
    if (deadline === 'manual' && (enabled || minutes) && !validMinutes(minutes)) {
      showError(t('Укажите срок в целых минутах, больше нуля.', 'Enter a positive whole number of minutes.'), 'minutes');
      return;
    }
    if (enabled && deadline === 'event') {
      showError(t('У события нет заданного срока. Выберите «По времени ожидания реакции» и укажите время.',
        'This event has no deadline. Choose “After an acknowledgement delay” and enter a delay.'), 'deadline');
      return;
    }
    if (deadline !== 'off' && repeat &&
        (!validMinutes(repeat) || (deadline === 'manual' && minutes && Number(repeat) >= Number(minutes)))) {
      showError(t('Повтор должен сработать до передачи резерву.', 'The repeat must occur before escalation.'), 'repeat-minutes');
      return;
    }
    const recipients = peopleFor([values.get('recipient'), values.get('secondary')]);
    const backup = personFor(values.get('reserve'));
    if (deadline !== 'off' && backup && recipients.some(person => person.id === backup.id)) {
      showError(t('Выберите другого сотрудника на резерв. Сейчас резерв совпадает с основным или дополнительным получателем.',
        'Choose a different backup. The backup matches one of the primary recipients.'), 'reserve');
      return;
    }
    const nextRule = {
      recipient: values.get('recipient'), secondary: values.get('secondary'),
      channels: first, deadline, minutes: deadline === 'manual' ? minutes : '',
      repeat: deadline !== 'off' ? repeat : '', reserve: deadline !== 'off' ? values.get('reserve') : '',
      escalation, priority: values.get('priority'), enabled,
    };
    const issue = enabled ? telegramIssue(nextRule) : '';
    if (issue === 'connection') {
      showError(t('Подключите Telegram во вкладке «Каналы» или снимите выбор этого канала.',
        'Connect Telegram under Channels or clear it from this rule.'));
      return;
    }
    if (issue === 'binding') {
      showError(t('В выбранной схеме есть получатель без привязки Telegram. Проверьте вкладку «Получатели».',
        'A selected recipient has no Telegram link. Check the Recipients tab.'));
      return;
    }
    rules[event.id] = nextRule;
    dialog.close();
    show();
    notify(enabled ? t('Правило включено.', 'Rule enabled.') :
      t('Черновик правила сохранён.', 'Rule draft saved.'));
  }

  function connect(form) {
    const field = form.elements['bot-token'];
    const bot = Object.keys(demoBots).find(key => demoBots[key].token === field.value.trim());
    if (!bot) {
      const error = form.querySelector('#bot-error');
      error.hidden = false;
      error.textContent = t('Подключить бота не удалось. Проверьте токен.', 'Could not connect the bot. Check the token.');
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    field.value = '';
    if (state.bot && state.bot !== bot) {
      confirmAction(t('Подключить другого бота?', 'Connect a different bot?'),
        t('Привязки относятся к текущему боту. После смены сотрудники заново подтвердят свои аккаунты в Telegram.',
          'Staff links belong to the current bot. Staff will need to confirm their Telegram accounts again.'),
        t('Сменить бота', 'Switch bot'), 'switch-bot', bot);
      return;
    }
    finishConnection(bot);
  }

  function finishConnection(bot) {
    if (state.bot && state.bot !== bot) {
      staff.forEach(person => {
        if (person.binding !== 'none') person.binding = 'relink';
        person.checked = false;
      });
    }
    state.bot = bot;
    state.connected = true;
    state.editingToken = false;
    show();
    notify(t('Telegram подключён. Теперь можно настроить получателей.', 'Telegram is connected. You can now manage recipients.'));
  }

  function confirmAction(title, text, confirmLabel, action, value = '') {
    openDialog(title, '<p>' + text + '</p>', cancel() + btn(confirmLabel, action, value, 'danger'));
  }

  function openBinding(id) {
    if (!state.connected) return;
    const person = staff.find(p => p.id === id);
    const pending = person.binding === 'pending';
    const body = '<p>' + (pending ?
      t('Ссылка появилась в рабочем аккаунте сотрудника. Сотруднику нужно открыть её, запустить бота и подтвердить привязку в Confideline.',
        'The link is available in the staff account. The staff member opens it, starts the bot and confirms the link in Confideline.') :
      t('Создайте одноразовую ссылку для этого сотрудника. Она появится в его рабочем аккаунте.',
        'Create a one-time link for this staff member. It will appear in their staff account.')) + '</p>';
    const action = !pending ? btn(t('Создать ссылку', 'Create link'), 'create-binding', id, 'primary') : qaMode ?
      btn(t('Смоделировать истечение ссылки', 'Simulate link expiry'), 'expire-binding', id) +
      btn(t('Смоделировать подтверждение', 'Simulate confirmation'), 'verify-binding', id, 'primary') : '';
    const close = pending ? btn(t('Закрыть', 'Close'), 'close-dialog') : cancel();
    openDialog(t('Привязка Telegram', 'Link Telegram'), body, close + action, label(person.name));
  }

  function addAttempt(title, person, channel, options = {}) {
    let result = 'accepted';
    let reason = '';
    if (options.absent === person.id) {
      result = 'skipped';
      reason = t('Сотрудник вне смены', 'Staff member is off duty');
    } else if (channel === 'telegram' && (!state.connected || person.binding !== 'verified')) {
      result = 'skipped';
      reason = state.connected ? t('Нет привязки получателя', 'Recipient is not linked') : t('Бот отключён', 'Bot disconnected');
    } else if (channel === 'telegram' && options.failure === 'telegram') {
      result = 'failed';
      reason = t('Telegram недоступен', 'Telegram unavailable');
    } else if (channel === 'mail') {
      const pending = state.attempts.find(row => row.signalId === options.signalId &&
        row.personId === person.id && row.channel === 'mail' &&
        (row.result === 'queued' || row.result === 'unknown'));
      if (pending) {
        result = 'skipped';
        reason = pending.result === 'queued' ?
          t('Предыдущее письмо ещё в очереди', 'The previous email is still queued') :
          t('Нужно уточнить итог предыдущей попытки', 'Confirm the previous attempt before retrying');
      } else if (options.withoutEmail === person.id) {
        result = 'skipped';
        reason = t('Нет рабочего адреса', 'Work email is missing');
      } else if (options.failure === 'mail') {
        result = 'failed';
        reason = t('Почтовый сервис отклонил отправку', 'The mail service rejected the send');
      } else if (options.failure === 'mail-queued') {
        result = 'queued';
        reason = t('Почтовый сервис ещё не ответил', 'No mail service response yet');
      } else if (options.failure === 'mail-unknown') {
        result = 'unknown';
        reason = t('Сбой после возможной отправки. Нужна сверка.', 'The email may have been sent. Verify the outcome.');
      }
    }
    state.attempts.unshift({
      title, person: label(person.name), personId: person.id, channel, result, reason, time: savedOn(),
      phase: options.phase || t('Тест доставки', 'Delivery test'), signalId: options.signalId,
    });
  }

  function openScenario() {
    const scenarioEvents = events.filter(event => !event.paused);
    openDialog(t('Проверить правило', 'Test a rule'),
      '<div class="staff-grid-2">' +
      select('scenario-event', t('Событие для проверки', 'Event to test'),
        scenarioEvents.map(event => option(event.id, label(event.name), 'payment')).join('')) +
      select('scenario-failure', t('Условия', 'Conditions'),
        option('', t('Обычная доставка', 'Normal delivery'), '') +
        option('telegram', t('Telegram временно недоступен', 'Telegram unavailable'), '') +
        option('mail', t('Почтовый сервис отклоняет отправку', 'Mail service rejects the send'), '') +
        option('mail-queued', t('Письмо ещё в очереди', 'Email is still queued'), '') +
        option('mail-unknown', t('Исход отправки письма неизвестен', 'Email send outcome is unknown'), '') +
        option('no-work-email', t('У первого получателя нет рабочего адреса', 'First recipient has no work email'), '') +
        option('absent', t('Первый получатель вне смены', 'First recipient is off duty'), '')) + '</div>' +
      '<div class="staff-ticket-sample"><p><strong>' + t('Сообщение вне сайта', 'External notification') + '</strong></p>' +
      '<p id="scenario-message">' + label(eventById('payment').name) + '</p><p class="staff-muted">' +
      t('Открыть сигнал в Confideline', 'Open the alert in Confideline') + '</p></div>',
      cancel() + submit(t('Запустить проверку', 'Run test')), '', 'scenario-form');
  }

  function simulate(form) {
    const values = new FormData(form);
    const event = eventById(values.get('scenario-event'));
    const rule = rules[event.id];
    const failure = values.get('scenario-failure');
    const initialPeople = peopleFor([rule.recipient, rule.secondary]);
    const signal = { id: ++state.serial, event: event.id, rule: { ...rule }, status: 'waiting',
      initialPersonIds: initialPeople.map(person => person.id),
      failure, escalated: false, repeated: false, mailRestored: false,
      absent: failure === 'absent' ? personFor(rule.recipient)?.id : '',
      withoutEmail: failure === 'no-work-email' ? personFor(rule.recipient)?.id : '',
      eligible: [], readBy: '', acceptedBy: '', acceptedAt: '',
    };
    state.active = signal;
    state.signals.set(signal.id, signal);
    deliverStage(signal, initialPeople, rule.channels, t('Первичный сигнал', 'Initial alert'));
    if (signal.event === 'payment' && !acknowledgers(signal).length) sendToBackup(signal);
    dialog.close();
    show();
  }

  function deliverStage(signal, people, methods, phase) {
    const name = label(eventById(signal.event).name);
    const failure = signal.mailRestored ? '' : signal.failure;
    for (const person of people) {
      if (person.id !== signal.absent && methods.includes('site') && !signal.eligible.includes(person.id)) {
        signal.eligible.push(person.id);
      }
      for (const channel of methods) addAttempt(name, person, channel, {
        failure, phase, absent: signal.absent, withoutEmail: signal.withoutEmail, signalId: signal.id,
      });
    }
  }

  function sendToBackup(signal) {
    const backup = personFor(signal.rule.reserve);
    if (!backup || signal.escalated || backup.id === signal.absent || signal.initialPersonIds.includes(backup.id)) return;
    signal.escalated = true;
    deliverStage(signal, [backup], signal.rule.escalation, t('Сигнал резерву', 'Alert to backup'));
  }

  function acknowledgers(signal) {
    if (signal.event !== 'payment') return signal.eligible;
    const assignments = [signal.rule.recipient, signal.escalated ? signal.rule.reserve : ''];
    const administrators = peopleFor(assignments).map(person => person.id);
    return signal.eligible.filter(id => administrators.includes(id));
  }

  function hasFailedMail(id) {
    return state.attempts.some(row => row.signalId === id && row.channel === 'mail' && row.result === 'failed');
  }

  function recoverMail(signal) {
    const attempts = state.attempts.filter(row => row.signalId === signal.id && row.channel === 'mail' && row.result === 'failed');
    const recipients = [...new Set(attempts.map(row => row.personId))].map(id => staff.find(person => person.id === id));
    signal.mailRestored = true;
    deliverStage(signal, recipients, ['mail'], t('Повтор доставки почты', 'Email delivery retry'));
  }

  function openAcknowledgement() {
    const signal = state.active;
    if (signal?.status !== 'waiting') return;
    const candidates = acknowledgers(signal);
    if (!candidates.length) return;
    openDialog(t('Принятие сигнала', 'Acknowledge alert'),
      select('ack-staff', t('Кто взял в работу', 'Who acknowledges'),
        candidates.map(id => option(id, label(staffById(id).name), candidates[0])).join('')) +
      '<p class="staff-muted staff-escalate">' + t('Подтверждение фиксирует реакцию сотрудника. Диалог, тикет и консультация продолжают свой обычный процесс.',
        'This records the staff response. The conversation, ticket or session keeps its existing workflow.') + '</p>',
      cancel() + submit(t('Принято в работу', 'Acknowledge')), '', 'ack-form');
  }

  function acknowledge(form) {
    const signal = state.active;
    const person = new FormData(form).get('ack-staff');
    if (signal?.status !== 'waiting' || !acknowledgers(signal).includes(person)) return;
    signal.status = 'ack';
    signal.acceptedBy = person;
    signal.acceptedAt = savedOn();
    dialog.close();
    show();
  }

  function advance(kind) {
    const active = state.active;
    if (kind === 'close-test' && active && active.status !== 'closed') {
      active.status = 'closed';
      show();
      return;
    }
    if (active?.status !== 'waiting') return;
    const { rule } = active;
    if (kind === 'read' && !active.readBy && active.eligible.length) {
      active.readBy = active.eligible[0];
    } else if (kind === 'recover-mail' && active.failure === 'mail' && !active.mailRestored && hasFailedMail(active.id)) {
      recoverMail(active);
    } else if (kind === 'overdue' && !active.escalated && scheduleReady(rule) && rule.reserve) {
      sendToBackup(active);
    } else if (kind === 'repeat' && scheduleReady(rule) && rule.repeat && !active.repeated && !active.escalated) {
      active.repeated = true;
      deliverStage(active, peopleFor([rule.recipient, rule.secondary]), rule.channels, t('Один повтор', 'One repeat'));
    }
    show();
  }

  function fillDemoToken(key) {
    const field = document.getElementById('bot-token');
    field.value = demoBots[key].token;
    field.removeAttribute('aria-invalid');
    document.getElementById('bot-error').hidden = true;
    field.focus();
  }

  const actions = {
    'tab': value => show(value, true),
    'edit-rule': openRule,
    'edit-duty': openDuty,
    'staff-page': value => {
      state.staffPage = Number(value);
      refreshStaffResults();
      document.getElementById('staff-list-results').focus({ preventScroll: true });
    },
    'demo-token': () => fillDemoToken(state.bot || 'primary'),
    'other-demo-token': () => fillDemoToken(state.bot === 'primary' ? 'alternate' : 'primary'),
    'switch-bot': bot => {
      dialog.close();
      finishConnection(bot);
    },
    'replace-token': () => { state.editingToken = true; show(); document.getElementById('bot-token').focus(); },
    'cancel-token': () => { state.editingToken = false; show(); },
    'confirm-disconnect': () => confirmAction(t('Отключить Telegram?', 'Disconnect Telegram?'),
      t('Отправка через Telegram приостановится. Внутренние уведомления и почта продолжат работать по правилам.',
        'Telegram delivery will pause. In-app and email delivery will continue according to their rules.'),
      t('Отключить', 'Disconnect'), 'disconnect'),
    'disconnect': () => {
      state.connected = false;
      state.editingToken = false;
      staff.forEach(person => {
        if (person.binding === 'pending') person.binding = 'none';
        person.checked = false;
      });
      dialog.close();
      show();
      notify(t('Telegram отключён.', 'Telegram disconnected.'));
    },
    'open-binding': openBinding,
    'create-binding': id => {
      staff.find(p => p.id === id).binding = 'pending';
      dialog.close();
      show();
      notify(t('Ссылка создана в рабочем аккаунте сотрудника.', 'The link is available in the staff account.'));
    },
    'verify-binding': id => {
      const person = staff.find(p => p.id === id);
      if (!state.connected || person.binding !== 'pending') return;
      person.binding = 'verified';
      dialog.close();
      show();
      notify(t('Telegram привязан.', 'Telegram linked.'));
    },
    'expire-binding': id => {
      staff.find(p => p.id === id).binding = 'expired';
      dialog.close();
      show();
      notify(t('Срок ссылки истёк. Для привязки нужна новая ссылка.', 'The link expired. Issue a new link to continue.'));
    },
    'confirm-unlink': id => confirmAction(t('Снять привязку Telegram?', 'Unlink Telegram?'),
      t('Новые Telegram-сообщения по этой привязке приостановятся.',
        'New Telegram messages to this linked account will pause.'),
      t('Отвязать', 'Unlink'), 'unlink', id),
    'unlink': id => {
      const person = staff.find(p => p.id === id);
      person.binding = 'none';
      person.checked = false;
      dialog.close();
      show();
      notify(t('Привязка снята.', 'Telegram unlinked.'));
    },
    'test-recipient': id => {
      const person = staff.find(p => p.id === id);
      if (!state.connected || person.binding !== 'verified') return;
      addAttempt(t('Тестовое уведомление', 'Test notification'), person, 'telegram');
      person.checked = true;
      show();
      notify(t('Результат проверки записан в журнал.', 'The delivery check was recorded in the log.'));
    },
    'open-scenario': openScenario,
    'ack': openAcknowledgement,
    'read': () => advance('read'),
    'recover-mail': () => advance('recover-mail'),
    'close-test': () => advance('close-test'),
    'overdue': () => advance('overdue'),
    'repeat': () => advance('repeat'),
    'clear-log-filters': () => {
      state.channelFilter = '';
      state.deliveryFilter = '';
      show();
    },
    'close-dialog': () => dialog.close(),
  };

  const qaActions = new Set(['demo-token', 'other-demo-token', 'verify-binding', 'expire-binding',
    'open-scenario', 'ack', 'read', 'recover-mail', 'close-test', 'overdue', 'repeat']);

  root.addEventListener('click', event => {
    const tab = event.target.closest('[data-tab]');
    if (tab) {
      feedback.hidden = true;
      show(tab.dataset.tab);
      return;
    }
    const button = event.target.closest('button[data-action]');
    if (button && Object.hasOwn(actions, button.dataset.action) && (qaMode || !qaActions.has(button.dataset.action))) {
      feedback.hidden = true;
      actions[button.dataset.action](button.dataset.value);
    }
  });

  root.addEventListener('submit', event => {
    const form = event.target;
    event.preventDefault();
    if (form.id === 'telegram-form') connect(form);
    if (form.id === 'rule-form') saveRule(form);
    if (form.id === 'duty-form') saveDuty(form);
    if (qaMode && form.id === 'scenario-form') simulate(form);
    if (qaMode && form.id === 'ack-form') acknowledge(form);
  });

  root.addEventListener('change', event => {
    const field = event.target;
    if (field.id === 'catalog-section' && Object.hasOwn(catalogSections, field.value)) {
      state.catalogSection = field.value;
      show();
    }
    if (field.id === 'staff-system-role') {
      state.staffRole = field.value;
      state.staffPage = 1;
      refreshStaffResults();
    }
    if (field.id === 'deadline') {
      dialog.querySelector('#escalation-fields').hidden = field.value === 'off';
      dialog.querySelector('#minutes-field').hidden = field.value !== 'manual';
    }
    if (field.id === 'scenario-event') dialog.querySelector('#scenario-message').textContent = label(eventById(field.value).name);
    if (field.id === 'log-channel' || field.id === 'log-result') {
      if (field.id === 'log-channel') state.channelFilter = field.value;
      if (field.id === 'log-result') state.deliveryFilter = field.value;
      show();
      document.getElementById(field.id).focus();
    }
  });

  root.addEventListener('input', event => {
    if (event.target.getAttribute('aria-invalid') === 'true') event.target.removeAttribute('aria-invalid');
    if (event.target.id === 'staff-name-query') {
      state.staffQuery = event.target.value;
      state.staffPage = 1;
      refreshStaffResults();
    }
    if (event.target.id === 'catalog-query') {
      state.catalogQuery = event.target.value;
      const results = catalogResults();
      document.getElementById('catalog-count').textContent = results.count;
      document.getElementById('catalog-results').innerHTML = results.body;
    }
  });

  root.querySelector('#staff-tabs').addEventListener('keydown', event => {
    const current = tabButtons.indexOf(document.activeElement);
    if (current < 0) return;
    const offsets = { ArrowLeft: -1, ArrowRight: 1 };
    const n = tabButtons.length;
    const next = Object.hasOwn(offsets, event.key) ? (current + offsets[event.key] + n) % n :
      event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : null;
    if (next === null) return;
    event.preventDefault();
    show(tabButtons[next].dataset.tab, true);
  });

  shell();
  const entry = query.get('tab');
  const section = query.get('section');
  if (Object.hasOwn(catalogSections, section)) state.catalogSection = section;
  show(tabButtons.some(button => button.dataset.tab === entry) ? entry : 'rules');
})();
