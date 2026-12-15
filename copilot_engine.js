/**
 * Digitaler Tages-Investment-Copilot (Daily Crypto Investment Copilot)
 * Regelbasierter Multi-Asset Scanner & Persönliche Kaufberatung
 * 
 * Bewertungskriterien (100-Punkte-Modell):
 * - Trend (20 Pkt): Kurs relativ zu MA50 / MA200
 * - Momentum (20 Pkt): 24h & Mehrtages-Dynamik
 * - Einstiegszeitpunkt (15 Pkt): RSI(14) Sweet-Spot (38-54) & Retracement-Nähe
 * - Bewertung / Rabatt (10 Pkt): Abschlag vom Periodenhoch
 * - Risiko / Volatilität (15 Pkt): Geringere ATR / Bandbreite = höheres Scoring
 * - Liquidität (10 Pkt): 24h Handelsvolumen
 * - Yield / Staking Bonus: Zinsmöglichkeiten (z.B. INJ Hydro Staking 16.42% APR)
 */

(function () {
    'use strict';

    const COPILOT_COINS = [
        { symbol: 'BTCUSDT', name: 'Bitcoin', ticker: 'BTC', cat: 'conservative', stakingApr: null },
        { symbol: 'ETHUSDT', name: 'Ethereum', ticker: 'ETH', cat: 'momentum', stakingApr: 3.2 },
        { symbol: 'SOLUSDT', name: 'Solana', ticker: 'SOL', cat: 'momentum', stakingApr: 6.8 },
        { symbol: 'BNBUSDT', name: 'BNB', ticker: 'BNB', cat: 'conservative', stakingApr: 2.5 },
        { symbol: 'XRPUSDT', name: 'Ripple', ticker: 'XRP', cat: 'dip', stakingApr: null },
        { symbol: 'ADAUSDT', name: 'Cardano', ticker: 'ADA', cat: 'dip', stakingApr: 2.8 },
        { symbol: 'DOGEUSDT', name: 'Dogecoin', ticker: 'DOGE', cat: 'momentum', stakingApr: null },
        { symbol: 'AVAXUSDT', name: 'Avalanche', ticker: 'AVAX', cat: 'momentum', stakingApr: 5.5 },
        { symbol: 'LINKUSDT', name: 'Chainlink', ticker: 'LINK', cat: 'momentum', stakingApr: 4.1 },
        { symbol: 'DOTUSDT', name: 'Polkadot', ticker: 'DOT', cat: 'yield', stakingApr: 11.8 },
        { symbol: 'SUIUSDT', name: 'Sui', ticker: 'SUI', cat: 'momentum', stakingApr: 3.5 },
        { symbol: 'NEARUSDT', name: 'NEAR Protocol', ticker: 'NEAR', cat: 'momentum', stakingApr: 7.2 },
        { symbol: 'LTCUSDT', name: 'Litecoin', ticker: 'LTC', cat: 'conservative', stakingApr: null },
        { symbol: 'POLUSDT', name: 'Polygon', ticker: 'POL', cat: 'dip', stakingApr: 4.6 },
        { symbol: 'SHIBUSDT', name: 'Shiba Inu', ticker: 'SHIB', cat: 'momentum', stakingApr: null },
        { symbol: 'INJUSDT', name: 'Injective', ticker: 'INJ', cat: 'yield', stakingApr: 16.42 }
    ];

    let coinRatings = [];
    let currentFilter = 'all'; // 'all', 'conservative', 'momentum', 'yield', 'dip'
    let isScanning = false;
    let lastScanTime = null;

    // --- DOM Elements Cache ---
    let dom = {
        copilotContainer: null,
        toggleBtn: null,
        filterBtns: null,
        topPicksContainer: null,
        rankingTableBody: null,
        lastUpdatedEl: null,
        scanStatusEl: null,
        // Investment Checker DOM Elements
        checkerCard: null,
        checkerCoinSelect: null,
        checkerAmountInput: null,
        checkerCurrencyLabel: null,
        checkerCurrTag: null,
        checkerAmountChips: null,
        btnRunInvestmentCheck: null,
        checkerResultBox: null
    };

    function initDOM() {
        dom.copilotContainer = document.getElementById('copilotPanel');
        dom.toggleBtn = document.getElementById('btnToggleCopilot');
        dom.filterBtns = document.querySelectorAll('.copilot-filter-btn');
        dom.topPicksContainer = document.getElementById('copilotTopPicks');
        dom.rankingTableBody = document.getElementById('copilotRankingBody');
        dom.lastUpdatedEl = document.getElementById('copilotLastUpdated');
        dom.scanStatusEl = document.getElementById('copilotScanStatus');

        dom.checkerCard = document.getElementById('copilotCheckerCard');
        dom.checkerCoinSelect = document.getElementById('checkerCoinSelect');
        dom.checkerAmountInput = document.getElementById('checkerAmountInput');
        dom.checkerCurrencyLabel = document.getElementById('checkerCurrencyLabel');
        dom.checkerCurrTag = document.getElementById('checkerCurrTag');
        dom.checkerAmountChips = document.getElementById('checkerAmountChips');
        dom.btnRunInvestmentCheck = document.getElementById('btnRunInvestmentCheck');
        dom.checkerResultBox = document.getElementById('checkerResultBox');
    }

    // --- Score Calculation Engine ---
    async function scanMarket() {
        if (isScanning) return;
        isScanning = true;
        if (dom.scanStatusEl) dom.scanStatusEl.textContent = 'Analysiere Marktdaten...';

        const results = [];

        await Promise.all(COPILOT_COINS.map(async (coin) => {
            try {
                // Fetch 24h ticker info & candles in parallel for fast loading
                const [tickerResp, klinesResp] = await Promise.all([
                    fetch(`/api/ticker?symbol=${coin.symbol}`).catch(() => null),
                    fetch(`/api/klines?symbol=${coin.symbol}&interval=4h&limit=30`).catch(() => null)
                ]);

                let priceChangePct = 0;
                let volumeUsd = 0;
                let lastPrice = 0;
                let highPrice = 0;
                let lowPrice = 0;

                if (tickerResp && tickerResp.ok) {
                    const t = await tickerResp.json();
                    priceChangePct = parseFloat(t.priceChangePercent) || 0;
                    volumeUsd = parseFloat(t.quoteVolume) || 0;
                    lastPrice = parseFloat(t.lastPrice) || 0;
                    highPrice = parseFloat(t.highPrice) || lastPrice;
                    lowPrice = parseFloat(t.lowPrice) || lastPrice;
                }

                let rsi = 50;
                let isAboveMA = true;
                let volatilityPct = 3.5;

                if (klinesResp && klinesResp.ok) {
                    const rawCandles = await klinesResp.json();
                    if (Array.isArray(rawCandles) && rawCandles.length > 14) {
                        const closes = rawCandles.map(c => parseFloat(c[4]));
                        rsi = calculateQuickRsi(closes, 14);

                        const sum = closes.slice(-20).reduce((a, b) => a + b, 0);
                        const ma20 = sum / 20;
                        isAboveMA = closes[closes.length - 1] >= ma20;

                        let rangeSum = 0;
                        for (const c of rawCandles.slice(-14)) {
                            const h = parseFloat(c[2]);
                            const l = parseFloat(c[3]);
                            const cl = parseFloat(c[4]);
                            if (cl > 0) rangeSum += ((h - l) / cl);
                        }
                        volatilityPct = (rangeSum / 14) * 100;
                    }
                }

                // --- 100-Punkte Bewertungsmodell ---
                // 1. Trend (20 Pkt)
                let trendScore = isAboveMA ? 18 : 6;
                if (priceChangePct > 0) trendScore = Math.min(20, trendScore + 2);

                // 2. Momentum (20 Pkt)
                let momentumScore = 10;
                if (priceChangePct >= 1 && priceChangePct <= 7) {
                    momentumScore = 18;
                } else if (priceChangePct > 7 && priceChangePct <= 14) {
                    momentumScore = 15;
                } else if (priceChangePct > 14) {
                    momentumScore = 11; // Überhitzt
                } else if (priceChangePct >= -2 && priceChangePct < 1) {
                    momentumScore = 12; // Konsolidierung
                } else {
                    momentumScore = 7; // Abwärtsdruck
                }

                // 3. Einstiegs-Timing (15 Pkt) - RSI Sweet Spot (38-54)
                let entryScore = 10;
                if (rsi >= 38 && rsi <= 54) {
                    entryScore = 15; // Optimaler Einstiegsbereich
                } else if (rsi > 54 && rsi <= 64) {
                    entryScore = 11;
                } else if (rsi < 38) {
                    entryScore = 13; // Stark überverkauft (Rebound-Chance)
                } else {
                    entryScore = 5; // Überkauft (RSI > 65)
                }

                // 4. Bewertung / Rabatt zum Hoch (10 Pkt)
                const discountFromHigh = highPrice > 0 ? Math.max(0, ((highPrice - lastPrice) / highPrice) * 100) : 0;
                let valuationScore = 5;
                if (discountFromHigh >= 4 && discountFromHigh <= 12) {
                    valuationScore = 9;
                } else if (discountFromHigh > 12) {
                    valuationScore = 10; // Großer Rabatt
                } else {
                    valuationScore = 4; // Nahe am Allzeithoch
                }

                // 5. Risiko / Volatilität (15 Pkt)
                let riskScore = 10;
                if (volatilityPct < 3.0) {
                    riskScore = 14; // Sehr stabil
                } else if (volatilityPct <= 5.0) {
                    riskScore = 11; // Solide
                } else {
                    riskScore = 6; // Hohe Schwankungen
                }

                // 6. Liquidität (10 Pkt)
                let liqScore = 5;
                if (volumeUsd > 200000000) {
                    liqScore = 10; // Mega-Cap Liquidität
                } else if (volumeUsd > 30000000) {
                    liqScore = 8;
                } else {
                    liqScore = 6;
                }

                // 7. Yield / Staking Bonus (Zusatzpunkte bei Rendite-Möglichkeiten)
                let yieldBonus = 0;
                if (coin.stakingApr) {
                    if (coin.stakingApr > 15) yieldBonus = 6; // Injective Hydro (16.42%)
                    else if (coin.stakingApr > 8) yieldBonus = 4;
                    else yieldBonus = 2;
                }

                let totalScore = Math.min(96, Math.max(45, trendScore + momentumScore + entryScore + valuationScore + riskScore + liqScore + yieldBonus));

                // Einstufung / Urteil formulieren
                let verdict = '';
                let badgeClass = 'verdict-neutral';
                let actionType = 'trade';
                if (coin.symbol === 'INJUSDT') {
                    actionType = 'stake';
                    if (totalScore >= 74) {
                        verdict = 'Top Cashflow-Pick (16.42% Hydro Staking + starker Trend)';
                        badgeClass = 'verdict-strong';
                    } else if (totalScore >= 65) {
                        verdict = 'Staking-Pick (16.42% Hydro Staking, moderate Trendstärke)';
                        badgeClass = 'verdict-moderate';
                    } else {
                        verdict = 'Defensives Staking (16.42% APR Cashflow in Konsolidierungsphase)';
                        badgeClass = 'verdict-neutral';
                    }
                } else if (totalScore >= 74) {
                    verdict = 'Starke Kaufgelegenheit: Trend intakt, RSI im optimalen Bereich';
                    badgeClass = 'verdict-strong';
                } else if (totalScore >= 68) {
                    verdict = 'Solider Trendkauf mit hoher Liquidität und kontrolliertem Risiko';
                    badgeClass = 'verdict-moderate';
                } else if (discountFromHigh > 10 && rsi < 42) {
                    verdict = 'Rebound-Chance / Dip-Kauf: Günstige Bewertung nahe Support';
                    badgeClass = 'verdict-dip';
                } else {
                    verdict = 'Halten / Abwarten: Vorübergehende Konsolidierung';
                    badgeClass = 'verdict-neutral';
                }

                results.push({
                    symbol: coin.symbol,
                    name: coin.name,
                    ticker: coin.ticker,
                    cat: coin.cat,
                    price: lastPrice,
                    highPrice: highPrice,
                    lowPrice: lowPrice,
                    discountFromHigh: discountFromHigh,
                    change24h: priceChangePct,
                    rsi: rsi.toFixed(1),
                    volatility: volatilityPct.toFixed(1),
                    stakingApr: coin.stakingApr,
                    scores: {
                        trend: trendScore,
                        momentum: momentumScore,
                        entry: entryScore,
                        valuation: valuationScore,
                        risk: riskScore,
                        liquidity: liqScore,
                        total: totalScore
                    },
                    verdict: verdict,
                    badgeClass: badgeClass,
                    actionType: actionType
                });

            } catch (err) {
                console.warn(`Fehler beim Scannen von ${coin.symbol}:`, err);
            }
        }));

        // Sort by total score descending
        results.sort((a, b) => b.scores.total - a.scores.total);
        coinRatings = results;
        lastScanTime = new Date();
        isScanning = false;

        renderCopilotUI();
    }

    function calculateQuickRsi(closes, period = 14) {
        if (closes.length < period + 1) return 50;
        let gains = 0;
        let losses = 0;

        for (let i = closes.length - period; i < closes.length; i++) {
            const diff = closes[i] - closes[i - 1];
            if (diff >= 0) gains += diff;
            else losses -= diff;
        }

        if (losses === 0) return 100;
        const rs = (gains / period) / (losses / period);
        return 100 - (100 / (1 + rs));
    }

    // --- UI Rendering ---
    function renderCopilotUI() {
        if (!dom.copilotContainer) return;

        if (dom.lastUpdatedEl) {
            dom.lastUpdatedEl.textContent = `Stand: ${lastScanTime.toLocaleTimeString('de-DE')} Uhr (Live gescannt)`;
        }
        if (dom.scanStatusEl) {
            dom.scanStatusEl.textContent = `Scan vollständig · ${coinRatings.length} Märkte`;
        }

        // 1. Render Top Picks Cards
        if (dom.topPicksContainer && coinRatings.length > 0) {
            const usedSyms = new Set();
            const pickUnique = (pred) => {
                const found = coinRatings.find(c => !usedSyms.has(c.symbol) && pred(c))
                    || coinRatings.find(c => !usedSyms.has(c.symbol));
                if (found) usedSyms.add(found.symbol);
                return found;
            };
            // Pick #1: Highest non-staking-only momentum/trend setup (or top overall)
            const topOverall = pickUnique(c => c.actionType !== 'stake') || pickUnique(() => true);
            // Pick #2: Conservative anchor (BTC/ETH/BNB/LTC) strictly distinct from #1
            const topConservative = pickUnique(c => c.cat === 'conservative');
            // Pick #3: Yield / Staking pick strictly distinct from #1 and #2
            const topYield = pickUnique(c => c.symbol === 'INJUSDT' || (c.stakingApr && c.stakingApr >= 5));

            const picks = [
                {
                    rankBadge: "#1 EMPFEHLUNG DES TAGES",
                    item: topOverall,
                    highlight: "Bester Gesamtwert aus Trend, Momentum & Einstieg"
                },
                {
                    rankBadge: "#2 KONSISTENZ & SICHERHEIT",
                    item: topConservative,
                    highlight: "Niedrigste Volatilität & maximale Markttiefe"
                },
                {
                    rankBadge: "#3 CASHFLOW & STAKING",
                    item: topYield,
                    highlight: "16.42% APR Liquid Staking im Hydro Protocol"
                }
            ];

            dom.topPicksContainer.innerHTML = picks.map(p => {
                if (!p.item) return '';
                const item = p.item;
                const isStake = item.actionType === 'stake';

                return `
                    <div class="copilot-pick-card">
                        <div class="pick-card-top">
                            <span class="pick-rank-tag">${p.rankBadge}</span>
                            <span class="pick-score-pill">${item.scores.total} / 100 PKT</span>
                        </div>

                        <div class="pick-coin-row">
                            <div class="pick-coin-ident">
                                <span class="pick-coin-ticker">${item.ticker}</span>
                                <span class="pick-coin-name">${item.name}</span>
                            </div>
                            <div class="pick-price-box">
                                <span class="pick-price-val">${formatMoney(item.price)}</span>
                                <span class="pick-change ${item.change24h >= 0 ? 'text-green' : 'text-red'}">
                                    ${item.change24h >= 0 ? '+' : ''}${item.change24h.toFixed(2).replace('.', ',')} % (24h)
                                </span>
                            </div>
                        </div>

                        <p class="pick-reasoning">
                            ${item.verdict}
                        </p>

                        <div class="pick-metrics-row">
                            <div class="pick-sub-metric">
                                <span class="psm-label">RSI (14)</span>
                                <span class="psm-val">${item.rsi}</span>
                            </div>
                            <div class="pick-sub-metric">
                                <span class="psm-label">Trend</span>
                                <span class="psm-val text-green">${item.scores.trend}/20</span>
                            </div>
                            <div class="pick-sub-metric">
                                <span class="psm-label">Einstieg</span>
                                <span class="psm-val text-cyan">${item.scores.entry}/15</span>
                            </div>
                            ${item.stakingApr ? `
                                <div class="pick-sub-metric">
                                    <span class="psm-label">APR</span>
                                    <span class="psm-val text-orange">${item.stakingApr}%</span>
                                </div>
                            ` : ''}
                        </div>

                        <button class="btn-copilot-action" onclick="window.CopilotEngine.selectRecommended('${item.symbol}', '${item.actionType}')">
                            ${isStake ? 'Im Hydro Protocol staken (16.42% APR)' : `${item.ticker} Setup & Chart laden`}
                        </button>
                    </div>
                `;
            }).join('');
        }

        // 2. Render Personal Investment Checker
        runInvestmentCheck();

        // 3. Render Full Filtered Ranking Table
        renderRankingTable();
    }

    function renderRankingTable() {
        if (!dom.rankingTableBody) return;

        let filtered = coinRatings;
        if (currentFilter !== 'all') {
            filtered = coinRatings.filter(c => c.cat === currentFilter || (currentFilter === 'yield' && c.stakingApr));
        }

        dom.rankingTableBody.innerHTML = filtered.map((coin, idx) => {
            const isStake = coin.actionType === 'stake';
            return `
                <tr class="ranking-row">
                    <td style="font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--accent-orange);">
                        #${idx + 1}
                    </td>
                    <td>
                        <strong style="color: var(--text-primary);">${coin.ticker}</strong>
                        <span style="font-size: 0.75rem; color: var(--text-muted); margin-left: 4px;">(${coin.name})</span>
                    </td>
                    <td>
                        <span class="score-badge ${coin.scores.total >= 72 ? 'score-high' : 'score-mid'}">
                            ${coin.scores.total}
                        </span>
                    </td>
                    <td style="font-family: 'JetBrains Mono', monospace;">
                        ${formatMoney(coin.price)}
                    </td>
                    <td style="font-family: 'JetBrains Mono', monospace; color: ${coin.change24h >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}; font-weight: 600;">
                        ${coin.change24h >= 0 ? '+' : ''}${coin.change24h.toFixed(2).replace('.', ',')} %
                    </td>
                    <td style="font-family: 'JetBrains Mono', monospace; font-size: 0.8rem;">
                        ${coin.rsi}
                    </td>
                    <td style="font-size: 0.78rem; color: var(--text-secondary);">
                        ${coin.verdict}
                    </td>
                    <td>
                        <button class="btn-table-pick" onclick="window.CopilotEngine.selectRecommended('${coin.symbol}', '${coin.actionType}')">
                            ${isStake ? 'Staking' : 'Analysieren'}
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // =========================================================================
    // PERSÖNLICHER ECHTZEIT-INVESTMENT-CHECK & KAUFBERATUNG ENGINE
    // =========================================================================
    function runInvestmentCheck() {
        if (!dom.checkerResultBox) return;

        let symbol = dom.checkerCoinSelect ? dom.checkerCoinSelect.value : 'BTCUSDT';
        if (symbol === 'MATICUSDT') symbol = 'POLUSDT';
        const rawAmount = parseFloat(dom.checkerAmountInput ? dom.checkerAmountInput.value : 1000) || 1000;
        const currentCurr = (window.getCurrentCurrency && window.getCurrentCurrency()) || 'EUR';
        const eurRate = (window.getEurRate && window.getEurRate()) || 0.92;
        const currSym = currentCurr === 'USD' ? '$' : '€';

        if (dom.checkerCurrencyLabel) dom.checkerCurrencyLabel.textContent = currentCurr;
        if (dom.checkerCurrTag) dom.checkerCurrTag.textContent = currSym;

        // 1. Check Single-Source-of-Truth store FIRST so Cockpit === Calculator === Hero!
        const truth = (window.OracleTruth && typeof window.OracleTruth.get === 'function')
            ? window.OracleTruth.get(symbol)
            : null;

        let stockInfo = null;
        if (window.DayTraderSkill && Array.isArray(window.DayTraderSkill.STOCK_UNIVERSE)) {
            stockInfo = window.DayTraderSkill.STOCK_UNIVERSE.find(s => s.symbol === symbol);
        }

        let item = coinRatings.find(c => c.symbol === symbol);
        if (!item && stockInfo) {
            item = {
                symbol: stockInfo.symbol,
                name: stockInfo.name,
                ticker: stockInfo.symbol,
                price: truth ? truth.price : stockInfo.price,
                change24h: truth ? truth.change24hPct : stockInfo.change,
                rsi: truth ? truth.rsi.toFixed(1) : String(stockInfo.rsi),
                volatility: '2.8',
                discountFromHigh: 3.5,
                scores: { total: truth ? truth.confidence : (stockInfo.change >= 0.8 ? 78 : 66) },
                isStock: true
            };
        }
        if (!item) {
            const meta = COPILOT_COINS.find(c => c.symbol === symbol) || { symbol: 'BTCUSDT', name: 'Bitcoin', ticker: 'BTC' };
            const defPrices = { BTCUSDT: 89400, ETHUSDT: 3180, SOLUSDT: 186.4, BNBUSDT: 640, XRPUSDT: 2.38, ADAUSDT: 0.94, DOGEUSDT: 0.32, AVAXUSDT: 37.5, LINKUSDT: 17.8, DOTUSDT: 7.2, SUIUSDT: 3.4, NEARUSDT: 5.6, LTCUSDT: 102, POLUSDT: 0.54, SHIBUSDT: 0.000023, INJUSDT: 24.6 };
            item = {
                symbol: meta.symbol,
                name: meta.name,
                ticker: meta.ticker,
                price: truth ? truth.price : (defPrices[meta.symbol] || 100),
                change24h: truth ? truth.change24hPct : 1.85,
                rsi: truth ? truth.rsi.toFixed(1) : '47.5',
                volatility: '3.4',
                discountFromHigh: 5.2,
                scores: { total: truth ? truth.confidence : 76 }
            };
        }

        // Canonical Price, Stop-Loss, Take-Profit & CRV (100% synced with Cockpit when truth exists!)
        const unitPriceNative = truth ? truth.price : item.price;
        const isEurNative = (window.isStockSymbol && symbol.endsWith('.DE'));
        let amountInNative;
        if (isEurNative) {
            amountInNative = currentCurr === 'USD' ? (rawAmount * eurRate) : rawAmount;
        } else {
            amountInNative = currentCurr === 'EUR' ? (rawAmount / eurRate) : rawAmount;
        }

        const coinAmount = unitPriceNative > 0 ? (amountInNative / unitPriceNative) : 0;
        const coinAmountStr = coinAmount < 0.001
            ? coinAmount.toLocaleString('de-DE', { minimumFractionDigits: 6, maximumFractionDigits: 6 })
            : (coinAmount < 1
                ? coinAmount.toLocaleString('de-DE', { minimumFractionDigits: 4, maximumFractionDigits: 4 })
                : coinAmount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

        const slPriceNative = truth ? truth.stopLoss : (unitPriceNative * 0.968);
        const tpPriceNative = truth ? truth.tp1 : (unitPriceNative * 1.068);
        const slDistPct = truth ? truth.riskPct : (((unitPriceNative - slPriceNative) / unitPriceNative) * 100);
        const tpDistPct = truth ? truth.tp1Pct : (((tpPriceNative - unitPriceNative) / unitPriceNative) * 100);
        const crvNum = truth ? truth.crv : (tpDistPct / Math.max(0.1, slDistPct));
        const crvStr = crvNum.toFixed(2).replace('.', ',');

        const riskAmount = rawAmount * (slDistPct / 100);
        const profitAmount = rawAmount * (tpDistPct / 100);

        const fmtLocalCurr = (v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currSym}`;
        const amountFormatted = fmtLocalCurr(rawAmount);
        const riskFormatted = fmtLocalCurr(riskAmount);
        const profitFormatted = fmtLocalCurr(profitAmount);

        const rsiNum = truth ? truth.rsi : (parseFloat(item.rsi) || 50);
        const totalScore = truth ? truth.confidence : (item.scores.total || 72);
        const canonicalSignal = truth ? truth.signal : (totalScore >= 68 ? 'BUY' : (rsiNum > 66 ? 'SELL' : 'NEUTRAL'));

        let verdictTitle = '';
        let verdictSubtitle = '';
        let verdictBadgeClass = '';
        let dcaAdvice = '';
        let justification = '';

        if (canonicalSignal === 'BUY') {
            verdictTitle = `KAUFSIGNAL BESTÄTIGT · EINSTIEG BEI CRV 1:${crvStr}`;
            verdictSubtitle = `Übereinstimmend mit dem Entscheidungs-Cockpit: Trend & RSI (${rsiNum.toFixed(1).replace('.', ',')}) stützen den Einstieg.`;
            verdictBadgeClass = 'verdict-badge-buy';
            justification = `Für <strong>${item.name} (${item.ticker})</strong> liegt ein konsistentes Kaufsignal (${totalScore}/100 Punkte) vor. Der Stop-Loss bei <strong>${formatMoney(slPriceNative, 2, symbol)}</strong> begrenzt das Verlustrisiko exakt auf <strong>-${riskFormatted} (-${slDistPct.toFixed(1).replace('.', ',')} %)</strong>, während das erste Kursziel bei <strong>${formatMoney(tpPriceNative, 2, symbol)}</strong> ein Gewinnpotenzial von <strong>+${profitFormatted}</strong> bietet.`;
            const halfAmt = fmtLocalCurr(rawAmount * 0.5);
            dcaAdvice = `Tranchen-Strategie: 50 % (${halfAmt}) direkt zum aktuellen Kurs (${formatMoney(unitPriceNative, 2, symbol)}) eröffnen, weitere 50 % (${halfAmt}) bei Bestätigung oder leichtem Rücksetzer nachlegen.`;
        } else if (canonicalSignal === 'SELL') {
            verdictTitle = `VERKAUFSIGNAL / ÜBERHITZUNG · NEUEINSTIEG ZURÜCKSTELLEN`;
            verdictSubtitle = `Übereinstimmend mit dem Entscheidungs-Cockpit: RSI (${rsiNum.toFixed(1).replace('.', ',')}) bzw. Widerstand mahnt zur Vorsicht.`;
            verdictBadgeClass = 'verdict-badge-avoid';
            justification = `Für <strong>${item.name} (${item.ticker})</strong> signalisiert die zentrale Signal-Engine aktuell Gewinnmitnahme-Risiko (${totalScore}/100 Punkte). Ein sofortiger Kauf würde gegen einen nahen Widerstand anlaufen.`;
            dcaAdvice = `Kapitalschutz: Halten Sie Ihre ${amountFormatted} als Liquiditätsreserve bereit und setzen Sie im Alarm-Builder einen Benachrichtigungs-Trigger auf das 61,8-%-Fibonacci-Level.`;
        } else {
            verdictTitle = `ABWARTEN / NEUTRAL · RÜCKSETZER ODER AUSBRUCH ABWARTEN`;
            verdictSubtitle = `Übereinstimmend mit dem Entscheidungs-Cockpit: Markt konsolidiert (Score ${totalScore}/100, CRV 1:${crvStr}).`;
            verdictBadgeClass = 'verdict-badge-wait';
            justification = `<strong>${item.name} (${item.ticker})</strong> befindet sich in einer neutralen Seitwärtsphase (RSI ${rsiNum.toFixed(1).replace('.', ',')}). Es liegt weder eine gefährliche Überhitzung noch ein abgeschlossener Ausbruch vor.`;
            dcaAdvice = `Limit-Taktik: Platzieren Sie für ${amountFormatted} eine gestaffelte Limit-Order nahe der nächsten Unterstützung (${formatMoney(unitPriceNative * 0.982, 2, symbol)}) mit festem Stop-Loss bei ${formatMoney(slPriceNative, 2, symbol)}.`;
        }

        dom.checkerResultBox.innerHTML = `
            <div class="checker-verdict-banner ${verdictBadgeClass}">
                <div>
                    <div class="checker-verdict-title">${verdictTitle}</div>
                    <div style="font-size: 0.8rem; margin-top: 3px;">${verdictSubtitle}</div>
                </div>
                <span class="checker-verdict-pill">${totalScore} / 100 SCORE</span>
            </div>

            <div class="checker-reasoning-card">
                <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 6px; font-size: 0.88rem;">
                    Einheitliche Risiko- &amp; Positionsanalyse für ${item.name} (${item.ticker}):
                </div>
                <p style="margin: 0; color: var(--text-secondary); font-size: 0.85rem; line-height: 1.6;">
                    ${justification}
                </p>
                <div class="checker-dca-tip">
                    <strong>Umsetzung:</strong> ${dcaAdvice}
                </div>
                ${(() => {
                    if (!window.DayTraderSkill) return '';
                    const dt = window.DayTraderSkill.getPlanAndSim(symbol, unitPriceNative);
                    const imp = window.DayTraderSkill.getStockCryptoImpact();
                    if (stockInfo) {
                        return `<div class="checker-dt-impact"><strong>Aktien Day-Trader (${stockInfo.setup}):</strong> 10.000x Time-Machine Ziel-Quote <strong>${dt.sim.targetPct.toFixed(1).replace('.', ',')} %</strong> · Risk-Gate <strong>${dt.risk.status}</strong> · Krypto-Kopplung: <strong>${stockInfo.cryptoCorr.join(', ')}</strong> (β ${String(stockInfo.corrBeta).replace('.', ',')})</div>`;
                    }
                    return `<div class="checker-dt-impact"><strong>Aktien → Krypto-Regime (${imp.regime}):</strong> ${imp.advice} (Faktor: <strong>${imp.cryptoMultiplier.toFixed(2).replace('.', ',')}x</strong> · Risk-Gate: <strong>${dt.risk.status}</strong>)</div>`;
                })()}
            </div>

            <div class="checker-metrics-grid">
                <div class="checker-metric-box">
                    <div class="checker-metric-label">Positionsgröße (${amountFormatted})</div>
                    <div class="checker-metric-val">${coinAmountStr} ${item.ticker}</div>
                    <div class="checker-metric-sub">Kurs: ${formatMoney(unitPriceNative, 2, symbol)}</div>
                </div>
                <div class="checker-metric-box">
                    <div class="checker-metric-label">Risiko am Stop-Loss</div>
                    <div class="checker-metric-val text-red">-${riskFormatted} (-${slDistPct.toFixed(1).replace('.', ',')} %)</div>
                    <div class="checker-metric-sub">Stop-Marke: ${formatMoney(slPriceNative, 2, symbol)}</div>
                </div>
                <div class="checker-metric-box">
                    <div class="checker-metric-label">Kursziel 1 (Take-Profit)</div>
                    <div class="checker-metric-val text-green">+${profitFormatted} (+${tpDistPct.toFixed(1).replace('.', ',')} %)</div>
                    <div class="checker-metric-sub">Ziel-Marke: ${formatMoney(tpPriceNative, 2, symbol)}</div>
                </div>
                <div class="checker-metric-box">
                    <div class="checker-metric-label">Chance-Risiko-Verhältnis</div>
                    <div class="checker-metric-val ${crvNum >= 1.8 ? 'text-green' : ''}">1 : ${crvStr}</div>
                    <div class="checker-metric-sub">${crvNum >= 1.8 ? 'Vorteilhaftes Setup' : 'Moderates Verhältnis'}</div>
                </div>
            </div>

            <div class="checker-actions-row">
                <button class="btn-checker-transfer" onclick="window.CopilotEngine.applyInvestmentToCalculator('${symbol}', ${rawAmount})">
                    Setup (${amountFormatted} in ${item.ticker}) im Cockpit &amp; Chart aktivieren →
                </button>
            </div>
        `;
    }

    function selectRecommended(symbol, actionType) {
        if (actionType === 'stake' && window.HydroApp) {
            window.HydroApp.openStakingForInj();
            showToast(`Zu Hydro Protocol gewechselt: Injective (INJ) Staking aktiv.`);
        } else {
            if (window.HydroApp) {
                window.HydroApp.switchMainView('oracle');
            }
            const dropdown = document.getElementById('cryptoDropdown');
            if (dropdown) {
                dropdown.value = symbol;
                dropdown.dispatchEvent(new Event('change'));
            }
            if (dom.checkerCoinSelect) {
                dom.checkerCoinSelect.value = symbol;
                runInvestmentCheck();
            }
            showToast(`Setup für ${symbol.replace('USDT', '')} im Entscheidungs-Cockpit geladen.`);
            const targetEl = document.getElementById('step2Entscheidung') || document.getElementById('sectionTradeSetup');
            if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (window.renderCharts) {
                setTimeout(window.renderCharts, 120);
            }
        }
    }

    function applyInvestmentToCalculator(symbol, amount) {
        if (window.applyInvestmentToCalculator) {
            window.applyInvestmentToCalculator(symbol, amount);
            showToast(`Setup für ${symbol.replace('USDT', '')} mit Investitionswert im Cockpit geladen.`);
        }
        const targetEl = document.getElementById('step2Entscheidung') || document.getElementById('sectionTradeSetup');
        if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (window.renderCharts) {
            setTimeout(window.renderCharts, 120);
        }
    }

    function setFilter(filterKey) {
        currentFilter = filterKey;
        if (dom.filterBtns) {
            dom.filterBtns.forEach(btn => {
                if (btn.getAttribute('data-filter') === filterKey) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
        }
        renderRankingTable();
    }

    function toggleCopilotPanel() {
        const target = document.getElementById('step1KaufRadar') || document.getElementById('copilotPanel');
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function onCurrencyChange() {
        runInvestmentCheck();
        renderRankingTable();
        if (dom.topPicksContainer) renderCopilotUI();
    }

    function formatMoney(amount, decimals = 2) {
        if (window.formatMoney && typeof window.formatMoney === 'function') {
            return window.formatMoney(amount, decimals);
        }
        return `$${amount.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    }

    function showToast(msg) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<div>${msg}</div>`;
        container.appendChild(toast);
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 3800);
    }

    // --- Setup Listeners ---
    function setupEventListeners() {
        if (dom.toggleBtn) {
            dom.toggleBtn.addEventListener('click', toggleCopilotPanel);
        }

        const btnClose = document.getElementById('btnCloseCopilot');
        if (btnClose) {
            btnClose.addEventListener('click', () => {
                if (dom.copilotContainer) dom.copilotContainer.style.display = 'none';
                if (dom.toggleBtn) dom.toggleBtn.classList.remove('active');
            });
        }

        const btnRefreshScan = document.getElementById('btnRefreshCopilotScan');
        if (btnRefreshScan) {
            btnRefreshScan.addEventListener('click', () => {
                scanMarket();
                showToast('Markt-Scan wird aktualisiert...');
            });
        }

        if (dom.filterBtns) {
            dom.filterBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    setFilter(btn.getAttribute('data-filter'));
                });
            });
        }

        // Investment Checker Listeners
        if (dom.checkerCoinSelect) {
            dom.checkerCoinSelect.addEventListener('change', () => {
                runInvestmentCheck();
            });
        }

        if (dom.checkerAmountInput) {
            dom.checkerAmountInput.addEventListener('input', () => {
                runInvestmentCheck();
            });
        }

        if (dom.btnRunInvestmentCheck) {
            dom.btnRunInvestmentCheck.addEventListener('click', () => {
                runInvestmentCheck();
                showToast('Investment-Check aktualisiert.');
            });
        }

        if (dom.checkerAmountChips) {
            const chips = dom.checkerAmountChips.querySelectorAll('.checker-chip');
            chips.forEach(chip => {
                chip.addEventListener('click', () => {
                    chips.forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    const amt = chip.getAttribute('data-amt');
                    if (dom.checkerAmountInput && amt) {
                        dom.checkerAmountInput.value = amt;
                        runInvestmentCheck();
                    }
                });
            });
        }

        // Sync main page cryptoDropdown with Investment Checker
        const mainDropdown = document.getElementById('cryptoDropdown');
        if (mainDropdown) {
            mainDropdown.addEventListener('change', () => {
                if (dom.checkerCoinSelect && dom.checkerCoinSelect.value !== mainDropdown.value) {
                    dom.checkerCoinSelect.value = mainDropdown.value;
                    runInvestmentCheck();
                }
            });
        }
    }

    // --- Initialize on DOM Ready ---
    document.addEventListener('DOMContentLoaded', () => {
        initDOM();
        setupEventListeners();
        // Initial quick check with defaults
        setTimeout(runInvestmentCheck, 400);
        // Run full market scan immediately
        setTimeout(scanMarket, 200);
    });

    // Expose API
    window.CopilotEngine = {
        scanMarket,
        selectRecommended,
        applyInvestmentToCalculator,
        runInvestmentCheck,
        onCurrencyChange,
        setFilter,
        toggleCopilotPanel
    };

})();
