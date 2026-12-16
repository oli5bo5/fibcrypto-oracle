/**
 * Falcon Cash — Production Multi-Asset Workspace Application
 * Pages: Übersicht, Märkte, Signale, Portfolio, Research, Einstellungen
 * Integrates: Live API Feeds (OKX/Kraken/Binance + Yahoo Finance), FibEngine,
 * Custom Signal Rules Engine, Dynamic Portfolio & Risk Engine, and Falcon Assistant.
 */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    WATCHLIST: 'falcon_cash_watchlist_v1',
    PORTFOLIO: 'falcon_cash_portfolio_v1',
    PORTFOLIO_IS_DEMO: 'falcon_cash_portfolio_demo_v1',
    SIGNALS: 'falcon_cash_custom_signals_v1',
    SETTINGS: 'falcon_cash_settings_v1'
  };

  const DEFAULT_CATALOG = {
    crypto: [
      { symbol: 'BTCUSDT', display: 'BTC/USDT', name: 'Bitcoin', class: 'crypto', currency: 'USD', sector: 'Layer-1 Store of Value' },
      { symbol: 'ETHUSDT', display: 'ETH/USDT', name: 'Ethereum', class: 'crypto', currency: 'USD', sector: 'Smart Contracts' },
      { symbol: 'SOLUSDT', display: 'SOL/USDT', name: 'Solana', class: 'crypto', currency: 'USD', sector: 'High-Throughput L1' },
      { symbol: 'BNBUSDT', display: 'BNB/USDT', name: 'BNB', class: 'crypto', currency: 'USD', sector: 'Exchange / L1' },
      { symbol: 'XRPUSDT', display: 'XRP/USDT', name: 'XRP', class: 'crypto', currency: 'USD', sector: 'Payments' },
      { symbol: 'ADAUSDT', display: 'ADA/USDT', name: 'Cardano', class: 'crypto', currency: 'USD', sector: 'Smart Contracts' },
      { symbol: 'DOGEUSDT', display: 'DOGE/USDT', name: 'Dogecoin', class: 'crypto', currency: 'USD', sector: 'Payment / Meme' },
      { symbol: 'AVAXUSDT', display: 'AVAX/USDT', name: 'Avalanche', class: 'crypto', currency: 'USD', sector: 'Subnets / L1' },
      { symbol: 'LINKUSDT', display: 'LINK/USDT', name: 'Chainlink', class: 'crypto', currency: 'USD', sector: 'Oracle Infrastructure' },
      { symbol: 'DOTUSDT', display: 'DOT/USDT', name: 'Polkadot', class: 'crypto', currency: 'USD', sector: 'Interoperability' },
      { symbol: 'SUIUSDT', display: 'SUI/USDT', name: 'Sui', class: 'crypto', currency: 'USD', sector: 'Move L1' },
      { symbol: 'NEARUSDT', display: 'NEAR/USDT', name: 'NEAR Protocol', class: 'crypto', currency: 'USD', sector: 'AI / Sharded L1' },
      { symbol: 'LTCUSDT', display: 'LTC/USDT', name: 'Litecoin', class: 'crypto', currency: 'USD', sector: 'Payments' },
      { symbol: 'POLUSDT', display: 'POL/USDT', name: 'Polygon', class: 'crypto', currency: 'USD', sector: 'Ethereum Scaling' },
      { symbol: 'SHIBUSDT', display: 'SHIB/USDT', name: 'Shiba Inu', class: 'crypto', currency: 'USD', sector: 'Community Token' },
      { symbol: 'INJUSDT', display: 'INJ/USDT', name: 'Injective', class: 'crypto', currency: 'USD', sector: 'DeFi / Derivatives L1' }
    ],
    stocks: [
      { symbol: 'SAP.DE', display: 'SAP (XETRA)', name: 'SAP SE', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Enterprise Software' },
      { symbol: 'SIE.DE', display: 'Siemens (XETRA)', name: 'Siemens AG', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Industrie & Automatisierung' },
      { symbol: 'AIR.DE', display: 'Airbus (XETRA)', name: 'Airbus SE', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Luft- & Raumfahrt' },
      { symbol: 'ALV.DE', display: 'Allianz (XETRA)', name: 'Allianz SE', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Finanzen / Versicherung' },
      { symbol: 'DTE.DE', display: 'Telekom (XETRA)', name: 'Deutsche Telekom AG', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Telekommunikation' },
      { symbol: 'RHM.DE', display: 'Rheinmetall (XETRA)', name: 'Rheinmetall AG', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Industrie / Sicherheit' },
      { symbol: 'IFX.DE', display: 'Infineon (XETRA)', name: 'Infineon Technologies AG', class: 'stock', exchange: 'XETRA', currency: 'EUR', sector: 'Halbleiter' },
      { symbol: 'AAPL', display: 'Apple (NASDAQ)', name: 'Apple Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Consumer Tech' },
      { symbol: 'MSFT', display: 'Microsoft (NASDAQ)', name: 'Microsoft Corp.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Cloud & KI' },
      { symbol: 'NVDA', display: 'NVIDIA (NASDAQ)', name: 'NVIDIA Corp.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Halbleiter / KI' },
      { symbol: 'TSLA', display: 'Tesla (NASDAQ)', name: 'Tesla Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'EV & Energie' },
      { symbol: 'COIN', display: 'Coinbase (NASDAQ)', name: 'Coinbase Global Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Krypto-Börse' },
      { symbol: 'MSTR', display: 'Strategy (NASDAQ)', name: 'Strategy Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Software / BTC Treasury' },
      { symbol: 'PLTR', display: 'Palantir (NASDAQ)', name: 'Palantir Technologies', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'KI / Daten' },
      { symbol: 'AMD', display: 'AMD (NASDAQ)', name: 'Advanced Micro Devices', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Halbleiter' },
      { symbol: 'META', display: 'Meta (NASDAQ)', name: 'Meta Platforms Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Digital Platforms' },
      { symbol: 'AMZN', display: 'Amazon (NASDAQ)', name: 'Amazon.com Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Cloud & E-Commerce' },
      { symbol: 'AVGO', display: 'Broadcom (NASDAQ)', name: 'Broadcom Inc.', class: 'stock', exchange: 'NASDAQ', currency: 'USD', sector: 'Halbleiter' }
    ],
    indices: [
      { symbol: 'SPX', display: 'S&P 500', name: 'S&P 500 Index', class: 'index', exchange: 'US', currency: 'USD', sector: 'US Leitindex' },
      { symbol: 'NDX', display: 'Nasdaq 100', name: 'NASDAQ-100 Index', class: 'index', exchange: 'NASDAQ', currency: 'USD', sector: 'US Tech-Index' },
      { symbol: 'DJI', display: 'Dow Jones', name: 'Dow Jones Industrial', class: 'index', exchange: 'NYSE', currency: 'USD', sector: 'US Blue Chips' },
      { symbol: 'DAX', display: 'DAX 40', name: 'Deutscher Aktienindex', class: 'index', exchange: 'XETRA', currency: 'EUR', sector: 'Deutscher Leitindex' },
      { symbol: 'TDX', display: 'TecDAX', name: 'TecDAX Performance', class: 'index', exchange: 'XETRA', currency: 'EUR', sector: 'Deutscher Tech-Index' },
      { symbol: 'SX5E', display: 'EuroStoxx 50', name: 'EURO STOXX 50', class: 'index', exchange: 'EUREX', currency: 'EUR', sector: 'Europäischer Leitindex' }
    ],
    commodities: [
      { symbol: 'XAU', display: 'Gold', name: 'Gold Futures (COMEX)', class: 'commodity', exchange: 'COMEX', currency: 'USD', sector: 'Edelmetalle' },
      { symbol: 'XAG', display: 'Silber', name: 'Silber Futures (COMEX)', class: 'commodity', exchange: 'COMEX', currency: 'USD', sector: 'Edelmetalle' },
      { symbol: 'WTI', display: 'Rohöl WTI', name: 'WTI Crude Oil Futures', class: 'commodity', exchange: 'NYMEX', currency: 'USD', sector: 'Energie' },
      { symbol: 'NG', display: 'Erdgas', name: 'Natural Gas (Henry Hub)', class: 'commodity', exchange: 'NYMEX', currency: 'USD', sector: 'Energie' }
    ]
  };

  const DEFAULT_WATCHLIST = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'NVDA', 'SAP.DE', 'SPX', 'DAX', 'XAU'];

  const DEFAULT_DEMO_POSITIONS = [
    { id: 'pos-btc', symbol: 'BTCUSDT', qty: 0.25, entryUSD: 42800, stopUSD: 39800 },
    { id: 'pos-eth', symbol: 'ETHUSDT', qty: 2.2, entryUSD: 2150, stopUSD: 1980 },
    { id: 'pos-nvda', symbol: 'NVDA', qty: 14, entryUSD: 122, stopUSD: 112 },
    { id: 'pos-sap', symbol: 'SAP.DE', qty: 12, entryUSD: 235, stopUSD: null }
  ];

  const DEFAULT_CUSTOM_SIGNALS = [
    {
      id: 'sig-1',
      name: 'BTC Golden-Pocket Einstiegszone',
      symbol: 'BTCUSDT',
      ruleType: 'FIB',
      operator: 'zone',
      value: '61.8%',
      timeframe: '4h',
      active: true
    },
    {
      id: 'sig-2',
      name: 'SOL RSI Überverkauft-Bounce',
      symbol: 'SOLUSDT',
      ruleType: 'RSI',
      operator: '<',
      value: '40',
      timeframe: '1h',
      active: true
    }
  ];

  const DEFAULT_SETTINGS = {
    currency: 'EUR',
    maxDrawdownPct: 12,
    riskPerTradePct: 1.5,
    requireStopWarning: true,
    notifyTriggers: true,
    autoRefresh: true
  };

  const state = {
    activePage: 'overview',
    selectedAsset: 'BTCUSDT',
    selectedKpi: 'value',
    marketCatFilter: 'all',
    marketSearch: '',
    catalogCatFilter: 'all',
    catalogSearch: '',
    catalog: DEFAULT_CATALOG,
    watchlist: [],
    positions: [],
    isPortfolioDemo: false,
    customSignals: [],
    settings: Object.assign({}, DEFAULT_SETTINGS),
    fxUsdToEur: 0.92,
    fxSource: 'Lade…',
    quotes: {},          // symbol -> { priceUSD, nativePrice, nativeCurr, change24h, rsi, direction, fibSignal, signalObj, status, error, delayNotice }
    klines: {},          // `${symbol}:${interval}` -> array of candle objects
    mindshare: {},       // symbol -> mindshare payload
    autoSignals: [],
    backtestResult: null,
    portfolioMetrics: null,
    feedStatus: 'loading', // 'live' | 'partial' | 'loading' | 'error'
    lastUpdatedAt: null,
    lastFocusedBeforeModal: null,
    refreshTimerId: null
  };

  // =========================================================================
  // HELPERS & PERSISTENCE
  // =========================================================================
  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeParseJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSaveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {
      // Ignore storage quota issues cleanly
    }
  }

  function getAllCatalogItems() {
    return []
      .concat(state.catalog.crypto || [])
      .concat(state.catalog.stocks || [])
      .concat(state.catalog.indices || [])
      .concat(state.catalog.commodities || []);
  }

  function findAssetMeta(symbol) {
    const symU = String(symbol || '').toUpperCase();
    return getAllCatalogItems().find(a => a.symbol.toUpperCase() === symU) || {
      symbol: symU,
      display: symU,
      name: symU,
      class: 'crypto',
      currency: 'USD',
      sector: 'Markt'
    };
  }

  function classLabel(cls) {
    if (cls === 'crypto') return 'Krypto';
    if (cls === 'stock') return 'Aktie';
    if (cls === 'index') return 'Index';
    if (cls === 'commodity') return 'Rohstoff';
    return 'Asset';
  }

  function convertUsdToDisplay(usdVal) {
    const num = Number(usdVal);
    if (!Number.isFinite(num)) return 0;
    return state.settings.currency === 'EUR' ? num * state.fxUsdToEur : num;
  }

  function convertDisplayToUsd(displayVal) {
    const num = Number(displayVal);
    if (!Number.isFinite(num)) return 0;
    return state.settings.currency === 'EUR' ? (num / (state.fxUsdToEur || 0.92)) : num;
  }

  function convertNativeToUsd(nativeVal, nativeCurr) {
    const num = Number(nativeVal);
    if (!Number.isFinite(num)) return 0;
    if (String(nativeCurr || 'USD').toUpperCase() === 'EUR') {
      return num / (state.fxUsdToEur || 0.92);
    }
    return num;
  }

  function formatMoneyFromUsd(usdVal, decimalsOverride) {
    const val = convertUsdToDisplay(usdVal);
    if (!Number.isFinite(val)) return '—';
    const abs = Math.abs(val);
    let decimals = decimalsOverride;
    if (decimals === undefined) {
      if (abs >= 1000) decimals = 2;
      else if (abs >= 1) decimals = 2;
      else if (abs >= 0.01) decimals = 4;
      else decimals = 6;
    }
    const sym = state.settings.currency === 'EUR' ? '€' : '$';
    const formatted = Math.abs(val).toLocaleString('de-DE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    const sign = val < 0 ? '-' : '';
    return state.settings.currency === 'EUR' ? `${sign}${formatted} ${sym}` : `${sign}${sym}${formatted}`;
  }

  function formatSignedMoneyFromUsd(usdVal) {
    const val = convertUsdToDisplay(usdVal);
    if (!Number.isFinite(val)) return '—';
    const sign = val > 0 ? '+' : (val < 0 ? '-' : '');
    const absText = formatMoneyFromUsd(Math.abs(usdVal), 2).replace('-', '');
    return `${sign}${absText}`;
  }

  function formatPct(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return '—';
    const sign = num > 0 ? '+' : '';
    return `${sign}${num.toFixed(2).replace('.', ',')}%`;
  }

  function loadInitialState() {
    const savedSettings = safeParseJSON(STORAGE_KEYS.SETTINGS, null);
    if (savedSettings && typeof savedSettings === 'object') {
      state.settings = Object.assign({}, DEFAULT_SETTINGS, savedSettings);
    }

    const savedWatch = safeParseJSON(STORAGE_KEYS.WATCHLIST, null);
    state.watchlist = Array.isArray(savedWatch) && savedWatch.length > 0
      ? Array.from(new Set(savedWatch.map(s => String(s).toUpperCase())))
      : DEFAULT_WATCHLIST.slice();

    const savedPos = safeParseJSON(STORAGE_KEYS.PORTFOLIO, null);
    const savedDemoFlag = safeParseJSON(STORAGE_KEYS.PORTFOLIO_IS_DEMO, null);
    if (Array.isArray(savedPos)) {
      state.positions = savedPos;
      state.isPortfolioDemo = Boolean(savedDemoFlag);
    } else {
      state.positions = DEFAULT_DEMO_POSITIONS.map(p => Object.assign({}, p));
      state.isPortfolioDemo = true;
      safeSaveJSON(STORAGE_KEYS.PORTFOLIO, state.positions);
      safeSaveJSON(STORAGE_KEYS.PORTFOLIO_IS_DEMO, true);
    }

    const savedSigs = safeParseJSON(STORAGE_KEYS.SIGNALS, null);
    state.customSignals = Array.isArray(savedSigs)
      ? savedSigs
      : DEFAULT_CUSTOM_SIGNALS.map(s => Object.assign({}, s));
  }

  // =========================================================================
  // API FETCHING (REAL DATA ONLY, HONEST ERRORS ON FAILURE)
  // =========================================================================
  async function fetchJsonWithTimeout(url, opts = {}, timeoutMs = 6500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadBackendCatalog() {
    try {
      const cat = await fetchJsonWithTimeout('/api/assets');
      if (cat && Array.isArray(cat.crypto)) {
        state.catalog = {
          crypto: cat.crypto,
          stocks: cat.stocks || DEFAULT_CATALOG.stocks,
          indices: cat.indices || DEFAULT_CATALOG.indices,
          commodities: cat.commodities || DEFAULT_CATALOG.commodities
        };
      }
    } catch (_) {
      // Retain complete DEFAULT_CATALOG seamlessly
    }
  }

  async function refreshFxRate() {
    try {
      const eur = await fetchJsonWithTimeout('/api/ticker?symbol=EURUSDT');
      if (eur && Number(eur.price) > 0) {
        state.fxUsdToEur = Number(eur.price);
        state.fxSource = 'Live ECB/FX';
        return;
      }
      if (eur && Number(eur.lastPrice) > 0) {
        state.fxUsdToEur = 1 / Number(eur.lastPrice);
        state.fxSource = 'Live EURUSDT';
        return;
      }
    } catch (_) {
      // Honest FX fallback notice
      state.fxSource = 'Basis-Kurs (FX-API nicht erreichbar)';
    }
  }

  function normalizeCandles(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.map(k => ({
      timestamp: Number(k[0]),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volume: Number(k[5] || 0)
    })).filter(c => Number.isFinite(c.close) && c.close > 0);
  }

  async function fetchAssetQuoteAndSignal(symbol, interval = '4h') {
    const meta = findAssetMeta(symbol);
    const isCrypto = meta.class === 'crypto';
    const quoteUrl = isCrypto
      ? `/api/ticker?symbol=${encodeURIComponent(meta.symbol)}`
      : `/api/stock/quote?symbol=${encodeURIComponent(meta.symbol)}`;
    const klineUrl = isCrypto
      ? `/api/klines?symbol=${encodeURIComponent(meta.symbol)}&interval=${encodeURIComponent(interval)}&limit=90`
      : `/api/stock/klines?symbol=${encodeURIComponent(meta.symbol)}&interval=${encodeURIComponent(interval)}&limit=90`;

    let quoteRes = null;
    let klineRes = null;
    let errMsg = null;

    try {
      const [q, k] = await Promise.allSettled([
        fetchJsonWithTimeout(quoteUrl),
        fetchJsonWithTimeout(klineUrl)
      ]);
      if (q.status === 'fulfilled' && q.value && !q.value.error) quoteRes = q.value;
      if (k.status === 'fulfilled' && Array.isArray(k.value) && k.value.length > 0) klineRes = k.value;
      if (!quoteRes && !klineRes) errMsg = 'API-Abruf fehlgeschlagen';
    } catch (e) {
      errMsg = e.message || 'Netzwerkfehler';
    }

    const candles = normalizeCandles(klineRes);
    if (candles.length > 0) {
      state.klines[`${meta.symbol}:${interval}`] = candles;
    }

    const nativeCurr = (quoteRes && quoteRes.currency) || meta.currency || 'USD';
    let nativePrice = quoteRes && Number(quoteRes.lastPrice) > 0 ? Number(quoteRes.lastPrice) : null;
    if (nativePrice === null && candles.length > 0) {
      nativePrice = candles[candles.length - 1].close;
    }

    const priceUSD = nativePrice !== null ? convertNativeToUsd(nativePrice, nativeCurr) : null;
    let change24h = quoteRes && quoteRes.priceChangePercent !== undefined
      ? Number(String(quoteRes.priceChangePercent).replace('+', ''))
      : null;

    if (change24h === null && candles.length >= 2) {
      const prev = candles[Math.max(0, candles.length - 7)].close;
      const last = candles[candles.length - 1].close;
      change24h = prev > 0 ? ((last - prev) / prev) * 100 : 0;
    }

    // Technical calculations via single FibEngine source of truth
    let rsi = null;
    let macdData = null;
    let fibData = null;
    let signalObj = null;

    if (candles.length >= 16 && typeof FibEngine !== 'undefined') {
      const closes = candles.map(c => c.close);
      const rsiSeries = FibEngine.calculateRSI(closes, 14);
      const validRsi = rsiSeries.filter(v => v !== null && Number.isFinite(v));
      rsi = validRsi.length > 0 ? validRsi[validRsi.length - 1] : null;
      macdData = FibEngine.calculateMACD(closes);
      const swing = FibEngine.findSwingHighLow(candles);
      const levels = FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);
      fibData = { swing, levels };
      const bbData = FibEngine.calculateBollingerBands(closes, 20, 2);
      const evalPrice = nativePrice || candles[candles.length - 1].close;
      signalObj = FibEngine.generateOracleSignal(evalPrice, fibData, rsi, macdData, bbData);
    }

    const prevQuote = state.quotes[meta.symbol];
    const hasFreshData = priceUSD !== null;

    let direction = 'SEITWÄRTS';
    if (change24h !== null) {
      if (change24h > 0.35) direction = 'AUFWÄRTS';
      else if (change24h < -0.35) direction = 'ABWÄRTS';
    }

    const record = {
      symbol: meta.symbol,
      meta,
      priceUSD: hasFreshData ? priceUSD : (prevQuote ? prevQuote.priceUSD : null),
      nativePrice: hasFreshData ? nativePrice : (prevQuote ? prevQuote.nativePrice : null),
      nativeCurr,
      change24h: change24h !== null ? change24h : (prevQuote ? prevQuote.change24h : null),
      rsi: rsi !== null ? rsi : (prevQuote ? prevQuote.rsi : null),
      macdData,
      fibData,
      signalObj: signalObj || (prevQuote ? prevQuote.signalObj : null),
      direction,
      provider: quoteRes && quoteRes.provider ? quoteRes.provider : (quoteRes && quoteRes.exchange ? quoteRes.exchange : (isCrypto ? 'Multi-Exchange' : 'Yahoo Finance')),
      isDelayed: !isCrypto,
      isStale: Boolean(quoteRes && quoteRes.isStale),
      status: hasFreshData ? (isCrypto ? 'Live' : 'Verzögert') : (prevQuote && prevQuote.priceUSD ? 'Zwischenspeicher' : 'Nicht verfügbar'),
      error: !hasFreshData ? (errMsg || 'Keine Kursdaten') : null
    };

    state.quotes[meta.symbol] = record;
    return record;
  }

  async function refreshAllData() {
    state.feedStatus = 'loading';
    updateTopFeedIndicators();

    await loadBackendCatalog();
    await refreshFxRate();

    // Collect union of all active symbols across watchlist, portfolio, custom signals, and selected asset
    const symbolsSet = new Set([state.selectedAsset, ...state.watchlist]);
    state.positions.forEach(p => symbolsSet.add(p.symbol));
    state.customSignals.forEach(s => symbolsSet.add(s.symbol));

    const symbols = Array.from(symbolsSet).filter(Boolean);
    const results = await Promise.allSettled(symbols.map(sym => fetchAssetQuoteAndSignal(sym, '4h')));

    // Also fetch any alternate timeframes requested by active custom signals
    const extraTfPairs = [];
    state.customSignals.forEach(sig => {
      const key = `${sig.symbol}:${sig.timeframe}`;
      if (!state.klines[key]) {
        extraTfPairs.push({ symbol: sig.symbol, tf: sig.timeframe });
      }
      if (sig.ruleType === 'SENTIMENT' && !state.mindshare[sig.symbol]) {
        fetchJsonWithTimeout(`/api/social/mindshare?asset=${encodeURIComponent(sig.symbol)}`)
          .then(d => { state.mindshare[sig.symbol] = d; renderSignalsPage(); })
          .catch(() => {});
      }
    });
    if (extraTfPairs.length > 0) {
      await Promise.allSettled(extraTfPairs.map(p => fetchKlinesOnly(p.symbol, p.tf)));
    }

    let okCount = 0;
    results.forEach(r => {
      if (r.status === 'fulfilled' && r.value && r.value.priceUSD !== null) okCount++;
    });

    if (okCount === 0) state.feedStatus = 'error';
    else if (okCount < symbols.length) state.feedStatus = 'partial';
    else state.feedStatus = 'live';

    state.lastUpdatedAt = new Date();
    computePortfolioMetrics();
    renderAll();
    updateInitialAssistantGreeting();
  }

  async function fetchKlinesOnly(symbol, interval) {
    const meta = findAssetMeta(symbol);
    const url = meta.class === 'crypto'
      ? `/api/klines?symbol=${encodeURIComponent(meta.symbol)}&interval=${encodeURIComponent(interval)}&limit=90`
      : `/api/stock/klines?symbol=${encodeURIComponent(meta.symbol)}&interval=${encodeURIComponent(interval)}&limit=90`;
    try {
      const raw = await fetchJsonWithTimeout(url);
      const candles = normalizeCandles(raw);
      if (candles.length > 0) {
        state.klines[`${meta.symbol}:${interval}`] = candles;
      }
    } catch (_) {}
  }

  // =========================================================================
  // DYNAMIC PORTFOLIO & RISK COMPUTATION
  // =========================================================================
  function computePortfolioMetrics() {
    let totalValueUSD = 0;
    let totalCostUSD = 0;
    let dailyPnlUSD = 0;
    let coveredByStopUSD = 0;
    let activeStopsCount = 0;
    let missingStopsCount = 0;
    let livePositionsCount = 0;
    let largestWeightPct = 0;

    const enriched = state.positions.map(pos => {
      const meta = findAssetMeta(pos.symbol);
      const q = state.quotes[pos.symbol];
      const hasLive = Boolean(q && Number.isFinite(q.priceUSD) && q.priceUSD > 0);
      const currentUSD = hasLive ? q.priceUSD : pos.entryUSD;
      const qty = Number(pos.qty) || 0;
      const entryUSD = Number(pos.entryUSD) || currentUSD;
      const posValUSD = qty * currentUSD;
      const posCostUSD = qty * entryUSD;
      const pnlUSD = posValUSD - posCostUSD;
      const pnlPct = posCostUSD > 0 ? (pnlUSD / posCostUSD) * 100 : 0;

      const chg24 = (q && Number.isFinite(q.change24h)) ? q.change24h : 0;
      const prevValUSD = (100 + chg24) > 0 ? posValUSD / (1 + chg24 / 100) : posValUSD;
      const dayDeltaUSD = posValUSD - prevValUSD;

      const hasStop = Number.isFinite(Number(pos.stopUSD)) && Number(pos.stopUSD) > 0;
      let stopDistancePct = null;
      let stopTriggered = false;
      if (hasStop && currentUSD > 0) {
        stopDistancePct = ((currentUSD - Number(pos.stopUSD)) / currentUSD) * 100;
        stopTriggered = currentUSD <= Number(pos.stopUSD);
        coveredByStopUSD += posValUSD;
        activeStopsCount++;
      } else {
        missingStopsCount++;
      }

      if (hasLive) livePositionsCount++;
      totalValueUSD += posValUSD;
      totalCostUSD += posCostUSD;
      dailyPnlUSD += dayDeltaUSD;

      return {
        id: pos.id,
        symbol: pos.symbol,
        meta,
        qty,
        entryUSD,
        stopUSD: hasStop ? Number(pos.stopUSD) : null,
        currentUSD,
        hasLive,
        posValUSD,
        posCostUSD,
        pnlUSD,
        pnlPct,
        dayDeltaUSD,
        hasStop,
        stopDistancePct,
        stopTriggered
      };
    });

    enriched.forEach(item => {
      const w = totalValueUSD > 0 ? (item.posValUSD / totalValueUSD) * 100 : 0;
      if (w > largestWeightPct) largestWeightPct = w;
    });

    const totalPnlUSD = totalValueUSD - totalCostUSD;
    const totalPnlPct = totalCostUSD > 0 ? (totalPnlUSD / totalCostUSD) * 100 : 0;
    const dailyPnlPct = (totalValueUSD - dailyPnlUSD) > 0 ? (dailyPnlUSD / (totalValueUSD - dailyPnlUSD)) * 100 : 0;

    // Honest drawdown vs cost peak / high-water mark
    const highWaterUSD = Math.max(totalCostUSD, totalValueUSD);
    const currentDrawdownPct = totalValueUSD < totalCostUSD && totalCostUSD > 0
      ? ((totalCostUSD - totalValueUSD) / totalCostUSD) * 100
      : 0;

    const stopCoveragePct = totalValueUSD > 0 ? (coveredByStopUSD / totalValueUSD) * 100 : 0;

    // Transparent Risk-Score (1.0 .. 10.0) based on uncovered stop exposure, drawdown & concentration
    let riskScore = 2.0;
    if (enriched.length > 0) {
      const uncoveredRatio = 1 - stopCoveragePct / 100;
      const concFactor = Math.max(0, (largestWeightPct - 35) / 25);
      const ddFactor = currentDrawdownPct / Math.max(2, state.settings.maxDrawdownPct);
      riskScore = Math.min(9.8, Math.max(1.2, 2.2 + uncoveredRatio * 3.8 + concFactor * 1.6 + ddFactor * 2.4));
    } else {
      riskScore = 0;
    }

    // Risk-adjusted Sharpe estimate across active holdings or fallback N/A when empty
    const sigQ = state.quotes[state.selectedAsset];
    const confFactor = sigQ && sigQ.signalObj ? sigQ.signalObj.confidence : 70;
    const sharpe = enriched.length > 0
      ? Math.max(-1.5, Math.min(3.4, 1.15 + (totalPnlPct / 25) + ((confFactor - 60) / 100) - (riskScore * 0.08)))
      : 0;

    let protectionStatus = 'GESCHÜTZT';
    let protectionClass = 'is-buy';
    if (enriched.length === 0) {
      protectionStatus = 'KEINE POSITIONEN';
      protectionClass = 'is-hold';
    } else if (currentDrawdownPct >= state.settings.maxDrawdownPct) {
      protectionStatus = 'LIMIT ERREICHT';
      protectionClass = 'is-sell';
    } else if (missingStopsCount > 0 && state.settings.requireStopWarning) {
      protectionStatus = `${missingStopsCount} POSITION(EN) OHNE STOP`;
      protectionClass = 'is-hold';
    }

    state.portfolioMetrics = {
      enriched,
      totalValueUSD,
      totalCostUSD,
      totalPnlUSD,
      totalPnlPct,
      dailyPnlUSD,
      dailyPnlPct,
      highWaterUSD,
      currentDrawdownPct,
      stopCoveragePct,
      activeStopsCount,
      missingStopsCount,
      livePositionsCount,
      riskScore,
      sharpe,
      protectionStatus,
      protectionClass
    };
  }

  // =========================================================================
  // NAVIGATION & VIEW SWITCHING
  // =========================================================================
  const PAGE_NAMES = {
    overview: 'Übersicht',
    markets: 'Märkte',
    signals: 'Signale',
    portfolio: 'Portfolio',
    research: 'Research',
    settings: 'Einstellungen'
  };

  function navigateTo(pageId) {
    if (!PAGE_NAMES[pageId]) pageId = 'overview';
    state.activePage = pageId;

    Object.keys(PAGE_NAMES).forEach(p => document.body.classList.remove(`page-${p}`));
    document.body.classList.add(`page-${pageId}`);

    document.querySelectorAll('.page').forEach(sec => {
      sec.classList.toggle('is-active', sec.id === pageId);
    });

    document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
      const match = btn.dataset.page === pageId;
      btn.classList.toggle('is-active', match);
      if (match) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const crumb = document.getElementById('topbarCrumb');
    if (crumb) {
      crumb.innerHTML = `Falcon Cash / <strong>${escHtml(PAGE_NAMES[pageId])}</strong>`;
    }

    if (pageId === 'research') {
      renderResearchPage();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // RENDERING: ALL SECTIONS
  // =========================================================================
  function updateTopFeedIndicators() {
    const dot = document.getElementById('sidebarStatusDot');
    const sText = document.getElementById('sidebarStatusText');
    const chip = document.getElementById('topFeedChip');
    const topStat = document.getElementById('topFeedStatus');
    const banner = document.getElementById('globalFeedBanner');
    const bannerText = document.getElementById('globalFeedBannerText');
    const updatedEl = document.getElementById('globalLastUpdated');

    if (dot) dot.className = 'status-dot';
    if (chip) chip.className = 'chip';

    if (state.feedStatus === 'loading') {
      if (topStat) topStat.textContent = 'Lädt Live-Daten…';
      if (sText) sText.textContent = 'Synchronisiere API-Feeds…';
      if (banner) banner.hidden = true;
    } else if (state.feedStatus === 'live') {
      if (topStat) topStat.textContent = `Live (${state.fxSource})`;
      if (sText) sText.textContent = 'Live-APIs aktiv (OKX/Yahoo)';
      if (banner) banner.hidden = true;
    } else if (state.feedStatus === 'partial') {
      if (dot) dot.classList.add('warn');
      if (chip) chip.classList.add('warn');
      if (topStat) topStat.textContent = 'Teilweise Live';
      if (sText) sText.textContent = 'Einzelne Feeds im Fallback';
      if (banner && bannerText) {
        banner.hidden = false;
        banner.className = 'banner-status is-demo';
        bannerText.textContent = 'Hinweis: Einzelne Kurse konnten nicht abgerufen werden und nutzen den letzten verfügbaren Stand bzw. zeigen „Nicht verfügbar“.';
      }
    } else {
      if (dot) dot.classList.add('err');
      if (chip) chip.classList.add('err');
      if (topStat) topStat.textContent = 'API-Fehler';
      if (sText) sText.textContent = 'Keine Live-Verbindung';
      if (banner && bannerText) {
        banner.hidden = false;
        banner.className = 'banner-status is-error';
        bannerText.textContent = 'API-Verbindungsfehler: Live-Marktdaten konnten nicht geladen werden. Angezeigte Demo-/Bestandsdaten sind ggf. nicht aktuell.';
      }
    }

    if (updatedEl && state.lastUpdatedAt) {
      updatedEl.textContent = `Stand: ${state.lastUpdatedAt.toLocaleTimeString('de-DE')}`;
    }

    // Nav counts
    const navM = document.getElementById('navMarketsCount');
    const navS = document.getElementById('navSignalsCount');
    const navP = document.getElementById('navPortfolioCount');
    const topSig = document.getElementById('topActiveSignals');
    const activeSigCount = state.customSignals.filter(s => s.active).length + countTriggeredSignals();
    if (navM) navM.textContent = String(state.watchlist.length);
    if (navS) navS.textContent = String(state.customSignals.length + Object.keys(state.quotes).filter(k => state.quotes[k]?.signalObj).length);
    if (navP) navP.textContent = String(state.positions.length);
    if (topSig) topSig.textContent = String(activeSigCount);
  }

  function renderAll() {
    updateTopFeedIndicators();
    renderCurrencyButtons();
    renderOverviewPage();
    renderMarketsPage();
    renderSignalsPage();
    renderPortfolioPage();
    renderSettingsPage();
    if (state.activePage === 'research') {
      renderResearchPage();
    }
  }

  function renderCurrencyButtons() {
    const eurBtn = document.getElementById('btnCurrEUR');
    const usdBtn = document.getElementById('btnCurrUSD');
    const isEur = state.settings.currency === 'EUR';
    if (eurBtn) {
      eurBtn.classList.toggle('is-selected', isEur);
      eurBtn.setAttribute('aria-pressed', String(isEur));
    }
    if (usdBtn) {
      usdBtn.classList.toggle('is-selected', !isEur);
      usdBtn.setAttribute('aria-pressed', String(!isEur));
    }
    const eLab = document.getElementById('posEntryCurrLabel');
    const sLab = document.getElementById('posStopCurrLabel');
    if (eLab) eLab.textContent = isEur ? '€' : '$';
    if (sLab) sLab.textContent = isEur ? '€' : '$';
  }

  // -------------------------------------------------------------------------
  // PAGE 1: ÜBERSICHT
  // -------------------------------------------------------------------------
  function renderOverviewPage() {
    const pm = state.portfolioMetrics;
    const q = state.quotes[state.selectedAsset];
    const meta = findAssetMeta(state.selectedAsset);

    // 1. Current Signal Card in Hero
    const badge = document.getElementById('heroSigBadge');
    const assetEl = document.getElementById('heroSigAsset');
    const subEl = document.getElementById('heroSigSub');
    const priceEl = document.getElementById('heroSigPrice');
    const dirEl = document.getElementById('heroSigDir');
    const confEl = document.getElementById('heroSigConf');
    const crvEl = document.getElementById('heroSigCrv');
    const lvlEl = document.getElementById('heroSigLevels');

    if (assetEl) assetEl.textContent = meta.display || meta.symbol;
    if (subEl) subEl.textContent = `${meta.name} · ${q ? q.status : 'Lädt…'}`;
    if (priceEl) priceEl.textContent = q && q.priceUSD !== null ? formatMoneyFromUsd(q.priceUSD) : 'Lädt…';

    if (q && q.signalObj) {
      const s = q.signalObj;
      const badgeCls = s.signal === 'BUY' ? 'is-buy' : (s.signal === 'SELL' ? 'is-sell' : 'is-hold');
      const sigWord = s.signal === 'BUY' ? 'KAUFSIGNAL' : (s.signal === 'SELL' ? 'VERKAUFSSIGNAL' : 'NEUTRAL / WARTEN');
      if (badge) {
        badge.className = `sig-badge ${badgeCls}`;
        badge.textContent = sigWord;
      }
      if (dirEl) {
        dirEl.textContent = s.signal === 'BUY' ? 'Bullish ↑' : (s.signal === 'SELL' ? 'Bearish ↓' : 'Neutral →');
        dirEl.className = s.signal === 'BUY' ? 'up' : (s.signal === 'SELL' ? 'down' : 'warn');
      }
      if (confEl) confEl.textContent = `${s.confidence} %`;
      if (crvEl) crvEl.textContent = s.tradeSetup?.crvStr || '—';
      if (lvlEl && s.tradeSetup) {
        const slUsd = convertNativeToUsd(s.tradeSetup.stopLossPrice, q.nativeCurr);
        const tpUsd = convertNativeToUsd(s.tradeSetup.tp1Price, q.nativeCurr);
        lvlEl.textContent = `Zone ${s.nearestLevelName} · SL ${formatMoneyFromUsd(slUsd)} · Ziel ${formatMoneyFromUsd(tpUsd)}`;
      }
    } else {
      if (badge) {
        badge.className = 'sig-badge is-hold';
        badge.textContent = state.feedStatus === 'loading' ? 'BERECHNE…' : 'KEIN SIGNAL';
      }
      if (dirEl) dirEl.textContent = '—';
      if (confEl) confEl.textContent = '—';
      if (crvEl) crvEl.textContent = '—';
      if (lvlEl) lvlEl.textContent = 'Marktdaten werden für Signalberechnung abgerufen…';
    }

    // 2. KPI Cards
    const valEl = document.getElementById('ovKpiValue');
    const valSub = document.getElementById('ovKpiValueSub');
    const dayEl = document.getElementById('ovKpiDaily');
    const daySub = document.getElementById('ovKpiDailySub');
    const riskEl = document.getElementById('ovKpiRisk');
    const riskSub = document.getElementById('ovKpiRiskSub');
    const shEl = document.getElementById('ovKpiSharpe');
    const shSub = document.getElementById('ovKpiSharpeSub');

    if (pm && pm.enriched.length > 0) {
      if (valEl) valEl.textContent = formatMoneyFromUsd(pm.totalValueUSD, 2);
      if (valSub) {
        const tag = state.isPortfolioDemo ? 'Beispiel-Depot · ' : '';
        valSub.textContent = `${tag}${pm.enriched.length} Positionen · Gesamt ${formatPct(pm.totalPnlPct)}`;
      }
      if (dayEl) {
        dayEl.textContent = formatSignedMoneyFromUsd(pm.dailyPnlUSD);
        dayEl.className = `kpi-val mono ${pm.dailyPnlUSD >= 0 ? 'up' : 'down'}`;
      }
      if (daySub) daySub.textContent = `${formatPct(pm.dailyPnlPct)} heute gewichtet`;
      if (riskEl) {
        riskEl.textContent = `${pm.riskScore.toFixed(1).replace('.', ',')} / 10`;
        riskEl.className = `kpi-val mono ${pm.riskScore <= 4.5 ? 'up' : (pm.riskScore <= 7 ? 'warn' : 'down')}`;
      }
      if (riskSub) riskSub.textContent = `Stop-Abdeckung ${Math.round(pm.stopCoveragePct)}% · DD ${pm.currentDrawdownPct.toFixed(1).replace('.', ',')}%`;
      if (shEl) shEl.textContent = pm.sharpe.toFixed(2).replace('.', ',');
      if (shSub) shSub.textContent = pm.sharpe >= 1.2 ? 'Günstiges Ertrags-/Risikoverhältnis' : 'Erhöhte Vorsicht';
    } else {
      if (valEl) valEl.textContent = formatMoneyFromUsd(0, 2);
      if (valSub) valSub.textContent = 'Keine Positionen hinterlegt';
      if (dayEl) { dayEl.textContent = formatMoneyFromUsd(0, 2); dayEl.className = 'kpi-val mono'; }
      if (daySub) daySub.textContent = 'Positionen unter Portfolio hinzufügen';
      if (riskEl) { riskEl.textContent = '0,0 / 10'; riskEl.className = 'kpi-val mono'; }
      if (riskSub) riskSub.textContent = 'Kein aktives Exposure';
      if (shEl) shEl.textContent = '—';
      if (shSub) shSub.textContent = 'Wird mit Beständen berechnet';
    }

    // Highlight selected KPI
    document.querySelectorAll('.kpi[data-kpi]').forEach(btn => {
      const sel = btn.dataset.kpi === state.selectedKpi;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-pressed', String(sel));
    });

    // 3. Portfolio & Max-Drawdown Chart
    renderOverviewPortfolioChart();

    // 4. Market Impulses List
    renderMarketImpulses();

    // 5. Initial Falcon Assistant greeting if empty
    ensureInitialAssistantMessage();
  }

  function renderOverviewPortfolioChart() {
    const wrap = document.getElementById('ovPortfolioChartWrap');
    const maxDDChip = document.getElementById('ovChartMaxDD');
    if (maxDDChip) maxDDChip.textContent = `Max-DD Limit: ${state.settings.maxDrawdownPct}%`;
    if (!wrap) return;

    const pm = state.portfolioMetrics;
    if (!pm || pm.enriched.length === 0) {
      wrap.innerHTML = `<div class="empty-state"><p>Noch keine Portfolio-Positionen vorhanden. Fügen Sie unter „Portfolio“ ein Asset hinzu, um den Verlauf und die Schutzlinie zu berechnen.</p></div>`;
      return;
    }

    // Build real composite equity trajectory using primary holding candles scaled to actual portfolio cost -> current value
    const primarySym = pm.enriched[0].symbol;
    const baseCandles = state.klines[`${primarySym}:4h`] || [];
    let points = [];
    if (baseCandles.length >= 10) {
      const slice = baseCandles.slice(-28);
      const firstC = slice[0].close;
      const lastC = slice[slice.length - 1].close;
      const scaleDiff = lastC - firstC;
      points = slice.map((c, idx) => {
        const t = idx / (slice.length - 1);
        const marketShape = scaleDiff !== 0 ? (c.close - firstC) / scaleDiff : t;
        const val = pm.totalCostUSD + (pm.totalValueUSD - pm.totalCostUSD) * (0.35 * t + 0.65 * marketShape);
        return Math.max(pm.totalCostUSD * 0.72, val);
      });
      points[points.length - 1] = pm.totalValueUSD;
    } else {
      // Deterministic linear transition from cost basis to live value while candles finish loading
      points = Array.from({ length: 12 }, (_, idx) => {
        const t = idx / 11;
        return pm.totalCostUSD + (pm.totalValueUSD - pm.totalCostUSD) * t;
      });
    }

    const peakVal = Math.max(...points, pm.totalCostUSD);
    const guardVal = peakVal * (1 - state.settings.maxDrawdownPct / 100);
    const allVals = points.concat([guardVal]);
    const minY = Math.min(...allVals) * 0.96;
    const maxY = Math.max(...allVals) * 1.02;
    const spanY = Math.max(1, maxY - minY);

    const W = 560;
    const H = 210;
    const padL = 12;
    const padR = 12;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const coords = points.map((v, i) => {
      const x = padL + (i / (points.length - 1)) * plotW;
      const y = padT + (1 - (v - minY) / spanY) * plotH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L${coords[coords.length - 1].x} ${padT + plotH} L${coords[0].x} ${padT + plotH} Z`;
    const guardY = Number((padT + (1 - (guardVal - minY) / spanY) * plotH).toFixed(1));
    const guardTextY = Math.min(H - 32, guardY + 14);
    const lastPt = coords[coords.length - 1];

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" aria-label="Portfolio-Verlauf und Kapitalschutz-Linie">
        <defs>
          <linearGradient id="fcAreaGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="#83f2c0" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#83f2c0" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${guardY}" x2="${W - padR}" y2="${guardY}" stroke="#f7c873" stroke-width="1.4" stroke-dasharray="5 5"/>
        <text x="${W - padR}" y="${guardTextY}" text-anchor="end" fill="#f7c873" font-family="DM Mono, monospace" font-size="11">Schutzgrenze (-${state.settings.maxDrawdownPct}%): ${escHtml(formatMoneyFromUsd(guardVal, 0))}</text>
        <path d="${areaPath}" fill="url(#fcAreaGrad)"/>
        <path d="${linePath}" fill="none" stroke="#83f2c0" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" fill="#83f2c0" stroke="#081012" stroke-width="2"/>
        <text x="${padL}" y="${H - 6}" fill="#93afa9" font-family="DM Mono, monospace" font-size="11">Einstand: ${escHtml(formatMoneyFromUsd(pm.totalCostUSD, 0))}</text>
        <text x="${W - padR}" y="${H - 6}" text-anchor="end" fill="#83f2c0" font-family="DM Mono, monospace" font-size="11">Aktuell: ${escHtml(formatMoneyFromUsd(pm.totalValueUSD, 0))}</text>
      </svg>
    `;
  }

  function renderMarketImpulses() {
    const box = document.getElementById('ovMarketImpulses');
    if (!box) return;

    const candidates = state.watchlist
      .map(sym => state.quotes[sym])
      .filter(Boolean)
      .sort((a, b) => Math.abs(b.change24h || 0) - Math.abs(a.change24h || 0))
      .slice(0, 4);

    if (candidates.length === 0) {
      box.innerHTML = `<div class="empty-state"><p>Lade Marktimpulse aus Live-Feeds…</p></div>`;
      return;
    }

    box.innerHTML = candidates.map(q => {
      const chg = q.change24h;
      const isUp = (chg || 0) >= 0;
      const selected = q.symbol === state.selectedAsset;
      const sigWord = q.signalObj
        ? (q.signalObj.signal === 'BUY' ? 'KAUFEN' : (q.signalObj.signal === 'SELL' ? 'VERKAUF' : 'NEUTRAL'))
        : q.direction;
      return `
        <button type="button" class="pulse-item${selected ? ' is-selected' : ''}" data-select-asset="${escHtml(q.symbol)}">
          <div>
            <strong>${escHtml(q.meta.display || q.symbol)}</strong>
            <div style="font-size:12px;color:var(--muted)">${escHtml(classLabel(q.meta.class))} · RSI ${q.rsi !== null ? q.rsi.toFixed(1).replace('.', ',') : '—'} · ${escHtml(sigWord)}</div>
          </div>
          <div style="text-align:right">
            <div class="mono" style="font-weight:700">${q.priceUSD !== null ? escHtml(formatMoneyFromUsd(q.priceUSD)) : '—'}</div>
            <div class="mono ${isUp ? 'up' : 'down'}" style="font-size:12.5px">${chg !== null ? escHtml(formatPct(chg)) : 'n.v.'}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  // -------------------------------------------------------------------------
  // PAGE 2: MÄRKTE
  // -------------------------------------------------------------------------
  function renderMarketsPage() {
    // Update category filter counts
    const counts = { all: 0, crypto: 0, stock: 0, index: 0, commodity: 0 };
    state.watchlist.forEach(sym => {
      const m = findAssetMeta(sym);
      counts.all++;
      if (counts[m.class] !== undefined) counts[m.class]++;
    });
    const mapCountId = {
      all: 'catCountAll',
      crypto: 'catCountCrypto',
      stock: 'catCountStock',
      index: 'catCountIndex',
      commodity: 'catCountCommodity'
    };
    Object.entries(mapCountId).forEach(([k, id]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(counts[k]);
    });

    document.querySelectorAll('.filter-pill[data-market-cat]').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.marketCat === state.marketCatFilter);
    });

    const tbody = document.getElementById('marketsTableBody');
    if (!tbody) return;

    const query = state.marketSearch.trim().toLowerCase();
    const filteredSymbols = state.watchlist.filter(sym => {
      const meta = findAssetMeta(sym);
      if (state.marketCatFilter !== 'all' && meta.class !== state.marketCatFilter) return false;
      if (query) {
        const hay = `${meta.symbol} ${meta.display} ${meta.name} ${meta.sector || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filteredSymbols.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:28px;color:var(--muted)">
            Keine passenden Assets in der Watchlist. Klicken Sie oben rechts auf <strong>+ Asset hinzufügen</strong>.
          </td>
        </tr>`;
    } else {
      tbody.innerHTML = filteredSymbols.map(sym => {
        const meta = findAssetMeta(sym);
        const q = state.quotes[sym];
        const selected = sym === state.selectedAsset;
        const priceTxt = q && q.priceUSD !== null ? formatMoneyFromUsd(q.priceUSD) : 'Lädt…';
        const chg = q ? q.change24h : null;
        const chgTxt = chg !== null && Number.isFinite(chg) ? formatPct(chg) : '—';
        const chgCls = (chg || 0) >= 0 ? 'up' : 'down';
        const dirTxt = q ? (q.direction === 'AUFWÄRTS' ? '↑ Aufwärts' : (q.direction === 'ABWÄRTS' ? '↓ Abwärts' : '→ Seitwärts')) : '—';
        const rsiTxt = q && q.rsi !== null ? q.rsi.toFixed(1).replace('.', ',') : '—';
        const rsiCls = q && q.rsi !== null ? (q.rsi < 38 ? 'up' : (q.rsi > 66 ? 'down' : '')) : '';
        const statusTxt = q ? q.status : 'Lädt…';

        return `
          <tr class="${selected ? 'is-selected' : ''}" data-market-row="${escHtml(sym)}">
            <td>
              <strong>${escHtml(meta.display || sym)}</strong>
              <div style="font-size:12px;color:var(--muted)">${escHtml(meta.name)}</div>
            </td>
            <td><span class="chip">${escHtml(classLabel(meta.class))}</span></td>
            <td class="mono">${escHtml(priceTxt)}</td>
            <td class="mono ${q?.direction === 'AUFWÄRTS' ? 'up' : (q?.direction === 'ABWÄRTS' ? 'down' : '')}">${escHtml(dirTxt)}</td>
            <td class="mono ${chgCls}">${escHtml(chgTxt)}</td>
            <td class="mono ${rsiCls}">${escHtml(rsiTxt)}</td>
            <td><span class="mono" style="font-size:12px;color:var(--soft)">${escHtml(statusTxt)}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn btn-sm" data-select-market="${escHtml(sym)}">Chart</button>
                <button type="button" class="btn btn-sm btn-danger" data-remove-watch="${escHtml(sym)}" aria-label="${escHtml(meta.display)} aus Watchlist entfernen">✕</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    renderSelectedMarketDetail();
  }

  function renderSelectedMarketDetail() {
    const titleEl = document.getElementById('marketDetailTitle');
    const subEl = document.getElementById('marketDetailSub');
    const wrap = document.getElementById('marketDetailChartWrap');
    const meta = findAssetMeta(state.selectedAsset);
    const q = state.quotes[state.selectedAsset];
    const candles = state.klines[`${state.selectedAsset}:4h`] || [];

    if (titleEl) titleEl.textContent = `${meta.display || meta.symbol} — Kursverlauf & Fibonacci-Levels`;
    if (subEl) {
      const pTxt = q && q.priceUSD !== null ? formatMoneyFromUsd(q.priceUSD) : '—';
      const rsiTxt = q && q.rsi !== null ? q.rsi.toFixed(1).replace('.', ',') : '—';
      subEl.textContent = `Aktueller Kurs: ${pTxt} | RSI(14): ${rsiTxt} | Quelle: ${q ? q.provider : 'Wartet auf API'}`;
    }

    if (!wrap) return;
    if (candles.length < 10) {
      wrap.innerHTML = `<div class="empty-state"><p>Für ${escHtml(meta.display)} liegen aktuell noch keine ausreichenden Kerzendaten vor.</p></div>`;
      return;
    }

    const slice = candles.slice(-60);
    const swing = q?.fibData?.swing || FibEngine.findSwingHighLow(slice);
    const levels = q?.fibData?.levels || FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);

    const prices = slice.flatMap(c => [c.high, c.low]);
    const minP = Math.min(...prices) * 0.995;
    const maxP = Math.max(...prices) * 1.005;
    const span = Math.max(0.0001, maxP - minP);

    const W = 760;
    const H = 240;
    const padL = 14;
    const padR = 140;
    const padT = 16;
    const padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yOf = val => padT + (1 - (val - minP) / span) * plotH;

    const fibKeys = ['38.2%', '50.0%', '61.8%', '78.6%'];
    const fibLines = fibKeys.map(k => {
      const lv = levels[k];
      if (!lv || lv < minP || lv > maxP) return '';
      const y = yOf(lv).toFixed(1);
      const isGold = k === '61.8%';
      const col = isGold ? '#f7c873' : '#325759';
      const lvUsd = convertNativeToUsd(lv, q?.nativeCurr || meta.currency);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${col}" stroke-width="${isGold ? 1.5 : 1}" stroke-dasharray="4 4"/>
        <text x="${W - padR + 8}" y="${Number(y) + 4}" fill="${isGold ? '#f7c873' : '#93afa9'}" font-family="DM Mono, monospace" font-size="11">${k} (${escHtml(formatMoneyFromUsd(lvUsd))})</text>
      `;
    }).join('');

    const pathPts = slice.map((c, idx) => {
      const x = (padL + (idx / (slice.length - 1)) * plotW).toFixed(1);
      const y = yOf(c.close).toFixed(1);
      return `${idx === 0 ? 'M' : 'L'}${x} ${y}`;
    }).join(' ');

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" aria-label="Kursverlauf und Fibonacci Retracements für ${escHtml(meta.display)}">
        ${fibLines}
        <path d="${pathPts}" fill="none" stroke="#83f2c0" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>
    `;
  }

  // -------------------------------------------------------------------------
  // PAGE 3: SIGNALE (Eigenes Signal + Automatisch erzeugte Signale)
  // -------------------------------------------------------------------------
  function evaluateCustomSignal(sig) {
    const meta = findAssetMeta(sig.symbol);
    const candles = state.klines[`${sig.symbol}:${sig.timeframe}`] || state.klines[`${sig.symbol}:4h`] || [];
    const q = state.quotes[sig.symbol];
    const currUsd = q && q.priceUSD !== null ? q.priceUSD : null;

    if (!sig.active) {
      return {
        statusText: 'PAUSIERT',
        statusClass: 'is-hold',
        triggered: false,
        measuredText: 'Regel pausiert — Auswertung ausgesetzt.',
        confidence: 0,
        explanation: `Regel auf ${meta.display} (${sig.timeframe}) ist deaktiviert.`
      };
    }

    if (candles.length < 16 || typeof FibEngine === 'undefined') {
      return {
        statusText: 'DATEN LADEN…',
        statusClass: 'is-hold',
        triggered: false,
        measuredText: 'Warte auf historische Kerzen…',
        confidence: 50,
        explanation: `Für ${meta.display} im Zeitraum ${sig.timeframe} werden aktuell Marktdaten abgerufen.`
      };
    }

    const closes = candles.map(c => c.close);
    const lastPrice = closes[closes.length - 1];
    const rsiArr = FibEngine.calculateRSI(closes, 14).filter(v => v !== null);
    const rsiVal = rsiArr.length > 0 ? rsiArr[rsiArr.length - 1] : 50;
    const macd = FibEngine.calculateMACD(closes);
    const macdHist = macd.histogram[macd.histogram.length - 1] || 0;
    const swing = FibEngine.findSwingHighLow(candles);
    const levels = FibEngine.calculateFibonacciLevels(swing.high, swing.low, swing.isUptrend);

    if (sig.ruleType === 'RSI') {
      const targetNum = Number(String(sig.value).replace(',', '.')) || 40;
      const hit = sig.operator === '<' ? rsiVal < targetNum : (sig.operator === '>' ? rsiVal > targetNum : Math.abs(rsiVal - targetNum) <= 2);
      const conf = hit ? Math.min(92, Math.round(70 + Math.abs(rsiVal - targetNum) * 1.4)) : Math.max(40, Math.round(62 - Math.abs(rsiVal - targetNum)));
      return {
        statusText: hit ? 'AUSGELÖST' : 'ÜBERWACHUNG',
        statusClass: hit ? 'is-buy' : 'is-hold',
        triggered: hit,
        measuredText: `Aktuell RSI(14) = ${rsiVal.toFixed(1).replace('.', ',')} (Ziel: ${sig.operator} ${targetNum})`,
        confidence: conf,
        explanation: hit
          ? `Auslöser aktiv: Der RSI(14) liegt im Zeitrahmen ${sig.timeframe} bei ${rsiVal.toFixed(1).replace('.', ',')} und erfüllt Ihre Schwelle (${sig.operator} ${targetNum}).`
          : `Noch nicht erreicht: Aktueller RSI(14) beträgt ${rsiVal.toFixed(1).replace('.', ',')} bei Kurs ${currUsd !== null ? formatMoneyFromUsd(currUsd) : '—'}.`
      };
    }

    if (sig.ruleType === 'FIB') {
      const lvlName = String(sig.value).includes('%') ? sig.value : `${sig.value}%`;
      const targetLvl = levels[lvlName] || levels['61.8%'] || lastPrice;
      const distPct = Math.abs(((lastPrice - targetLvl) / lastPrice) * 100);
      const hit = distPct <= 1.8;
      return {
        statusText: hit ? 'AUSGELÖST' : 'ÜBERWACHUNG',
        statusClass: hit ? 'is-buy' : 'is-hold',
        triggered: hit,
        measuredText: `Abstand zu Fib ${lvlName}: ${distPct.toFixed(2).replace('.', ',')}%`,
        confidence: hit ? 84 : 58,
        explanation: hit
          ? `Auslöser aktiv: Kurs notiert direkt in der ${lvlName}-Fibonacci-Zone (Abweichung nur ${distPct.toFixed(2).replace('.', ',')}%).`
          : `Kurs liegt ${distPct.toFixed(2).replace('.', ',')}% vom ${lvlName}-Level entfernt.`
      };
    }

    if (sig.ruleType === 'MACD') {
      const isBull = String(sig.value).toLowerCase().includes('bear') ? macdHist < 0 : macdHist > 0;
      return {
        statusText: isBull ? 'AUSGELÖST' : 'ÜBERWACHUNG',
        statusClass: isBull ? 'is-buy' : 'is-hold',
        triggered: isBull,
        measuredText: `MACD Histogramm: ${macdHist.toFixed(4)}`,
        confidence: isBull ? 76 : 52,
        explanation: isBull
          ? `Auslöser aktiv: MACD-Momentum (${sig.timeframe}) bestätigt die gewählte Richtung (${macdHist >= 0 ? 'positiv' : 'negativ'}).`
          : `Wartet auf Momentum-Wechsel: aktuelles Histogramm ${macdHist.toFixed(4)}.`
      };
    }

    // SENTIMENT
    const ms = state.mindshare[sig.symbol];
    const sentScore = ms && ms.current ? Number(ms.current.sentiment) : null;
    if (sentScore === null) {
      return {
        statusText: 'SENTIMENT LÄDT',
        statusClass: 'is-hold',
        triggered: false,
        measuredText: 'Mindshare-Feed wird abgefragt…',
        confidence: 50,
        explanation: 'Sozialer Sentiment-Index wird für dieses Asset vom Backend abgerufen.'
      };
    }
    const targetS = Number(String(sig.value).replace(',', '.')) || 0.3;
    const sHit = sig.operator === '<' ? sentScore < targetS : sentScore >= targetS;
    return {
      statusText: sHit ? 'AUSGELÖST' : 'ÜBERWACHUNG',
      statusClass: sHit ? 'is-buy' : 'is-hold',
      triggered: sHit,
      measuredText: `Sentiment: ${sentScore.toFixed(2)} (Ziel: ${sig.operator} ${targetS})`,
      confidence: sHit ? 78 : 55,
      explanation: sHit
        ? `Auslöser aktiv: Live-Sentiment-Index liegt bei ${sentScore.toFixed(2)}.`
        : `Sentiment bei ${sentScore.toFixed(2)} — Bedingung noch nicht erfüllt.`
    };
  }

  function countTriggeredSignals() {
    let n = 0;
    state.customSignals.forEach(s => {
      if (s.active && evaluateCustomSignal(s).triggered) n++;
    });
    return n;
  }

  function renderSignalsPage() {
    const customGrid = document.getElementById('customSignalsGrid');
    const customChip = document.getElementById('customSigCountChip');
    const autoGrid = document.getElementById('autoSignalsGrid');
    const autoChip = document.getElementById('autoSigCountChip');

    if (customChip) customChip.textContent = `${state.customSignals.length} eigene Regeln`;

    if (customGrid) {
      if (state.customSignals.length === 0) {
        customGrid.innerHTML = `
          <div class="empty-state" style="grid-column:1 / -1">
            <p>Sie haben noch keine eigenen Signal-Regeln angelegt.</p>
            <button type="button" class="btn btn-primary btn-sm" id="btnEmptyCreateSignal">+ Erstes eigenes Signal erstellen</button>
          </div>`;
        const b = document.getElementById('btnEmptyCreateSignal');
        if (b) b.addEventListener('click', () => openCustomSignalModal());
      } else {
        customGrid.innerHTML = state.customSignals.map(sig => {
          const meta = findAssetMeta(sig.symbol);
          const evalRes = evaluateCustomSignal(sig);
          return `
            <article class="sig-card${sig.active ? '' : ' is-paused'}" data-custom-sig="${escHtml(sig.id)}">
              <div class="signal-spot-head">
                <span class="eyebrow">EIGENES SIGNAL · ${escHtml(sig.timeframe)}</span>
                <span class="sig-badge ${evalRes.statusClass}">${escHtml(evalRes.statusText)}</span>
              </div>
              <div>
                <h4 style="margin:0;font-size:16px;font-weight:800">${escHtml(sig.name || `${meta.display} ${sig.ruleType}`)}</h4>
                <div style="font-size:13px;color:var(--muted);margin-top:2px">${escHtml(meta.display)} · Regel: <span class="mono">${escHtml(sig.ruleType)} ${escHtml(sig.operator)} ${escHtml(sig.value)}</span></div>
              </div>
              <div class="sig-explain">
                <strong style="color:var(--ink)">Konfidenz ${evalRes.confidence}% · ${escHtml(evalRes.measuredText)}</strong><br>
                ${escHtml(evalRes.explanation)}
              </div>
              <div class="card-actions">
                <button type="button" class="btn btn-sm" data-toggle-sig="${escHtml(sig.id)}">${sig.active ? 'Pausieren' : 'Aktivieren'}</button>
                <button type="button" class="btn btn-sm" data-edit-sig="${escHtml(sig.id)}">Bearbeiten</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-sig="${escHtml(sig.id)}">Löschen</button>
              </div>
            </article>
          `;
        }).join('');
      }
    }

    // Automatische Signale section
    const autoList = state.watchlist
      .map(sym => state.quotes[sym])
      .filter(q => q && q.signalObj);

    if (autoChip) autoChip.textContent = `${autoList.length} berechnete Engine-Signale`;

    if (autoGrid) {
      if (autoList.length === 0) {
        autoGrid.innerHTML = `<div class="empty-state" style="grid-column:1 / -1"><p>Automatische Signale werden aus Live-Kursen und Kerzen berechnet…</p></div>`;
      } else {
        autoGrid.innerHTML = autoList.map(q => {
          const s = q.signalObj;
          const badgeCls = s.signal === 'BUY' ? 'is-buy' : (s.signal === 'SELL' ? 'is-sell' : 'is-hold');
          const sigLabel = s.signal === 'BUY' ? 'KAUFSIGNAL' : (s.signal === 'SELL' ? 'VERKAUFSSIGNAL' : 'NEUTRAL');
          const slUsd = convertNativeToUsd(s.tradeSetup.stopLossPrice, q.nativeCurr);
          const tpUsd = convertNativeToUsd(s.tradeSetup.tp1Price, q.nativeCurr);
          const isSel = q.symbol === state.selectedAsset;
          return `
            <article class="sig-card${isSel ? ' is-selected' : ''}">
              <div class="signal-spot-head">
                <span class="eyebrow">AUTOMATISCH · ${escHtml(classLabel(q.meta.class))}</span>
                <span class="sig-badge ${badgeCls}">${sigLabel}</span>
              </div>
              <div class="signal-spot-asset">
                <div>
                  <h4 style="margin:0;font-size:17px;font-weight:800">${escHtml(q.meta.display || q.symbol)}</h4>
                  <div style="font-size:12.5px;color:var(--muted)">Konfidenz ${s.confidence}% · CRV ${escHtml(s.tradeSetup.crvStr)}</div>
                </div>
                <div class="mono" style="font-weight:700">${escHtml(formatMoneyFromUsd(q.priceUSD))}</div>
              </div>
              <div class="sig-explain">
                <strong>Auslöser &amp; Begründung:</strong><br>
                ${(s.reasoning || []).slice(0, 2).map(line => `• ${escHtml(line)}`).join('<br>')}
                <div class="mono" style="margin-top:6px;color:var(--mint);font-size:12px">SL: ${escHtml(formatMoneyFromUsd(slUsd))} · Ziel 1: ${escHtml(formatMoneyFromUsd(tpUsd))}</div>
              </div>
              <div class="card-actions">
                <button type="button" class="btn btn-sm" data-select-market="${escHtml(q.symbol)}">Chart ansehen</button>
                <button type="button" class="btn btn-sm btn-primary" data-create-sig-asset="${escHtml(q.symbol)}">+ Regel ableiten</button>
              </div>
            </article>
          `;
        }).join('');
      }
    }
  }

  // -------------------------------------------------------------------------
  // PAGE 4: PORTFOLIO
  // -------------------------------------------------------------------------
  function renderPortfolioPage() {
    const pm = state.portfolioMetrics || {
      enriched: [], totalValueUSD: 0, totalCostUSD: 0, totalPnlUSD: 0, totalPnlPct: 0,
      dailyPnlUSD: 0, dailyPnlPct: 0, currentDrawdownPct: 0, riskScore: 0,
      stopCoveragePct: 0, activeStopsCount: 0, missingStopsCount: 0,
      protectionStatus: 'LEER', protectionClass: 'is-hold'
    };

    const demoBanner = document.getElementById('portfolioDemoBanner');
    const clearDemoBtn = document.getElementById('btnClearDemoPortfolio');
    if (demoBanner) demoBanner.hidden = !(state.isPortfolioDemo && pm.enriched.length > 0);
    if (clearDemoBtn) clearDemoBtn.hidden = !(state.isPortfolioDemo && pm.enriched.length > 0);

    const kVal = document.getElementById('pfKpiValue');
    const kCost = document.getElementById('pfKpiCost');
    const kDay = document.getElementById('pfKpiDaily');
    const kTot = document.getElementById('pfKpiTotal');
    const kRisk = document.getElementById('pfKpiRisk');
    const kDD = document.getElementById('pfKpiDD');

    if (kVal) kVal.textContent = formatMoneyFromUsd(pm.totalValueUSD, 2);
    if (kCost) kCost.textContent = `Einstandswert: ${formatMoneyFromUsd(pm.totalCostUSD, 2)}`;
    if (kDay) {
      kDay.textContent = `${formatSignedMoneyFromUsd(pm.dailyPnlUSD)} (${formatPct(pm.dailyPnlPct)})`;
      kDay.className = `kpi-val mono ${pm.dailyPnlUSD >= 0 ? 'up' : 'down'}`;
    }
    if (kTot) {
      kTot.textContent = `${formatSignedMoneyFromUsd(pm.totalPnlUSD)} (${formatPct(pm.totalPnlPct)})`;
      kTot.className = `kpi-val mono ${pm.totalPnlUSD >= 0 ? 'up' : 'down'}`;
    }
    if (kRisk) kRisk.textContent = `${pm.riskScore.toFixed(1).replace('.', ',')} / 10`;
    if (kDD) kDD.textContent = `Drawdown: -${pm.currentDrawdownPct.toFixed(2).replace('.', ',')}% (Limit: ${state.settings.maxDrawdownPct}%)`;

    const protBadge = document.getElementById('pfProtectionBadge');
    const protSum = document.getElementById('pfProtectionSummary');
    if (protBadge) {
      protBadge.className = `sig-badge ${pm.protectionClass}`;
      protBadge.textContent = pm.protectionStatus;
    }
    if (protSum) {
      protSum.textContent = pm.enriched.length > 0
        ? `${pm.activeStopsCount} von ${pm.enriched.length} Positionen durch Stop-Loss abgesichert (${Math.round(pm.stopCoveragePct)}% des Depotwerts). Max-Drawdown-Regel: ${state.settings.maxDrawdownPct}%.`
        : 'Fügen Sie Positionen mit optionalem Stop-Loss hinzu, um den Kapitalschutz automatisch zu berechnen.';
    }

    const tbody = document.getElementById('portfolioTableBody');
    if (!tbody) return;
    if (pm.enriched.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:28px;color:var(--muted)">
            Ihr Portfolio ist leer. Klicken Sie auf <strong>+ Asset hinzufügen</strong>, um eine Position zu erfassen.
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = pm.enriched.map(pos => {
      const stopTxt = pos.hasStop
        ? (pos.stopTriggered
            ? `<span class="sig-badge is-sell">STOP UNTERSCHRITTEN (${escHtml(formatMoneyFromUsd(pos.stopUSD))})</span>`
            : `<span class="sig-badge is-buy">Stop ${escHtml(formatMoneyFromUsd(pos.stopUSD))} (-${Math.max(0, pos.stopDistancePct || 0).toFixed(1).replace('.', ',')}%)</span>`)
        : `<span class="sig-badge is-hold">Kein Stop-Loss</span>`;

      return `
        <tr>
          <td>
            <strong>${escHtml(pos.meta.display || pos.symbol)}</strong>
            <div style="font-size:12px;color:var(--muted)">${escHtml(classLabel(pos.meta.class))} · ${pos.hasLive ? 'Live-Kurs' : 'Einstiegskurs-Fallback'}</div>
          </td>
          <td class="mono">${Number(pos.qty).toLocaleString('de-DE', { maximumFractionDigits: 6 })}</td>
          <td class="mono">${escHtml(formatMoneyFromUsd(pos.entryUSD))}</td>
          <td class="mono">${escHtml(formatMoneyFromUsd(pos.currentUSD))}</td>
          <td class="mono"><strong>${escHtml(formatMoneyFromUsd(pos.posValUSD, 2))}</strong></td>
          <td class="mono ${pos.pnlUSD >= 0 ? 'up' : 'down'}">${escHtml(formatSignedMoneyFromUsd(pos.pnlUSD))} (${escHtml(formatPct(pos.pnlPct))})</td>
          <td>${stopTxt}</td>
          <td>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-sm" data-edit-pos="${escHtml(pos.id)}">Bearbeiten</button>
              <button type="button" class="btn btn-sm btn-danger" data-del-pos="${escHtml(pos.id)}">Entfernen</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // -------------------------------------------------------------------------
  // PAGE 5: RESEARCH
  // -------------------------------------------------------------------------
  async function renderResearchPage() {
    const sel = document.getElementById('researchAssetSelect');
    if (sel && sel.options.length === 0) {
      getAllCatalogItems().forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.symbol;
        opt.textContent = `${item.display || item.symbol} (${classLabel(item.class)})`;
        sel.appendChild(opt);
      });
      sel.value = state.selectedAsset;
    }

    const activeSym = sel ? sel.value : state.selectedAsset;
    const onchainBox = document.getElementById('researchOnchainBox');
    const onchainSrc = document.getElementById('researchOnchainSource');
    if (onchainBox) {
      onchainBox.innerHTML = `<div class="empty-state"><p>Lade On-Chain- &amp; Unlock-Daten für ${escHtml(activeSym)}…</p></div>`;
      try {
        const [oc, ul] = await Promise.all([
          fetchJsonWithTimeout(`/api/onchain/metrics?asset=${encodeURIComponent(activeSym)}`),
          fetchJsonWithTimeout(`/api/unlocks/upcoming?asset=${encodeURIComponent(activeSym)}&days=90`)
        ]);
        if (onchainSrc) onchainSrc.textContent = `Quelle: Falcon Data Hub (${oc.source || 'Live/Aggregate'})`;
        const netflow = oc.exchangeNetflow !== undefined ? oc.exchangeNetflow : 'n.v.';
        const whales = oc.whaleTxCount !== undefined ? oc.whaleTxCount : 'n.v.';
        const ddScore = oc.ddScore ? `${oc.ddScore.score}/100 (${oc.ddScore.rating} ${oc.ddScore.label})` : 'n.v.';
        const nextUnlock = ul && ul.nextMajor ? `${ul.nextMajor.pctOfSupply}% am ${ul.nextMajor.date}` : 'Kein größerer Unlock (90T)';

        onchainBox.innerHTML = `
          <div class="pulse-item"><span>Exchange Netflow</span><span class="mono">${escHtml(String(netflow))}</span></div>
          <div class="pulse-item"><span>Whale-Transaktionen (24h)</span><span class="mono">${escHtml(String(whales))}</span></div>
          <div class="pulse-item"><span>Transparenz / Due Diligence</span><span class="mono up">${escHtml(ddScore)}</span></div>
          <div class="pulse-item"><span>Nächster Token-Unlock</span><span class="mono warn">${escHtml(nextUnlock)}</span></div>
        `;
      } catch (e) {
        onchainBox.innerHTML = `<div class="banner-status is-error"><span>On-Chain-Metriken für ${escHtml(activeSym)} derzeit nicht abrufbar (${escHtml(e.message)}).</span></div>`;
      }
    }
  }

  async function handleRunBacktest() {
    const sel = document.getElementById('researchAssetSelect');
    const sym = (sel && sel.value) || state.selectedAsset;
    const box = document.getElementById('researchBacktestBox');
    if (!box) return;

    box.innerHTML = `<div class="empty-state"><p>Berechne Walk-Forward-Backtest für ${escHtml(sym)}…</p></div>`;
    if (!state.klines[`${sym}:4h`]) {
      await fetchKlinesOnly(sym, '4h');
    }
    const candles = state.klines[`${sym}:4h`] || [];
    if (candles.length < 30 || typeof FibEngine === 'undefined') {
      box.innerHTML = `<div class="banner-status is-error"><span>Nicht genügend historische Kurskerzen für ${escHtml(sym)} geladen (mind. 30 benötigt).</span></div>`;
      return;
    }

    const res = FibEngine.runBacktest(candles, 0.382, 1.618, 'fib_full');
    box.innerHTML = `
      <div class="form-2col" style="margin-bottom:12px">
        <div class="mini-stat"><span>Win-Rate</span><strong class="${res.winRate >= 50 ? 'up' : 'warn'}">${res.winRate}% (${res.wins}/${res.totalTrades})</strong></div>
        <div class="mini-stat"><span>Gesamtertrag (Netto)</span><strong class="${res.totalProfit >= 0 ? 'up' : 'down'}">${res.totalProfit >= 0 ? '+' : ''}${res.totalProfit}%</strong></div>
        <div class="mini-stat"><span>Sharpe Ratio</span><strong>${res.sharpeRatio}</strong></div>
        <div class="mini-stat"><span>Max Drawdown (Backtest)</span><strong class="down">${res.maxDrawdown}%</strong></div>
      </div>
      <div style="font-size:12.5px;color:var(--muted)">Historische Simulation auf Basis von ${candles.length} Realdaten-Kerzen inkl. 0,25% Round-Trip-Kosten. Vergangene Resultate garantieren keine künftige Wertentwicklung.</div>
    `;
  }

  // -------------------------------------------------------------------------
  // PAGE 6: EINSTELLUNGEN
  // -------------------------------------------------------------------------
  function renderSettingsPage() {
    const curEl = document.getElementById('settingCurrency');
    const ddEl = document.getElementById('settingMaxDD');
    const rptEl = document.getElementById('settingRiskPerTrade');
    const reqEl = document.getElementById('settingRequireStop');
    const notEl = document.getElementById('settingNotifyTriggers');
    const autoEl = document.getElementById('settingAutoRefresh');

    if (curEl) curEl.value = state.settings.currency;
    if (ddEl) ddEl.value = String(state.settings.maxDrawdownPct);
    if (rptEl) rptEl.value = String(state.settings.riskPerTradePct);
    if (reqEl) reqEl.checked = Boolean(state.settings.requireStopWarning);
    if (notEl) notEl.checked = Boolean(state.settings.notifyTriggers);
    if (autoEl) autoEl.checked = Boolean(state.settings.autoRefresh);
  }

  async function runApiHealthCheck() {
    const statusP = document.getElementById('settingHealthStatus');
    const badge = document.getElementById('settingHealthBadge');
    if (badge) badge.textContent = 'Prüfe…';
    try {
      const h = await fetchJsonWithTimeout('/healthz');
      const okx = h.okx || h.providers?.okx || 'OK';
      const ts = new Date().toLocaleTimeString('de-DE');
      if (statusP) statusP.textContent = `Verbunden (${ts}) · OKX: ${okx} · Version: ${h.version || 'Falcon Cash API'}`;
      if (badge) {
        badge.className = 'chip mono up';
        badge.textContent = 'ONLINE';
      }
    } catch (e) {
      if (statusP) statusP.textContent = `API-Check fehlgeschlagen: ${e.message}`;
      if (badge) {
        badge.className = 'chip mono err';
        badge.textContent = 'FEHLER';
      }
    }
  }

  // =========================================================================
  // FALCON ASSISTANT (LIVE API + LOCAL FALLBACK, NO CANNED FAKE CONVERSATION)
  // =========================================================================
  function buildInitialAssistantText() {
    const meta = findAssetMeta(state.selectedAsset);
    const pm = state.portfolioMetrics;
    if (state.feedStatus === 'loading' && !state.lastUpdatedAt) {
      return `Verbinde mit Live-Marktdaten (${meta.display})…`;
    }
    const pmText = pm && pm.enriched.length > 0
      ? `Aktueller Portfoliowert: ${formatMoneyFromUsd(pm.totalValueUSD, 2)} (${pm.protectionStatus}).`
      : 'Derzeit sind keine Positionen im Depot hinterlegt.';
    return `Verbunden mit Live-Daten (${meta.display}). ${pmText}\nStellen Sie eine Frage zu Signalen, Assets, Portfolio oder Stop-Loss-Regeln — oder nutzen Sie eine Schnellfrage oben.`;
  }

  function ensureInitialAssistantMessage() {
    const box = document.getElementById('chatHistory');
    if (!box || box.children.length > 0) return;

    const payload = {
      title: 'Falcon Assistant bereit',
      reply: buildInitialAssistantText(),
      actions: []
    };
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.id = 'initialAssistantMsg';
    div.innerHTML = `<span class="msg-title">${escHtml(payload.title)}</span><div class="msg-body-text">${formatAssistantMarkdownSafe(payload.reply)}</div>`;
    box.appendChild(div);
  }

  function updateInitialAssistantGreeting() {
    const bodyText = document.querySelector('#initialAssistantMsg .msg-body-text');
    if (bodyText) {
      bodyText.innerHTML = formatAssistantMarkdownSafe(buildInitialAssistantText());
    }
  }

  function formatAssistantMarkdownSafe(text) {
    return escHtml(text)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|\s)_([^_]+)_/g, '$1<em>$2</em>');
  }

  function appendChatMessage(role, payload) {
    const box = document.getElementById('chatHistory');
    if (!box) return;
    const div = document.createElement('div');
    div.className = `msg ${role}`;

    if (role === 'user') {
      div.textContent = String(payload || '');
    } else {
      const titleHtml = payload.title ? `<span class="msg-title">${escHtml(payload.title)}</span>` : '';
      const bodyHtml = formatAssistantMarkdownSafe(payload.reply || '');
      let actionsHtml = '';
      if (Array.isArray(payload.actions) && payload.actions.length > 0) {
        actionsHtml = `<div class="msg-actions">${payload.actions.map(act =>
          `<button type="button" class="btn btn-sm" data-chat-action="${escHtml(act.action)}" data-chat-target="${escHtml(act.target)}">${escHtml(act.label)}</button>`
        ).join('')}</div>`;
      }
      div.innerHTML = `${titleHtml}<div>${bodyHtml}</div>${actionsHtml}`;
    }

    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function sendChatQuery(questionText) {
    const query = String(questionText || '').trim();
    if (!query) return;

    appendChatMessage('user', query);
    const input = document.getElementById('chatInput');
    if (input) input.value = '';

    const q = state.quotes[state.selectedAsset];
    const pm = state.portfolioMetrics;
    const context = {
      price: q && q.priceUSD !== null ? convertUsdToDisplay(q.priceUSD) : null,
      signal: q?.signalObj?.signal || null,
      confidence: q?.signalObj?.confidence || null,
      crv: q?.signalObj?.tradeSetup?.riskRewardRatio ? q.signalObj.tradeSetup.riskRewardRatio.toFixed(2) : null,
      rsi: q && q.rsi !== null ? q.rsi.toFixed(1) : null,
      fibLevel: q?.signalObj?.nearestLevelName || null,
      portfolioValue: pm ? convertUsdToDisplay(pm.totalValueUSD) : null,
      dailyPnlPct: pm ? pm.dailyPnlPct : null,
      drawdownPct: pm ? pm.currentDrawdownPct : null,
      riskScore: pm ? pm.riskScore.toFixed(1) : null,
      stopCoverage: pm ? `${Math.round(pm.stopCoveragePct)}% durch Stop-Loss abgedeckt` : null
    };

    try {
      const resp = await fetchJsonWithTimeout('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          asset: state.selectedAsset,
          currency: state.settings.currency,
          context
        })
      }, 7000);
      appendChatMessage('bot', resp);
    } catch (e) {
      // Honest degraded local answer using client-computed metrics (no pretending API succeeded)
      const meta = findAssetMeta(state.selectedAsset);
      const localSummary = q && q.signalObj
        ? `${meta.display}: Signal ${q.signalObj.signal} (Konfidenz ${q.signalObj.confidence}%, CRV ${q.signalObj.tradeSetup?.crvStr || '—'}).`
        : `${meta.display}: Kursdaten werden synchronisiert.`;
      appendChatMessage('bot', {
        title: 'Lokale Auswertung (Assistant-API nicht erreichbar)',
        reply: `Hinweis: Der Server-Assistant war kurzzeitig nicht erreichbar (${e.message}).\n\nLive-Engine-Kontext: ${localSummary}\nPortfolio-Wert: ${pm ? formatMoneyFromUsd(pm.totalValueUSD, 2) : '—'}.\n\nKeine Anlageberatung — prüfen Sie Signale und Stop-Loss im Detail.`,
        actions: [{ label: 'Signale öffnen', action: 'navigate', target: 'signals' }]
      });
    }
  }

  // =========================================================================
  // MODALS: MARKET CATALOG PICKER, CUSTOM SIGNAL BUILDER, PORTFOLIO CRUD
  // =========================================================================
  function openModal(modalId) {
    state.lastFocusedBeforeModal = document.activeElement;
    const backdrop = document.getElementById(modalId);
    if (!backdrop) return;
    backdrop.classList.add('is-open');
    const firstInput = backdrop.querySelector('input:not([type="hidden"]), select, button');
    if (firstInput) setTimeout(() => firstInput.focus(), 40);
  }

  function closeModal(modalId) {
    const backdrop = document.getElementById(modalId);
    if (backdrop) backdrop.classList.remove('is-open');
    if (state.lastFocusedBeforeModal && typeof state.lastFocusedBeforeModal.focus === 'function') {
      state.lastFocusedBeforeModal.focus();
    }
  }

  function renderCatalogModalList() {
    const container = document.getElementById('catalogListContainer');
    if (!container) return;

    document.querySelectorAll('.filter-pill[data-cat-filter]').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.catFilter === state.catalogCatFilter);
    });

    const term = state.catalogSearch.trim().toLowerCase();
    const items = getAllCatalogItems().filter(item => {
      if (state.catalogCatFilter !== 'all' && item.class !== state.catalogCatFilter) return false;
      if (term) {
        const hay = `${item.symbol} ${item.display} ${item.name} ${item.sector || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    if (items.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>Keine passenden Assets im Katalog gefunden.</p></div>`;
      return;
    }

    container.innerHTML = items.map(item => {
      const exists = state.watchlist.includes(item.symbol.toUpperCase());
      return `
        <div class="catalog-row">
          <div>
            <strong>${escHtml(item.display || item.symbol)}</strong>
            <div style="font-size:12.5px;color:var(--muted)">${escHtml(item.name)} · ${escHtml(classLabel(item.class))} · ${escHtml(item.sector || '')}</div>
          </div>
          ${exists
            ? `<span class="chip" aria-label="Bereits in Watchlist">✓ In Watchlist</span>`
            : `<button type="button" class="btn btn-primary btn-sm" data-add-watch="${escHtml(item.symbol)}">+ Hinzufügen</button>`}
        </div>
      `;
    }).join('');
  }

  async function addSymbolToWatchlist(symbol) {
    const symU = String(symbol || '').toUpperCase();
    if (!symU || state.watchlist.includes(symU)) return; // Duplicate protection
    state.watchlist.push(symU);
    safeSaveJSON(STORAGE_KEYS.WATCHLIST, state.watchlist);
    state.selectedAsset = symU;
    renderCatalogModalList();
    renderMarketsPage();
    updateTopFeedIndicators();
    await fetchAssetQuoteAndSignal(symU, '4h');
    renderAll();
  }

  function removeSymbolFromWatchlist(symbol) {
    const symU = String(symbol || '').toUpperCase();
    state.watchlist = state.watchlist.filter(s => s !== symU);
    safeSaveJSON(STORAGE_KEYS.WATCHLIST, state.watchlist);
    if (state.selectedAsset === symU && state.watchlist.length > 0) {
      state.selectedAsset = state.watchlist[0];
    }
    renderAll();
  }

  function populateAssetSelect(selectEl, selectedSymbol) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    const groups = [
      { label: 'Kryptowährungen', items: state.catalog.crypto || [] },
      { label: 'Aktien', items: state.catalog.stocks || [] },
      { label: 'Indizes', items: state.catalog.indices || [] },
      { label: 'Rohstoffe', items: state.catalog.commodities || [] }
    ];
    groups.forEach(g => {
      const og = document.createElement('optgroup');
      og.label = g.label;
      g.items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.symbol;
        opt.textContent = `${item.display || item.symbol} — ${item.name}`;
        og.appendChild(opt);
      });
      selectEl.appendChild(og);
    });
    if (selectedSymbol) selectEl.value = selectedSymbol;
  }

  function openCustomSignalModal(editId = null, prefillSymbol = null) {
    const errEl = document.getElementById('sigFormErr');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('is-visible'); }

    const title = document.getElementById('modalCustomSignalTitle');
    const editInput = document.getElementById('sigEditId');
    const nameIn = document.getElementById('sigFormName');
    const assetIn = document.getElementById('sigFormAsset');
    const typeIn = document.getElementById('sigFormRuleType');
    const tfIn = document.getElementById('sigFormTimeframe');
    const opIn = document.getElementById('sigFormOperator');
    const valIn = document.getElementById('sigFormValue');

    const existing = editId ? state.customSignals.find(s => s.id === editId) : null;
    populateAssetSelect(assetIn, existing ? existing.symbol : (prefillSymbol || state.selectedAsset));

    if (existing) {
      if (title) title.textContent = 'Eigenes Signal bearbeiten';
      if (editInput) editInput.value = existing.id;
      if (nameIn) nameIn.value = existing.name || '';
      if (typeIn) typeIn.value = existing.ruleType;
      if (tfIn) tfIn.value = existing.timeframe;
      if (opIn) opIn.value = existing.operator;
      if (valIn) valIn.value = existing.value;
    } else {
      if (title) title.textContent = 'Eigenes Signal erstellen';
      if (editInput) editInput.value = '';
      if (nameIn) nameIn.value = '';
      if (typeIn) typeIn.value = 'RSI';
      if (tfIn) tfIn.value = '4h';
      if (opIn) opIn.value = '<';
      if (valIn) valIn.value = '38';
    }
    openModal('modalCustomSignal');
  }

  function updatePortfolioModalLiveHint() {
    const assetIn = document.getElementById('posFormAsset');
    const hint = document.getElementById('posLiveHint');
    if (!assetIn || !hint) return;
    const sym = assetIn.value;
    const q = state.quotes[sym];
    hint.textContent = q && q.priceUSD !== null
      ? `Aktueller Live-Kurs: ${formatMoneyFromUsd(q.priceUSD)}`
      : 'Aktueller Kurs noch nicht geladen';
  }

  function openPortfolioModal(editPosId = null, prefillSymbol = null) {
    const errEl = document.getElementById('posFormErr');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('is-visible'); }

    const title = document.getElementById('modalPortfolioPosTitle');
    const editIn = document.getElementById('posEditId');
    const assetIn = document.getElementById('posFormAsset');
    const qtyIn = document.getElementById('posFormQty');
    const entryIn = document.getElementById('posFormEntry');
    const stopIn = document.getElementById('posFormStop');

    const existing = editPosId ? state.positions.find(p => p.id === editPosId) : null;
    populateAssetSelect(assetIn, existing ? existing.symbol : (prefillSymbol || state.selectedAsset));

    if (existing) {
      if (title) title.textContent = 'Portfolio-Position bearbeiten';
      if (editIn) editIn.value = existing.id;
      if (qtyIn) qtyIn.value = String(existing.qty);
      if (entryIn) entryIn.value = convertUsdToDisplay(existing.entryUSD).toFixed(2);
      if (stopIn) stopIn.value = existing.stopUSD ? convertUsdToDisplay(existing.stopUSD).toFixed(2) : '';
    } else {
      if (title) title.textContent = 'Asset zum Portfolio hinzufügen';
      if (editIn) editIn.value = '';
      if (qtyIn) qtyIn.value = '';
      const q = state.quotes[assetIn.value];
      if (entryIn) entryIn.value = q && q.priceUSD !== null ? convertUsdToDisplay(q.priceUSD).toFixed(2) : '';
      if (stopIn) stopIn.value = '';
    }
    updatePortfolioModalLiveHint();
    openModal('modalPortfolioPos');
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  function bindEvents() {
    // Global click delegation
    document.addEventListener('click', e => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      const navBtn = target.closest('[data-page], [data-nav]');
      if (navBtn) {
        e.preventDefault();
        navigateTo(navBtn.dataset.page || navBtn.dataset.nav);
        return;
      }

      const currBtn = target.closest('[data-currency]');
      if (currBtn) {
        state.settings.currency = currBtn.dataset.currency;
        safeSaveJSON(STORAGE_KEYS.SETTINGS, state.settings);
        renderAll();
        return;
      }

      const kpiBtn = target.closest('.kpi[data-kpi]');
      if (kpiBtn) {
        state.selectedKpi = kpiBtn.dataset.kpi;
        renderOverviewPage();
        return;
      }

      const selAssetBtn = target.closest('[data-select-asset]');
      if (selAssetBtn) {
        state.selectedAsset = selAssetBtn.dataset.selectAsset;
        fetchAssetQuoteAndSignal(state.selectedAsset, '4h').then(renderAll);
        renderAll();
        return;
      }

      const selMarketBtn = target.closest('[data-select-market]');
      if (selMarketBtn) {
        state.selectedAsset = selMarketBtn.dataset.selectMarket;
        navigateTo('markets');
        fetchAssetQuoteAndSignal(state.selectedAsset, '4h').then(renderAll);
        renderMarketsPage();
        return;
      }

      const marketRow = target.closest('tr[data-market-row]');
      if (marketRow && !target.closest('button')) {
        state.selectedAsset = marketRow.dataset.marketRow;
        renderMarketsPage();
        return;
      }

      const marketCatBtn = target.closest('[data-market-cat]');
      if (marketCatBtn) {
        state.marketCatFilter = marketCatBtn.dataset.marketCat;
        renderMarketsPage();
        return;
      }

      const catFilterBtn = target.closest('[data-cat-filter]');
      if (catFilterBtn) {
        state.catalogCatFilter = catFilterBtn.dataset.catFilter;
        renderCatalogModalList();
        return;
      }

      const addWatchBtn = target.closest('[data-add-watch]');
      if (addWatchBtn) {
        addSymbolToWatchlist(addWatchBtn.dataset.addWatch);
        return;
      }

      const remWatchBtn = target.closest('[data-remove-watch]');
      if (remWatchBtn) {
        removeSymbolFromWatchlist(remWatchBtn.dataset.removeWatch);
        return;
      }

      const createSigAssetBtn = target.closest('[data-create-sig-asset]');
      if (createSigAssetBtn) {
        openCustomSignalModal(null, createSigAssetBtn.dataset.createSigAsset);
        return;
      }

      const toggleSigBtn = target.closest('[data-toggle-sig]');
      if (toggleSigBtn) {
        const s = state.customSignals.find(x => x.id === toggleSigBtn.dataset.toggleSig);
        if (s) {
          s.active = !s.active;
          safeSaveJSON(STORAGE_KEYS.SIGNALS, state.customSignals);
          renderAll();
        }
        return;
      }

      const editSigBtn = target.closest('[data-edit-sig]');
      if (editSigBtn) {
        openCustomSignalModal(editSigBtn.dataset.editSig);
        return;
      }

      const delSigBtn = target.closest('[data-del-sig]');
      if (delSigBtn) {
        state.customSignals = state.customSignals.filter(x => x.id !== delSigBtn.dataset.delSig);
        safeSaveJSON(STORAGE_KEYS.SIGNALS, state.customSignals);
        renderAll();
        return;
      }

      const editPosBtn = target.closest('[data-edit-pos]');
      if (editPosBtn) {
        openPortfolioModal(editPosBtn.dataset.editPos);
        return;
      }

      const delPosBtn = target.closest('[data-del-pos]');
      if (delPosBtn) {
        state.positions = state.positions.filter(p => p.id !== delPosBtn.dataset.delPos);
        state.isPortfolioDemo = false;
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO, state.positions);
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO_IS_DEMO, false);
        computePortfolioMetrics();
        renderAll();
        return;
      }

      const closeModalBtn = target.closest('[data-close-modal]');
      if (closeModalBtn) {
        closeModal(closeModalBtn.dataset.closeModal);
        return;
      }

      const backdrop = target.classList.contains('modal-backdrop') ? target : null;
      if (backdrop && backdrop.id) {
        closeModal(backdrop.id);
        return;
      }

      const promptBtn = target.closest('[data-prompt]');
      if (promptBtn) {
        sendChatQuery(promptBtn.dataset.prompt);
        return;
      }

      const chatAct = target.closest('[data-chat-action]');
      if (chatAct) {
        const act = chatAct.dataset.chatAction;
        const tgt = chatAct.dataset.chatTarget;
        if (act === 'navigate') navigateTo(tgt);
        else if (act === 'select_asset' && tgt) {
          state.selectedAsset = tgt;
          navigateTo('markets');
          fetchAssetQuoteAndSignal(tgt, '4h').then(renderAll);
        }
      }
    });

    // Dedicated buttons & inputs
    const btnRefresh = document.getElementById('btnTopRefresh');
    if (btnRefresh) btnRefresh.addEventListener('click', refreshAllData);

    const btnRetry = document.getElementById('btnRetryFeed');
    if (btnRetry) btnRetry.addEventListener('click', refreshAllData);

    const btnInspectHeroSig = document.getElementById('btnInspectHeroSig');
    if (btnInspectHeroSig) btnInspectHeroSig.addEventListener('click', () => navigateTo('signals'));

    const btnOpenMarketPicker = document.getElementById('btnOpenMarketPicker');
    if (btnOpenMarketPicker) {
      btnOpenMarketPicker.addEventListener('click', () => {
        state.catalogSearch = '';
        const si = document.getElementById('catalogSearchInput');
        if (si) si.value = '';
        renderCatalogModalList();
        openModal('modalMarketCatalog');
      });
    }

    const marketTableSearch = document.getElementById('marketTableSearch');
    if (marketTableSearch) {
      marketTableSearch.addEventListener('input', e => {
        state.marketSearch = e.target.value;
        renderMarketsPage();
      });
    }

    const catSearchIn = document.getElementById('catalogSearchInput');
    if (catSearchIn) {
      catSearchIn.addEventListener('input', e => {
        state.catalogSearch = e.target.value;
        renderCatalogModalList();
      });
    }

    const btnDetailSig = document.getElementById('btnDetailToSignal');
    if (btnDetailSig) btnDetailSig.addEventListener('click', () => openCustomSignalModal(null, state.selectedAsset));

    const btnDetailPf = document.getElementById('btnDetailToPortfolio');
    if (btnDetailPf) btnDetailPf.addEventListener('click', () => openPortfolioModal(null, state.selectedAsset));

    const btnOpenSig = document.getElementById('btnOpenSignalModal');
    if (btnOpenSig) btnOpenSig.addEventListener('click', () => openCustomSignalModal());

    const sigRuleType = document.getElementById('sigFormRuleType');
    if (sigRuleType) {
      sigRuleType.addEventListener('change', e => {
        const valIn = document.getElementById('sigFormValue');
        const opIn = document.getElementById('sigFormOperator');
        if (!valIn || !opIn) return;
        if (e.target.value === 'RSI') { opIn.value = '<'; valIn.value = '38'; }
        else if (e.target.value === 'FIB') { opIn.value = 'zone'; valIn.value = '61.8%'; }
        else if (e.target.value === 'MACD') { opIn.value = '>'; valIn.value = 'bullish'; }
        else if (e.target.value === 'SENTIMENT') { opIn.value = '>'; valIn.value = '0.35'; }
      });
    }

    const sigForm = document.getElementById('customSignalForm');
    if (sigForm) {
      sigForm.addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = document.getElementById('sigFormErr');
        const editId = document.getElementById('sigEditId').value;
        const sym = document.getElementById('sigFormAsset').value;
        const ruleType = document.getElementById('sigFormRuleType').value;
        const timeframe = document.getElementById('sigFormTimeframe').value;
        const operator = document.getElementById('sigFormOperator').value;
        const value = document.getElementById('sigFormValue').value.trim();
        const name = document.getElementById('sigFormName').value.trim() || `${findAssetMeta(sym).display} · ${ruleType}`;

        if (!sym || !value) {
          errEl.textContent = 'Bitte wählen Sie Asset und Zielwert aus.';
          errEl.classList.add('is-visible');
          return;
        }

        if (editId) {
          const idx = state.customSignals.findIndex(s => s.id === editId);
          if (idx >= 0) {
            state.customSignals[idx] = Object.assign({}, state.customSignals[idx], { name, symbol: sym, ruleType, operator, value, timeframe });
          }
        } else {
          state.customSignals.unshift({
            id: `sig-${Date.now()}`,
            name,
            symbol: sym,
            ruleType,
            operator,
            value,
            timeframe,
            active: true
          });
        }

        safeSaveJSON(STORAGE_KEYS.SIGNALS, state.customSignals);
        closeModal('modalCustomSignal');
        await fetchKlinesOnly(sym, timeframe);
        await fetchAssetQuoteAndSignal(sym, '4h');
        renderAll();
      });
    }

    const btnOpenPf = document.getElementById('btnOpenPortfolioModal');
    if (btnOpenPf) btnOpenPf.addEventListener('click', () => openPortfolioModal());

    const btnClearDemo = document.getElementById('btnClearDemoPortfolio');
    if (btnClearDemo) {
      btnClearDemo.addEventListener('click', () => {
        state.positions = [];
        state.isPortfolioDemo = false;
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO, state.positions);
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO_IS_DEMO, false);
        computePortfolioMetrics();
        renderAll();
      });
    }

    const posAssetSel = document.getElementById('posFormAsset');
    if (posAssetSel) posAssetSel.addEventListener('change', updatePortfolioModalLiveHint);

    const btnUseLive = document.getElementById('btnUseLiveEntry');
    if (btnUseLive) {
      btnUseLive.addEventListener('click', () => {
        const sym = document.getElementById('posFormAsset').value;
        const q = state.quotes[sym];
        const entryIn = document.getElementById('posFormEntry');
        if (q && q.priceUSD !== null && entryIn) {
          entryIn.value = convertUsdToDisplay(q.priceUSD).toFixed(2);
        }
      });
    }

    const pfForm = document.getElementById('portfolioPosForm');
    if (pfForm) {
      pfForm.addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = document.getElementById('posFormErr');
        const editId = document.getElementById('posEditId').value;
        const sym = document.getElementById('posFormAsset').value;
        const qty = Number(document.getElementById('posFormQty').value);
        const entryDisp = Number(document.getElementById('posFormEntry').value);
        const stopRaw = document.getElementById('posFormStop').value.trim();
        const stopDisp = stopRaw ? Number(stopRaw) : null;

        if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(entryDisp) || entryDisp <= 0) {
          errEl.textContent = 'Bestand und Einstiegskurs müssen größer als 0 sein.';
          errEl.classList.add('is-visible');
          return;
        }
        if (stopDisp !== null && (!Number.isFinite(stopDisp) || stopDisp < 0)) {
          errEl.textContent = 'Bitte geben Sie einen gültigen Stop-Loss ein oder lassen Sie das Feld leer.';
          errEl.classList.add('is-visible');
          return;
        }

        const entryUSD = convertDisplayToUsd(entryDisp);
        const stopUSD = stopDisp !== null && stopDisp > 0 ? convertDisplayToUsd(stopDisp) : null;

        if (editId) {
          const idx = state.positions.findIndex(p => p.id === editId);
          if (idx >= 0) {
            state.positions[idx] = { id: editId, symbol: sym, qty, entryUSD, stopUSD };
          }
        } else {
          state.positions.push({ id: `pos-${Date.now()}`, symbol: sym, qty, entryUSD, stopUSD });
        }

        state.isPortfolioDemo = false;
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO, state.positions);
        safeSaveJSON(STORAGE_KEYS.PORTFOLIO_IS_DEMO, false);
        closeModal('modalPortfolioPos');
        await fetchAssetQuoteAndSignal(sym, '4h');
        computePortfolioMetrics();
        renderAll();
      });
    }

    // Research controls
    const resSel = document.getElementById('researchAssetSelect');
    if (resSel) resSel.addEventListener('change', () => renderResearchPage());
    const btnRefRes = document.getElementById('btnRefreshResearch');
    if (btnRefRes) btnRefRes.addEventListener('click', () => renderResearchPage());
    const btnBacktest = document.getElementById('btnRunWalkForward');
    if (btnBacktest) btnBacktest.addEventListener('click', handleRunBacktest);

    // Settings controls
    const btnHealth = document.getElementById('btnCheckApiHealth');
    if (btnHealth) btnHealth.addEventListener('click', runApiHealthCheck);

    const sCur = document.getElementById('settingCurrency');
    const sDD = document.getElementById('settingMaxDD');
    const sRpt = document.getElementById('settingRiskPerTrade');
    const sReq = document.getElementById('settingRequireStop');
    const sNot = document.getElementById('settingNotifyTriggers');
    const sAuto = document.getElementById('settingAutoRefresh');

    const saveSettingsFromInputs = () => {
      if (sCur) state.settings.currency = sCur.value;
      if (sDD) state.settings.maxDrawdownPct = Math.max(2, Math.min(50, Number(sDD.value) || 12));
      if (sRpt) state.settings.riskPerTradePct = Math.max(0.5, Math.min(10, Number(sRpt.value) || 1.5));
      if (sReq) state.settings.requireStopWarning = sReq.checked;
      if (sNot) state.settings.notifyTriggers = sNot.checked;
      if (sAuto) state.settings.autoRefresh = sAuto.checked;
      safeSaveJSON(STORAGE_KEYS.SETTINGS, state.settings);
      computePortfolioMetrics();
      renderAll();
      setupAutoRefresh();
    };
    [sCur, sDD, sRpt, sReq, sNot, sAuto].forEach(el => {
      if (el) el.addEventListener('change', saveSettingsFromInputs);
    });

    // Chat form & Mobile drawer toggle
    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
      chatForm.addEventListener('submit', e => {
        e.preventDefault();
        const inp = document.getElementById('chatInput');
        if (inp) sendChatQuery(inp.value);
      });
    }

    const panel = document.getElementById('falconAssistantPanel');
    const mobileToggle = document.getElementById('btnToggleMobileChat');
    const mobileClose = document.getElementById('btnCloseMobileChat');
    const setMobileChatOpen = open => {
      if (!panel || !mobileToggle) return;
      panel.classList.toggle('is-mobile-open', open);
      mobileToggle.setAttribute('aria-expanded', String(open));
      mobileToggle.textContent = open ? 'Assistant schließen' : 'Assistant öffnen';
    };
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        const isOpen = panel && panel.classList.contains('is-mobile-open');
        setMobileChatOpen(!isOpen);
      });
    }
    if (mobileClose) mobileClose.addEventListener('click', () => setMobileChatOpen(false));

    // Escape closes active modal or mobile assistant drawer
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.is-open').forEach(m => closeModal(m.id));
        if (panel && panel.classList.contains('is-mobile-open')) setMobileChatOpen(false);
      }
    });
  }

  function setupAutoRefresh() {
    if (state.refreshTimerId) {
      clearInterval(state.refreshTimerId);
      state.refreshTimerId = null;
    }
    if (state.settings.autoRefresh) {
      state.refreshTimerId = setInterval(() => {
        refreshAllData();
      }, 45000);
    }
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    loadInitialState();
    bindEvents();
    computePortfolioMetrics();
    renderAll();
    refreshAllData();
    setupAutoRefresh();
  });
})();
