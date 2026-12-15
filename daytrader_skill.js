/**
 * Day-Trader Skill Engine (Integration of Jakeschincariol/day-trader-skill)
 * 11-Skill Workflow: Scanner -> News -> Entry -> Exit -> Time Machine (10,000 Replays)
 * -> Budget -> Risk Gate -> Alerts -> Analyst -> Pelosi -> Stock-to-Crypto Impact
 */
(function () {
    'use strict';

    const STOCK_UNIVERSE = [
        { symbol: 'NVDA', name: 'NVIDIA Corp.', exchange: 'NASDAQ', sector: 'AI / Semis', cryptoCorr: ['INJ', 'SOL', 'BTC'], corrBeta: 0.84, setup: 'ORB Breakout', orLow: 134.20, orHigh: 137.40, price: 138.85, change: 2.65, rsi: 54.2, earningsDays: 18, epsSurprise: '+9.4%', pelosiNote: 'Call-Optionen (2025/2026) gemeldet · Bullish AI-Flow' },
        { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', sector: 'EV / Autonomy', cryptoCorr: ['DOGE', 'BTC', 'SOL'], corrBeta: 0.72, setup: 'ORB Breakout', orLow: 354.47, orHigh: 362.18, price: 364.18, change: 1.92, rsi: 52.8, earningsDays: 4, pelosiNote: 'Kein aktueller Congress-Trade · Hohe Retail-Dynamik' },
        { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', sector: 'Big Tech', cryptoCorr: ['BTC', 'ETH'], corrBeta: 0.61, setup: 'Bull Flag', orLow: 226.10, orHigh: 228.90, price: 229.40, change: 0.88, rsi: 49.5, earningsDays: 26, pelosiNote: 'Langfrist-Bestand in Congress-Portfolios stabil' },
        { symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', sector: 'Cloud / AI', cryptoCorr: ['ETH', 'LINK', 'BTC'], corrBeta: 0.66, setup: '20d Reclaim', orLow: 418.50, orHigh: 423.10, price: 424.75, change: 1.15, rsi: 51.0, earningsDays: 22, pelosiNote: 'Institutionelle & Congress-Zukäufe im Cloud-Sektor' },
        { symbol: 'SAP.DE', name: 'SAP SE', exchange: 'XETRA', sector: 'Enterprise AI', cryptoCorr: ['ETH', 'LINK'], corrBeta: 0.52, setup: 'Bull Flag', orLow: 236.40, orHigh: 240.20, price: 241.60, change: 1.42, rsi: 53.4, earningsDays: 31, pelosiNote: 'EU-Bluechip · Sektor-Korrelation zu US-Cloud' },
        { symbol: 'SIE.DE', name: 'Siemens AG', exchange: 'XETRA', sector: 'Industrie / Tech', cryptoCorr: ['BTC', 'LINK'], corrBeta: 0.44, setup: '20d Reclaim', orLow: 184.10, orHigh: 187.00, price: 186.50, change: 0.64, rsi: 47.8, earningsDays: 28, pelosiNote: 'Solider DAX-Wert · Geringe Krypto-Sensitivität' },
        { symbol: 'AIR.DE', name: 'Airbus SE', exchange: 'XETRA', sector: 'Aerospace', cryptoCorr: ['BTC'], corrBeta: 0.31, setup: 'Oversold Bounce', orLow: 141.80, orHigh: 144.30, price: 143.90, change: -0.45, rsi: 38.6, earningsDays: 35, pelosiNote: 'Defensiver Industriewert' },
        { symbol: 'ALV.DE', name: 'Allianz SE', exchange: 'XETRA', sector: 'Finanzen', cryptoCorr: ['ETH', 'BTC'], corrBeta: 0.39, setup: '20d Reclaim', orLow: 292.00, orHigh: 295.40, price: 296.10, change: 0.72, rsi: 50.2, earningsDays: 40, pelosiNote: 'Finanzsektor-Stabilität stützt Risk-Appetit' },
        { symbol: 'DTE.DE', name: 'Deutsche Telekom', exchange: 'XETRA', sector: 'Telekom / US', cryptoCorr: ['BTC'], corrBeta: 0.35, setup: 'Bull Flag', orLow: 28.40, orHigh: 28.95, price: 29.10, change: 0.55, rsi: 55.1, earningsDays: 33, pelosiNote: 'Defensive Trendstärke' }
    ];

    const state = {
        activeSymbol: 'BTCUSDT',
        activePrice: 97215,
        candles: [],
        stopRule: 'or-mid',
        targetR: 2,
        maxLossUsd: 50,
        accountBudget: 5000,
        lastSimResult: null,
        stockImpact: null
    };

    // Deterministic PRNG (Seed 19, matching trader-timemachine/timemachine.py)
    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function isStock(sym) {
        return STOCK_UNIVERSE.some(s => s.symbol === sym) || (sym && sym.endsWith('.DE')) || (sym && !sym.endsWith('USDT') && sym.length <= 6);
    }

    function fmtPrice(val, sym) {
        if (window.formatMoney && typeof window.formatMoney === 'function') {
            return window.formatMoney(val, val >= 100 ? 2 : (val >= 1 ? 2 : 4), sym || state.activeSymbol);
        }
        return `$${Number(val || 0).toFixed(2)}`;
    }

    // Compute Opening Range & Entry/Exit Plan (/trader-scanner + /trader-entry + /trader-exit)
    function computeTradePlan(symbol, price, candles) {
        const stockMeta = STOCK_UNIVERSE.find(s => s.symbol === symbol);
        const liveP = price > 0 ? price : (stockMeta ? stockMeta.price : 97215);

        let orLow, orHigh, atrVal;
        if (candles && candles.length >= 16) {
            const orSlice = candles.slice(-16, -12);
            orLow = Math.min(...orSlice.map(c => c.low));
            orHigh = Math.max(...orSlice.map(c => c.high));
            const recent = candles.slice(-14);
            atrVal = recent.reduce((acc, c) => acc + (c.high - c.low), 0) / recent.length;
        } else if (stockMeta) {
            orLow = stockMeta.orLow;
            orHigh = stockMeta.orHigh;
            atrVal = (orHigh - orLow) * 0.65;
        } else {
            orLow = liveP * 0.985;
            orHigh = liveP * 1.004;
            atrVal = liveP * 0.012;
        }

        const orMid = (orLow + orHigh) / 2;
        const entry = liveP;
        let stop;
        let stopLabel;

        if (state.stopRule === 'or-low') {
            stop = Math.min(orLow, entry * 0.985);
            stopLabel = 'OR-Low';
        } else if (state.stopRule === 'atr-1.5') {
            stop = entry - Math.max(atrVal * 1.5, entry * 0.008);
            stopLabel = '1.5x ATR';
        } else if (state.stopRule === 'pct-2') {
            stop = entry * 0.98;
            stopLabel = '2.0% Fix';
        } else {
            stop = Math.min(orMid, entry * 0.992);
            stopLabel = 'OR-Midpoint';
        }

        // Guard: minimum 0.25% stop distance
        if (entry - stop < entry * 0.0025) {
            stop = entry * 0.992;
        }

        const riskPerUnit = entry - stop;
        const target = entry + state.targetR * riskPerUnit;
        const triggered = entry > orHigh;
        const status = triggered ? 'TRIGGERED' : (entry >= orMid ? 'WAITING' : 'BELOW OR');

        return {
            symbol,
            isStock: isStock(symbol),
            entry,
            stop,
            stopLabel,
            target,
            targetR: state.targetR,
            orLow,
            orHigh,
            orMid,
            riskPerUnit,
            riskPct: (riskPerUnit / entry) * 100,
            status,
            setup: stockMeta ? stockMeta.setup : (triggered ? 'ORB Breakout' : 'Golden Pocket / Reclaim'),
            flatBy: isStock(symbol) ? '15:55 ET (Kein Overnight-Risiko)' : '24/7 Trailing (Kein Börsenschluss)'
        };
    }

    // 10,000x Monte-Carlo Replay (/trader-timemachine, Seed 19)
    function runTimeMachine(plan, candles, replays = 10000) {
        const rand = mulberry32(19);
        const ratios = [];
        if (candles && candles.length > 10) {
            for (let i = 1; i < candles.length; i++) {
                const prevC = candles[i - 1].close || 1;
                ratios.push({
                    h: candles[i].high / prevC,
                    l: candles[i].low / prevC,
                    c: candles[i].close / prevC
                });
            }
        } else {
            for (let i = 0; i < 40; i++) {
                const drift = (i % 3 === 0 ? -0.003 : 0.0025);
                ratios.push({ h: 1 + Math.abs(drift) + 0.004, l: 1 - Math.abs(drift) - 0.0035, c: 1 + drift });
            }
        }

        const barsPerSession = plan.isStock ? 18 : 24;
        let targetFirst = 0;
        let stopFirst = 0;
        let neither = 0;
        let sumR = 0;
        const rBuckets = new Array(12).fill(0); // histogram from -1R to +2R+

        for (let s = 0; s < replays; s++) {
            let p = plan.entry;
            let outcome = 'neither';
            let rVal = 0;

            for (let b = 0; b < barsPerSession; b++) {
                const r = ratios[Math.floor(rand() * ratios.length)];
                const barHigh = p * r.h;
                const barLow = p * r.l;
                p = p * r.c;

                // Check stop first (conservative, exact match to trader-timemachine)
                if (barLow <= plan.stop) {
                    outcome = 'stop';
                    rVal = -1;
                    break;
                }
                if (barHigh >= plan.target) {
                    outcome = 'target';
                    rVal = plan.targetR;
                    break;
                }
            }

            if (outcome === 'target') targetFirst++;
            else if (outcome === 'stop') stopFirst++;
            else {
                neither++;
                rVal = (p - plan.entry) / Math.max(0.0001, plan.riskPerUnit);
            }

            sumR += rVal;
            const normIdx = Math.max(0, Math.min(11, Math.floor(((rVal + 1.2) / (plan.targetR + 1.5)) * 12)));
            rBuckets[normIdx]++;
        }

        const targetPct = (targetFirst / replays) * 100;
        const stopPct = (stopFirst / replays) * 100;
        const neitherPct = (neither / replays) * 100;
        const avgR = sumR / replays;
        const decided = targetFirst + stopFirst;
        const winAmongDecided = decided > 0 ? (targetFirst / decided) * 100 : 50;
        const breakEvenPct = (1 / (1 + plan.targetR)) * 100;
        const edge = winAmongDecided - breakEvenPct;

        let verdict = 'Nahe Break-Even / Münzwurf';
        let verdictTone = 'neutral';
        if (edge >= 12) { verdict = 'Stark Richtung Ziel (Positiver Edge)'; verdictTone = 'bull'; }
        else if (edge >= 4) { verdict = 'Leicht Richtung Ziel'; verdictTone = 'bull'; }
        else if (edge <= -10) { verdict = 'Richtung Stop (Erhöhtes Risiko)'; verdictTone = 'bear'; }
        else if (edge <= -4) { verdict = 'Leicht Richtung Stop'; verdictTone = 'bear'; }

        return {
            replays,
            seed: 19,
            targetPct,
            stopPct,
            neitherPct,
            avgR,
            breakEvenPct,
            winAmongDecided,
            verdict,
            verdictTone,
            rBuckets
        };
    }

    // Risk & Budget Gate (/trader-risk + /trader-budget)
    function evaluateRiskGate(plan, sim) {
        const qty = state.maxLossUsd / Math.max(0.0001, plan.riskPerUnit);
        const orderNotional = qty * plan.entry;
        const maxPosAllowed = state.accountBudget * 0.65;
        const blocks = [];
        const warnings = [];

        if (plan.targetR < 1.0) blocks.push('CRV unter Minimum (1.0R)');
        if (orderNotional > state.accountBudget) warnings.push('Order übersteigt Konto-Budget (Teil-Position empfohlen)');
        if (orderNotional > maxPosAllowed) warnings.push(`Positionsgröße > 65% (${Math.round((orderNotional / state.accountBudget) * 100)}%)`);
        if (sim && sim.verdictTone === 'bear') warnings.push('Time Machine zeigt negativen Erwartungswert');

        const stockMeta = STOCK_UNIVERSE.find(s => s.symbol === plan.symbol);
        if (stockMeta && stockMeta.earningsDays <= 7) {
            warnings.push(`Earnings in ${stockMeta.earningsDays} Tagen — vor Börsenschluss glattstellen`);
        }

        const passed = blocks.length === 0;
        return {
            status: passed ? 'PASS' : 'BLOCK',
            qty,
            orderNotional,
            maxLoss: qty * plan.riskPerUnit,
            blocks,
            warnings
        };
    }

    // Stock -> Crypto Impact Engine (User's explicit requirement!)
    function computeStockToCryptoImpact() {
        const techStocks = STOCK_UNIVERSE.filter(s => s.exchange === 'NASDAQ');
        const avgTechChg = techStocks.reduce((a, b) => a + b.change, 0) / techStocks.length;
        const orbBreakouts = STOCK_UNIVERSE.filter(s => s.price > s.orHigh).length;
        const daxAvgChg = STOCK_UNIVERSE.filter(s => s.exchange === 'XETRA').reduce((a, b) => a + b.change, 0) / 5;

        // Composite Stock Risk-On Score (-100 to +100)
        const rawScore = Math.round((avgTechChg * 22) + (orbBreakouts * 6) + (daxAvgChg * 10));
        const score = Math.max(-100, Math.min(100, rawScore));

        let regime = 'NEUTRAL';
        let badgeClass = 'badge-testing';
        let cryptoMultiplier = 1.0;
        let headline = 'Gemischte Aktien-Vorgaben (Selektive Krypto-Käufe)';
        let advice = 'US-Tech und DAX liefern ein ausgewogenes Bild. Standard-Positionsgröße (1.0x) bei Krypto beibehalten.';

        if (score >= 30) {
            regime = 'RISK-ON IMPULS';
            badgeClass = 'badge-support';
            cryptoMultiplier = 1.15;
            headline = 'Starke Aktien-ORB-Breakouts beflügeln Krypto-Kaufsignale';
            advice = `NASDAQ-Tech (${avgTechChg >= 0 ? '+' : ''}${avgTechChg.toFixed(2)}%) & ${orbBreakouts} Aktien-Breakouts signalisieren Risk-On. Hohe Korrelation zu BTC, SOL & INJ (+15% Konfidenz-Boost).`;
        } else if (score <= -20) {
            regime = 'RISK-OFF BREMSUNG';
            badgeClass = 'badge-resistance';
            cryptoMultiplier = 0.75;
            headline = 'Aktien-Schwäche drückt Risikoappetit bei Kryptowährungen';
            advice = `Schwäche bei US-Tech / XETRA (${avgTechChg.toFixed(2)}%). Krypto-Positionsgröße um 25% reduzieren und engere OR-Midpoint-Stops nutzen.`;
        }

        const linkedCryptos = [
            { coin: 'BTC', driver: 'S&P / NASDAQ Makro', beta: '0.78', impact: score >= 30 ? '+Bullish' : (score <= -20 ? 'Vorsicht' : 'Neutral') },
            { coin: 'SOL', driver: 'TSLA / NVDA Momentum', beta: '0.84', impact: score >= 30 ? '+Stark Bullish' : (score <= -20 ? 'Reduzieren' : 'Neutral') },
            { coin: 'INJ', driver: 'NVDA AI-Sektor', beta: '0.86', impact: score >= 30 ? '+AI-Rückenwind' : 'Neutral' },
            { coin: 'ETH', driver: 'MSFT / SAP Cloud-Tech', beta: '0.68', impact: score >= 30 ? '+Bullish' : 'Neutral' }
        ];

        const impact = { score, regime, badgeClass, cryptoMultiplier, avgTechChg, daxAvgChg, orbBreakouts, headline, advice, linkedCryptos };
        state.stockImpact = impact;
        return impact;
    }

    function renderDayTraderUI() {
        const container = document.getElementById('daytraderSkillContent');
        if (!container) return;

        const plan = computeTradePlan(state.activeSymbol, state.activePrice, state.candles);
        const sim = runTimeMachine(plan, state.candles, 10000);
        state.lastSimResult = sim;
        const risk = evaluateRiskGate(plan, sim);
        const impact = computeStockToCryptoImpact();

        const stockMeta = STOCK_UNIVERSE.find(s => s.symbol === state.activeSymbol);
        const isCurrentStock = plan.isStock;

        // Update quick impact banner in Step 1 if present
        const impactBannerEl = document.getElementById('dtStockCryptoBannerText');
        if (impactBannerEl) {
            impactBannerEl.innerHTML = `<strong>${impact.regime}</strong> (${impact.orbBreakouts}/9 Aktien im Breakout · Tech ${impact.avgTechChg >= 0 ? '+' : ''}${impact.avgTechChg.toFixed(2)}%) → <span>${impact.headline}</span>`;
        }

        const maxBucket = Math.max(1, ...sim.rBuckets);
        const histBarsHtml = sim.rBuckets.map((count, idx) => {
            const hPct = Math.max(8, Math.round((count / maxBucket) * 100));
            const isPos = idx >= 5;
            return `<div class="dt-hist-bar ${isPos ? 'dt-bar-pos' : 'dt-bar-neg'}" style="height:${hPct}%;" title="${count} Sessions"></div>`;
        }).join('');

        const scannerRowsHtml = STOCK_UNIVERSE.map(s => {
            const isTriggered = s.price > s.orHigh;
            const isSel = s.symbol === state.activeSymbol;
            return `
                <tr class="${isSel ? 'dt-row-active' : ''}" onclick="window.DayTraderSkill.selectAsset('${s.symbol}')">
                    <td>
                        <div class="dt-sym-main">${s.symbol}</div>
                        <div class="dt-sym-sub">${s.name} · ${s.exchange}</div>
                    </td>
                    <td><span class="dt-setup-pill">${s.setup}</span></td>
                    <td class="mono-cell">${s.exchange === 'XETRA' ? '€' : '$'}${s.price.toFixed(2)}</td>
                    <td class="mono-cell ${s.change >= 0 ? 'text-green' : 'text-red'}">${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}%</td>
                    <td><span class="status-badge ${isTriggered ? 'badge-support' : 'badge-testing'}">${isTriggered ? 'TRIGGERED' : 'WAITING'}</span></td>
                    <td><span class="dt-corr-pill">${s.cryptoCorr.join(', ')}</span></td>
                </tr>
            `;
        }).join('');

        const impactRowsHtml = impact.linkedCryptos.map(c => `
            <div class="dt-impact-chip" onclick="window.DayTraderSkill.selectAsset('${c.coin}USDT')">
                <div class="dt-ic-top">
                    <strong>${c.coin}/USDT</strong>
                    <span class="dt-ic-beta">β ${c.beta}</span>
                </div>
                <div class="dt-ic-driver">${c.driver}</div>
                <div class="dt-ic-res ${c.impact.includes('+') ? 'text-green' : (c.impact === 'Vorsicht' || c.impact === 'Reduzieren' ? 'text-red' : '')}">${c.impact}</div>
            </div>
        `).join('');

        container.innerHTML = `
            <div class="dt-grid-3">
                <!-- Karte 1: Aktien-Scanner & Entry Timer (/trader-scanner + /trader-entry) -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// /TRADER-SCANNER &amp; /TRADER-ENTRY</div>
                            <h3 class="panel-title">Aktien-ORB-Scanner &amp; Krypto-Brücke</h3>
                        </div>
                        <span class="status-badge badge-support">${impact.orbBreakouts} Trigger</span>
                    </div>
                    <div class="fib-table-wrapper dt-table-wrap">
                        <table class="fib-table dt-scanner-table">
                            <thead>
                                <tr>
                                    <th>Aktie</th>
                                    <th>Setup</th>
                                    <th>Kurs</th>
                                    <th>Heute</th>
                                    <th>Entry</th>
                                    <th>Krypto-Link</th>
                                </tr>
                            </thead>
                            <tbody>${scannerRowsHtml}</tbody>
                        </table>
                    </div>
                    <div class="dt-card-foot">
                        <span>Klick auf eine Aktie lädt Live-Chart, Fibonacci-Levels &amp; Time Machine.</span>
                    </div>
                </div>

                <!-- Karte 2: 10.000x Time Machine & Exit Planner (/trader-timemachine + /trader-exit) -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// /TRADER-EXIT &amp; /TRADER-TIMEMACHINE (SEED ${sim.seed})</div>
                            <h3 class="panel-title">10.000x Replay · ${state.activeSymbol}</h3>
                        </div>
                        <span class="status-badge ${plan.status === 'TRIGGERED' ? 'badge-support' : 'badge-testing'}">${plan.status}</span>
                    </div>

                    <div class="dt-controls-row">
                        <label class="dt-mini-field">
                            <span>Stop-Regel</span>
                            <select id="dtStopRuleSelect" class="form-control">
                                <option value="or-mid" ${state.stopRule === 'or-mid' ? 'selected' : ''}>OR-Midpoint</option>
                                <option value="or-low" ${state.stopRule === 'or-low' ? 'selected' : ''}>OR-Low (weiter)</option>
                                <option value="atr-1.5" ${state.stopRule === 'atr-1.5' ? 'selected' : ''}>1.5x ATR (14)</option>
                                <option value="pct-2" ${state.stopRule === 'pct-2' ? 'selected' : ''}>2.0% Fix-Stop</option>
                            </select>
                        </label>
                        <label class="dt-mini-field">
                            <span>Ziel (R-Multiple)</span>
                            <select id="dtTargetRSelect" class="form-control">
                                <option value="1" ${state.targetR === 1 ? 'selected' : ''}>1R (Konservativ)</option>
                                <option value="1.5" ${state.targetR === 1.5 ? 'selected' : ''}>1.5R (Ausgewogen)</option>
                                <option value="2" ${state.targetR === 2 ? 'selected' : ''}>2R (Standard)</option>
                                <option value="3" ${state.targetR === 3 ? 'selected' : ''}>3R (Trend)</option>
                            </select>
                        </label>
                    </div>

                    <div class="dt-plan-strip">
                        <div><small>Entry</small><strong>${fmtPrice(plan.entry, plan.symbol)}</strong></div>
                        <div><small>Stop (${plan.stopLabel})</small><strong class="text-red">${fmtPrice(plan.stop, plan.symbol)}</strong></div>
                        <div><small>Ziel (${plan.targetR}R)</small><strong class="text-green">${fmtPrice(plan.target, plan.symbol)}</strong></div>
                    </div>

                    <div class="dt-sim-verdict ${sim.verdictTone === 'bull' ? 'verdict-badge-buy' : (sim.verdictTone === 'bear' ? 'verdict-badge-avoid' : 'verdict-badge-wait')}">
                        <strong>${sim.verdict}</strong>
                        <span>Break-Even: ${sim.breakEvenPct.toFixed(0)}% · Entschiedene Wins: ${sim.winAmongDecided.toFixed(1)}%</span>
                    </div>

                    <div class="dt-odds-grid">
                        <div class="dt-odd-box"><span>Ziel zuerst</span><strong class="text-green">${sim.targetPct.toFixed(1)}%</strong></div>
                        <div class="dt-odd-box"><span>Stop zuerst</span><strong class="text-red">${sim.stopPct.toFixed(1)}%</strong></div>
                        <div class="dt-odd-box"><span>Offen Close</span><strong>${sim.neitherPct.toFixed(1)}%</strong></div>
                        <div class="dt-odd-box"><span>Ø R-Wert</span><strong class="${sim.avgR >= 0 ? 'text-green' : 'text-red'}">${sim.avgR >= 0 ? '+' : ''}${sim.avgR.toFixed(2)}R</strong></div>
                    </div>

                    <div class="dt-hist-wrap" aria-label="Monte Carlo R-Verteilung">
                        <div class="dt-hist-bars">${histBarsHtml}</div>
                        <div class="dt-hist-axis"><span>-1R (Stop)</span><span>0R (Break-Even)</span><span>+${plan.targetR}R (Ziel)</span></div>
                    </div>

                    <div class="dt-card-foot">
                        <span>Zeitlimit: <strong>${plan.flatBy}</strong></span>
                    </div>
                </div>

                <!-- Karte 3: Risk Gate, Pelosi/Earnings & Stock->Crypto Impact -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// /TRADER-RISK · /TRADER-PELOSI · KRYPTO-IMPACT</div>
                            <h3 class="panel-title">Risk Gate &amp; Krypto-Auswirkung</h3>
                        </div>
                        <span class="status-badge ${risk.status === 'PASS' ? 'badge-support' : 'badge-resistance'}">${risk.status}</span>
                    </div>

                    <div class="dt-risk-box">
                        <div class="dt-risk-row">
                            <span>Max. Verlust / Trade</span>
                            <strong>$${state.maxLossUsd} (Konto $${state.accountBudget.toLocaleString('de-DE')})</strong>
                        </div>
                        <div class="dt-risk-row">
                            <span>Empfohlene Größe</span>
                            <strong>${risk.qty < 1 ? risk.qty.toFixed(4) : risk.qty.toFixed(2)} ${plan.symbol.replace('USDT', '')} (${fmtPrice(risk.orderNotional, plan.symbol)})</strong>
                        </div>
                        ${risk.warnings.length > 0 ? `<div class="dt-risk-warn">${risk.warnings[0]}</div>` : `<div class="dt-risk-ok">Alle Day-Trader-Regeln (Stop, CRV ${plan.targetR}:1, Budget) erfüllt.</div>`}
                    </div>

                    ${isCurrentStock && stockMeta ? `
                        <div class="dt-insider-box">
                            <div class="dt-insider-title">/trader-pelosi &amp; /trader-analyst (${stockMeta.symbol})</div>
                            <div class="dt-insider-line"><strong>Congress / STOCK Act:</strong> ${stockMeta.pelosiNote}</div>
                            <div class="dt-insider-line"><strong>Nächste Earnings:</strong> in ${stockMeta.earningsDays} Tagen · Letztes EPS: ${stockMeta.epsSurprise}</div>
                        </div>
                    ` : `
                        <div class="dt-insider-box">
                            <div class="dt-insider-title">Aktien → Krypto-Auswirkung (${impact.regime})</div>
                            <div class="dt-insider-line">${impact.advice}</div>
                        </div>
                    `}

                    <div class="dt-impact-title">Direkte Auswirkung auf Kryptowährungen (Beta-Korrelation):</div>
                    <div class="dt-impact-grid">${impactRowsHtml}</div>
                </div>
            </div>
        `;

        // Wire controls inside dynamic block
        const stopSel = document.getElementById('dtStopRuleSelect');
        const targetSel = document.getElementById('dtTargetRSelect');
        if (stopSel) {
            stopSel.addEventListener('change', () => {
                state.stopRule = stopSel.value;
                renderDayTraderUI();
            });
        }
        if (targetSel) {
            targetSel.addEventListener('change', () => {
                state.targetR = parseFloat(targetSel.value) || 2;
                renderDayTraderUI();
            });
        }
    }

    function selectAsset(symbol) {
        if (isStock(symbol) && window.switchAssetClass) {
            window.switchAssetClass('stock');
        } else if (!isStock(symbol) && window.switchAssetClass) {
            window.switchAssetClass('crypto');
        }
        const dd = document.getElementById('cryptoDropdown');
        if (dd) {
            dd.value = symbol;
            dd.dispatchEvent(new Event('change'));
        }
        const checkerSel = document.getElementById('checkerCoinSelect');
        if (checkerSel) {
            checkerSel.value = symbol;
            if (window.CopilotEngine && window.CopilotEngine.runInvestmentCheck) {
                window.CopilotEngine.runInvestmentCheck();
            }
        }
    }

    window.DayTraderSkill = {
        STOCK_UNIVERSE,
        isStock,
        selectAsset,
        getStockCryptoImpact: function () {
            return state.stockImpact || computeStockToCryptoImpact();
        },
        getPlanAndSim: function (symbol, price, candles) {
            const plan = computeTradePlan(symbol || state.activeSymbol, price || state.activePrice, candles || state.candles);
            const sim = runTimeMachine(plan, candles || state.candles, 2500);
            const risk = evaluateRiskGate(plan, sim);
            return { plan, sim, risk };
        },
        onAssetUpdated: function (symbol, price, candles) {
            if (symbol) state.activeSymbol = symbol;
            if (price > 0) state.activePrice = price;
            if (Array.isArray(candles) && candles.length > 0) state.candles = candles;
            renderDayTraderUI();
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        computeStockToCryptoImpact();
        renderDayTraderUI();
    });
})();
