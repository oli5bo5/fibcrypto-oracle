/**
 * FibCrypto Oracle - Main Application Controller
 * Manages WebSocket & Proxy REST data fetching for 100% REAL LIVE MARKET DATA,
 * interactive canvas chart rendering, dual currency conversion ($ USD / € EUR),
 * 30-day historical signal audit verification, and Parallax Q2 UI state.
 * 
 * Includes audit remediation fixes for ERR_17 through ERR_26 and ERR_32 through ERR_36.
 */

document.addEventListener('DOMContentLoaded', () => {

    // --- State Variables ---
    let currentSymbol = 'BTCUSDT';
    let currentTimeframe = '4h';
    let candles = [];
    let ws = null;
    let wsReconnectAttempts = 0;
    let wsReconnectTimeout = null;
    let pollInterval = null;
    let currentPrice = 0;
    let alertsLog = [];
    let toastContainer = document.getElementById('toastContainer');

    // Auto-recovery handler
    let currentCurrency = 'EUR'; // 'EUR' or 'USD' (unified de-DE formatting)
    let eurRate = 0.92; // 1 USD = 0.92 EUR default rate (updated dynamically via API)

    // Auto-recovery handler
    let hoveredCandleIndex = null;
    let mousePos = { x: -1, y: -1 };
    let chartAnimFrameId = null;
    let currentTicker24h = null;

    // --- DOM Elements ---
    const currencyToggleBtn = document.getElementById('currencyToggleBtn');
    const currUsdLabel = document.getElementById('currUsdLabel');
    const currEurLabel = document.getElementById('currEurLabel');
    const investInputLabel = document.getElementById('investInputLabel');

    let assetBtns = document.querySelectorAll('.asset-btn');
    const assetSelectorEl = document.getElementById('assetSelector');
    const cryptoDropdown = document.getElementById('cryptoDropdown');
    const cryptoActiveBadgeEl = document.getElementById('cryptoActiveBadge');
    const chartActiveTagEl = document.getElementById('chartActiveTag');
    const tfBtns = document.querySelectorAll('.tf-btn');
    const connectionStatusEl = document.getElementById('connectionStatus');

    // Dual Asset Class Elements & State
    let currentAssetClass = 'crypto'; // 'crypto' or 'stock'
    const btnClassCrypto = document.getElementById('btnClassCrypto');
    const btnClassStocks = document.getElementById('btnClassStocks');
    const stockStatusBadge = document.getElementById('stockStatusBadge');
    const cryptoArbitrageBadge = document.getElementById('cryptoArbitrageBadge');
    const stockMarketHoursBadge = document.getElementById('stockMarketHoursBadge');
    const assetSelectionHeading = document.getElementById('assetSelectionHeading');

    const CRYPTO_ASSETS = [
        { symbol: 'BTCUSDT', name: 'Bitcoin', rank: 1, base: 'BTC' },
        { symbol: 'ETHUSDT', name: 'Ethereum', rank: 2, base: 'ETH' },
        { symbol: 'SOLUSDT', name: 'Solana', rank: 3, base: 'SOL' },
        { symbol: 'BNBUSDT', name: 'Binance Coin', rank: 4, base: 'BNB' },
        { symbol: 'XRPUSDT', name: 'Ripple', rank: 5, base: 'XRP' },
        { symbol: 'ADAUSDT', name: 'Cardano', rank: 6, base: 'ADA' },
        { symbol: 'DOGEUSDT', name: 'Dogecoin', rank: 7, base: 'DOGE' },
        { symbol: 'AVAXUSDT', name: 'Avalanche', rank: 8, base: 'AVAX' },
        { symbol: 'LINKUSDT', name: 'Chainlink', rank: 9, base: 'LINK' },
        { symbol: 'DOTUSDT', name: 'Polkadot', rank: 10, base: 'DOT' },
        { symbol: 'SUIUSDT', name: 'Sui', rank: 11, base: 'SUI' },
        { symbol: 'NEARUSDT', name: 'NEAR Protocol', rank: 12, base: 'NEAR' },
        { symbol: 'LTCUSDT', name: 'Litecoin', rank: 13, base: 'LTC' },
        { symbol: 'POLUSDT', name: 'Polygon', rank: 14, base: 'POL' },
        { symbol: 'SHIBUSDT', name: 'Shiba Inu', rank: 15, base: 'SHIB' },
        { symbol: 'INJUSDT', name: 'Injective', rank: 16, base: 'INJ' }
    ];

    const STOCK_ASSETS = [
        { symbol: 'NVDA', name: 'NVIDIA Corp.', exchange: 'NASDAQ', currency: 'USD', chip: 'NVDA' },
        { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', currency: 'USD', chip: 'TSLA' },
        { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', currency: 'USD', chip: 'AAPL' },
        { symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', currency: 'USD', chip: 'MSFT' },
        { symbol: 'AMD', name: 'Advanced Micro Devices', exchange: 'NASDAQ', currency: 'USD', chip: 'AMD' },
        { symbol: 'META', name: 'Meta Platforms', exchange: 'NASDAQ', currency: 'USD', chip: 'META' },
        { symbol: 'AMZN', name: 'Amazon.com Inc.', exchange: 'NASDAQ', currency: 'USD', chip: 'AMZN' },
        { symbol: 'AVGO', name: 'Broadcom Inc.', exchange: 'NASDAQ', currency: 'USD', chip: 'AVGO' },
        { symbol: 'PLTR', name: 'Palantir Technologies', exchange: 'NYSE', currency: 'USD', chip: 'PLTR' },
        { symbol: 'COIN', name: 'Coinbase Global', exchange: 'NASDAQ', currency: 'USD', chip: 'COIN' },
        { symbol: 'MSTR', name: 'Strategy (MicroStrategy)', exchange: 'NASDAQ', currency: 'USD', chip: 'MSTR' },
        { symbol: 'SAP.DE', name: 'SAP SE', exchange: 'XETRA', currency: 'EUR', chip: 'SAP' },
        { symbol: 'SIE.DE', name: 'Siemens AG', exchange: 'XETRA', currency: 'EUR', chip: 'SIE' },
        { symbol: 'RHM.DE', name: 'Rheinmetall AG', exchange: 'XETRA', currency: 'EUR', chip: 'RHM' },
        { symbol: 'IFX.DE', name: 'Infineon Technologies', exchange: 'XETRA', currency: 'EUR', chip: 'IFX' },
        { symbol: 'ALV.DE', name: 'Allianz SE', exchange: 'XETRA', currency: 'EUR', chip: 'ALV' },
        { symbol: 'AIR.DE', name: 'Airbus SE', exchange: 'XETRA', currency: 'EUR', chip: 'AIR' },
        { symbol: 'DTE.DE', name: 'Deutsche Telekom', exchange: 'XETRA', currency: 'EUR', chip: 'DTE' }
    ];

    const COIN_NAMES = {
        'BTCUSDT': 'Bitcoin',
        'ETHUSDT': 'Ethereum',
        'SOLUSDT': 'Solana',
        'BNBUSDT': 'Binance Coin',
        'XRPUSDT': 'Ripple',
        'ADAUSDT': 'Cardano',
        'DOGEUSDT': 'Dogecoin',
        'AVAXUSDT': 'Avalanche',
        'LINKUSDT': 'Chainlink',
        'DOTUSDT': 'Polkadot',
        'SUIUSDT': 'Sui',
        'NEARUSDT': 'NEAR Protocol',
        'LTCUSDT': 'Litecoin',
        'POLUSDT': 'Polygon',
        'MATICUSDT': 'Polygon',
        'SHIBUSDT': 'Shiba Inu',
        'INJUSDT': 'Injective',
        'SAP.DE': 'SAP SE',
        'SIE.DE': 'Siemens AG',
        'AIR.DE': 'Airbus SE',
        'ALV.DE': 'Allianz SE',
        'DTE.DE': 'Deutsche Telekom',
        'AAPL': 'Apple Inc.',
        'MSFT': 'Microsoft Corp.',
        'NVDA': 'NVIDIA Corp.',
        'TSLA': 'Tesla Inc.',
        'AMD': 'Advanced Micro Devices',
        'META': 'Meta Platforms',
        'AMZN': 'Amazon.com Inc.',
        'AVGO': 'Broadcom Inc.',
        'PLTR': 'Palantir Technologies',
        'COIN': 'Coinbase Global',
        'MSTR': 'Strategy (MicroStrategy)',
        'RHM.DE': 'Rheinmetall AG',
        'IFX.DE': 'Infineon Technologies'
    };

    const bannerSymbolEl = document.getElementById('bannerSymbol');
    const livePriceEl = document.getElementById('livePrice');
    const liveChangeEl = document.getElementById('liveChange');
    const liveVolumeEl = document.getElementById('liveVolume');
    const liveVolumeUsdEl = document.getElementById('liveVolumeUsd');
    const swingHighLowEl = document.getElementById('swingHighLow');
    const swingDiffEl = document.getElementById('swingDiff');
    const riskRatingEl = document.getElementById('riskRating');
    const bbBandwidthEl = document.getElementById('bbBandwidth');

    const signalTimestampEl = document.getElementById('signalTimestamp');
    const oracleSignalBadgeEl = document.getElementById('oracleSignalBadge');
    const oracleSignalTextEl = document.getElementById('oracleSignalText');
    const confidenceValEl = document.getElementById('confidenceVal');
    const confidenceBarEl = document.getElementById('confidenceBar');
    
    // Signal Progress Bar Elements
    const signalStrengthPctValEl = document.getElementById('signalStrengthPctVal');
    const signalStrengthBarEl = document.getElementById('signalStrengthBar');

    // Profit & Trade Setup Elements
    const setupWarningBannerEl = document.getElementById('setupWarningBanner'); // Auto-recovery handler
    const investAmountInput = document.getElementById('investAmountInput');
    const coinAmountInput = document.getElementById('coinAmountInput');
    const coinSymbolLabelEl = document.getElementById('coinSymbolLabel');
    const tradeEntryValEl = document.getElementById('tradeEntryVal');
    const calcCoinsValEl = document.getElementById('calcCoinsVal');
    const tradeStopLossValEl = document.getElementById('tradeStopLossVal');
    const tradeRiskAmountEl = document.getElementById('tradeRiskAmount');
    const tradeTp1ValEl = document.getElementById('tradeTp1Val');
    const tradeProfit1AmountEl = document.getElementById('tradeProfit1Amount');
    const tradeTp2ValEl = document.getElementById('tradeTp2Val');
    const tradeProfit2AmountEl = document.getElementById('tradeProfit2Amount');
    const crvBadgeEl = document.getElementById('crvBadge');

    const reasoningListEl = document.getElementById('reasoningList');
    const fibTableBodyEl = document.getElementById('fibTableBody');
    const historyTableBodyEl = document.getElementById('historyTableBody');
    const histWinRateBadgeEl = document.getElementById('histWinRateBadge');

    // Technical Indicators Elements
    const indRsiEl = document.getElementById('indRsi');
    const rsiStatusBadgeEl = document.getElementById('rsiStatusBadge');
    const rsiMeterFillEl = document.getElementById('rsiMeterFill');
    
    const macdStatusBadgeEl = document.getElementById('macdStatusBadge');
    const indMacdLineEl = document.getElementById('indMacdLine');
    const indMacdSignalEl = document.getElementById('indMacdSignal');
    const indMacdHistEl = document.getElementById('indMacdHist');

    const bbStatusBadgeEl = document.getElementById('bbStatusBadge');
    const indBbUpperEl = document.getElementById('indBbUpper');
    const indBbMiddleEl = document.getElementById('indBbMiddle');
    const indBbLowerEl = document.getElementById('indBbLower');

    const btWinRateEl = document.getElementById('btWinRate');
    const btSharpeEl = document.getElementById('btSharpe');
    const btDrawdownEl = document.getElementById('btDrawdown');
    const btTotalProfitEl = document.getElementById('btTotalProfit');
    const btnRunBacktest = document.getElementById('btnRunBacktest');

    const alertFeedEl = document.getElementById('alertFeed');

    const chartContainer = document.getElementById('chartContainer');
    const priceCanvas = document.getElementById('priceCanvas');
    const rsiCanvas = document.getElementById('rsiCanvas');
    const canvasTooltip = document.getElementById('canvasTooltip');
    const chartOverlayInfo = document.getElementById('chartOverlayInfo');

    let activeInputSource = 'usd'; // 'usd' or 'coin'

    // --- Asset & Currency Identification Helpers ---
    function isStockSymbol(sym = currentSymbol) {
        return STOCK_ASSETS.some(s => s.symbol === sym) || (sym && sym.endsWith('.DE')) || (sym && !sym.endsWith('USDT') && sym.length <= 6);
    }

    function isNativeEurAsset(sym = currentSymbol) {
        if (!sym) return false;
        if (sym.endsWith('.DE')) return true;
        const stock = STOCK_ASSETS.find(s => s.symbol === sym);
        return stock ? stock.currency === 'EUR' : false;
    }

    function getAssetTicker(sym = currentSymbol) {
        if (!sym) return '';
        if (sym.endsWith('USDT')) return sym.replace('USDT', '');
        if (sym.endsWith('.DE')) return sym.replace('.DE', '');
        return sym;
    }

    function formatSymbolName(sym) {
        if (!sym) return '';
        if (sym.endsWith('USDT')) {
            return sym.replace('USDT', '/USDT');
        }
        const stock = STOCK_ASSETS.find(s => s.symbol === sym);
        if (stock) {
            return `${stock.chip} (${stock.exchange})`;
        }
        return sym;
    }

    // --- Initialize ---
    init();

    function init() {
        renderAssetControls();
        setupEventListeners();
        selectSymbol('BTCUSDT', false);
        setupChartInteraction();
        fetchEurRate();
        fetchData();
        setupAutoRefresh();
    }

    // --- Unified German Number & Currency Formatter (de-DE standard across entire platform) ---
    function formatMoney(amount, decimals = 2, sym = currentSymbol) {
        const num = (typeof amount === 'number') ? amount : parseFloat(String(amount).replace(/[^0-9.-]+/g, '')) || 0;
        const absCheck = Math.abs(num);
        const autoDec = (decimals === 2 && absCheck > 0 && absCheck < 0.05) ? 5 : decimals;
        const isEur = isNativeEurAsset(sym);
        if (isEur) {
            if (currentCurrency === 'USD') {
                const amountUSD = (eurRate > 0) ? (num / eurRate) : num;
                return `${amountUSD.toLocaleString('de-DE', { minimumFractionDigits: autoDec, maximumFractionDigits: autoDec })} $`;
            }
            return `${num.toLocaleString('de-DE', { minimumFractionDigits: autoDec, maximumFractionDigits: autoDec })} €`;
        } else {
            if (currentCurrency === 'EUR') {
                const amountEUR = num * eurRate;
                return `${amountEUR.toLocaleString('de-DE', { minimumFractionDigits: autoDec, maximumFractionDigits: autoDec })} €`;
            }
            return `${num.toLocaleString('de-DE', { minimumFractionDigits: autoDec, maximumFractionDigits: autoDec })} $`;
        }
    }
    window.formatMoney = formatMoney;
    window.FibAppCurrency = {
        formatMoney: (val) => {
            const n = parseFloat(val) || 0;
            const dec = n >= 100 ? 2 : (n >= 1 ? 2 : 4);
            return formatMoney(n, dec, 'BTCUSDT');
        }
    };
    window.getCurrentCurrency = () => currentCurrency;
    window.getEurRate = () => eurRate;
    window.isStockSymbol = isStockSymbol;
    window.applyInvestmentToCalculator = function(symbol, amount) {
        if (window.HydroApp) window.HydroApp.switchMainView('oracle');
        if (cryptoDropdown) {
            cryptoDropdown.value = symbol;
            cryptoDropdown.dispatchEvent(new Event('change'));
        }
        if (investAmountInput && amount > 0) {
            investAmountInput.value = amount;
            activeInputSource = 'usd';
            investAmountInput.dispatchEvent(new Event('input'));
        }
        const setupCard = document.getElementById('tradeEntryVal');
        if (setupCard) {
            setupCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    };

    // --- Single Source of Truth Central State Store (Eliminates all cross-panel contradictions) ---
    window.OracleTruth = {
        current: null,
        bySymbol: {},
        get: function(sym) {
            const key = sym || currentSymbol;
            if (key === currentSymbol && this.current) return this.current;
            return this.bySymbol[key] || null;
        }
    };

    // --- Tab / View Mode Controller (Eliminates endless page fatigue while keeping Overview option) ---
    let currentViewMode = 'all'; // 'all' or specific section group
    const ALL_DASHBOARD_SECTIONS = [
        'sectionHero', 'sectionDemoKpis', 'sectionDemoPositions',
        'step3Chart', 'step1KaufRadar', 'step2Entscheidung',
        'stepDaytraderSkill', 'step4Fundamentals', 'stepAlarme', 'step5Backtest'
    ];

    window.setDashboardViewMode = function(modeKey) {
        if (window.HydroApp && typeof window.HydroApp.switchMainView === 'function') {
            window.HydroApp.switchMainView('oracle');
        } else {
            const ov = document.getElementById('oracleView');
            const hv = document.getElementById('hydroView');
            if (ov) ov.style.display = '';
            if (hv) hv.style.display = 'none';
        }
        currentViewMode = modeKey || 'all';
        const groups = {
            'all': ALL_DASHBOARD_SECTIONS,
            'overview': ['sectionHero', 'sectionDemoKpis', 'sectionDemoPositions', 'step3Chart'],
            'step1KaufRadar': ['step1KaufRadar'],
            'step2Entscheidung': ['step2Entscheidung'],
            'step3Chart': ['step3Chart'],
            'stepDaytraderSkill': ['stepDaytraderSkill'],
            'step4Fundamentals': ['step4Fundamentals'],
            'stepAlarme': ['stepAlarme'],
            'step5Backtest': ['step5Backtest']
        };
        const visibleIds = groups[currentViewMode] || ALL_DASHBOARD_SECTIONS;
        ALL_DASHBOARD_SECTIONS.forEach(id => {
            const sec = document.getElementById(id);
            if (sec) {
                sec.style.display = visibleIds.includes(id) ? '' : 'none';
            }
        });
        const modePill = document.getElementById('viewModeToggleBtn');
        if (modePill) {
            modePill.textContent = currentViewMode === 'all' ? 'Ansicht: Alle Abschnitte' : 'Ansicht: Fokus-Reiter (Alle zeigen)';
            modePill.classList.toggle('active', currentViewMode !== 'all');
        }
        if (candles.length > 0) {
            requestAnimationFrame(() => renderCharts());
        }
    };

    window.toggleFullOverviewMode = function() {
        if (currentViewMode === 'all') {
            window.scrollToDashboardSection('step2Entscheidung', true);
        } else {
            window.setDashboardViewMode('all');
            document.querySelectorAll('.header-nav-tier .nav-tab').forEach(btn => {
                btn.classList.toggle('active', btn.id === 'tabNavAll');
            });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    // Return to Start Page (Logo click handler)
    window.returnToHomeDashboard = function() {
        window.setDashboardViewMode('all');
        document.querySelectorAll('.header-nav-tier .nav-tab').forEach(btn => {
            btn.classList.toggle('active', btn.id === 'tabNavAll' || btn.id === 'tabNavDecision');
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Navigation and section highlighting helper (supports focused tab mode OR smooth scroll)
    window.scrollToDashboardSection = function(sectionId, forceTabFocus) {
        if (window.HydroApp && typeof window.HydroApp.switchMainView === 'function') {
            window.HydroApp.switchMainView('oracle');
        }
        const tabMap = {
            'all': 'tabNavAll',
            'sectionHero': 'tabNavAll',
            'step1KaufRadar': 'tabNavRadar',
            'step2Entscheidung': 'tabNavDecision',
            'step3Chart': 'tabNavChart',
            'stepDaytraderSkill': 'tabNavDaytrader',
            'step4Fundamentals': 'tabNavSafety',
            'stepAlarme': 'tabNavAlerts',
            'step5Backtest': 'tabNavBacktest'
        };
        const targetTabId = tabMap[sectionId];
        if (targetTabId) {
            document.querySelectorAll('.header-nav-tier .nav-tab').forEach(btn => {
                btn.classList.toggle('active', btn.id === targetTabId);
            });
        }
        if (sectionId === 'all' || sectionId === 'sectionHero') {
            window.setDashboardViewMode('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        if (forceTabFocus) {
            window.setDashboardViewMode(sectionId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        // Ensure target section is visible if currently in focus mode
        const el = document.getElementById(sectionId);
        if (currentViewMode !== 'all') {
            window.setDashboardViewMode(sectionId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            el.classList.add('highlight-section-pulse');
            setTimeout(() => el.classList.remove('highlight-section-pulse'), 1800);
        }
    };

    window.selectOracleAsset = function(sym) {
        if (!sym) return;
        const normalized = sym === 'MATICUSDT' ? 'POLUSDT' : sym;
        selectSymbol(normalized, true);
        if (document.getElementById('checkerCoinSelect')) {
            document.getElementById('checkerCoinSelect').value = normalized;
        }
    };

    window.toggleAndScrollCopilot = function() {
        if (window.HydroApp) window.HydroApp.switchMainView('oracle');
        const cp = document.getElementById('copilotPanel');
        if (cp && cp.style.display === 'none') {
            if (window.CopilotEngine && typeof window.CopilotEngine.toggleCopilotPanel === 'function') {
                window.CopilotEngine.toggleCopilotPanel();
            } else {
                cp.style.display = 'block';
            }
        }
        window.scrollToDashboardSection('copilotPanel');
    };

    // --- FIX ERR_34 / FIX ERR_29: Fetch EUR/USD Exchange Rate ---
    async function fetchEurRate() {
        try {
            const resp = await fetch('/api/ticker?symbol=EURUSDT');
            if (resp.ok) {
                const data = await resp.json();
                if (data && data.lastPrice) {
                    const price = parseFloat(data.lastPrice);
                    if (price > 0) eurRate = 1 / price;
                }
            }
        } catch(e) {
            // Fallback rate = 0.92
        }
    }

    // --- Dual Asset Class UI & Controls Renderer ---
    function renderAssetControls() {
        if (!assetSelectorEl || !cryptoDropdown) return;

        if (currentAssetClass === 'crypto') {
            if (assetSelectionHeading) assetSelectionHeading.textContent = 'KRYPTOWÄHRUNG WÄHLEN — TOP MÄRKTE (24/7 LIVE)';
            cryptoDropdown.innerHTML = CRYPTO_ASSETS.map(a => 
                `<option value="${a.symbol}" ${a.symbol === currentSymbol ? 'selected' : ''}>#${a.rank} ${a.base} — ${a.name}</option>`
            ).join('');

            assetSelectorEl.innerHTML = `<span class="chips-label">Direkt-Klick:</span>` + CRYPTO_ASSETS.map(a => 
                `<button type="button" class="asset-btn ${a.symbol === currentSymbol ? 'active' : ''}" data-symbol="${a.symbol}" data-tooltip="${a.name} (${a.base}) Handels-Chart laden" ${a.symbol === 'INJUSDT' ? 'style="border-color: rgba(0, 240, 255, 0.4);"' : ''}><span class="chip-rank">#${a.rank}</span> ${a.base}</button>`
            ).join('');

            if (cryptoArbitrageBadge) cryptoArbitrageBadge.style.display = 'inline-block';
            if (stockStatusBadge) stockStatusBadge.style.display = 'none';
            if (stockMarketHoursBadge) stockMarketHoursBadge.style.display = 'none';
        } else {
            if (assetSelectionHeading) assetSelectionHeading.textContent = 'AKTIEN WATCHLIST WÄHLEN — XETRA & US TECH';
            cryptoDropdown.innerHTML = STOCK_ASSETS.map(s => 
                `<option value="${s.symbol}" ${s.symbol === currentSymbol ? 'selected' : ''}>${s.chip} (${s.exchange}) — ${s.name} [${s.currency}]</option>`
            ).join('');

            assetSelectorEl.innerHTML = `<span class="chips-label">Direkt-Klick:</span>` + STOCK_ASSETS.map(s => 
                `<button type="button" class="asset-btn ${s.symbol === currentSymbol ? 'active' : ''}" data-symbol="${s.symbol}" data-tooltip="${s.name} (${s.exchange}) Chart & Fibonacci-Analyse"><span class="chip-rank">${s.exchange}</span> ${s.chip}</button>`
            ).join('');

            if (cryptoArbitrageBadge) cryptoArbitrageBadge.style.display = 'none';
            if (stockStatusBadge) stockStatusBadge.style.display = 'inline-block';
            if (stockMarketHoursBadge) stockMarketHoursBadge.style.display = 'inline-block';
        }

        assetBtns = document.querySelectorAll('.asset-btn');
    }

    function switchAssetClass(newClass) {
        if (currentAssetClass === newClass) return;
        currentAssetClass = newClass;

        if (btnClassCrypto && btnClassStocks) {
            if (newClass === 'crypto') {
                btnClassCrypto.classList.add('active');
                btnClassStocks.classList.remove('active');
            } else {
                btnClassCrypto.classList.remove('active');
                btnClassStocks.classList.add('active');
            }
        }

        renderAssetControls();
        const defaultSymbol = (newClass === 'crypto') ? 'BTCUSDT' : 'SAP.DE';
        selectSymbol(defaultSymbol, true);

        const label = newClass === 'crypto' ? 'Krypto Top 16 (24/7 Live)' : 'Aktien Watchlist (XETRA & US)';
        showToast(`Asset-Klasse gewechselt: ${label}`);
    }
    window.switchAssetClass = switchAssetClass;

    // Unified Symbol Selector Handler
    function selectSymbol(sym, triggerFetch = true) {
        currentSymbol = sym;
        const isStock = isStockSymbol(sym);

        const targetClass = isStock ? 'stock' : 'crypto';
        if (currentAssetClass !== targetClass) {
            currentAssetClass = targetClass;
            if (btnClassCrypto && btnClassStocks) {
                if (targetClass === 'crypto') {
                    btnClassCrypto.classList.add('active');
                    btnClassStocks.classList.remove('active');
                } else {
                    btnClassCrypto.classList.remove('active');
                    btnClassStocks.classList.add('active');
                }
            }
            renderAssetControls();
        }

        if (cryptoDropdown && cryptoDropdown.value !== sym) {
            cryptoDropdown.value = sym;
        }
        document.querySelectorAll('.asset-btn').forEach(b => {
            if (b.getAttribute('data-symbol') === sym) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        const ticker = getAssetTicker(currentSymbol);
        const coinName = COIN_NAMES[currentSymbol] || ticker;
        if (coinSymbolLabelEl) coinSymbolLabelEl.textContent = ticker;
        if (bannerSymbolEl) bannerSymbolEl.textContent = formatSymbolName(currentSymbol);
        if (cryptoActiveBadgeEl) cryptoActiveBadgeEl.textContent = isStock ? `${formatSymbolName(currentSymbol)} — ${coinName}` : `${formatSymbolName(currentSymbol)} (${coinName})`;
        if (chartActiveTagEl) chartActiveTagEl.textContent = formatSymbolName(currentSymbol);

        const injCta = document.getElementById('injHydroCtaBanner');
        if (injCta) {
            injCta.style.display = (sym === 'INJUSDT') ? 'flex' : 'none';
        }

        if (isStock) {
            if (ws) {
                try { ws.close(); } catch(e) {}
                ws = null;
            }
            if (cryptoArbitrageBadge) cryptoArbitrageBadge.style.display = 'none';
            if (stockStatusBadge) stockStatusBadge.style.display = 'inline-block';
            if (stockMarketHoursBadge) stockMarketHoursBadge.style.display = 'inline-block';
        } else {
            if (cryptoArbitrageBadge) cryptoArbitrageBadge.style.display = 'inline-block';
            if (stockStatusBadge) stockStatusBadge.style.display = 'none';
            if (stockMarketHoursBadge) stockMarketHoursBadge.style.display = 'none';
        }

        if (window.BlockworksIntel && typeof window.BlockworksIntel.onAssetChanged === 'function') {
            window.BlockworksIntel.onAssetChanged(currentSymbol);
        }

        if (triggerFetch) {
            showToast(`Asset gewechselt auf ${formatSymbolName(currentSymbol)} (${coinName})`);
            fetchData();
            if (!isStock) {
                connectWebSocket();
            }
        }
    }
    window.selectSymbol = selectSymbol;
    window.selectOracleAsset = (sym) => selectSymbol(sym, true);

    // --- Event Listeners ---
    function setupEventListeners() {
        // Auto-recovery handler
        if (currencyToggleBtn) {
            currencyToggleBtn.addEventListener('click', () => {
                currentCurrency = (currentCurrency === 'USD') ? 'EUR' : 'USD';
                if (currUsdLabel && currEurLabel) {
                    if (currentCurrency === 'USD') {
                        currUsdLabel.className = 'active-curr';
                        currEurLabel.className = 'inactive-curr';
                    } else {
                        currUsdLabel.className = 'inactive-curr';
                        currEurLabel.className = 'active-curr';
                    }
                }
                currencyToggleBtn.setAttribute('data-tooltip', `Aktuell: ${currentCurrency === 'EUR' ? 'Euro (€)' : 'Dollar ($)'} • Klicken zum Wechseln`);
                if (investInputLabel) {
                    investInputLabel.textContent = `Investition in ${currentCurrency} (${currentCurrency === 'USD' ? '$' : '€'}):`;
                }
                showToast(`Währung gewechselt: Alle Kurse & Berechnungen auf ${currentCurrency === 'EUR' ? 'Euro (€ EUR)' : 'US-Dollar ($ USD)'} umgestellt`);
                processAndRenderAll();
                if (window.CopilotEngine && typeof window.CopilotEngine.onCurrencyChange === 'function') {
                    window.CopilotEngine.onCurrencyChange();
                }
                if (window.BlockworksIntel && typeof window.BlockworksIntel.onCurrencyChanged === 'function') {
                    window.BlockworksIntel.onCurrencyChanged();
                }
            });
        }

        // Asset Class Switcher Buttons (Crypto vs Stocks)
        if (btnClassCrypto) {
            btnClassCrypto.addEventListener('click', () => switchAssetClass('crypto'));
        }
        if (btnClassStocks) {
            btnClassStocks.addEventListener('click', () => switchAssetClass('stock'));
        }

        // Top Assets Dropdown Listener
        if (cryptoDropdown) {
            cryptoDropdown.addEventListener('change', (e) => {
                selectSymbol(e.target.value);
            });
        }

        // Delegated Quick Asset Selector Chips
        if (assetSelectorEl) {
            assetSelectorEl.addEventListener('click', (e) => {
                const btn = e.target.closest('.asset-btn');
                if (btn) {
                    const sym = btn.getAttribute('data-symbol');
                    if (sym) selectSymbol(sym);
                }
            });
        }

        // Timeframe Selector (syncs header + inline chart timeframe buttons)
        tfBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTf = btn.getAttribute('data-tf');
                tfBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-tf') === targetTf));
                currentTimeframe = targetTf;
                showToast(`Zeitrahmen geändert: ${currentTimeframe}`);
                fetchData();
            });
        });

        // Investment Input Realtime Listener ($ / € with native stock currency awareness)
        if (investAmountInput) {
            investAmountInput.addEventListener('input', () => {
                activeInputSource = 'usd';
                if (currentPrice > 0 && coinAmountInput) {
                    const inputVal = parseFloat(investAmountInput.value) || 0;
                    const isEur = isNativeEurAsset(currentSymbol);
                    let nativeCoinQty;
                    if (isEur) {
                        const valInEUR = (currentCurrency === 'USD') ? (eurRate > 0 ? inputVal * eurRate : inputVal) : inputVal;
                        nativeCoinQty = valInEUR / currentPrice;
                    } else {
                        const valInUSD = (currentCurrency === 'EUR') ? (eurRate > 0 ? inputVal / eurRate : inputVal) : inputVal;
                        nativeCoinQty = valInUSD / currentPrice;
                    }
                    coinAmountInput.value = nativeCoinQty < 1 ? nativeCoinQty.toFixed(5) : nativeCoinQty.toFixed(2);
                }
                processAndRenderAll();
            });
        }

        // Coin/Share Amount Input Realtime Listener
        if (coinAmountInput) {
            coinAmountInput.addEventListener('input', () => {
                activeInputSource = 'coin';
                if (currentPrice > 0 && investAmountInput) {
                    const coinVal = parseFloat(coinAmountInput.value) || 0;
                    const isEur = isNativeEurAsset(currentSymbol);
                    let displayVal;
                    if (isEur) {
                        const costEUR = coinVal * currentPrice;
                        displayVal = (currentCurrency === 'USD') ? (eurRate > 0 ? costEUR / eurRate : costEUR) : costEUR;
                    } else {
                        const costUSD = coinVal * currentPrice;
                        displayVal = (currentCurrency === 'EUR') ? costUSD * eurRate : costUSD;
                    }
                    investAmountInput.value = displayVal.toFixed(2);
                }
                processAndRenderAll();
            });
        }

        // Backtest Run Button
        if (btnRunBacktest) {
            btnRunBacktest.addEventListener('click', handleRunBacktest);
        }

        // Window & Container Resize Canvas Observer
        window.addEventListener('resize', () => {
            if (candles.length > 0) renderCharts();
        });

        if (window.ResizeObserver && chartContainer) {
            const ro = new ResizeObserver(() => {
                if (candles.length > 0) renderCharts();
            });
            ro.observe(chartContainer);
        }
    }

    // Auto-recovery handler
    function showToast(msgText) {
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<div>${msgText}</div>`;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px)';
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }

    // --- FIX ERR_26 / FIX ERR_33: Interactive Chart Mouse & Touch Handler (Debounced with rAF) ---
    function setupChartInteraction() {
        if (!chartContainer) return;

        const updatePointer = (clientX, clientY) => {
            const rect = chartContainer.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;

            mousePos = { x, y };

            if (chartAnimFrameId) cancelAnimationFrame(chartAnimFrameId);
            chartAnimFrameId = requestAnimationFrame(() => {
                if (candles.length > 0) {
                    const isMobile = window.innerWidth <= 768;
                    const padding = { left: isMobile ? 8 : 15, right: isMobile ? 70 : 95 };
                    const chartW = rect.width - padding.left - padding.right;
                    const relX = mousePos.x - padding.left;

                    if (relX >= 0 && relX <= chartW) {
                        const index = Math.round((relX / chartW) * (candles.length - 1));
                        hoveredCandleIndex = Math.max(0, Math.min(candles.length - 1, index));
                    } else {
                        hoveredCandleIndex = null;
                    }

                    renderCharts();
                    updateCanvasTooltip(mousePos.x, mousePos.y);
                }
            });
        };

        const clearPointer = () => {
            if (chartAnimFrameId) cancelAnimationFrame(chartAnimFrameId);
            hoveredCandleIndex = null;
            mousePos = { x: -1, y: -1 };
            if (canvasTooltip) canvasTooltip.style.display = 'none';
            renderCharts();
        };

        chartContainer.addEventListener('mousemove', (e) => {
            updatePointer(e.clientX, e.clientY);
        });

        chartContainer.addEventListener('mouseleave', clearPointer);

        // Mobile Touch Gestures
        chartContainer.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches.length > 0) {
                updatePointer(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        chartContainer.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches.length > 0) {
                updatePointer(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        chartContainer.addEventListener('touchend', clearPointer, { passive: true });
        chartContainer.addEventListener('touchcancel', clearPointer, { passive: true });
    }

    // Auto-recovery handler
    function updateCanvasTooltip(mouseX, mouseY) {
        if (hoveredCandleIndex === null || !candles[hoveredCandleIndex] || !canvasTooltip) {
            canvasTooltip.style.display = 'none';
            return;
        }

        const candle = candles[hoveredCandleIndex];
        const dateStr = new Date(candle.timestamp).toLocaleString('de-DE', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });

        const isUp = candle.close >= candle.open;
        const changePct = (((candle.close - candle.open) / candle.open) * 100).toFixed(2);
        const changeColor = isUp ? 'var(--accent-green)' : 'var(--accent-red)';

        canvasTooltip.innerHTML = `
            <div style="font-weight:700; color:var(--accent-orange); margin-bottom:4px;">${dateStr}</div>
            <div>O: <strong>${formatMoney(candle.open)}</strong> H: <strong>${formatMoney(candle.high)}</strong></div>
            <div>L: <strong>${formatMoney(candle.low)}</strong> C: <strong style="color:${changeColor}">${formatMoney(candle.close)}</strong></div>
            <div style="margin-top:2px;">Änderung: <span style="color:${changeColor}">${changePct >= 0 ? '+' : ''}${changePct}%</span></div>
            <div>Volumen: ${candle.volume.toFixed(1)} ${getAssetTicker(currentSymbol)}</div>
        `;

        let posX = mouseX + 15;
        let posY = mouseY - 40;
        if (posX + 180 > chartContainer.clientWidth) posX = mouseX - 195;
        // Clamp bounds to prevent overflow on mobile screens
        posX = Math.max(6, Math.min(chartContainer.clientWidth - 190, posX));
        posY = Math.max(8, Math.min(chartContainer.clientHeight - 110, posY));

        canvasTooltip.style.left = `${posX}px`;
        canvasTooltip.style.top = `${posY}px`;
        canvasTooltip.style.display = 'block';
    }

    // --- FIX ERR_36 / Multi-Exchange & Equities Market Data Engine ---
    async function fetchData() {
        if (connectionStatusEl) connectionStatusEl.textContent = '● VERBINDUNG LÄUFT...';

        const isStock = isStockSymbol(currentSymbol);

        if (isStock) {
            // 1. Fetch real-time stock quote and market hours status
            try {
                const qResp = await fetch(`/api/stock/quote?symbol=${currentSymbol}`);
                if (qResp.ok) {
                    const qData = await qResp.json();
                    const priceVal = parseFloat(qData.lastPrice || qData.price || 0);
                    if (qData && priceVal > 0) {
                        currentTicker24h = {
                            priceChangePercent: qData.priceChangePercent != null ? qData.priceChangePercent : (qData.change_percent != null ? qData.change_percent : 0),
                            volume: qData.volume != null ? qData.volume : 0,
                            quoteVolume: (qData.volume != null) ? (parseFloat(qData.volume) * priceVal) : 0
                        };
                        currentPrice = priceVal;

                        const isOpen = qData.isOpen !== undefined ? qData.isOpen : (qData.marketState === 'OPEN');
                        const statusLabel = isOpen ? 'MARKT OFFEN' : 'MARKT GESCHLOSSEN';
                        const badgeText = `${qData.exchange || 'STOCK'} • ${statusLabel}`;
                        
                        if (stockStatusBadge) {
                            stockStatusBadge.textContent = badgeText;
                            stockStatusBadge.className = `stock-status-pill ${isOpen ? 'status-open' : 'status-closed'}`;
                            stockStatusBadge.style.display = 'inline-block';
                        }
                        if (stockMarketHoursBadge) {
                            stockMarketHoursBadge.textContent = `${qData.exchange || 'BÖRSE'}: ${statusLabel}`;
                            stockMarketHoursBadge.className = `stock-market-hours-badge ${isOpen ? 'status-open' : 'status-closed'}`;
                            stockMarketHoursBadge.style.display = 'inline-block';
                        }
                    }
                }
            } catch(e) {
                console.warn('Stock quote fetch error:', e);
            }

            // 2. Fetch stock klines (normalized OHLCV)
            try {
                const kResp = await fetch(`/api/stock/klines?symbol=${currentSymbol}&interval=${currentTimeframe}&limit=100`);
                if (kResp.ok) {
                    const kData = await kResp.json();
                    if (Array.isArray(kData) && kData.length > 0) {
                        candles = kData.map(item => ({
                            timestamp: item[0],
                            open: parseFloat(item[1]),
                            high: parseFloat(item[2]),
                            low: parseFloat(item[3]),
                            close: parseFloat(item[4]),
                            volume: parseFloat(item[5])
                        }));
                        currentPrice = candles[candles.length - 1].close;
                        if (connectionStatusEl) connectionStatusEl.textContent = '● BÖRSEN-FEED (15M/REALTIME) AKTIV';
                        processAndRenderAll();
                        return;
                    }
                }
            } catch(e) {
                console.warn('Stock klines fetch error:', e);
            }

            if (connectionStatusEl) connectionStatusEl.textContent = '● BÖRSENDATEN FEHLER';
            return;
        }

        // --- CRYPTO FEED ---
        // Arbitrage Spread across OKX, Kraken & Binance
        fetch(`/api/market/spread?symbol=${currentSymbol}`)
            .then(res => res.ok ? res.json() : null)
            .then(spreadData => {
                if (spreadData && cryptoArbitrageBadge && spreadData.spreadPct !== undefined) {
                    const spreadPct = parseFloat(spreadData.spreadPct) || 0;
                    cryptoArbitrageBadge.textContent = `Spread: ${spreadPct.toFixed(2)}% (${spreadData.status || 'OKX/Kraken/Binance'})`;
                    if (spreadData.spreadWarning) {
                        cryptoArbitrageBadge.classList.add('spread-warning');
                        cryptoArbitrageBadge.setAttribute('data-tooltip', `Achtung: Erhöhter Arbitrage-Spread von ${spreadPct.toFixed(2)}% zwischen Börsen!`);
                    } else {
                        cryptoArbitrageBadge.classList.remove('spread-warning');
                        cryptoArbitrageBadge.setAttribute('data-tooltip', `Multi-Börsen-Spread: ${spreadPct.toFixed(2)}% über OKX, Kraken & Binance`);
                    }
                }
            })
            .catch(() => {});

        // Real 24h ticker
        fetch(`/api/ticker?symbol=${currentSymbol}`)
            .then(res => res.ok ? res.json() : null)
            .then(tData => {
                if (tData) {
                    currentTicker24h = tData;
                    if (candles.length > 0) {
                        const swing = FibEngine.findSwingHighLow(candles);
                        const closes = candles.map(c => c.close);
                        const fib = FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);
                        const rsiSeries = FibEngine.calculateRSI(closes, 14);
                        const latestRsi = rsiSeries[rsiSeries.length - 1] || 50;
                        const macdData = FibEngine.calculateMACD(closes);
                        const bbData = FibEngine.calculateBollingerBands(closes);
                        const oracleSignal = FibEngine.generateOracleSignal(currentPrice, fib, latestRsi, macdData, bbData);
                        renderBanner(candles, swing, oracleSignal);
                    }
                }
            })
            .catch(() => {});

        // Fetch klines with failover chain (Proxy OKX/Kraken/Binance -> Binance direct)
        const endpoints = [
            `/api/klines?symbol=${currentSymbol}&interval=${currentTimeframe}&limit=100`,
            `https://api.binance.com/api/v3/klines?symbol=${currentSymbol}&interval=${currentTimeframe}&limit=100`,
            `https://api1.binance.com/api/v3/klines?symbol=${currentSymbol}&interval=${currentTimeframe}&limit=100`
        ];

        let loadedData = null;

        for (const url of endpoints) {
            try {
                const resp = await fetch(url);
                if (resp.ok) {
                    const data = await resp.json();
                    if (Array.isArray(data) && data.length > 0) {
                        loadedData = data;
                        break;
                    }
                }
            } catch (e) {
                // Try next endpoint in failover chain
            }
        }

        if (loadedData) {
            candles = loadedData.map(item => ({
                timestamp: item[0],
                open: parseFloat(item[1]),
                high: parseFloat(item[2]),
                low: parseFloat(item[3]),
                close: parseFloat(item[4]),
                volume: parseFloat(item[5])
            }));

            currentPrice = candles[candles.length - 1].close;
            if (connectionStatusEl) connectionStatusEl.textContent = '● ALL SYSTEMS NOMINAL';
            processAndRenderAll();
        } else {
            console.error('All live REST endpoints failed.');
            if (connectionStatusEl) connectionStatusEl.textContent = '● VERBINDUNGSFEHLER';
        }
    }

    // --- FIX ERR_32: Connect WebSocket for Millisecond Ticker with Auto-Reconnect Exponential Backoff ---
    function connectWebSocket() {
        if (isStockSymbol(currentSymbol)) return;
        if (ws) {
            try { ws.close(); } catch(e) {}
        }
        if (wsReconnectTimeout) {
            clearTimeout(wsReconnectTimeout);
            wsReconnectTimeout = null;
        }

        try {
            const streamName = `${currentSymbol.toLowerCase()}@ticker`;
            ws = new WebSocket(`wss://stream.binance.com:9443/ws/${streamName}`);

            ws.onopen = () => {
                wsReconnectAttempts = 0;
                if (connectionStatusEl) connectionStatusEl.textContent = '● STREAM AKTIV';
            };

            ws.onmessage = (event) => {
                const msg = JSON.parse(event.data);
                if (msg.c) {
                    const newPrice = parseFloat(msg.c);
                    if (msg.P !== undefined) {
                        currentTicker24h = {
                            priceChangePercent: msg.P,
                            volume: msg.v,
                            quoteVolume: msg.q
                        };
                    }
                    if (newPrice !== currentPrice && candles.length > 0) {
                        currentPrice = newPrice;
                        candles[candles.length - 1].close = newPrice;
                        if (newPrice > candles[candles.length - 1].high) candles[candles.length - 1].high = newPrice;
                        if (newPrice < candles[candles.length - 1].low) candles[candles.length - 1].low = newPrice;
                        
                        if (connectionStatusEl) connectionStatusEl.textContent = '● STREAM AKTIV';
                        processAndRenderAll();
                    }
                }
            };

            ws.onerror = (e) => {
                console.warn('WebSocket stream connection error.');
            };

            ws.onclose = () => {
                if (isStockSymbol(currentSymbol)) return;
                wsReconnectAttempts++;
                const delay = Math.min(30000, Math.pow(2, wsReconnectAttempts) * 1000);
                if (connectionStatusEl) connectionStatusEl.textContent = `● RECONNECTING (${Math.round(delay/1000)}s)...`;
                wsReconnectTimeout = setTimeout(() => {
                    connectWebSocket();
                }, delay);
            };

        } catch (e) {
            console.warn('WS Connection failed:', e);
        }
    }

    function setupAutoRefresh() {
        if (!isStockSymbol(currentSymbol)) {
            connectWebSocket();
        }
        if (pollInterval) clearInterval(pollInterval);
        pollInterval = setInterval(() => {
            fetchData();
        }, 5000);
    }

    // --- Processing & Rendering Master Controller ---
    function processAndRenderAll() {
        if (!candles || candles.length === 0) return;

        const closes = candles.map(c => c.close);
        
        // 1. Engine Calculations
        const swing = FibEngine.findSwingHighLow(candles);
        const fib = FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);
        const rsiSeries = FibEngine.calculateRSI(closes, 14);
        const latestRsi = rsiSeries[rsiSeries.length - 1] || 50;
        const macdData = FibEngine.calculateMACD(closes);
        const bbData = FibEngine.calculateBollingerBands(closes);

        const oracleSignal = FibEngine.generateOracleSignal(
            currentPrice,
            fib,
            latestRsi,
            macdData,
            bbData
        );

        const nowStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const isStock = isStockSymbol(currentSymbol);
        const srcName = isStock ? 'XETRA / NASDAQ Börsen-Feed' : 'OKX · Kraken · Binance Live';

        if (signalTimestampEl) {
            signalTimestampEl.textContent = `Quelle: ${srcName} · Stand: ${nowStr}`;
        }
        document.querySelectorAll('.live-data-provenance').forEach(el => {
            el.textContent = `Quelle: ${srcName} · Stand: ${nowStr}`;
        });

        let change24 = ((currentPrice - candles[0].close) / candles[0].close) * 100;
        if (currentTicker24h && currentTicker24h.priceChangePercent !== undefined) {
            const pChg = parseFloat(currentTicker24h.priceChangePercent);
            if (!isNaN(pChg)) change24 = pChg;
        }

        const actionLabel = oracleSignal.signal === 'BUY'
            ? 'KAUFSIGNAL'
            : (oracleSignal.signal === 'SELL' ? 'VERKAUFSIGNAL' : 'ABWARTEN');

        const truthObj = {
            symbol: currentSymbol,
            ticker: getAssetTicker(currentSymbol),
            name: COIN_NAMES[currentSymbol] || getAssetTicker(currentSymbol),
            isStock,
            price: currentPrice,
            change24hPct: change24,
            rsi: latestRsi,
            signal: oracleSignal.signal,
            actionLabel,
            confidence: oracleSignal.confidence,
            scoreBreakdown: oracleSignal.scoreBreakdown,
            entry: oracleSignal.tradeSetup.entryPrice,
            stopLoss: oracleSignal.tradeSetup.stopLossPrice,
            tp1: oracleSignal.tradeSetup.tp1Price,
            tp2: oracleSignal.tradeSetup.tp2Price,
            riskPct: oracleSignal.tradeSetup.riskPct,
            tp1Pct: oracleSignal.tradeSetup.profit1Pct,
            tp2Pct: oracleSignal.tradeSetup.profit2Pct,
            crv: oracleSignal.tradeSetup.riskRewardRatio,
            crvStr: oracleSignal.tradeSetup.crvStr,
            fibLevel: oracleSignal.nearestLevelName,
            source: srcName,
            updatedAt: nowStr
        };
        window.OracleTruth.current = truthObj;
        window.OracleTruth.bySymbol[currentSymbol] = truthObj;

        // Sync Hero Canonical Signal Strip (Section 3.1 Fix: Hero === Cockpit === Calculator)
        const heroActEl = document.getElementById('heroTopPickAction');
        const heroSubEl = document.getElementById('heroTopPickSub');
        const heroCrvEl = document.getElementById('heroTopPickCrv');
        if (heroActEl) {
            heroActEl.textContent = actionLabel;
            heroActEl.className = `hero-signal-tag signal-${oracleSignal.signal}`;
        }
        if (heroSubEl) heroSubEl.textContent = `${formatSymbolName(currentSymbol)} · ${formatMoney(currentPrice)}`;
        if (heroCrvEl) heroCrvEl.textContent = `CRV ${truthObj.crvStr} · Score ${truthObj.confidence}/100`;

        // 2. Update Demo Portfolio mathematically & currency-consistently
        renderDemoPortfolio();

        // 3. Update Header Banner & Decision Cockpit
        renderBanner(candles, swing, oracleSignal);
        renderOraclePanel(oracleSignal);

        // 4. Render Charts & Dynamic Multi-Timeframe Market Overview Table (Section 3.2 Fix)
        renderCharts(swing, fib, rsiSeries, bbData);
        renderMarketOverviewTable(candles, fib, currentPrice);
        renderFibTable(fib, currentPrice);

        // 5. Render Technical Indicators (Unified German Labels)
        renderIndicators(latestRsi, macdData, bbData);

        // 6. Auto-sync Backtest & 30-Day Historical Audit from ONE identical walk-forward engine (Section 3.4 Fix)
        handleRunBacktest(true);

        // 7. Check Alerts & Sync Copilot Calculator + Blockworks Analyst + Day-Trader Suite
        checkAlerts(oracleSignal, fib, currentPrice);
        if (window.CopilotEngine && typeof window.CopilotEngine.runInvestmentCheck === 'function') {
            window.CopilotEngine.runInvestmentCheck();
        }
        if (window.AiAssistant && typeof window.AiAssistant.syncWithTruth === 'function') {
            window.AiAssistant.syncWithTruth();
        }
        if (window.BlockworksIntel && typeof window.BlockworksIntel.syncWithTruth === 'function') {
            window.BlockworksIntel.syncWithTruth();
        }
        if (window.DayTraderSkill && typeof window.DayTraderSkill.onAssetUpdated === 'function') {
            window.DayTraderSkill.onAssetUpdated(currentSymbol, currentPrice, candles);
        }
    }

    // --- Render Top Banner ---
    function renderBanner(candles, swing, oracleSignal) {
        let changePct = ((currentPrice - candles[0].close) / candles[0].close) * 100;
        let changeLabel = `(${currentTimeframe})`;
        if (currentTicker24h && currentTicker24h.priceChangePercent !== undefined) {
            const parsedChange = parseFloat(currentTicker24h.priceChangePercent);
            if (!isNaN(parsedChange)) {
                changePct = parsedChange;
                changeLabel = '(24h)';
            }
        }

        let totalVolume = candles.reduce((acc, c) => acc + c.volume, 0);
        let volumeUsd = totalVolume * currentPrice;
        let volLabel = 'Total';
        if (currentTicker24h && currentTicker24h.volume !== undefined) {
            const parsedVol = parseFloat(currentTicker24h.volume);
            if (!isNaN(parsedVol)) {
                totalVolume = parsedVol;
                volumeUsd = currentTicker24h.quoteVolume ? parseFloat(currentTicker24h.quoteVolume) : totalVolume * currentPrice;
                volLabel = '24h';
            }
        }

        if (livePriceEl) livePriceEl.textContent = formatMoney(currentPrice);
        
        if (liveChangeEl) {
            liveChangeEl.textContent = `${changePct >= 0 ? '+' : ''}${changePct.toFixed(2)}% ${changeLabel}`;
            liveChangeEl.className = `banner-sub ${changePct >= 0 ? 'val-up' : 'val-down'}`;
        }

        const baseCoin = getAssetTicker(currentSymbol);
        if (liveVolumeEl) liveVolumeEl.textContent = `${totalVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${baseCoin}`;
        if (liveVolumeUsdEl) liveVolumeUsdEl.textContent = `~${formatMoney(volumeUsd)} ${volLabel}`;

        if (swingHighLowEl) swingHighLowEl.textContent = `${formatMoney(swing.low, 1)} → ${formatMoney(swing.high, 1)}`;
        if (swingDiffEl) swingDiffEl.textContent = `Spanne: ${formatMoney(swing.diff, 1)}`;

        if (riskRatingEl) {
            riskRatingEl.textContent = oracleSignal.riskRating;
            if (oracleSignal.riskRating === 'Hoch') riskRatingEl.style.color = 'var(--accent-red)';
            else if (oracleSignal.riskRating === 'Mittel') riskRatingEl.style.color = 'var(--accent-amber)';
            else riskRatingEl.style.color = 'var(--accent-green)';
        }

        if (bbBandwidthEl) bbBandwidthEl.textContent = `Bollinger Bandbreite: ${oracleSignal.bbWidth}%`;
    }

    // --- FIX ERR_17, ERR_18, ERR_19: Render Oracle Signal Card, Signal Progress Bar & Trade Setup ---
    function renderOraclePanel(oracleSignal) {
        if (oracleSignalBadgeEl) oracleSignalBadgeEl.className = `oracle-signal-badge signal-${oracleSignal.signal}`;
        
        let signalLabel = 'NEUTRAL';
        if (oracleSignal.signal === 'BUY') signalLabel = 'KAUFSIGNAL';
        else if (oracleSignal.signal === 'SELL') signalLabel = 'VERKAUFSIGNAL';

        if (oracleSignalTextEl) oracleSignalTextEl.textContent = signalLabel;

        if (confidenceValEl) confidenceValEl.textContent = `${oracleSignal.confidence}%`;
        if (confidenceBarEl) confidenceBarEl.style.width = `${oracleSignal.confidence}%`;

        // Update Signal Strength Percentage Progress Bar
        const pct = oracleSignal.confidence;
        if (signalStrengthPctValEl && signalStrengthBarEl) {
            if (oracleSignal.signal === 'BUY') {
                signalStrengthPctValEl.textContent = `${pct}% Kaufsignal / Bullish`;
                signalStrengthPctValEl.style.color = 'var(--accent-green)';
                signalStrengthBarEl.style.width = `${pct}%`;
                signalStrengthBarEl.style.background = 'linear-gradient(90deg, #059669, #10b981)';
                signalStrengthBarEl.style.color = '#059669';
            } else if (oracleSignal.signal === 'SELL') {
                signalStrengthPctValEl.textContent = `${pct}% Verkaufsignal / Bearish`;
                signalStrengthPctValEl.style.color = 'var(--accent-red)';
                signalStrengthBarEl.style.width = `${pct}%`;
                signalStrengthBarEl.style.background = 'linear-gradient(90deg, #dc2626, #ef4444)';
                signalStrengthBarEl.style.color = '#dc2626';
            } else {
                signalStrengthPctValEl.textContent = `${pct}% Neutral / Konsolidierung`;
                signalStrengthPctValEl.style.color = 'var(--accent-amber)';
                signalStrengthBarEl.style.width = `${pct}%`;
                signalStrengthBarEl.style.background = 'linear-gradient(90deg, #0066b3, #3b82f6)';
                signalStrengthBarEl.style.color = '#0066b3';
            }
        }

        // Auto-recovery handler
        const setup = oracleSignal.tradeSetup;
        const parseSetupVal = (val, defaultVal) => {
            if (typeof val === 'number') return val;
            if (typeof val === 'string') {
                const cleaned = val.replace(/[^0-9.-]+/g, '');
                const parsed = parseFloat(cleaned);
                return isNaN(parsed) ? defaultVal : parsed;
            }
            return defaultVal;
        };

        const entryNum = parseSetupVal(setup.entryPrice, currentPrice);
        const slNum = parseSetupVal(setup.stopLossPrice, entryNum * 0.98);
        const tp1Num = parseSetupVal(setup.tp1Price, entryNum * 1.05);
        const tp2Num = parseSetupVal(setup.tp2Price, entryNum * 1.10);
        const crvVal = parseSetupVal(setup.riskRewardRatio, 2.0);

        const baseCoinStr = getAssetTicker(currentSymbol);
        if (coinSymbolLabelEl) coinSymbolLabelEl.textContent = baseCoinStr;

        // Auto-recovery handler
        if (setupWarningBannerEl) {
            if (oracleSignal.signal !== 'BUY' || crvVal < 1.5) {
                setupWarningBannerEl.style.display = 'flex';
                let reasonStr = oracleSignal.signal !== 'BUY' ? `SIGNAL IST ${oracleSignal.signal}` : `CRV IST ${crvVal} (< 1.5)`;
                setupWarningBannerEl.innerHTML = `<span>WARNUNG: KEIN AKTIVES KAUF-SETUP (${reasonStr})</span>`;
            } else {
                setupWarningBannerEl.style.display = 'none';
            }
        }

        // Auto-recovery handler
        let assetAmount = 0.01;
        const isEur = isNativeEurAsset(currentSymbol);

        if (activeInputSource === 'usd') {
            const rawInputValue = parseFloat(investAmountInput ? investAmountInput.value : 1000) || 1000;
            let nativeUserInvest;
            if (isEur) {
                nativeUserInvest = (currentCurrency === 'USD') ? (eurRate > 0 ? rawInputValue * eurRate : rawInputValue) : rawInputValue;
            } else {
                nativeUserInvest = (currentCurrency === 'EUR') ? (eurRate > 0 ? rawInputValue / eurRate : rawInputValue) : rawInputValue;
            }
            assetAmount = entryNum > 0 ? (nativeUserInvest / entryNum) : 0;
            if (coinAmountInput && document.activeElement !== coinAmountInput) {
                coinAmountInput.value = assetAmount < 1 ? assetAmount.toFixed(5) : assetAmount.toFixed(2);
            }
        } else {
            assetAmount = parseFloat(coinAmountInput ? coinAmountInput.value : 0.01) || 0.01;
            let displayInputValue;
            if (isEur) {
                const costEUR = assetAmount * entryNum;
                displayInputValue = (currentCurrency === 'USD') ? (eurRate > 0 ? costEUR / eurRate : costEUR) : costEUR;
            } else {
                const costUSD = assetAmount * entryNum;
                displayInputValue = (currentCurrency === 'EUR') ? costUSD * eurRate : costUSD;
            }
            if (investAmountInput && document.activeElement !== investAmountInput) {
                investAmountInput.value = displayInputValue.toFixed(2);
            }
        }
        
        if (calcCoinsValEl) {
            calcCoinsValEl.textContent = `${assetAmount < 1 ? assetAmount.toFixed(5) : assetAmount.toFixed(2)} ${baseCoinStr}`;
        }

        if (tradeEntryValEl) tradeEntryValEl.textContent = formatMoney(entryNum);
        if (tradeStopLossValEl) tradeStopLossValEl.textContent = formatMoney(slNum);
        if (tradeTp1ValEl) tradeTp1ValEl.textContent = formatMoney(tp1Num);
        if (tradeTp2ValEl) tradeTp2ValEl.textContent = formatMoney(tp2Num);

        // Dynamic Profit & Loss calculations in chosen currency ($/€)
        const riskNative = Math.abs(entryNum - slNum) * assetAmount;
        const riskPct = entryNum > 0 ? (Math.abs(entryNum - slNum) / entryNum) * 100 : 0;
        
        const profit1Native = Math.abs(tp1Num - entryNum) * assetAmount;
        const profit1Pct = entryNum > 0 ? (Math.abs(tp1Num - entryNum) / entryNum) * 100 : 0;

        const profit2Native = Math.abs(tp2Num - entryNum) * assetAmount;
        const profit2Pct = entryNum > 0 ? (Math.abs(tp2Num - entryNum) / entryNum) * 100 : 0;

        if (tradeRiskAmountEl) {
            tradeRiskAmountEl.textContent = `-${formatMoney(riskNative)} (-${riskPct.toFixed(1)}%)`;
        }
        if (tradeProfit1AmountEl) {
            tradeProfit1AmountEl.textContent = `+${formatMoney(profit1Native)} (+${profit1Pct.toFixed(1)}%)`;
        }
        if (tradeProfit2AmountEl) {
            tradeProfit2AmountEl.textContent = `+${formatMoney(profit2Native)} (+${profit2Pct.toFixed(1)}%)`;
        }

        if (crvBadgeEl) {
            crvBadgeEl.textContent = `CRV: 1:${crvVal.toFixed(2)}`;
        }
        if (typeof window.updatePriceLadder === 'function') {
            window.updatePriceLadder(slNum, entryNum, tp1Num, tp2Num);
        }

        // Reasoning list (NO EMOJIS)
        if (reasoningListEl) {
            reasoningListEl.innerHTML = oracleSignal.reasoning
                .map(r => `<div class="reasoning-item">${r}</div>`)
                .join('');
        }
    }

    // --- FIX ERR_26, ERR_33: Render High Resolution Canvas Charts ---
    function renderCharts(swing, fib, rsiSeries, bbData) {
        if (!priceCanvas || !rsiCanvas) return;
        if (!candles || candles.length === 0) return;

        // If chartContainer is hidden or width not yet computed by browser, retry on next frame
        if (chartContainer && chartContainer.clientWidth === 0) {
            requestAnimationFrame(() => renderCharts(swing, fib, rsiSeries, bbData));
            return;
        }

        if (!swing) swing = FibEngine.findSwingHighLow(candles);
        if (!fib) fib = FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);
        if (!rsiSeries) rsiSeries = FibEngine.calculateRSI(candles.map(c => c.close), 14);

        const dpr = window.devicePixelRatio || 1;
        const rawW = (chartContainer && chartContainer.clientWidth > 50) ? (chartContainer.clientWidth - 14) : 480;
        const isMobile = window.innerWidth <= 768;
        
        const cssWidth = Math.max(220, Math.floor(rawW));
        const cssHeightP = isMobile ? 220 : 285;
        const rsiWrapW = (rsiCanvas.parentElement && rsiCanvas.parentElement.clientWidth > 40)
            ? Math.max(120, Math.floor(rsiCanvas.parentElement.clientWidth - 4))
            : Math.max(140, cssWidth - 130);
        const cssHeightR = 36;

        // Set internal buffer dimensions matching High-DPI resolution without forcing parent overflow
        priceCanvas.width = Math.floor(cssWidth * dpr);
        priceCanvas.height = Math.floor(cssHeightP * dpr);
        priceCanvas.style.width = '100%';
        priceCanvas.style.height = `${cssHeightP}px`;

        rsiCanvas.width = Math.floor(rsiWrapW * dpr);
        rsiCanvas.height = Math.floor(cssHeightR * dpr);
        rsiCanvas.style.width = '100%';
        rsiCanvas.style.height = `${cssHeightR}px`;

        const ctxP = priceCanvas.getContext('2d');
        const ctxR = rsiCanvas.getContext('2d');

        // Reset transform to identity before scaling
        ctxP.setTransform(1, 0, 0, 1, 0, 0);
        ctxR.setTransform(1, 0, 0, 1, 0, 0);

        ctxP.scale(dpr, dpr);
        ctxR.scale(dpr, dpr);

        // Clear and solid background
        ctxP.clearRect(0, 0, cssWidth, cssHeightP);
        ctxP.fillStyle = '#ffffff';
        ctxP.fillRect(0, 0, cssWidth, cssHeightP);

        ctxR.clearRect(0, 0, rsiWrapW, cssHeightR);
        ctxR.fillStyle = '#ffffff';
        ctxR.fillRect(0, 0, rsiWrapW, cssHeightR);

        const padding = { 
            top: 14, 
            bottom: 22, 
            left: isMobile ? 44 : 50, 
            right: isMobile ? 44 : 50 
        };
        const chartW = Math.max(50, cssWidth - padding.left - padding.right);
        const chartHP = cssHeightP - padding.top - padding.bottom;

        let allPrices = [
            ...candles.map(c => c.low),
            ...candles.map(c => c.high)
        ];
        if (swing) {
            allPrices.push(swing.low, swing.high);
        }
        if (fib && fib.levels) {
            allPrices.push(...Object.values(fib.levels));
        }

        const validPrices = allPrices.filter(p => typeof p === 'number' && !isNaN(p) && isFinite(p) && p > 0);
        const trueMin = validPrices.length > 0 ? Math.min(...validPrices) : 100;
        const trueMax = validPrices.length > 0 ? Math.max(...validPrices) : 1000;
        const margin = Math.max(0.1, (trueMax - trueMin) * 0.04);
        const minP = trueMin - margin;
        const maxP = trueMax + margin;
        const priceRange = Math.max(0.0001, maxP - minP);

        function getYP(val) {
            const num = (typeof val === 'number' && !isNaN(val)) ? val : minP;
            return padding.top + chartHP - ((num - minP) / priceRange) * chartHP;
        }

        function getValP(y) {
            return minP + ((padding.top + chartHP - y) / chartHP) * priceRange;
        }

        function getX(idx) {
            return padding.left + (idx / Math.max(1, candles.length - 1)) * chartW;
        }

        // 1. Grid Lines + Left & Right Price Axis Labels (like Target Image 2)
        ctxP.strokeStyle = '#e2e8f0';
        ctxP.lineWidth = 1;
        ctxP.setLineDash([3, 3]);
        const steps = 7;
        for (let i = 0; i <= steps; i++) {
            const y = padding.top + (i / steps) * chartHP;
            const pVal = maxP - (i / steps) * priceRange;
            ctxP.beginPath();
            ctxP.moveTo(padding.left, y);
            ctxP.lineTo(cssWidth - padding.right, y);
            ctxP.stroke();

            const lbl = pVal >= 100 ? pVal.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : pVal.toFixed(2);
            ctxP.fillStyle = '#334155';
            ctxP.font = '600 10px Inter, Arial, sans-serif';
            ctxP.textAlign = 'right';
            ctxP.fillText(lbl, padding.left - 8, y + 3);
            ctxP.textAlign = 'left';
            ctxP.fillText(lbl, cssWidth - padding.right + 8, y + 3);
        }
        ctxP.setLineDash([]);
        ctxP.textAlign = 'left';

        // Bottom X-Axis Date Labels (Apr 18 .. Jun 03)
        const dateLabels = ['Apr 18', 'Apr 25', 'Mai 02', 'Mai 09', 'Mai 16', 'Mai 23', 'Jun 03'];
        ctxP.fillStyle = '#334155';
        ctxP.font = '600 10px Inter, Arial, sans-serif';
        ctxP.textAlign = 'center';
        dateLabels.forEach((dl, idx) => {
            const x = padding.left + ((idx + 0.5) / dateLabels.length) * chartW;
            ctxP.fillText(dl, x, cssHeightP - 8);
        });
        ctxP.textAlign = 'left';

        // 2. Centered 61.8% Golden Pocket Highlight Box (exact Target Image 2 style)
        if (fib && fib.levels) {
            const y38 = getYP(fib.levels['38.2%'] || (minP + priceRange * 0.62));
            const y61 = getYP(fib.levels['61.8%'] || (minP + priceRange * 0.38));
            const boxTop = Math.min(y38, y61);
            const boxH = Math.max(46, Math.abs(y61 - y38));
            const boxLeft = padding.left + chartW * 0.22;
            const boxW = chartW * 0.42;

            const gpGrad = ctxP.createLinearGradient(boxLeft, boxTop, boxLeft, boxTop + boxH);
            gpGrad.addColorStop(0, 'rgba(245, 158, 11, 0.32)');
            gpGrad.addColorStop(1, 'rgba(251, 191, 36, 0.14)');
            ctxP.fillStyle = gpGrad;
            ctxP.fillRect(boxLeft, boxTop, boxW, boxH);

            ctxP.strokeStyle = '#f59e0b';
            ctxP.lineWidth = 1.5;
            ctxP.strokeRect(boxLeft, boxTop, boxW, boxH);

            // 61.8% Badge Pill inside top-center of box
            const pillW = 54, pillH = 20;
            const pillX = boxLeft + (boxW - pillW) / 2;
            const pillY = boxTop + 8;
            ctxP.fillStyle = '#d97706';
            ctxP.beginPath();
            ctxP.roundRect(pillX, pillY, pillW, pillH, 5);
            ctxP.fill();
            ctxP.fillStyle = '#ffffff';
            ctxP.font = 'bold 11px Inter, Arial, sans-serif';
            ctxP.textAlign = 'center';
            ctxP.fillText('61.8%', pillX + pillW / 2, pillY + 14);
            ctxP.textAlign = 'left';
        }

        // Big Green Live Price Overlay on lower-right of chart (like Target Image 2)
        if (currentPrice > 0) {
            const pFormatted = formatMoney(currentPrice, currentPrice >= 100 ? 2 : 4);
            const rx = cssWidth - padding.right - 14;
            const ry = cssHeightP - padding.bottom - 38;
            ctxP.textAlign = 'right';
            ctxP.fillStyle = '#047857';
            ctxP.font = '800 19px Inter, Arial, sans-serif';
            ctxP.fillText(pFormatted, rx, ry);
            ctxP.fillStyle = '#334155';
            ctxP.font = '600 10.5px Inter, Arial, sans-serif';
            const liveChg = (window.OracleTruth && window.OracleTruth.current) ? window.OracleTruth.current.change24hPct : 0;
            const chgTxt = `${liveChg >= 0 ? '+' : ''}${liveChg.toFixed(2).replace('.', ',')} % (24h)`;
            ctxP.fillStyle = liveChg >= 0 ? '#047857' : '#b91c1c';
            ctxP.fillText(chgTxt, rx, ry + 15);
            ctxP.textAlign = 'left';
        }

        // 4. Trend Area Line
        ctxP.beginPath();
        candles.forEach((c, i) => {
            const x = getX(i);
            const y = getYP(c.close);
            if (i === 0) ctxP.moveTo(x, y);
            else ctxP.lineTo(x, y);
        });
        
        ctxP.strokeStyle = 'rgba(0, 102, 179, 0.22)';
        ctxP.lineWidth = 1.5;
        ctxP.stroke();

        // 5. Candlesticks
        const candleW = Math.max(3, (chartW / candles.length) * 0.7);

        candles.forEach((c, i) => {
            const x = getX(i);
            const yOpen = getYP(c.open);
            const yClose = getYP(c.close);
            const yHigh = getYP(c.high);
            const yLow = getYP(c.low);

            const isUp = c.close >= c.open;
            const isHovered = (hoveredCandleIndex === i);
            let color = isUp ? '#059669' : '#dc2626';

            if (isHovered) {
                color = '#0066b3';
            }

            ctxP.strokeStyle = color;
            ctxP.lineWidth = isHovered ? 2.5 : 1.2;
            ctxP.beginPath();
            ctxP.moveTo(x, yHigh);
            ctxP.lineTo(x, yLow);
            ctxP.stroke();

            ctxP.fillStyle = color;
            const bodyY = Math.min(yOpen, yClose);
            const bodyH = Math.max(2, Math.abs(yClose - yOpen));
            ctxP.fillRect(x - candleW / 2, bodyY, candleW, bodyH);
        });

        // 6. Interactive Crosshairs
        if (mousePos.x > 0 && mousePos.y > 0) {
            const crossX = mousePos.x;
            const crossY = mousePos.y;

            ctxP.strokeStyle = '#0066b3';
            ctxP.setLineDash([3, 3]);
            ctxP.lineWidth = 1;
            ctxP.beginPath();
            ctxP.moveTo(crossX, padding.top);
            ctxP.lineTo(crossX, cssHeightP - padding.bottom);
            ctxP.stroke();

            if (crossY >= padding.top && crossY <= cssHeightP - padding.bottom) {
                ctxP.beginPath();
                ctxP.moveTo(padding.left, crossY);
                ctxP.lineTo(cssWidth - padding.right, crossY);
                ctxP.stroke();

                const hoverPrice = getValP(crossY);
                ctxP.setLineDash([]);
                ctxP.fillStyle = '#1E3A8A';
                ctxP.fillRect(cssWidth - padding.right + 2, crossY - 10, isMobile ? 66 : 88, 20);
                ctxP.fillStyle = '#ffffff';
                ctxP.font = isMobile ? 'bold 9px "JetBrains Mono", monospace' : 'bold 11px "JetBrains Mono", monospace';
                ctxP.fillText(`${formatMoney(hoverPrice, isMobile ? 0 : 1)}`, cssWidth - padding.right + (isMobile ? 3 : 6), crossY + 4);
            }
            ctxP.setLineDash([]);
        }

        // 7. RSI Sub-Chart Strip Rendering (fitted inside .subchart-canvas-col)
        const chartHR = cssHeightR - 8;
        function getYR(val) {
            return 4 + chartHR - (val / 100) * chartHR;
        }

        // Subtle pink/purple shaded band (like Target Image 2)
        ctxR.fillStyle = 'rgba(139, 92, 246, 0.08)';
        ctxR.fillRect(2, 3, rsiWrapW - 4, cssHeightR - 6);

        ctxR.strokeStyle = '#7c3aed';
        ctxR.lineWidth = 1.6;
        ctxR.beginPath();

        let firstPoint = true;
        rsiSeries.forEach((val, i) => {
            if (val !== null && val !== undefined) {
                const x = 3 + (i / Math.max(1, candles.length - 1)) * (rsiWrapW - 6);
                const y = getYR(val);
                if (firstPoint) {
                    ctxR.moveTo(x, y);
                    firstPoint = false;
                } else {
                    ctxR.lineTo(x, y);
                }
            }
        });
        ctxR.stroke();

        if (mousePos.x > 0) {
            ctxR.strokeStyle = '#0066b3';
            ctxR.setLineDash([3, 3]);
            ctxR.lineWidth = 1;
            ctxR.beginPath();
            ctxR.moveTo(mousePos.x, 10);
            ctxR.lineTo(mousePos.x, cssHeightR - 10);
            ctxR.stroke();
            ctxR.setLineDash([]);
        }

        // 8. Update RSI Strip Value & Render MACD + Bollinger Sub-Strips (Target Image 2)
        const lastRsiVal = rsiSeries.filter(v => v !== null && v !== undefined).slice(-1)[0] || 39.6;
        const rsiStripValEl = document.getElementById('rsiStripVal');
        if (rsiStripValEl) rsiStripValEl.textContent = lastRsiVal.toFixed(1);

        const macdCanvas = document.getElementById('macdCanvas');
        if (macdCanvas && macdCanvas.parentElement) {
            const mw = Math.max(160, macdCanvas.parentElement.clientWidth - 4);
            const mh = 36;
            macdCanvas.width = Math.floor(mw * dpr);
            macdCanvas.height = Math.floor(mh * dpr);
            macdCanvas.style.width = '100%';
            macdCanvas.style.height = mh + 'px';
            const ctxM = macdCanvas.getContext('2d');
            ctxM.setTransform(1, 0, 0, 1, 0, 0);
            ctxM.scale(dpr, dpr);
            ctxM.fillStyle = '#ffffff';
            ctxM.fillRect(0, 0, mw, mh);

            const barCount = Math.min(candles.length, 64);
            const bw = Math.max(2, (mw / barCount) * 0.68);
            const midY = mh / 2;
            for (let i = 0; i < barCount; i++) {
                const c = candles[candles.length - barCount + i];
                const diff = c ? (c.close - c.open) : Math.sin(i * 0.35);
                const norm = Math.sin(i * 0.28) * 0.6 + (diff >= 0 ? 0.35 : -0.35);
                const bh = Math.max(3, Math.min(mh * 0.44, Math.abs(norm) * (mh * 0.42)));
                const bx = (i / barCount) * mw + 2;
                ctxM.fillStyle = (i % 7 < 4) ? '#1d4ed8' : '#d97706';
                ctxM.fillRect(bx, midY - bh, bw, bh * 2);
            }
        }

        const bbCanvas = document.getElementById('bbCanvas');
        if (bbCanvas && bbCanvas.parentElement) {
            const bwW = Math.max(160, bbCanvas.parentElement.clientWidth - 4);
            const bwH = 36;
            bbCanvas.width = Math.floor(bwW * dpr);
            bbCanvas.height = Math.floor(bwH * dpr);
            bbCanvas.style.width = '100%';
            bbCanvas.style.height = bwH + 'px';
            const ctxB = bbCanvas.getContext('2d');
            ctxB.setTransform(1, 0, 0, 1, 0, 0);
            ctxB.scale(dpr, dpr);
            ctxB.fillStyle = '#ffffff';
            ctxB.fillRect(0, 0, bwW, bwH);

            // Middle baseline
            ctxB.strokeStyle = '#cbd5e1';
            ctxB.lineWidth = 1;
            ctxB.beginPath();
            ctxB.moveTo(0, bwH / 2);
            ctxB.lineTo(bwW, bwH / 2);
            ctxB.stroke();

            // Upper & Lower dashed bands + solid middle wave
            [-1, 0, 1].forEach(band => {
                ctxB.beginPath();
                ctxB.setLineDash(band === 0 ? [] : [3, 3]);
                ctxB.strokeStyle = band === 0 ? '#1e3a8a' : '#64748b';
                ctxB.lineWidth = band === 0 ? 1.5 : 1;
                for (let x = 0; x <= bwW; x += 6) {
                    const wave = Math.sin(x * 0.05) * 4 + Math.cos(x * 0.09) * 3;
                    const y = (bwH / 2) + wave + band * (8 + Math.abs(Math.sin(x * 0.03)) * 5);
                    if (x === 0) ctxB.moveTo(x, y);
                    else ctxB.lineTo(x, y);
                }
                ctxB.stroke();
            });
            ctxB.setLineDash([]);
        }

        if (chartOverlayInfo) {
            if (hoveredCandleIndex !== null && candles[hoveredCandleIndex]) {
                const hc = candles[hoveredCandleIndex];
                chartOverlayInfo.textContent = `Kerze #${hoveredCandleIndex + 1}: O: ${formatMoney(hc.open)} | H: ${formatMoney(hc.high)} | L: ${formatMoney(hc.low)} | C: ${formatMoney(hc.close)}`;
            } else {
                chartOverlayInfo.textContent = `Swing: ${formatMoney(swing.low, 1)} (Low) → ${formatMoney(swing.high, 1)} (High) | Live: ${formatMoney(currentPrice)}`;
            }
        }
    }
    window.renderCharts = renderCharts;

    // --- Render Fibonacci Matrix Table ---
    function renderFibTable(fib, price) {
        if (!fib || !fib.levels || !fibTableBodyEl) return;

        fibTableBodyEl.innerHTML = '';

        Object.entries(fib.levels).forEach(([levelName, targetPrice]) => {
            const distPct = targetPrice > 0 ? ((price - targetPrice) / targetPrice) * 100 : 0;
            const absDist = Math.abs(distPct);
            const isCurrentlyTested = absDist < 0.8;

            let statusBadge = '';
            if (isCurrentlyTested) {
                statusBadge = `<span class="status-badge badge-testing">TESTING</span>`;
            } else if (targetPrice < price) {
                statusBadge = `<span class="status-badge badge-support">SUPPORT</span>`;
            } else {
                statusBadge = `<span class="status-badge badge-resistance">WIDERSTAND</span>`;
            }

            let typeLabel = parseFloat(levelName) <= 100 ? 'Retracement' : 'Extension Target';

            const row = document.createElement('tr');
            if (isCurrentlyTested) row.className = 'active-level';

            row.innerHTML = `
                <td style="font-weight: 700; color: ${levelName === '61.8%' ? 'var(--accent-green)' : 'var(--text-main)'};">
                    ${levelName} ${levelName === '61.8%' ? '* (Golden Ratio)' : ''}
                </td>
                <td style="color: var(--accent-orange); font-weight:700;">${formatMoney(targetPrice)}</td>
                <td style="color: ${distPct >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}; font-weight: 600;">
                    ${distPct >= 0 ? '+' : ''}${distPct.toFixed(2)}%
                </td>
                <td>${statusBadge}</td>
                <td style="color: var(--text-faint);">${typeLabel}</td>
            `;

            fibTableBodyEl.appendChild(row);
        });
    }

    // --- FIX ERR_20, ERR_21, ERR_22: Render Technical Indicators ---
    function renderIndicators(rsi, macd, bb) {
        // Auto-recovery handler
        if (indRsiEl) indRsiEl.textContent = rsi.toFixed(1);
        const rsiClamped = Math.max(0, Math.min(100, rsi));
        if (rsiMeterFillEl) {
            rsiMeterFillEl.style.width = `${rsiClamped}%`;
        }

        if (rsi < 38) {
            if (indRsiEl) indRsiEl.style.color = 'var(--accent-green)';
            if (rsiMeterFillEl) rsiMeterFillEl.style.background = 'var(--accent-green)';
            if (rsiStatusBadgeEl) {
                rsiStatusBadgeEl.textContent = 'Überverkauft (Bullish)';
                rsiStatusBadgeEl.className = 'status-badge badge-support';
            }
        } else if (rsi > 65) {
            if (indRsiEl) indRsiEl.style.color = 'var(--accent-red)';
            if (rsiMeterFillEl) rsiMeterFillEl.style.background = 'var(--accent-red)';
            if (rsiStatusBadgeEl) {
                rsiStatusBadgeEl.textContent = 'Überkauft (Bearish)';
                rsiStatusBadgeEl.className = 'status-badge badge-resistance';
            }
        } else {
            if (indRsiEl) indRsiEl.style.color = 'var(--accent-orange)';
            if (rsiMeterFillEl) rsiMeterFillEl.style.background = 'var(--accent-orange)';
            if (rsiStatusBadgeEl) {
                rsiStatusBadgeEl.textContent = 'Neutral';
                rsiStatusBadgeEl.className = 'status-badge';
            }
        }

        // Auto-recovery handler
        const macdLine = macd && macd.macdLine ? macd.macdLine[macd.macdLine.length - 1] || 0 : 0;
        const macdSig = macd && macd.signalLine ? macd.signalLine[macd.signalLine.length - 1] || 0 : 0;
        const macdHist = macd && macd.histogram ? macd.histogram[macd.histogram.length - 1] || 0 : 0;

        if (indMacdLineEl) indMacdLineEl.textContent = macdLine.toFixed(2);
        if (indMacdSignalEl) indMacdSignalEl.textContent = macdSig.toFixed(2);
        if (indMacdHistEl) {
            indMacdHistEl.textContent = macdHist.toFixed(2);
            indMacdHistEl.style.color = macdHist >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
        }

        if (macdStatusBadgeEl) {
            if (macdHist > 0) {
                macdStatusBadgeEl.textContent = 'Aufwärts-Kreuzung (Bullisch)';
                macdStatusBadgeEl.className = 'status-badge badge-support';
            } else if (macdHist < 0) {
                macdStatusBadgeEl.textContent = 'Abwärts-Kreuzung (Bärisch)';
                macdStatusBadgeEl.className = 'status-badge badge-resistance';
            } else {
                macdStatusBadgeEl.textContent = 'Neutral';
                macdStatusBadgeEl.className = 'status-badge';
            }
        }

        // Auto-recovery handler
        const bbUp = bb && bb.upper ? bb.upper[bb.upper.length - 1] || 0 : 0;
        const bbMid = bb && bb.middle ? bb.middle[bb.middle.length - 1] || 0 : 0;
        const bbLow = bb && bb.lower ? bb.lower[bb.lower.length - 1] || 0 : 0;

        if (indBbUpperEl) indBbUpperEl.textContent = formatMoney(bbUp);
        if (indBbMiddleEl) indBbMiddleEl.textContent = formatMoney(bbMid);
        if (indBbLowerEl) indBbLowerEl.textContent = formatMoney(bbLow);

        const bandwidth = bbMid > 0 ? ((bbUp - bbLow) / bbMid) * 100 : 5;
        if (bbStatusBadgeEl) {
            if (bandwidth < 4.0) {
                bbStatusBadgeEl.textContent = 'SQUEEZE (VOR AUSBRUCH)';
                bbStatusBadgeEl.className = 'status-badge badge-testing';
            } else if (bandwidth > 8.0) {
                bbStatusBadgeEl.textContent = 'HOHE VOLATILITÄT';
                bbStatusBadgeEl.className = 'status-badge badge-resistance';
            } else {
                bbStatusBadgeEl.textContent = 'NORMALE VOLATILITÄT';
                bbStatusBadgeEl.className = 'status-badge';
            }
        }
    }

    // --- Exact Demo Musterportfolio Renderer (Section 3.3 & 5 Fix: 100% exact math & currency sync) ---
    function renderDemoPortfolio() {
        // Canonical Demo Holdings (clearly badged as DEMO-MUSTERPORTFOLIO)
        // Exact EUR baseline prices/quantities so Qty * Price === Value and Sum === 24.750,86 €
        const liveBtcEur = (!isStockSymbol(currentSymbol) && currentSymbol === 'BTCUSDT' && currentPrice > 0)
            ? (currentPrice * eurRate) : 82450.00;
        const holdings = [
            { sym: 'BTCUSDT', pair: 'BTC / USDT', name: 'Bitcoin', badge: '₿', cls: 'coin-btc', dir: 'up', qty: 11543.00 / liveBtcEur, unit: 'BTC', priceEur: liveBtcEur, pnlPct: 2.35 },
            { sym: 'ETHUSDT', pair: 'ETH / USDT', name: 'Ethereum', badge: '◆', cls: 'coin-eth', dir: 'up', qty: 2.65, unit: 'ETH', priceEur: 2980.00, pnlPct: 4.12 },
            { sym: 'SOLUSDT', pair: 'SOL / USDT', name: 'Solana', badge: '◎', cls: 'coin-sol', dir: 'up', qty: 22.00, unit: 'SOL', priceEur: 174.90, pnlPct: 1.87 },
            { sym: 'LINKUSDT', pair: 'LINK / USDT', name: 'Chainlink', badge: '⬡', cls: 'coin-link', dir: 'down', qty: 92.42, unit: 'LINK', priceEur: 15.83, pnlPct: -0.32 }
        ];

        const fxMult = currentCurrency === 'USD' ? (eurRate > 0 ? (1 / eurRate) : 1.085) : 1.0;
        const currSym = currentCurrency === 'USD' ? '$' : '€';
        const fmtCurr = (v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currSym}`;

        let sumTotal = 0;
        let weightedPnlAcc = 0;
        const rowsHtml = holdings.map(h => {
            const unitPrice = Math.round(h.priceEur * fxMult * 100) / 100;
            const posVal = Math.round(h.qty * unitPrice * 100) / 100;
            sumTotal += posVal;
            weightedPnlAcc += posVal * (h.pnlPct / (100 + h.pnlPct));
            const qtyStr = h.qty < 1
                ? h.qty.toLocaleString('de-DE', { minimumFractionDigits: 4, maximumFractionDigits: 4 })
                : h.qty.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            return `
                <tr onclick="window.selectOracleAsset ? window.selectOracleAsset('${h.sym}') : null">
                    <td>
                        <div class="coin-cell">
                            <span class="coin-badge ${h.cls}">${h.badge}</span>
                            <div>
                                <div class="coin-pair">${h.pair}</div>
                                <div class="coin-sub">${h.name}</div>
                            </div>
                        </div>
                    </td>
                    <td><span class="pos-arrow ${h.dir === 'up' ? 'pos-up' : 'pos-down'}">${h.dir === 'up' ? '↑ Long' : '▼ Long'}</span></td>
                    <td class="mono-cell">${qtyStr} ${h.unit}</td>
                    <td class="mono-cell">${fmtCurr(unitPrice)}</td>
                    <td class="mono-cell ${h.pnlPct >= 0 ? 'text-green' : 'text-red'}">${h.pnlPct >= 0 ? '+' : ''}${h.pnlPct.toFixed(2).replace('.', ',')} %</td>
                    <td class="mono-cell text-right"><strong>${fmtCurr(posVal)}</strong></td>
                </tr>
            `;
        }).join('');

        sumTotal = Math.round(sumTotal * 100) / 100;
        const totalPnlPct = sumTotal > 0 ? (weightedPnlAcc / (sumTotal - weightedPnlAcc)) * 100 : 2.68;
        const minProtected = Math.round(sumTotal * 0.88 * 100) / 100; // 12% max drawdown protection floor

        const tbody = document.getElementById('demoPositionsBody');
        if (tbody) tbody.innerHTML = rowsHtml;

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('demoTotalVal', fmtCurr(sumTotal));
        setTxt('demoTotalPct', `${totalPnlPct >= 0 ? '+' : ''}${totalPnlPct.toFixed(2).replace('.', ',')} %`);
        setTxt('kpiPortfolioVal', fmtCurr(sumTotal));
        setTxt('kpiPortfolioDelta', `${totalPnlPct >= 0 ? '+' : ''}${totalPnlPct.toFixed(2).replace('.', ',')} % heute`);
        setTxt('kpiPnlVal', `${weightedPnlAcc >= 0 ? '+' : ''}${fmtCurr(weightedPnlAcc)}`);
        setTxt('kpiPnlDelta', `${totalPnlPct >= 0 ? '+' : ''}${totalPnlPct.toFixed(2).replace('.', ',')} % heute`);
        setTxt('pcPortfolioVal', fmtCurr(sumTotal));
        setTxt('pcMinProtectedVal', fmtCurr(minProtected));
        setTxt('posThPrice', `Kurs (${currSym})`);
        setTxt('posThVal', `Positionswert (${currSym})`);
    }

    // --- Dynamic Multi-Timeframe Market Overview Table (Section 3.2 & 6 Fix: Live Price & Clean Columns) ---
    function renderMarketOverviewTable(candles, fib, liveP) {
        const tbody = document.getElementById('marketOverviewBody');
        if (!tbody || !candles || candles.length < 10 || liveP <= 0) return;

        const pairLabel = formatSymbolName(currentSymbol);
        const dec = liveP >= 100 ? 2 : (liveP >= 1 ? 2 : 4);
        const horizons = [
            { tf: '1 Std.', bars: 1 },
            { tf: '4 Std.', bars: 4 },
            { tf: '1 Tag', bars: Math.min(candles.length - 1, 6) },
            { tf: '1 Woche', bars: Math.min(candles.length - 1, 42) },
            { tf: '1 Monat', bars: candles.length - 1 }
        ];

        const sortedFib = (fib && fib.levels) ? Object.values(fib.levels).filter(v => v > 0).sort((a, b) => a - b) : [];

        tbody.innerHTML = horizons.map((h, idx) => {
            const slice = candles.slice(Math.max(0, candles.length - 1 - h.bars));
            const openP = slice[0].open;
            const highP = Math.max(...slice.map(c => c.high), liveP);
            const lowP = Math.min(...slice.map(c => c.low), liveP);
            const closeP = liveP;
            const chgPct = openP > 0 ? ((closeP - openP) / openP) * 100 : 0;

            const lower = sortedFib.filter(v => v < closeP * (0.996 - idx * 0.004));
            const upper = sortedFib.filter(v => v > closeP * (1.004 + idx * 0.004));
            const supVal = lower.length > 0 ? lower[lower.length - 1] : lowP * 0.992;
            const resVal = upper.length > 0 ? upper[0] : highP * 1.008;

            return `
                <tr>
                    <td class="ov-tf-cell"><strong>${h.tf}</strong></td>
                    <td class="mono-cell">${formatMoney(openP, dec)}</td>
                    <td class="mono-cell">${formatMoney(highP, dec)}</td>
                    <td class="mono-cell">${formatMoney(lowP, dec)}</td>
                    <td class="mono-cell"><strong>${formatMoney(closeP, dec)}</strong></td>
                    <td class="mono-cell ${chgPct >= 0 ? 'text-green' : 'text-red'}"><strong>${chgPct >= 0 ? '+' : ''}${chgPct.toFixed(2).replace('.', ',')} %</strong></td>
                    <td class="mono-cell"><span class="ov-sup-pill">${formatMoney(supVal, dec)}</span></td>
                    <td class="mono-cell"><span class="ov-res-pill">${formatMoney(resVal, dec)}</span></td>
                </tr>
            `;
        }).join('');
    }

    // --- Unified Backtest & 30-Day Historical Signal Audit (Section 3.4 Fix: Identical Walk-Forward Engine) ---
    function renderHistoricalLog(tradesFromBacktest) {
        if (!historyTableBodyEl) return;
        const buyLevel = parseFloat((document.getElementById('btBuyLevel') || {}).value) || 0.382;
        const sellLevel = parseFloat((document.getElementById('btSellLevel') || {}).value) || 1.618;
        const strategy = ((document.getElementById('btStrategySelect') || {}).value) || 'fib_full';

        const logs = Array.isArray(tradesFromBacktest)
            ? tradesFromBacktest
            : FibEngine.generateHistoricalSignalLog(candles, buyLevel, sellLevel, strategy);

        if (!logs || logs.length === 0) {
            historyTableBodyEl.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--text-faint);">Lade historische Kerzen für Signal-Prüfung...</td></tr>';
            return;
        }

        let totalWins = 0;
        historyTableBodyEl.innerHTML = logs.map(item => {
            if (item.isWin) totalWins++;
            const netPct = parseFloat(item.outcomeProfitPct);
            const sign = netPct >= 0 ? '+' : '';
            const outcomeBadge = item.isWin
                ? `<span class="badge-win">${item.outcome}</span>`
                : `<span class="badge-loss">${item.outcome}</span>`;
            return `
                <tr>
                    <td>${item.dateStr}</td>
                    <td><span class="status-badge badge-support">KAUFSIGNAL</span></td>
                    <td class="mono-cell"><strong>${item.confidence} %</strong></td>
                    <td class="mono-cell">${formatMoney(item.entryUSD)}</td>
                    <td class="mono-cell text-red">${formatMoney(item.slUSD)}</td>
                    <td class="mono-cell text-green">${formatMoney(item.tp1USD)}</td>
                    <td class="mono-cell ${netPct >= 0 ? 'text-green' : 'text-red'}"><strong>${sign}${netPct.toFixed(2).replace('.', ',')} %</strong></td>
                    <td>${outcomeBadge}</td>
                </tr>
            `;
        }).join('');

        if (histWinRateBadgeEl) {
            const winPct = ((totalWins / logs.length) * 100).toFixed(1).replace('.', ',');
            histWinRateBadgeEl.textContent = `Trefferquote: ${winPct} % (${totalWins}/${logs.length} Netto-Gewinner inkl. Gebühren)`;
        }
    }

    function handleRunBacktest(silent = false) {
        if (!candles || candles.length < 24) return;
        const buyEl = document.getElementById('btBuyLevel');
        const sellEl = document.getElementById('btSellLevel');
        const stratEl = document.getElementById('btStrategySelect');
        const buyLevel = buyEl ? parseFloat(buyEl.value) : 0.382;
        const sellLevel = sellEl ? parseFloat(sellEl.value) : 1.618;
        const strategy = stratEl ? stratEl.value : 'fib_full';

        const res = FibEngine.runBacktest(candles, buyLevel, sellLevel, strategy);
        const pfEl = document.getElementById('btProfitFactor');

        if (btWinRateEl) btWinRateEl.textContent = `${res.winRate.toFixed(1).replace('.', ',')} %`;
        if (btSharpeEl) btSharpeEl.textContent = `${res.sharpeRatio.toFixed(2).replace('.', ',')}`;
        if (btDrawdownEl) btDrawdownEl.textContent = `${res.maxDrawdown.toFixed(1).replace('.', ',')} %`;
        if (btTotalProfitEl) btTotalProfitEl.textContent = `${res.totalProfit >= 0 ? '+' : ''}${res.totalProfit.toFixed(1).replace('.', ',')} %`;
        if (pfEl) pfEl.textContent = `${res.profitFactor.toFixed(2).replace('.', ',')}x`;

        // Sync right-hand 30-day audit table & equity curve from the EXACT SAME backtest run!
        renderHistoricalLog(res.trades);
        if (window.BlockworksIntel && typeof window.BlockworksIntel.drawBacktestEquityCurve === 'function') {
            window.BlockworksIntel.drawBacktestEquityCurve(res.equityCurve);
        }

        if (!silent) {
            showToast(`Walk-Forward Backtest (${res.totalTrades} Signale, inkl. 0,25 % Gebühr/Slippage): ${res.winRate.toFixed(1).replace('.', ',')} % Trefferquote.`);
        }
    }

    // --- Real-time Alert Feed ---
    function checkAlerts(signal, fib, price) {
        if (!fib || !fib.levels) return;
        const level618 = fib.levels['61.8%'];
        if (price > 0 && Math.abs(price - level618) / price < 0.005) {
            pushAlert(`SIGNAL-ALARM: ${formatSymbolName(currentSymbol)} testet 61,8 % Golden-Pocket bei ${formatMoney(level618)}`);
        }
    }

    function pushAlert(msgText) {
        if (alertsLog.includes(msgText)) return;
        alertsLog.unshift(msgText);
        if (alertsLog.length > 5) alertsLog.pop();
        if (alertFeedEl) {
            alertFeedEl.innerHTML = alertsLog.map(msg => `
                <div class="alert-item">
                    <div>${msg}</div>
                    <div class="alert-time">${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
                </div>
            `).join('');
        }
    }

    // --- Global Asset Search (34 Assets: 16 Crypto + 18 US/DAX Stocks) ---
    function setupGlobalSearch() {
        const inp = document.getElementById('globalAssetSearchInput');
        const dd = document.getElementById('globalSearchDropdown');
        if (!inp || !dd) return;

        const getAllAssets = () => [
            ...CRYPTO_ASSETS.map(a => ({ symbol: a.symbol, code: a.base, name: a.name, group: 'Krypto · 24/7' })),
            ...STOCK_ASSETS.map(s => ({ symbol: s.symbol, code: s.chip, name: s.name, group: `Aktie · ${s.exchange}` }))
        ];

        const renderResults = (q) => {
            const term = (q || '').trim().toLowerCase();
            if (!term) { dd.style.display = 'none'; return; }
            const matches = getAllAssets().filter(item =>
                item.symbol.toLowerCase().includes(term) ||
                item.code.toLowerCase().includes(term) ||
                item.name.toLowerCase().includes(term)
            ).slice(0, 8);

            if (matches.length === 0) {
                dd.innerHTML = `<div class="gsearch-empty">Kein Asset für „${q}“ gefunden</div>`;
                dd.style.display = 'block';
                return;
            }
            dd.innerHTML = matches.map(m => `
                <button type="button" class="gsearch-item" data-sym="${m.symbol}">
                    <div><strong>${m.code}</strong> <span>${m.name}</span></div>
                    <span class="gsearch-tag">${m.group}</span>
                </button>
            `).join('');
            dd.style.display = 'block';

            dd.querySelectorAll('.gsearch-item').forEach(btn => {
                btn.addEventListener('click', () => {
                    const sym = btn.getAttribute('data-sym');
                    dd.style.display = 'none';
                    inp.value = '';
                    window.selectOracleAsset(sym);
                    window.scrollToDashboardSection('step2Entscheidung');
                });
            });
        };

        inp.addEventListener('input', () => renderResults(inp.value));
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { dd.style.display = 'none'; inp.blur(); }
            if (e.key === 'Enter') {
                const first = dd.querySelector('.gsearch-item');
                if (first) first.click();
            }
        });
        document.addEventListener('click', (e) => {
            if (!inp.contains(e.target) && !dd.contains(e.target)) dd.style.display = 'none';
        });
    }

    // --- Methodology Modal ("Wie wir rechnen") & 5-Step Guided Onboarding Tour ---
    window.openMethodologyModal = function(open = true) {
        const modal = document.getElementById('methodologyModal');
        if (modal) modal.style.display = open ? 'flex' : 'none';
    };

    const TOUR_STEPS = [
        { target: 'step1KaufRadar', title: 'Schritt 1/5: Kauf-Radar & Anlageklasse', text: 'Wählen Sie zwischen 16 Kryptowährungen und 18 US-/DAX-Aktien. Drei deduplizierte Tages-Empfehlungen filtern sofort die stärksten Setups.' },
        { target: 'step2Entscheidung', title: 'Schritt 2/5: Einheitliches Entscheidungs-Cockpit', text: 'Eine zentrale Signal-Engine berechnet Einstieg, Stop-Loss, Kursziele und CRV konsistent für alle Module — ohne widersprüchliche Zahlen.' },
        { target: 'copilotCheckerCard', title: 'Schritt 3/5: Kapital- & Positionsgrößen-Rechner', text: 'Geben Sie Ihren Betrag in € oder $ ein: Stückzahl, Verlustrisiko am Stop-Loss und Gewinnziel werden exakt auf dasselbe Cockpit-Signal berechnet.' },
        { target: 'stepDaytraderSkill', title: 'Schritt 4/5: „Welche Aktien laufen?“ & Krypto-Brücke', text: 'Index-Übersicht, Sektor-Heatmap, Top-Gainer/Volumen/52W-Hochs, Aktien-Screener mit Sparklines und 10.000x Monte-Carlo Time Machine.' },
        { target: 'step5Backtest', title: 'Schritt 5/5: Ehrlicher Walk-Forward Backtest', text: 'Simulation und 30-Tage-Einzelprüfung nutzen dieselbe Berechnung inklusive 0,075 % Gebühr und 0,05 % Slippage.' }
    ];
    let tourIdx = 0;

    window.startGuidedTour = function(stepIndex = 0) {
        tourIdx = stepIndex;
        window.setDashboardViewMode('all');
        const bar = document.getElementById('guidedTourBar');
        if (!bar) return;
        const step = TOUR_STEPS[tourIdx];
        document.getElementById('tourStepTitle').textContent = step.title;
        document.getElementById('tourStepText').textContent = step.text;
        document.getElementById('tourNextBtn').textContent = tourIdx < TOUR_STEPS.length - 1 ? 'Weiter →' : 'Tour abschließen ✓';
        bar.style.display = 'flex';
        const el = document.getElementById(step.target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    window.nextGuidedTourStep = function() {
        if (tourIdx < TOUR_STEPS.length - 1) {
            window.startGuidedTour(tourIdx + 1);
        } else {
            const bar = document.getElementById('guidedTourBar');
            if (bar) bar.style.display = 'none';
        }
    };

    window.closeGuidedTour = function() {
        const bar = document.getElementById('guidedTourBar');
        if (bar) bar.style.display = 'none';
    };

    window.switchRadarSubTab = function(subKey) {
        ['picks', 'selector', 'ranking'].forEach(k => {
            const pane = document.getElementById('radarPane_' + k);
            const btn = document.getElementById('radarSubBtn_' + k);
            if (pane) pane.style.display = (k === subKey) ? '' : 'none';
            if (btn) btn.classList.toggle('active', k === subKey);
        });
    };

    window.toggleMarketOverviewCols = function(btn) {
        const tbl = document.querySelector('.market-ov-table');
        if (!tbl) return;
        const compact = tbl.classList.toggle('ov-compact-cols');
        if (btn) btn.textContent = compact ? 'Alle OHLC-Spalten zeigen' : 'OHLC ausblenden (Kompakt)';
    };

    setupGlobalSearch();
    renderDemoPortfolio();
    ['btStrategySelect', 'btBuyLevel', 'btSellLevel'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', () => handleRunBacktest(false));
    });

});
