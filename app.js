const STORAGE_KEY = 'subscriptions_tracker_v2';
const RATES_STORAGE_KEY = 'subscriptions_rates_v1';
const UI_PREFS_KEY = 'subscriptions_ui_prefs_v1';

const CURRENCY_SYMBOLS = {
    RUB: '₽',
    USD: '$',
    EUR: '€'
};

const CATEGORIES = {
    streaming: { label: 'Стриминг и музыка', color: '#8b5cf6' },
    ai_work: { label: 'ИИ и работа', color: '#2563eb' },
    cloud: { label: 'Облако и софт', color: '#0ea5e9' },
    telecom: { label: 'Связь и интернет', color: '#10b981' },
    games: { label: 'Игры', color: '#f59e0b' },
    other: { label: 'Другое', color: '#64748b' }
};

const PRESETS = [
    { name: 'Яндекс Плюс', note: '', category: 'streaming', price: 399, currency: 'RUB', period: 'month' },
    { name: 'Telegram Premium', note: '', category: 'telecom', price: 299, currency: 'RUB', period: 'month' },
    { name: 'ChatGPT Plus', note: '', category: 'ai_work', price: 20, currency: 'USD', period: 'month' },
    { name: 'Spotify', note: '', category: 'streaming', price: 10.99, currency: 'EUR', period: 'month' },
    { name: 'iCloud+ 200 ГБ', note: '', category: 'cloud', price: 2.99, currency: 'USD', period: 'month' },
    { name: 'YouTube Premium', note: '', category: 'streaming', price: 13.99, currency: 'USD', period: 'month' }
];

// Элементы шапки и формы
const themeToggle = document.getElementById('themeToggle');
const formCard = document.getElementById('formCard');
const formTitle = document.getElementById('formTitle');
const editBadge = document.getElementById('editBadge');
const presetsList = document.getElementById('presetsList');
const form = document.getElementById('subscriptionForm');
const nameInput = document.getElementById('name');
const noteInput = document.getElementById('note');
const categorySelect = document.getElementById('category');
const priceInput = document.getElementById('price');
const currencySelect = document.getElementById('currency');
const nextPaymentInput = document.getElementById('nextPayment');
const periodSelect = document.getElementById('period');
const addButton = document.getElementById('addButton');
const cancelEditBtn = document.getElementById('cancelEditBtn');

// Элементы итогов, лимита, аналитики и курсов
const monthlyTotalEl = document.getElementById('monthlyTotal');
const yearlyTotalEl = document.getElementById('yearlyTotal');
const weekTotalEl = document.getElementById('weekTotal');
const activeCountTextEl = document.getElementById('activeCountText');
const nextChargeHintEl = document.getElementById('nextChargeHint');
const weekCountTextEl = document.getElementById('weekCountText');

const monthlyBudgetInput = document.getElementById('monthlyBudgetInput');
const clearBudgetBtn = document.getElementById('clearBudgetBtn');
const budgetProgressWrap = document.getElementById('budgetProgressWrap');
const budgetFillEl = document.getElementById('budgetFill');
const budgetStatusTextEl = document.getElementById('budgetStatusText');

const categoryBreakdownEl = document.getElementById('categoryBreakdown');
const topCategoryHintEl = document.getElementById('topCategoryHint');
const breakdownBarEl = document.getElementById('breakdownBar');
const breakdownLegendEl = document.getElementById('breakdownLegend');

const ratesBar = document.getElementById('ratesBar');
const toggleRatesBtn = document.getElementById('toggleRatesBtn');
const ratesInputs = document.getElementById('ratesInputs');
const rateUsdInput = document.getElementById('rateUsd');
const rateEurInput = document.getElementById('rateEur');

// Элементы таблицы и фильтров
const searchInput = document.getElementById('searchInput');
const filterCategorySelect = document.getElementById('filterCategory');
const filterStatusSelect = document.getElementById('filterStatus');
const filterPeriodSelect = document.getElementById('filterPeriod');
const sortBySelect = document.getElementById('sortBy');
const listEl = document.getElementById('subscriptionsList');
const emptyMessageEl = document.getElementById('emptyMessage');

// Экспорт / Импорт
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');

// Undo после удаления
const undoToast = document.getElementById('undoToast');
const undoText = document.getElementById('undoText');
const undoBtn = document.getElementById('undoBtn');

let subscriptions = loadSubscriptions();
let rates = loadRates();
let uiPrefs = loadUiPrefs();
let editingId = null;
let lastDeleted = null;
let undoTimer = null;

function loadSubscriptions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('subscriptions_tracker_v1');
        const parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return [];
        return parsed.map((item) => ({
            ...item,
            note: typeof item.note === 'string' ? item.note : '',
            category: CATEGORIES[item.category] ? item.category : 'other',
            paused: Boolean(item.paused)
        }));
    } catch {
        return [];
    }
}

function saveSubscriptions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

function loadRates() {
    try {
        const raw = localStorage.getItem(RATES_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return {
            RUB: 1,
            USD: parsed?.USD > 0 ? Number(parsed.USD) : 95,
            EUR: parsed?.EUR > 0 ? Number(parsed.EUR) : 103
        };
    } catch {
        return { RUB: 1, USD: 95, EUR: 103 };
    }
}

function saveRates() {
    localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(rates));
}

function loadUiPrefs() {
    try {
        const raw = localStorage.getItem(UI_PREFS_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        const budgetVal = Number(parsed?.monthlyBudget);
        return {
            ratesCollapsed: Boolean(parsed?.ratesCollapsed),
            theme: parsed?.theme === 'dark' ? 'dark' : 'light',
            monthlyBudget: Number.isFinite(budgetVal) && budgetVal > 0 ? budgetVal : null
        };
    } catch {
        return {
            ratesCollapsed: false,
            theme: 'light',
            monthlyBudget: null
        };
    }
}

function saveUiPrefs() {
    localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs));
}

function applyTheme() {
    document.documentElement.dataset.theme = uiPrefs.theme;
    if (themeToggle) {
        themeToggle.textContent =
            uiPrefs.theme === 'dark'
                ? '☀️ Светлая тема'
                : '🌙 Тёмная тема';
    }
}

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        uiPrefs.theme = uiPrefs.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        saveUiPrefs();
    });
}

function applyRatesCollapseState() {
    const collapsed = Boolean(uiPrefs.ratesCollapsed);
    ratesInputs.hidden = collapsed;
    ratesBar.classList.toggle('is-collapsed', collapsed);
    toggleRatesBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleRatesBtn.textContent = collapsed ? 'Настроить курсы' : 'Свернуть';
}

function syncBudgetInput() {
    if (!monthlyBudgetInput) return;
    monthlyBudgetInput.value = uiPrefs.monthlyBudget ? String(uiPrefs.monthlyBudget) : '';
    if (clearBudgetBtn) {
        clearBudgetBtn.hidden = !uiPrefs.monthlyBudget;
    }
}

function renderBudgetProgress(monthlyRub) {
    if (!budgetProgressWrap || !budgetFillEl || !budgetStatusTextEl) return;

    const limit = uiPrefs.monthlyBudget;
    if (!limit || limit <= 0) {
        budgetProgressWrap.hidden = true;
        return;
    }

    budgetProgressWrap.hidden = false;
    const ratio = monthlyRub / limit;
    const percentRounded = Math.round(ratio * 100);
    const clampedWidth = Math.min(100, Math.max(0, ratio * 100));

    budgetFillEl.style.width = `${clampedWidth}%`;
    budgetFillEl.classList.remove('is-warning', 'is-exceeded');
    budgetStatusTextEl.classList.remove('is-warning', 'is-exceeded');

    if (monthlyRub > limit) {
        budgetFillEl.classList.add('is-exceeded');
        budgetStatusTextEl.classList.add('is-exceeded');
        const diff = monthlyRub - limit;
        budgetStatusTextEl.textContent = `Превышен на ${formatMoney(diff, 'RUB')} (${percentRounded}% от лимита)`;
    } else if (ratio >= 0.8) {
        budgetFillEl.classList.add('is-warning');
        budgetStatusTextEl.classList.add('is-warning');
        const left = limit - monthlyRub;
        budgetStatusTextEl.textContent = `${percentRounded}% лимита · осталось ${formatMoney(left, 'RUB')}`;
    } else {
        const left = limit - monthlyRub;
        budgetStatusTextEl.textContent = `${percentRounded}% лимита · свободно ${formatMoney(left, 'RUB')}`;
    }
}

function getTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function setDefaultDate() {
    if (nextPaymentInput && !nextPaymentInput.value) {
        nextPaymentInput.value = getTodayIso();
    }
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function formatDate(isoDate) {
    if (!isoDate) return '—';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return escapeHtml(isoDate);
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatMoney(amount, currency = 'RUB') {
    const symbol = CURRENCY_SYMBOLS[currency] || currency;
    const rounded = Math.round(Number(amount) * 100) / 100;
    const formatted = rounded.toLocaleString('ru-RU', {
        minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2
    });
    return `${formatted} ${symbol}`;
}

function getDaysUntil(isoDate) {
    if (!isoDate) return null;
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return null;

    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = target.getTime() - today.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function getDueBadge(isoDate, isPaused) {
    if (isPaused) {
        return { text: 'Списание приостановлено', className: 'due-normal' };
    }
    const days = getDaysUntil(isoDate);
    if (days === null) return { text: '', className: 'due-normal' };
    if (days < 0) return { text: `Просрочено на ${Math.abs(days)} дн.`, className: 'due-overdue' };
    if (days === 0) return { text: 'Списание сегодня', className: 'due-soon' };
    if (days === 1) return { text: 'Завтра', className: 'due-soon' };
    if (days <= 5) return { text: `Через ${days} дн.`, className: 'due-soon' };
    return { text: `Через ${days} дн.`, className: 'due-normal' };
}

function addPeriodToIsoDate(isoDate, period) {
    if (!isoDate) return getTodayIso();

    const [year, month, day] = isoDate.split('-').map(Number);
    if (!year || !month || !day) {
        return getTodayIso();
    }

    const targetDate = new Date(
        year,
        month - 1 + (period === 'year' ? 12 : 1),
        1
    );

    const lastDay = new Date(
        targetDate.getFullYear(),
        targetDate.getMonth() + 1,
        0
    ).getDate();

    const safeDay = Math.min(day, lastDay);
    targetDate.setDate(safeDay);

    const y = targetDate.getFullYear();
    const m = String(targetDate.getMonth() + 1).padStart(2, '0');
    const d = String(targetDate.getDate()).padStart(2, '0');

    return `${y}-${m}-${d}`;
}

function pluralizeActiveSubs(activeCount, pausedCount) {
    const mod10 = activeCount % 10;
    const mod100 = activeCount % 100;
    let base;
    if (mod10 === 1 && mod100 !== 11) base = `${activeCount} активная подписка`;
    else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) base = `${activeCount} активные подписки`;
    else base = `${activeCount} активных подписок`;

    return pausedCount > 0 ? `${base} · ${pausedCount} на паузе` : base;
}

function pluralizeCharges(count) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} списание`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} списания`;
    return `${count} списаний`;
}

function renderCategoryBreakdown(activeSubs) {
    if (!categoryBreakdownEl) return;

    const totalsByCat = {};
    let totalMonthlyRub = 0;

    for (const sub of activeSubs) {
        const price = Number(sub.price);
        if (Number.isNaN(price) || price <= 0) continue;

        const rate = rates[sub.currency] ?? 1;
        const monthlyRub = sub.period === 'year' ? (price * rate) / 12 : price * rate;
        const catKey = CATEGORIES[sub.category] ? sub.category : 'other';

        totalsByCat[catKey] = (totalsByCat[catKey] || 0) + monthlyRub;
        totalMonthlyRub += monthlyRub;
    }

    const entries = Object.entries(totalsByCat)
        .filter(([, sum]) => sum > 0)
        .sort((a, b) => b[1] - a[1]);

    if (entries.length === 0 || totalMonthlyRub <= 0) {
        categoryBreakdownEl.hidden = true;
        return;
    }

    categoryBreakdownEl.hidden = false;
    breakdownBarEl.innerHTML = '';
    breakdownLegendEl.innerHTML = '';

    const [topKey, topSum] = entries[0];
    const topPercent = Math.round((topSum / totalMonthlyRub) * 100);
    topCategoryHintEl.textContent = `Больше всего: ${CATEGORIES[topKey].label} (${topPercent}%)`;

    for (const [key, sum] of entries) {
        const meta = CATEGORIES[key];
        const percent = Math.max(2, Math.round((sum / totalMonthlyRub) * 100));

        const seg = document.createElement('div');
        seg.className = 'breakdown-segment';
        seg.style.width = `${percent}%`;
        seg.style.backgroundColor = meta.color;
        seg.title = `${meta.label}: ${formatMoney(sum, 'RUB')} / мес (${percent}%)`;
        breakdownBarEl.appendChild(seg);

        const item = document.createElement('div');
        item.className = 'legend-item';
        item.innerHTML = `
            <span class="legend-dot" style="background-color: ${meta.color};"></span>
            <span>${escapeHtml(meta.label)}:</span>
            <span class="legend-value">${formatMoney(sum, 'RUB')}</span>
        `;
        breakdownLegendEl.appendChild(item);
    }
}

function renderSummary() {
    let monthlyRub = 0;
    let yearlyRub = 0;
    let weekRub = 0;
    let weekCount = 0;

    const activeSubs = subscriptions.filter((s) => !s.paused);
    const pausedCount = subscriptions.length - activeSubs.length;

    for (const sub of activeSubs) {
        const price = Number(sub.price);
        if (Number.isNaN(price) || price <= 0) continue;

        const rate = rates[sub.currency] ?? 1;
        const priceInRub = price * rate;

        if (sub.period === 'month') {
            monthlyRub += priceInRub;
            yearlyRub += priceInRub * 12;
        } else {
            yearlyRub += priceInRub;
            monthlyRub += priceInRub / 12;
        }

        const days = getDaysUntil(sub.nextPayment);
        if (days !== null && days >= 0 && days <= 7) {
            weekRub += priceInRub;
            weekCount += 1;
        }
    }

    monthlyTotalEl.textContent = formatMoney(monthlyRub, 'RUB');
    yearlyTotalEl.textContent = formatMoney(yearlyRub, 'RUB');
    weekTotalEl.textContent = formatMoney(weekRub, 'RUB');
    activeCountTextEl.textContent = pluralizeActiveSubs(activeSubs.length, pausedCount);
    weekCountTextEl.textContent = weekCount > 0
        ? `${pluralizeCharges(weekCount)} до конца недели`
        : 'Списаний на неделе нет';

    renderBudgetProgress(monthlyRub);
    renderCategoryBreakdown(activeSubs);

    const upcoming = activeSubs
        .filter((s) => s.nextPayment)
        .sort((a, b) => a.nextPayment.localeCompare(b.nextPayment));

    if (upcoming.length === 0) {
        nextChargeHintEl.textContent = subscriptions.length > 0
            ? 'Все подписки на паузе'
            : 'Ближайших списаний нет';
        return;
    }

    const nearest = upcoming[0];
    nextChargeHintEl.textContent = `Ближайшее: ${nearest.name} (${formatDate(nearest.nextPayment)})`;
}

function getFilteredAndSorted() {
    const query = searchInput.value.trim().toLowerCase();
    const categoryFilter = filterCategorySelect.value;
    const statusFilter = filterStatusSelect.value;
    const periodFilter = filterPeriodSelect.value;
    const sortBy = sortBySelect.value;

    const filtered = subscriptions.filter((sub) => {
        const hay = `${sub.name} ${sub.note || ''}`.toLowerCase();
        const matchesQuery = !query || hay.includes(query);
        const matchesCategory =
            categoryFilter === 'all' ||
            (sub.category || 'other') === categoryFilter;
        const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'active' && !sub.paused) ||
            (statusFilter === 'paused' && sub.paused);
        const matchesPeriod = periodFilter === 'all' || sub.period === periodFilter;
        return matchesQuery && matchesCategory && matchesStatus && matchesPeriod;
    });

    filtered.sort((a, b) => {
        if (sortBy === 'dateAsc') {
            return (a.nextPayment || '9999-12-31').localeCompare(b.nextPayment || '9999-12-31');
        }
        if (sortBy === 'priceDesc' || sortBy === 'priceAsc') {
            const aRub = Number(a.price) * (rates[a.currency] ?? 1);
            const bRub = Number(b.price) * (rates[b.currency] ?? 1);
            return sortBy === 'priceDesc' ? bRub - aRub : aRub - bRub;
        }
        if (sortBy === 'nameAsc') {
            return a.name.localeCompare(b.name, 'ru');
        }
        return 0;
    });

    return filtered;
}

function renderList() {
    listEl.innerHTML = '';
    const items = getFilteredAndSorted();

    if (items.length === 0) {
        emptyMessageEl.style.display = 'block';
        emptyMessageEl.textContent = subscriptions.length === 0
            ? 'Пока подписок нет. Добавьте первую подписку выше!'
            : 'По выбранным фильтрам ничего не найдено.';
        return;
    }

    emptyMessageEl.style.display = 'none';

    for (const sub of items) {
        const tr = document.createElement('tr');
        if (sub.paused) tr.classList.add('is-paused');

        const periodText = sub.period === 'year' ? 'Ежегодно' : 'Ежемесячно';
        const badge = getDueBadge(sub.nextPayment, sub.paused);
        const pauseLabel = sub.paused ? 'Возобновить' : 'Пауза';

        const catMeta = CATEGORIES[sub.category] || CATEGORIES.other;
        const catBadge = `<span class="cat-badge" style="color: ${catMeta.color}; background-color: ${catMeta.color}1a;">${escapeHtml(catMeta.label)}</span>`;

        const rate = rates[sub.currency] ?? 1;
        const rubHint = sub.currency !== 'RUB'
            ? `<span class="price-sub">≈ ${formatMoney(sub.price * rate, 'RUB')}</span>`
            : '';

        const noteHtml = sub.note
            ? `<span class="sub-note">${escapeHtml(sub.note)}</span>`
            : '';

        tr.innerHTML = `
            <td>
                <div class="name-cell">
                    <div class="name-wrap">
                        <span class="sub-name">${escapeHtml(sub.name)}</span>
                        ${catBadge}
                        ${sub.paused ? '<span class="paused-pill">На паузе</span>' : ''}
                    </div>
                    ${noteHtml}
                </div>
            </td>
            <td class="price-cell">${formatMoney(sub.price, sub.currency)}${rubHint}</td>
            <td>
                <div class="date-cell">
                    <span>${formatDate(sub.nextPayment)}</span>
                    ${badge.text ? `<span class="due-badge ${badge.className}">${badge.text}</span>` : ''}
                </div>
            </td>
            <td>${periodText}</td>
            <td>
                <div class="row-actions">
                    <button type="button" class="action-btn btn-renew" data-action="renew" data-id="${escapeHtml(sub.id)}" title="Продлить дату на следующий период">Продлить</button>
                    <button type="button" class="action-btn btn-calendar" data-action="calendar" data-id="${escapeHtml(sub.id)}" title="Скачать напоминание в календарь (.ics)">Календарь</button>
                    <button type="button" class="action-btn btn-pause" data-action="pause" data-id="${escapeHtml(sub.id)}" title="Приостановить или возобновить списания">${pauseLabel}</button>
                    <button type="button" class="action-btn btn-edit" data-action="edit" data-id="${escapeHtml(sub.id)}">Изменить</button>
                    <button type="button" class="action-btn btn-delete" data-action="delete" data-id="${escapeHtml(sub.id)}">Удалить</button>
                </div>
            </td>
        `;

        listEl.appendChild(tr);
    }
}

function render() {
    renderList();
    renderSummary();
}

function renderPresets() {
    presetsList.innerHTML = '';
    for (const preset of PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preset-chip';
        btn.textContent = `${preset.name} · ${formatMoney(preset.price, preset.currency)}`;
        btn.addEventListener('click', () => {
            if (editingId) cancelEdit();
            nameInput.value = preset.name;
            if (!noteInput.value) noteInput.value = preset.note;
            categorySelect.value = preset.category || 'other';
            priceInput.value = preset.price;
            currencySelect.value = preset.currency;
            periodSelect.value = preset.period;
            if (!nextPaymentInput.value) {
                nextPaymentInput.value = getTodayIso();
            }
            priceInput.focus();
        });
        presetsList.appendChild(btn);
    }
}

function pad2(n) {
    return String(n).padStart(2, '0');
}

function formatIcsDateLocal(dateObj) {
    return `${dateObj.getFullYear()}${pad2(dateObj.getMonth() + 1)}${pad2(dateObj.getDate())}T${pad2(dateObj.getHours())}${pad2(dateObj.getMinutes())}${pad2(dateObj.getSeconds())}`;
}

function escapeIcsText(text) {
    return String(text || '')
        .replaceAll('\\', '\\\\')
        .replaceAll(';', '\\;')
        .replaceAll(',', '\\,')
        .replaceAll('\n', '\\n');
}

function downloadReminderIcs(sub) {
    if (!sub.nextPayment) return;

    const [y, m, d] = sub.nextPayment.split('-').map(Number);
    if (!y || !m || !d) return;

    const reminderDate = new Date(y, m - 1, d - 1, 10, 0, 0);
    const now = new Date();

    if (reminderDate <= now) {
        reminderDate.setTime(now.getTime());
        reminderDate.setDate(reminderDate.getDate() + 1);
        reminderDate.setHours(10, 0, 0, 0);
    }

    const endDate = new Date(reminderDate.getTime() + 30 * 60 * 1000);

    const amountText = formatMoney(sub.price, sub.currency);
    const periodText = sub.period === 'year' ? 'ежегодное' : 'ежемесячное';

    const descriptionParts = [
        `Сумма списания: ${amountText} (${periodText})`,
        `Дата списания: ${formatDate(sub.nextPayment)}`
    ];

    if (sub.note) {
        descriptionParts.push(`Заметка: ${sub.note}`);
    }

    const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Subscription Tracker//RU',
        'BEGIN:VEVENT',
        `UID:${escapeIcsText(sub.id)}@subscription-tracker`,
        `DTSTAMP:${formatIcsDateLocal(now)}`,
        `DTSTART:${formatIcsDateLocal(reminderDate)}`,
        `DTEND:${formatIcsDateLocal(endDate)}`,
        `SUMMARY:${escapeIcsText(`Списание: ${sub.name} (${amountText})`)}`,
        `DESCRIPTION:${escapeIcsText(descriptionParts.join(' | '))}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`Напоминание о списании: ${sub.name}`)}`,
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], {
        type: 'text/calendar;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    const safeSlug = sub.name
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]+/gi, '-')
        .replace(/^-|-$/g, '') || 'subscription';

    a.href = url;
    a.download = `reminder-${safeSlug}-${sub.nextPayment}.ics`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

function showUndoToast(item, index) {
    clearTimeout(undoTimer);
    lastDeleted = { item, index };
    undoText.textContent = `Удалена «${item.name}»`;
    undoToast.hidden = false;

    undoTimer = setTimeout(() => {
        lastDeleted = null;
        undoToast.hidden = true;
    }, 5000);
}

undoBtn.addEventListener('click', () => {
    if (!lastDeleted) return;
    clearTimeout(undoTimer);

    const { item, index } = lastDeleted;
    const insertAt = Math.min(Math.max(index, 0), subscriptions.length);
    subscriptions.splice(insertAt, 0, item);

    lastDeleted = null;
    undoToast.hidden = true;
    saveSubscriptions();
    render();
});

function startEdit(sub) {
    editingId = sub.id;
    nameInput.value = sub.name;
    noteInput.value = sub.note || '';
    categorySelect.value = CATEGORIES[sub.category] ? sub.category : 'other';
    priceInput.value = sub.price;
    currencySelect.value = sub.currency;
    nextPaymentInput.value = sub.nextPayment;
    periodSelect.value = sub.period;

    formTitle.textContent = 'Редактировать подписку';
    editBadge.hidden = false;
    cancelEditBtn.hidden = false;
    addButton.textContent = 'Сохранить изменения';
    formCard.classList.add('is-editing');
    formCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    nameInput.focus();
}

function cancelEdit() {
    editingId = null;
    form.reset();
    categorySelect.value = 'other';
    currencySelect.value = 'RUB';
    periodSelect.value = 'month';
    nextPaymentInput.value = getTodayIso();

    formTitle.textContent = 'Добавить подписку';
    editBadge.hidden = true;
    cancelEditBtn.hidden = true;
    addButton.textContent = '+ Добавить подписку';
    formCard.classList.remove('is-editing');
}

// События формы
form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const note = noteInput.value.trim();
    const category = CATEGORIES[categorySelect.value] ? categorySelect.value : 'other';
    const price = parseFloat(priceInput.value);
    const currency = currencySelect.value;
    const nextPayment = nextPaymentInput.value;
    const period = periodSelect.value;

    if (!name || Number.isNaN(price) || price <= 0 || !nextPayment) return;

    if (editingId) {
        subscriptions = subscriptions.map((sub) =>
            sub.id === editingId
                ? { ...sub, name, note, category, price, currency, nextPayment, period }
                : sub
        );
        saveSubscriptions();
        cancelEdit();
        render();
        return;
    }

    subscriptions.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        note,
        category,
        price,
        currency,
        nextPayment,
        period,
        paused: false
    });

    saveSubscriptions();
    form.reset();
    categorySelect.value = 'other';
    currencySelect.value = 'RUB';
    periodSelect.value = 'month';
    nextPaymentInput.value = getTodayIso();
    render();
});

cancelEditBtn.addEventListener('click', cancelEdit);

// Действия в строках таблицы
listEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;

    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    const index = subscriptions.findIndex((s) => s.id === id);
    if (index === -1) return;

    const targetSub = subscriptions[index];

    if (action === 'delete') {
        if (editingId === id) cancelEdit();
        const [removed] = subscriptions.splice(index, 1);
        saveSubscriptions();
        render();
        showUndoToast(removed, index);
    } else if (action === 'calendar') {
        downloadReminderIcs(targetSub);
    } else if (action === 'pause') {
        subscriptions = subscriptions.map((s) =>
            s.id === id ? { ...s, paused: !s.paused } : s
        );
        saveSubscriptions();
        render();
    } else if (action === 'edit') {
        startEdit(targetSub);
    } else if (action === 'renew') {
        const nextDate = addPeriodToIsoDate(targetSub.nextPayment, targetSub.period);
        subscriptions = subscriptions.map((s) =>
            s.id === id ? { ...s, nextPayment: nextDate, paused: false } : s
        );
        saveSubscriptions();
        render();
    }
});

// Месячный лимит бюджета
if (monthlyBudgetInput) {
    monthlyBudgetInput.addEventListener('input', () => {
        const val = parseFloat(monthlyBudgetInput.value);
        uiPrefs.monthlyBudget = Number.isFinite(val) && val > 0 ? val : null;
        if (clearBudgetBtn) {
            clearBudgetBtn.hidden = !uiPrefs.monthlyBudget;
        }
        saveUiPrefs();
        renderSummary();
    });
}

if (clearBudgetBtn) {
    clearBudgetBtn.addEventListener('click', () => {
        uiPrefs.monthlyBudget = null;
        syncBudgetInput();
        saveUiPrefs();
        renderSummary();
    });
}

// Поиск, фильтры и сортировка
searchInput.addEventListener('input', renderList);
filterCategorySelect.addEventListener('change', renderList);
filterStatusSelect.addEventListener('change', renderList);
filterPeriodSelect.addEventListener('change', renderList);
sortBySelect.addEventListener('change', renderList);

// Сворачивание панели курсов валют
toggleRatesBtn.addEventListener('click', () => {
    uiPrefs.ratesCollapsed = !uiPrefs.ratesCollapsed;
    saveUiPrefs();
    applyRatesCollapseState();
});

// Курсы валют
rateUsdInput.value = rates.USD;
rateEurInput.value = rates.EUR;

function handleRateChange() {
    const usd = parseFloat(rateUsdInput.value);
    const eur = parseFloat(rateEurInput.value);
    if (usd > 0) rates.USD = usd;
    if (eur > 0) rates.EUR = eur;
    saveRates();
    render();
}

rateUsdInput.addEventListener('input', handleRateChange);
rateEurInput.addEventListener('input', handleRateChange);

// Экспорт и импорт JSON
exportBtn.addEventListener('click', () => {
    const payload = JSON.stringify({ subscriptions, rates, uiPrefs }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subscriptions-backup-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
});

importInput.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
        try {
            const parsed = JSON.parse(String(reader.result));
            const list = Array.isArray(parsed) ? parsed : parsed?.subscriptions;

            if (!Array.isArray(list)) {
                alert('Неверный формат файла резервной копии.');
                return;
            }

            const isValid = list.every((item) => {
                if (!item || typeof item !== 'object' || Array.isArray(item)) {
                    return false;
                }

                const validDate =
                    typeof item.nextPayment === 'string' &&
                    /^\d{4}-\d{2}-\d{2}$/.test(item.nextPayment) &&
                    !Number.isNaN(Date.parse(item.nextPayment));

                return (
                    typeof item.name === 'string' &&
                    item.name.trim().length > 0 &&
                    Number.isFinite(Number(item.price)) &&
                    Number(item.price) >= 0 &&
                    ['RUB', 'USD', 'EUR'].includes(item.currency) &&
                    validDate &&
                    ['month', 'year'].includes(item.period)
                );
            });

            if (!isValid) {
                alert('Файл содержит некорректные данные подписок.');
                return;
            }

            subscriptions = list.map((item) => ({
                ...item,
                price: Number(item.price),
                note: typeof item.note === 'string' ? item.note : '',
                category: CATEGORIES[item.category] ? item.category : 'other',
                paused: Boolean(item.paused)
            }));

            if (parsed && !Array.isArray(parsed) && parsed.rates) {
                const newRates = { ...rates };

                ['USD', 'EUR'].forEach((currency) => {
                    const value = Number(parsed.rates[currency]);
                    if (Number.isFinite(value) && value > 0) {
                        newRates[currency] = value;
                    }
                });

                rates = newRates;
                rateUsdInput.value = rates.USD;
                rateEurInput.value = rates.EUR;
                saveRates();
            }

            if (
                parsed &&
                !Array.isArray(parsed) &&
                parsed.uiPrefs &&
                typeof parsed.uiPrefs === 'object' &&
                !Array.isArray(parsed.uiPrefs)
            ) {
                const budgetVal = Number(parsed.uiPrefs.monthlyBudget);
                uiPrefs = {
                    ...uiPrefs,
                    ...parsed.uiPrefs,
                    theme: parsed.uiPrefs.theme === 'dark' ? 'dark' : 'light',
                    monthlyBudget: Number.isFinite(budgetVal) && budgetVal > 0 ? budgetVal : null
                };
                saveUiPrefs();
                applyTheme();
                applyRatesCollapseState();
                syncBudgetInput();
            }

            saveSubscriptions();
            cancelEdit();
            render();

            alert('Резервная копия успешно восстановлена!');
        } catch (error) {
            alert('Не удалось прочитать файл JSON.');
            console.error('Ошибка импорта:', error);
        } finally {
            importInput.value = '';
        }
    };

    reader.readAsText(file);
});

// Инициализация
applyTheme();
applyRatesCollapseState();
syncBudgetInput();
renderPresets();
setDefaultDate();
render();