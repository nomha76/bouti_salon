// 저절로 모이는 가계부 - 핵심 비즈니스 로직 및 UI 핸들링

// 데이터 저장용 로컬스토리지 키
const STORAGE_KEYS = {
    ASSETS: 'butisalon_ledger_assets',
    TRANSACTIONS: 'butisalon_ledger_transactions',
    SETTINGS: 'butisalon_ledger_settings',
    CUSTOM_CATEGORIES: 'butisalon_ledger_custom_categories',
    ONBOARDING_COMPLETED: 'butisalon_ledger_onboarding_completed'
};

// 초기 기본 카테고리 정의
const DEFAULT_CATEGORIES = {
    expense: ['식비', '고정비', '생필품', '자기계발', '용돈', '문화생활비', '불필요한 지출'],
    income: ['월급', '부업', '이자/배당', '용돈', '기타']
};

// 초기 샘플 데이터 정의
const SAMPLE_ASSETS = [
    { id: 'asset-1', name: '현금 지갑', type: 'cash', initialBalance: 50000 },
    { id: 'asset-2', name: '국민은행 급여통장', type: 'cash', initialBalance: 1850000 },
    { id: 'asset-3', name: '우리은행 예금', type: 'saving', initialBalance: 5000000 },
    { id: 'asset-4', name: '삼성증권 ISA', type: 'investment', initialBalance: 3200000 },
    { id: 'asset-5', name: '국민연금/IRP', type: 'retirement', initialBalance: 12000000 },
    { id: 'asset-6', name: '현대카드', type: 'liability', initialBalance: -450000 }
];

const SAMPLE_TRANSACTIONS = [
    {
        id: 'tx-1',
        date: getFormattedDateOffset(0),
        type: 'income',
        sourceAssetId: 'asset-2',
        targetAssetId: null,
        category: '월급',
        amount: 2800000,
        memo: '부티 컴퍼니 급여'
    },
    {
        id: 'tx-2',
        date: getFormattedDateOffset(-2),
        type: 'expense',
        sourceAssetId: 'asset-6',
        targetAssetId: null,
        category: '식비',
        amount: 32000,
        memo: '마트 장보기'
    },
    {
        id: 'tx-3',
        date: getFormattedDateOffset(-5),
        type: 'expense',
        sourceAssetId: 'asset-1',
        targetAssetId: null,
        category: '식비',
        amount: 5500,
        memo: '커피 테이크아웃'
    },
    {
        id: 'tx-4',
        date: getFormattedDateOffset(-10),
        type: 'transfer',
        sourceAssetId: 'asset-2',
        targetAssetId: 'asset-3',
        category: '이체',
        amount: 500000,
        memo: '단기 적금 이체'
    },
    {
        id: 'tx-5',
        date: getFormattedDateOffset(-15),
        type: 'expense',
        sourceAssetId: 'asset-6',
        targetAssetId: null,
        category: '불필요한 지출',
        amount: 79000,
        memo: '충동구매 옷'
    }
];

const DEFAULT_SETTINGS = {
    startTab: 'assets',
    payday: 25,
    focusBudget: {
        category: '식비',
        amount: 300000
    }
};

// 애플리케이션 상태 (State)
let state = {
    assets: [],
    transactions: [],
    settings: { ...DEFAULT_SETTINGS },
    customCategories: { ...DEFAULT_CATEGORIES },
    activeTab: 'assets',
    onboardingCompleted: false
};

// 이전 자산 잔액 기록
let previousAssetBalances = {};

// Chart.js 인스턴스 보관용 변수
let netWorthChartInstance = null;
let statsChartInstance = null;

// DOM Elements
const tabBar = document.getElementById('tab-bar');
const tabItems = document.querySelectorAll('.tab-item');
const tabViews = document.querySelectorAll('.tab-view');

// 탭별 컨테이너 및 뷰 엘리먼트들
const netWorthAmountEl = document.getElementById('net-worth-amount');
const netWorthChangeEl = document.getElementById('net-worth-change');
const summaryWeatherEmojiEl = document.getElementById('summary-weather-emoji');
const summaryWeatherTitleEl = document.getElementById('summary-weather-title');
const summaryWeatherDescEl = document.getElementById('summary-weather-desc');
const weatherIconEl = document.getElementById('weather-icon');
const weatherTextEl = document.getElementById('weather-text');

const totalAssetsValEl = document.getElementById('total-assets-val');
const totalLiabilitiesValEl = document.getElementById('total-liabilities-val');
const totalNetValEl = document.getElementById('total-net-val');

const catTotals = {
    cash: document.getElementById('cat-total-cash'),
    saving: document.getElementById('cat-total-saving'),
    investment: document.getElementById('cat-total-investment'),
    retirement: document.getElementById('cat-total-retirement'),
    realestate: document.getElementById('cat-total-realestate'),
    liability: document.getElementById('cat-total-liability')
};

const listContainers = {
    cash: document.getElementById('list-cash'),
    saving: document.getElementById('list-saving'),
    investment: document.getElementById('list-investment'),
    retirement: document.getElementById('list-retirement'),
    realestate: document.getElementById('list-realestate'),
    liability: document.getElementById('list-liability')
};

// 가계부 뷰 관련
const focusBudgetCard = document.getElementById('focus-budget-card');
const budgetFocusTitleEl = document.getElementById('budget-focus-title');
const budgetPercentTextEl = document.getElementById('budget-percent-text');
const budgetProgressBarEl = document.getElementById('budget-progress-bar');
const budgetMessageEl = document.getElementById('budget-message');

const txDateInput = document.getElementById('tx-date');
const txAmountInput = document.getElementById('tx-amount');
const txSourceAssetSelect = document.getElementById('tx-source-asset');
const txTargetAssetSelect = document.getElementById('tx-target-asset');
const txCategorySelect = document.getElementById('tx-category');
const txMemoInput = document.getElementById('tx-memo');
const labelSourceAsset = document.getElementById('label-source-asset');
const groupTargetAsset = document.getElementById('group-target-asset');
const formTransaction = document.getElementById('form-transaction');
const ledgerHistoryList = document.getElementById('ledger-history-list');
const filterHistoryTypeEl = document.getElementById('filter-history-type');

// 더보기 뷰 관련
const settingStartTabEl = document.getElementById('setting-start-tab');
const settingPaydayEl = document.getElementById('setting-payday');
const settingBudgetCategoryEl = document.getElementById('setting-budget-category');
const settingBudgetAmountEl = document.getElementById('setting-budget-amount');
const categoryTagsListEl = document.getElementById('category-tags-list');
const formAddCategory = document.getElementById('form-add-category');
const newCategoryNameInput = document.getElementById('new-category-name');
const btnExportData = document.getElementById('btn-export-data');
const btnImportData = document.getElementById('btn-import-data');
const importDataTextEl = document.getElementById('import-data-text');
const btnResetData = document.getElementById('btn-reset-data');

// 모달 관련
const btnShowAddAsset = document.getElementById('btn-show-add-asset');
const modalAddAsset = document.getElementById('modal-add-asset');
const btnCloseAssetModal = document.getElementById('btn-close-asset-modal');
const btnCancelAssetModal = document.getElementById('btn-cancel-asset-modal');
const formModalAddAsset = document.getElementById('form-modal-add-asset');

// 온보딩 관련
const modalOnboarding = document.getElementById('modal-onboarding');
const btnObComplete = document.getElementById('btn-ob-complete');

// ----------------------------------------------------
// 1. 초기화 & 데이터 로드
// ----------------------------------------------------
function init() {
    try {
        loadStateFromStorage();

        // 오늘 날짜 세팅
        if (txDateInput) {
            txDateInput.value = new Date().toISOString().split('T')[0];
        }

        // 시작 화면 탭 활성화
        state.activeTab = state.settings.startTab || 'assets';
        switchTab(state.activeTab);

        // 이벤트 리스너 등록
        setupEventListeners();

        // 온보딩 가이드 체크
        if (!state.onboardingCompleted) {
            showOnboarding();
        } else {
            updateUI();
        }
    } catch (e) {
        console.error('Initialization error:', e);
    }
}

// 로컬스토리지에서 상태 읽어오기
function loadStateFromStorage() {
    const onboarding = localStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
    state.onboardingCompleted = onboarding === 'true';

    const assets = localStorage.getItem(STORAGE_KEYS.ASSETS);
    const transactions = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const customCategories = localStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);

    if (assets) state.assets = JSON.parse(assets);
    if (transactions) state.transactions = JSON.parse(transactions);
    if (settings) state.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(settings) };
    if (customCategories) state.customCategories = JSON.parse(customCategories);

    // 온보딩 전 임시 기본 샘플 데이터 설정
    if (!assets && !state.onboardingCompleted) {
        state.assets = [...SAMPLE_ASSETS];
        state.transactions = [...SAMPLE_TRANSACTIONS];
        state.settings = { ...DEFAULT_SETTINGS };
        state.customCategories = { ...DEFAULT_CATEGORIES };
    }
}

// 상태 저장
function saveStateToStorage() {
    localStorage.setItem(STORAGE_KEYS.ASSETS, JSON.stringify(state.assets));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(state.transactions));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.CUSTOM_CATEGORIES, JSON.stringify(state.customCategories));
    localStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, state.onboardingCompleted.toString());
}

// ----------------------------------------------------
// 2. 비즈니스 로직 연산
// ----------------------------------------------------

// 한 달 주기 구하기
function getPeriodRange(date, payday) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    let startDate, endDate;

    if (day >= payday) {
        startDate = new Date(year, month, payday, 0, 0, 0, 0);
        endDate = new Date(year, month + 1, payday - 1, 23, 59, 59, 999);
    } else {
        startDate = new Date(year, month - 1, payday, 0, 0, 0, 0);
        endDate = new Date(year, month, payday - 1, 23, 59, 59, 999);
    }

    return { startDate, endDate };
}

// 특정 시점 잔액 계산
function getCalculatedAssetsAtDate(targetDate) {
    const limitTime = targetDate ? targetDate.getTime() : Infinity;

    return state.assets.map(asset => {
        let balance = Number(asset.initialBalance);

        state.transactions.forEach(tx => {
            const txTime = new Date(tx.date + 'T00:00:00').getTime();
            if (txTime > limitTime) return;

            const amount = Number(tx.amount);

            if (tx.type === 'expense') {
                if (tx.sourceAssetId === asset.id) balance -= amount;
            } else if (tx.type === 'income') {
                if (tx.sourceAssetId === asset.id) balance += amount;
            } else if (tx.type === 'transfer') {
                if (tx.sourceAssetId === asset.id) balance -= amount;
                if (tx.targetAssetId === asset.id) balance += amount;
            }
        });

        return { ...asset, currentBalance: balance };
    });
}

function getCalculatedAssets() {
    return getCalculatedAssetsAtDate(null);
}

function calculateNetWorth(calculatedAssets) {
    let assetsSum = 0;
    let liabilitiesSum = 0;

    calculatedAssets.forEach(a => {
        if (a.type === 'liability') {
            liabilitiesSum += a.currentBalance;
        } else {
            assetsSum += a.currentBalance;
        }
    });

    const absLiability = Math.abs(liabilitiesSum);
    return {
        totalAssets: assetsSum,
        totalLiabilities: absLiability,
        netWorth: assetsSum - absLiability
    };
}

function getWeatherData() {
    const today = new Date();
    const payday = state.settings.payday;
    const currentRange = getPeriodRange(today, payday);
    
    const dayBeforeCurrent = new Date(currentRange.startDate.getTime() - 24 * 60 * 60 * 1000);
    const prevRange = getPeriodRange(dayBeforeCurrent, payday);

    const currentAssets = getCalculatedAssets();
    const currentNet = calculateNetWorth(currentAssets).netWorth;

    const prevAssets = getCalculatedAssetsAtDate(prevRange.endDate);
    const prevNet = calculateNetWorth(prevAssets).netWorth;

    const diff = currentNet - prevNet;
    
    let weather = 'sunny';
    let emoji = '☀️';
    let title = '이번 달은 따사로운 햇살 가득!';
    let desc = '지난달보다 순자산이 늘어나고 있어요. 참 잘하고 계세요!';

    if (state.transactions.length === 0 || state.assets.length === 0) {
        return { weather, emoji, title, desc, diff, prevNet, currentNet };
    }

    if (diff > 0) {
        weather = 'sunny';
        emoji = '☀️';
        title = '이번 달은 따사로운 햇살 가득!';
        desc = `지난달 대비 순자산이 ${formatCurrency(diff)} 증가했어요. 안정적으로 흐르고 있습니다.`;
    } else if (diff === 0 || Math.abs(diff) < (prevNet * 0.005)) {
        weather = 'cloudy';
        emoji = '🌤️';
        title = '잔잔하고 포근한 하늘 구름 조금!';
        desc = '순자산의 급격한 변동 없이 평화로운 흐름을 유지하고 있어요. 고르고 단단하게 다지는 시기입니다.';
    } else {
        weather = 'stormy';
        emoji = '⚡';
        title = '지갑에 비바람이! 마음을 가다듬을 번개!';
        desc = `지난달 대비 순자산이 ${formatCurrency(Math.abs(diff))} 줄어들었어요. 지출을 한 번 더 점검해볼까요?`;
    }

    return { weather, emoji, title, desc, diff, prevNet, currentNet };
}

// ----------------------------------------------------
// 3. UI 렌더링
// ----------------------------------------------------
function updateUI() {
    try {
        const assets = getCalculatedAssets();
        const netWorthStats = calculateNetWorth(assets);
        
        const weatherData = getWeatherData();
        if (weatherIconEl) weatherIconEl.textContent = weatherData.emoji;
        if (weatherTextEl) weatherTextEl.textContent = weatherData.weather === 'sunny' ? '맑음' : (weatherData.weather === 'cloudy' ? '구름 조금' : '번개');

        if (summaryWeatherEmojiEl) summaryWeatherEmojiEl.textContent = weatherData.emoji;
        if (summaryWeatherTitleEl) summaryWeatherTitleEl.textContent = weatherData.title;
        if (summaryWeatherDescEl) summaryWeatherDescEl.textContent = weatherData.desc;

        if (netWorthAmountEl) netWorthAmountEl.textContent = formatCurrency(netWorthStats.netWorth);
        
        if (netWorthChangeEl) {
            const diffVal = weatherData.diff;
            if (diffVal > 0) {
                netWorthChangeEl.className = 'net-worth-change up';
                netWorthChangeEl.textContent = `전월 대비 +${formatCurrency(diffVal)}`;
            } else if (diffVal < 0) {
                netWorthChangeEl.className = 'net-worth-change down';
                netWorthChangeEl.textContent = `전월 대비 -${formatCurrency(Math.abs(diffVal))}`;
            } else {
                netWorthChangeEl.className = 'net-worth-change flat';
                netWorthChangeEl.textContent = `전월 대비 변동 없음`;
            }
        }

        if (totalAssetsValEl) totalAssetsValEl.textContent = formatCurrency(netWorthStats.totalAssets);
        if (totalLiabilitiesValEl) totalLiabilitiesValEl.textContent = formatCurrency(netWorthStats.totalLiabilities);
        if (totalNetValEl) totalNetValEl.textContent = formatCurrency(netWorthStats.netWorth);

        renderAssetsAndCategories(assets);
        updateAssetDropdowns(assets);
        renderFocusBudget();
        renderTransactions(assets);

        if (state.activeTab === 'assets') {
            renderNetWorthChart();
        } else if (state.activeTab === 'stats') {
            renderStatsTab();
        }

        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    } catch (e) {
        console.error('Error updating UI:', e);
    }
}

function renderAssetsAndCategories(calculatedAssets) {
    const catGroups = { cash: [], saving: [], investment: [], retirement: [], realestate: [], liability: [] };
    const catSums = { cash: 0, saving: 0, investment: 0, retirement: 0, realestate: 0, liability: 0 };

    calculatedAssets.forEach(asset => {
        if (catGroups[asset.type]) {
            catGroups[asset.type].push(asset);
            catSums[asset.type] += asset.currentBalance;
        }
    });

    Object.keys(catTotals).forEach(type => {
        const sum = catSums[type];
        const displaySum = type === 'liability' ? Math.abs(sum) : sum;
        if (catTotals[type]) catTotals[type].textContent = formatCurrency(displaySum);
    });

    Object.keys(listContainers).forEach(type => {
        const container = listContainers[type];
        if (!container) return;
        container.innerHTML = '';

        const list = catGroups[type];
        if (!list || list.length === 0) {
            container.innerHTML = `<div class="empty-state">등록된 계좌가 없어요</div>`;
            return;
        }

        list.forEach(asset => {
            const assetRow = document.createElement('div');
            assetRow.className = 'asset-row';
            
            const prevBal = previousAssetBalances[asset.id];
            let animationClass = '';
            if (prevBal !== undefined && prevBal !== asset.currentBalance) {
                animationClass = asset.currentBalance > prevBal ? 'pulse-up' : 'pulse-down';
            }
            previousAssetBalances[asset.id] = asset.currentBalance;

            const balanceToDisplay = asset.type === 'liability' ? Math.abs(asset.currentBalance) : asset.currentBalance;

            assetRow.innerHTML = `
                <div class="asset-row-left">
                    <span class="asset-row-name">${escapeHTML(asset.name)}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                    <span class="asset-row-balance ${animationClass}">${formatCurrency(balanceToDisplay)}</span>
                    <button class="btn-row-delete" data-id="${asset.id}" title="계좌 삭제">
                        <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
                    </button>
                </div>
            `;
            container.appendChild(assetRow);
        });
    });
}

function updateAssetDropdowns(calculatedAssets) {
    if (!txSourceAssetSelect || !txTargetAssetSelect) return;
    const sourceVal = txSourceAssetSelect.value;
    const targetVal = txTargetAssetSelect.value;

    txSourceAssetSelect.innerHTML = `<option value="" disabled selected>계좌를 선택하세요</option>`;
    txTargetAssetSelect.innerHTML = `<option value="" disabled selected>계좌를 선택하세요</option>`;

    calculatedAssets.forEach(asset => {
        const optText = `${asset.name} (${formatCurrency(asset.currentBalance)})`;
        
        const option1 = document.createElement('option');
        option1.value = asset.id;
        option1.textContent = optText;
        txSourceAssetSelect.appendChild(option1);

        const option2 = document.createElement('option');
        option2.value = asset.id;
        option2.textContent = optText;
        txTargetAssetSelect.appendChild(option2);
    });

    if (sourceVal && calculatedAssets.some(a => a.id === sourceVal)) {
        txSourceAssetSelect.value = sourceVal;
    }
    if (targetVal && calculatedAssets.some(a => a.id === targetVal)) {
        txTargetAssetSelect.value = targetVal;
    }
}

function renderFocusBudget() {
    if (!budgetFocusTitleEl) return;
    const today = new Date();
    const payday = state.settings.payday;
    const range = getPeriodRange(today, payday);

    const budgetCat = state.settings.focusBudget.category;
    const budgetLimit = state.settings.focusBudget.amount;

    let spent = 0;
    state.transactions.forEach(tx => {
        if (tx.type === 'expense' && tx.category === budgetCat) {
            const txTime = new Date(tx.date + 'T00:00:00').getTime();
            if (txTime >= range.startDate.getTime() && txTime <= range.endDate.getTime()) {
                spent += Number(tx.amount);
            }
        }
    });

    const remains = budgetLimit - spent;
    const remainsText = remains >= 0 ? `${formatCurrency(remains)} 남았어요` : `${formatCurrency(Math.abs(remains))} 초과했어요 😢`;
    
    budgetFocusTitleEl.textContent = `${budgetCat} ${remainsText}`;

    let percent = budgetLimit > 0 ? Math.round((remains / budgetLimit) * 100) : 0;
    if (percent < 0) percent = 0;

    if (budgetPercentTextEl) budgetPercentTextEl.textContent = `${percent}%`;

    let fillWidth = budgetLimit > 0 ? (remains / budgetLimit) * 100 : 0;
    if (fillWidth < 0) fillWidth = 0;
    if (fillWidth > 100) fillWidth = 100;

    if (budgetProgressBarEl) {
        budgetProgressBarEl.style.width = `${fillWidth}%`;
        if (remains >= 0) {
            budgetProgressBarEl.classList.remove('danger');
        } else {
            budgetProgressBarEl.classList.add('danger');
        }
    }

    if (budgetMessageEl) {
        if (remains >= 0) {
            budgetMessageEl.textContent = '조금만 더 조절해보아요! 😊';
            budgetMessageEl.style.color = 'var(--primary)';
        } else {
            budgetMessageEl.textContent = '지금 안 아끼면 나중이 더 힘들어져요 ⚡';
            budgetMessageEl.style.color = 'var(--danger)';
        }
    }
}

function renderTransactions(calculatedAssets) {
    if (!ledgerHistoryList) return;
    ledgerHistoryList.innerHTML = '';
    
    const filter = filterHistoryTypeEl ? filterHistoryTypeEl.value : 'all';

    let filtered = state.transactions;
    if (filter !== 'all') {
        filtered = state.transactions.filter(tx => tx.type === filter);
    }

    const sorted = [...filtered].sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.id.localeCompare(a.id);
    });

    if (sorted.length === 0) {
        ledgerHistoryList.innerHTML = `<div class="empty-state">기록된 거래 내역이 없어요.</div>`;
        return;
    }

    const assetMap = {};
    calculatedAssets.forEach(a => {
        assetMap[a.id] = a.name;
    });

    sorted.forEach(tx => {
        const item = document.createElement('div');
        item.className = 'history-item';

        let badgeEmoji = '💸';
        let amountPrefix = '-';
        let assetFlowText = '';

        if (tx.type === 'income') {
            badgeEmoji = '💰';
            amountPrefix = '+';
            assetFlowText = escapeHTML(assetMap[tx.sourceAssetId] || '삭제된 통장');
        } else if (tx.type === 'expense') {
            badgeEmoji = '💸';
            amountPrefix = '-';
            assetFlowText = escapeHTML(assetMap[tx.sourceAssetId] || '삭제된 통장');
        } else if (tx.type === 'transfer') {
            badgeEmoji = '🔁';
            amountPrefix = '';
            const fromName = escapeHTML(assetMap[tx.sourceAssetId] || '삭제된 통장');
            const toName = escapeHTML(assetMap[tx.targetAssetId] || '삭제된 통장');
            assetFlowText = `${fromName} ➔ ${toName}`;
        }

        item.innerHTML = `
            <div class="history-item-left">
                <div class="history-badge ${tx.type}">${badgeEmoji}</div>
                <div class="history-details">
                    <span class="history-title">${escapeHTML(tx.category)} ${tx.memo ? `<span class="history-memo">(${escapeHTML(tx.memo)})</span>` : ''}</span>
                    <div class="history-meta">
                        <span>${tx.date}</span>
                        <span>•</span>
                        <span>${assetFlowText}</span>
                    </div>
                </div>
            </div>
            <div class="history-item-right">
                <span class="history-amount ${tx.type}">${amountPrefix}${formatCurrency(tx.amount)}</span>
                <button class="btn-delete-tx" data-id="${tx.id}" title="기록 삭제">
                    <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                </button>
            </div>
        `;
        ledgerHistoryList.appendChild(item);
    });
}

// ----------------------------------------------------
// 4. 차트 렌더링
// ----------------------------------------------------
function renderNetWorthChart() {
    const ctx = document.getElementById('net-worth-chart');
    if (!ctx) return;

    if (typeof Chart === 'undefined') {
        ctx.style.display = 'none';
        let placeholder = document.getElementById('chart-placeholder-networth');
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.id = 'chart-placeholder-networth';
            placeholder.style.height = '180px';
            placeholder.style.display = 'flex';
            placeholder.style.alignItems = 'center';
            placeholder.style.justifyContent = 'center';
            placeholder.style.fontSize = '0.85rem';
            placeholder.style.color = 'var(--text-secondary)';
            placeholder.className = 'font-handwriting';
            placeholder.textContent = '인터넷 연결이 필요해요 (차트 로딩 실패) 🔌';
            ctx.parentNode.appendChild(placeholder);
        }
        return;
    }

    const activeFilter = document.querySelector('.chart-filter-btn.active');
    const monthsBack = activeFilter ? parseInt(activeFilter.dataset.period) : 3;

    const today = new Date();
    const payday = state.settings.payday;
    const currentRange = getPeriodRange(today, payday);

    const labels = [];
    const dataPoints = [];

    for (let i = monthsBack; i >= 1; i--) {
        const pivotDate = new Date(currentRange.startDate.getTime() - (i - 1) * 30 * 24 * 60 * 60 * 1000);
        const pivotRange = getPeriodRange(pivotDate, payday);
        
        const assets = getCalculatedAssetsAtDate(pivotRange.endDate);
        const netWorth = calculateNetWorth(assets).netWorth;

        const labelMonth = pivotRange.endDate.getMonth() + 1;
        labels.push(`${labelMonth}월 말`);
        dataPoints.push(netWorth);
    }

    labels.push('현재');
    const currentAssets = getCalculatedAssets();
    dataPoints.push(calculateNetWorth(currentAssets).netWorth);

    if (netWorthChartInstance) {
        netWorthChartInstance.destroy();
    }

    netWorthChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '순자산 흐름',
                data: dataPoints,
                borderColor: '#8f5dc2',
                backgroundColor: 'rgba(143, 93, 194, 0.08)',
                borderWidth: 3,
                pointBackgroundColor: '#8f5dc2',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` 순자산: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#745a8d', font: { family: 'Gowun Dodum', size: 10 } }
                },
                y: {
                    grid: { color: '#ebdff7' },
                    ticks: {
                        color: '#745a8d',
                        font: { family: 'Gowun Dodum', size: 9 },
                        callback: function(value) {
                            if (Math.abs(value) >= 10000) return (value / 10000) + '만';
                            return value;
                        }
                    }
                }
            }
        }
    });
}

function renderStatsTab() {
    const typeBtn = document.querySelector('.stats-toggle-btn.active');
    const txType = typeBtn ? typeBtn.dataset.type : 'expense';

    const today = new Date();
    const payday = state.settings.payday;
    const range = getPeriodRange(today, payday);

    const statsPeriodText = document.getElementById('stats-period-text');
    if (statsPeriodText) {
        statsPeriodText.textContent = `기간: ${formatDateString(range.startDate)} ~ ${formatDateString(range.endDate)}`;
    }

    const categoryTotalsMap = {};
    let totalSum = 0;

    state.transactions.forEach(tx => {
        if (tx.type === txType) {
            const txTime = new Date(tx.date + 'T00:00:00').getTime();
            if (txTime >= range.startDate.getTime() && txTime <= range.endDate.getTime()) {
                const amount = Number(tx.amount);
                categoryTotalsMap[tx.category] = (categoryTotalsMap[tx.category] || 0) + amount;
                totalSum += amount;
            }
        }
    });

    const detailsTitleEl = document.getElementById('stats-details-title');
    if (detailsTitleEl) {
        detailsTitleEl.textContent = `카테고리별 ${txType === 'expense' ? '지출' : '수입'} 금액 (합계: ${formatCurrency(totalSum)})`;
    }

    const categoryListContainer = document.getElementById('stats-category-list');
    if (categoryListContainer) categoryListContainer.innerHTML = '';

    const canvas = document.getElementById('stats-chart');

    if (totalSum === 0) {
        if (categoryListContainer) {
            categoryListContainer.innerHTML = `<div class="empty-state">이번 주기에 집계된 ${txType === 'expense' ? '지출' : '수입'}이 없어요</div>`;
        }
        if (statsChartInstance) statsChartInstance.destroy();
        return;
    }

    const sortedCategories = Object.keys(categoryTotalsMap)
        .map(cat => ({
            name: cat,
            value: categoryTotalsMap[cat],
            percentage: totalSum > 0 ? Math.round((categoryTotalsMap[cat] / totalSum) * 100) : 0
        }))
        .sort((a, b) => b.value - a.value);

    const colorPalette = ['#8f5dc2', '#a575d4', '#bc90e5', '#d2abf3', '#e7c6fd', '#c4a3e8', '#ab85d9', '#9169c9'];
    const chartLabels = [];
    const chartData = [];
    const chartColors = [];

    sortedCategories.forEach((item, index) => {
        const color = colorPalette[index % colorPalette.length];
        
        chartLabels.push(item.name);
        chartData.push(item.value);
        chartColors.push(color);

        if (categoryListContainer) {
            const row = document.createElement('div');
            row.className = 'stats-row';
            row.innerHTML = `
                <div class="stats-row-left">
                    <span class="stats-color-dot" style="background-color: ${color}"></span>
                    <span class="stats-row-name">${escapeHTML(item.name)}</span>
                    <span class="stats-row-pct">${item.percentage}%</span>
                </div>
                <span class="stats-row-val">${formatCurrency(item.value)}</span>
            `;
            categoryListContainer.appendChild(row);
        }
    });

    if (!canvas) return;

    if (typeof Chart === 'undefined') {
        canvas.style.display = 'none';
        let placeholder = document.getElementById('chart-placeholder-stats');
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.id = 'chart-placeholder-stats';
            placeholder.style.height = '250px';
            placeholder.style.display = 'flex';
            placeholder.style.alignItems = 'center';
            placeholder.style.justifyContent = 'center';
            placeholder.style.fontSize = '0.9rem';
            placeholder.style.color = 'var(--text-secondary)';
            placeholder.className = 'font-handwriting';
            placeholder.textContent = '인터넷 연결이 필요해요 (차트 로딩 실패) 🔌';
            canvas.parentNode.appendChild(placeholder);
        }
        return;
    }

    if (statsChartInstance) {
        statsChartInstance.destroy();
    }

    statsChartInstance = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const val = context.raw;
                            const pct = totalSum > 0 ? Math.round((val / totalSum) * 100) : 0;
                            return ` ${context.label}: ${formatCurrency(val)} (${pct}%)`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

// ----------------------------------------------------
// 5. 탭 메뉴 전환
// ----------------------------------------------------
function switchTab(tabId) {
    state.activeTab = tabId;

    tabItems.forEach(item => {
        if (item.dataset.target === tabId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    tabViews.forEach(view => {
        if (view.id === `view-${tabId}`) {
            view.classList.add('active');
        } else {
            view.classList.remove('active');
        }
    });

    if (tabId === 'assets') {
        renderNetWorthChart();
    } else if (tabId === 'stats') {
        renderStatsTab();
    } else if (tabId === 'more') {
        renderMoreTab();
    }
}

// ----------------------------------------------------
// 6. 더보기 설정 제어
// ----------------------------------------------------
function renderMoreTab() {
    if (settingStartTabEl) settingStartTabEl.value = state.settings.startTab;
    if (settingPaydayEl) settingPaydayEl.value = state.settings.payday;
    if (settingBudgetAmountEl) settingBudgetAmountEl.value = state.settings.focusBudget.amount;

    if (settingBudgetCategoryEl) {
        settingBudgetCategoryEl.innerHTML = '';
        state.customCategories.expense.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            settingBudgetCategoryEl.appendChild(opt);
        });
        settingBudgetCategoryEl.value = state.settings.focusBudget.category;
    }

    renderCategoryMgmtList();
}

function renderCategoryMgmtList() {
    if (!categoryTagsListEl) return;
    const activeCatTab = document.querySelector('.cat-tab-btn.active');
    const type = activeCatTab ? activeCatTab.dataset.type : 'expense';

    categoryTagsListEl.innerHTML = '';
    const list = state.customCategories[type] || [];

    list.forEach(catName => {
        const tag = document.createElement('span');
        tag.className = 'category-tag';
        tag.innerHTML = `
            <span>${escapeHTML(catName)}</span>
            <button type="button" class="btn-tag-delete" data-name="${escapeHTML(catName)}" data-type="${type}">&times;</button>
        `;
        categoryTagsListEl.appendChild(tag);
    });

    updateTransactionFormCategories();
}

function updateTransactionFormCategories() {
    if (!txCategorySelect) return;
    const activeTxTypeBtn = document.querySelector('.tx-type-btn.active');
    const txType = activeTxTypeBtn ? activeTxTypeBtn.dataset.type : 'expense';

    txCategorySelect.innerHTML = '';
    
    if (txType === 'transfer') {
        const opt = document.createElement('option');
        opt.value = '이체';
        opt.textContent = '계좌 간 이체';
        txCategorySelect.appendChild(opt);
        return;
    }

    const list = state.customCategories[txType] || [];
    list.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        txCategorySelect.appendChild(opt);
    });
}

// ----------------------------------------------------
// 7. 온보딩 시퀀스
// ----------------------------------------------------
function showOnboarding() {
    if (!modalOnboarding) return;
    modalOnboarding.classList.remove('hidden');
    
    const nextBtns = document.querySelectorAll('.btn-ob-next');
    const prevBtns = document.querySelectorAll('.btn-ob-prev');

    nextBtns.forEach(btn => {
        btn.onclick = () => {
            const step = parseInt(btn.dataset.step);
            
            if (step === 1) {
                const paydayVal = parseInt(document.getElementById('ob-payday').value);
                if (isNaN(paydayVal) || paydayVal < 1 || paydayVal > 28) {
                    alert('월급 기준일은 1일부터 28일 사이의 숫자로 넣어주세요.');
                    return;
                }
                state.settings.payday = paydayVal;
                
                document.getElementById('onboarding-step-1').classList.add('hidden');
                document.getElementById('onboarding-step-2').classList.remove('hidden');
            } else if (step === 2) {
                const assetName = document.getElementById('ob-asset-name').value.trim();
                const assetType = document.getElementById('ob-asset-type').value;
                const assetBal = parseFloat(document.getElementById('ob-asset-balance').value);

                if (!assetName) {
                    alert('자산 이름을 입력해 주세요.');
                    return;
                }
                if (isNaN(assetBal)) {
                    alert('자산의 현재 잔액을 숫자로 입력해 주세요.');
                    return;
                }

                state.assets = [{
                    id: `asset-${Date.now()}`,
                    name: assetName,
                    type: assetType,
                    initialBalance: assetBal
                }];
                state.transactions = [];

                document.getElementById('onboarding-step-2').classList.add('hidden');
                document.getElementById('onboarding-step-3').classList.remove('hidden');
            }
        };
    });

    prevBtns.forEach(btn => {
        btn.onclick = () => {
            const step = parseInt(btn.dataset.step);
            if (step === 2) {
                document.getElementById('onboarding-step-2').classList.add('hidden');
                document.getElementById('onboarding-step-1').classList.remove('hidden');
            }
        };
    });

    if (btnObComplete) {
        btnObComplete.onclick = () => {
            state.onboardingCompleted = true;
            state.customCategories = { ...DEFAULT_CATEGORIES };
            saveStateToStorage();
            modalOnboarding.classList.add('hidden');
            updateUI();
        };
    }
}

// ----------------------------------------------------
// 8. 이벤트 바인딩
// ----------------------------------------------------
function setupEventListeners() {
    
    if (tabBar) {
        tabBar.addEventListener('click', (e) => {
            const item = e.target.closest('.tab-item');
            if (!item) return;
            switchTab(item.dataset.target);
        });
    }

    if (btnShowAddAsset) {
        btnShowAddAsset.onclick = () => {
            if (modalAddAsset) {
                modalAddAsset.classList.remove('hidden');
                document.getElementById('asset-name').focus();
            }
        };
    }

    if (btnCloseAssetModal) btnCloseAssetModal.onclick = () => modalAddAsset.classList.add('hidden');
    if (btnCancelAssetModal) btnCancelAssetModal.onclick = () => modalAddAsset.classList.add('hidden');

    if (formModalAddAsset) {
        formModalAddAsset.onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('asset-name').value.trim();
            const type = document.getElementById('asset-type').value;
            const initialBalance = parseFloat(document.getElementById('asset-balance').value);

            if (!name || isNaN(initialBalance)) return;

            let savedBalance = initialBalance;
            if (type === 'liability' && initialBalance > 0) {
                savedBalance = -initialBalance;
            }

            const newAsset = {
                id: `asset-${Date.now()}`,
                name,
                type,
                initialBalance: savedBalance
            };

            state.assets.push(newAsset);
            saveStateToStorage();
            updateUI();

            formModalAddAsset.reset();
            modalAddAsset.classList.add('hidden');
        };
    }

    Object.keys(listContainers).forEach(type => {
        const container = listContainers[type];
        if (container) {
            container.addEventListener('click', (e) => {
                const btn = e.target.closest('.btn-row-delete');
                if (!btn) return;

                const id = btn.dataset.id;
                const asset = state.assets.find(a => a.id === id);
                if (!asset) return;

                if (confirm(`"${asset.name}" 자산을 지우시겠습니까?\n연관된 거래 내역도 삭제됩니다.`)) {
                    state.assets = state.assets.filter(a => a.id !== id);
                    state.transactions = state.transactions.filter(tx => 
                        tx.sourceAssetId !== id && tx.targetAssetId !== id
                    );
                    delete previousAssetBalances[id];
                    saveStateToStorage();
                    updateUI();
                }
            });
        }
    });

    const chartFilterBtns = document.querySelectorAll('.chart-filter-btn');
    chartFilterBtns.forEach(btn => {
        btn.onclick = () => {
            chartFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderNetWorthChart();
        };
    });

    const statsToggleBtns = document.querySelectorAll('.stats-toggle-btn');
    statsToggleBtns.forEach(btn => {
        btn.onclick = () => {
            statsToggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderStatsTab();
        };
    });

    const txTypeBtns = document.querySelectorAll('.tx-type-btn');
    txTypeBtns.forEach(btn => {
        btn.onclick = () => {
            txTypeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const type = btn.dataset.type;
            
            if (type === 'transfer') {
                if (labelSourceAsset) labelSourceAsset.textContent = '보내는 계좌 (출금)';
                if (groupTargetAsset) groupTargetAsset.classList.remove('hidden');
                if (txTargetAssetSelect) txTargetAssetSelect.setAttribute('required', 'required');
            } else {
                if (labelSourceAsset) labelSourceAsset.textContent = type === 'income' ? '입금받을 계좌' : '출금 계좌/카드';
                if (groupTargetAsset) groupTargetAsset.classList.add('hidden');
                if (txTargetAssetSelect) txTargetAssetSelect.removeAttribute('required');
            }

            updateTransactionFormCategories();
        };
    });

    if (filterHistoryTypeEl) {
        filterHistoryTypeEl.onchange = () => {
            const calculated = getCalculatedAssets();
            renderTransactions(calculated);
            if (typeof lucide !== 'undefined') lucide.createIcons();
        };
    }

    if (formTransaction) {
        formTransaction.onsubmit = (e) => {
            e.preventDefault();
            
            const date = txDateInput.value;
            const amount = parseFloat(txAmountInput.value);
            const sourceAssetId = txSourceAssetSelect.value;
            const targetAssetId = txTargetAssetSelect.value;
            const category = txCategorySelect.value;
            const memo = txMemoInput.value.trim();

            const activeTxBtn = document.querySelector('.tx-type-btn.active');
            const txType = activeTxBtn ? activeTxBtn.dataset.type : 'expense';

            if (!date || isNaN(amount) || !sourceAssetId) {
                alert('날짜, 금액, 계좌는 필수 항목입니다.');
                return;
            }

            if (txType === 'transfer') {
                if (!targetAssetId) {
                    alert('입금 계좌를 선택해주세요.');
                    return;
                }
                if (sourceAssetId === targetAssetId) {
                    alert('보내는 계좌와 받는 계좌가 같을 수 없습니다.');
                    return;
                }
            }

            const newTx = {
                id: `tx-${Date.now()}`,
                date,
                type: txType,
                sourceAssetId,
                targetAssetId: txType === 'transfer' ? targetAssetId : null,
                category,
                amount,
                memo
            };

            state.transactions.push(newTx);
            saveStateToStorage();
            updateUI();

            txAmountInput.value = '';
            txMemoInput.value = '';
            txSourceAssetSelect.selectedIndex = 0;
            txTargetAssetSelect.selectedIndex = 0;
        };
    }

    if (ledgerHistoryList) {
        ledgerHistoryList.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-delete-tx');
            if (!btn) return;

            const id = btn.dataset.id;
            if (confirm('이 거래 내역을 삭제하시겠습니까?')) {
                state.transactions = state.transactions.filter(tx => tx.id !== id);
                saveStateToStorage();
                updateUI();
            }
        });
    }

    if (settingStartTabEl) {
        settingStartTabEl.onchange = () => {
            state.settings.startTab = settingStartTabEl.value;
            saveStateToStorage();
        };
    }

    if (settingPaydayEl) {
        settingPaydayEl.onchange = () => {
            const val = parseInt(settingPaydayEl.value);
            if (isNaN(val) || val < 1 || val > 28) {
                alert('기준일은 1일에서 28일 사이로 입력해주세요.');
                settingPaydayEl.value = state.settings.payday;
                return;
            }
            state.settings.payday = val;
            saveStateToStorage();
            updateUI();
        };
    }

    if (settingBudgetCategoryEl) {
        settingBudgetCategoryEl.onchange = () => {
            state.settings.focusBudget.category = settingBudgetCategoryEl.value;
            saveStateToStorage();
            updateUI();
        };
    }

    if (settingBudgetAmountEl) {
        settingBudgetAmountEl.onchange = () => {
            const amt = parseFloat(settingBudgetAmountEl.value);
            if (isNaN(amt) || amt < 0) {
                alert('올바른 예산 금액을 입력해주세요.');
                settingBudgetAmountEl.value = state.settings.focusBudget.amount;
                return;
            }
            state.settings.focusBudget.amount = amt;
            saveStateToStorage();
            updateUI();
        };
    }

    const catTabBtns = document.querySelectorAll('.cat-tab-btn');
    catTabBtns.forEach(btn => {
        btn.onclick = () => {
            catTabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderCategoryMgmtList();
        };
    });

    if (formAddCategory) {
        formAddCategory.onsubmit = (e) => {
            e.preventDefault();
            const activeCatTab = document.querySelector('.cat-tab-btn.active');
            const type = activeCatTab ? activeCatTab.dataset.type : 'expense';

            const name = newCategoryNameInput.value.trim();
            if (!name) return;

            const list = state.customCategories[type] || [];
            if (list.includes(name)) {
                alert('이미 존재하는 분류 이름이에요.');
                return;
            }

            list.push(name);
            state.customCategories[type] = list;
            saveStateToStorage();
            
            newCategoryNameInput.value = '';
            renderCategoryMgmtList();
            
            if (type === 'expense') {
                renderMoreTab();
            }
        };
    }

    if (categoryTagsListEl) {
        categoryTagsListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-tag-delete');
            if (!btn) return;

            const name = btn.dataset.name;
            const type = btn.dataset.type;

            if (confirm(`"${name}" 분류를 정말로 삭제하시겠습니까?\n이후 입력에서 선택할 수 없게 됩니다.`)) {
                state.customCategories[type] = state.customCategories[type].filter(cat => cat !== name);
                if (type === 'expense' && state.settings.focusBudget.category === name) {
                    state.settings.focusBudget.category = state.customCategories.expense[0] || '식비';
                }
                saveStateToStorage();
                renderCategoryMgmtList();
                if (type === 'expense') {
                    renderMoreTab();
                }
            }
        });
    }

    if (btnExportData) {
        btnExportData.onclick = () => {
            const exportObj = {
                assets: state.assets,
                transactions: state.transactions,
                settings: state.settings,
                customCategories: state.customCategories,
                onboardingCompleted: state.onboardingCompleted
            };
            const exportText = btoa(encodeURIComponent(JSON.stringify(exportObj)));
            
            navigator.clipboard.writeText(exportText).then(() => {
                alert('가계부 데이터가 복사되었습니다!');
            }).catch(err => {
                if (importDataTextEl) {
                    importDataTextEl.value = exportText;
                    importDataTextEl.select();
                }
                alert('자동 복사 실패. 텍스트 창의 코드를 복사하세요.');
            });
        };
    }

    if (btnImportData) {
        btnImportData.onclick = () => {
            if (!importDataTextEl) return;
            const text = importDataTextEl.value.trim();
            if (!text) {
                alert('데이터 코드가 비어 있습니다.');
                return;
            }

            try {
                const decodedJSON = decodeURIComponent(atob(text));
                const importObj = JSON.parse(decodedJSON);

                if (!importObj.assets || !importObj.transactions) {
                    throw new Error('유효한 데이터가 아닙니다.');
                }

                if (confirm('가계부 데이터를 기기에 덮어쓰시겠습니까?')) {
                    state.assets = importObj.assets;
                    state.transactions = importObj.transactions;
                    state.settings = importObj.settings || { ...DEFAULT_SETTINGS };
                    state.customCategories = importObj.customCategories || { ...DEFAULT_CATEGORIES };
                    state.onboardingCompleted = importObj.onboardingCompleted !== undefined ? importObj.onboardingCompleted : true;

                    saveStateToStorage();
                    importDataTextEl.value = '';
                    switchTab('assets');
                    updateUI();
                    alert('데이터를 불러왔습니다! 🎉');
                }
            } catch (e) {
                alert('올바르지 않은 데이터 코드입니다.');
            }
        };
    }

    if (btnResetData) {
        btnResetData.onclick = () => {
            if (confirm('정말로 가계부 전체 데이터를 초기화하시겠습니까?')) {
                localStorage.clear();
                state.assets = [];
                state.transactions = [];
                state.settings = { ...DEFAULT_SETTINGS };
                state.customCategories = { ...DEFAULT_CATEGORIES };
                state.onboardingCompleted = false;
                previousAssetBalances = {};

                updateTransactionFormCategories();
                showOnboarding();
            }
        };
    }
}

// ----------------------------------------------------
// 9. 보조 유틸리티 함수들
// ----------------------------------------------------
function formatCurrency(amount) {
    return new Intl.NumberFormat('ko-KR', {
        style: 'currency',
        currency: 'KRW'
    }).format(amount).replace('₩', '₩ ');
}

function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
}

function getFormattedDateOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
}

// 실행
document.addEventListener('DOMContentLoaded', init);
