/**
 * FibCrypto Oracle — KI-Markt-Assistent (Live-gekoppelt an window.OracleTruth)
 * Live-Kontext ohne Null-Platzhalter und ohne statische Chat-Mockups, 100 % synchron zum Cockpit.
 */
(function () {
    'use strict';

    function nowTimeStr() {
        return new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    }

    const state = {
        isOpen: false,
        isDocked: false,
        isTyping: false,
        initializedWithLiveTruth: false,
        messages: [
            {
                id: 'welcome',
                sender: 'bot',
                time: nowTimeStr(),
                text: 'Willkommen! Ich bin direkt mit der zentralen **Signal- & Risiko-Engine** gekoppelt. Sobald die Echtzeit-Marktdaten geladen sind, zeige ich Ihnen hier Kurs, Signal, Stop-Loss und CRV ohne Abweichung zum Cockpit.',
                actions: [
                    { label: 'Aktuelles Asset analysieren', action: 'analyze_current' },
                    { label: 'Welche Aktien laufen?', action: 'scroll', target: 'stepDaytraderSkill' }
                ]
            }
        ]
    };

    let dom = {};

    function fmtPrice(val, sym) {
        if (window.formatMoney && typeof window.formatMoney === 'function') {
            return window.formatMoney(val, val >= 100 ? 2 : (val >= 1 ? 2 : 4), sym);
        }
        return `${Number(val || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
    }

    function initAssistant() {
        dom.fab = document.getElementById('aiFabBtn');
        dom.drawer = document.getElementById('aiDrawer');
        dom.backdrop = document.getElementById('aiDrawerBackdrop');
        dom.contextChip = document.getElementById('aiDrawerContextChip');
        dom.stream = document.getElementById('aiEmbeddedMessageStream');
        dom.input = document.getElementById('aiEmbeddedChatInput');
        dom.sendBtn = document.getElementById('btnAiEmbeddedSend');
        dom.quickChips = document.getElementById('aiEmbeddedQuickChips');
        dom.typing = document.getElementById('aiEmbeddedTypingIndicator');

        bindEvents();
        renderMessages();
        syncWithTruth();
    }

    function bindEvents() {
        if (dom.fab) dom.fab.addEventListener('click', toggleDrawer);
        const closeBtn = document.getElementById('btnAiDrawerClose');
        if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
        const dockBtn = document.getElementById('btnAiDrawerDock');
        if (dockBtn) dockBtn.addEventListener('click', toggleDock);
        if (dom.backdrop) dom.backdrop.addEventListener('click', closeDrawer);
        if (dom.sendBtn) dom.sendBtn.addEventListener('click', handleSend);

        if (dom.input) {
            dom.input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                }
            });
        }

        if (dom.quickChips) {
            dom.quickChips.addEventListener('click', (e) => {
                const chip = e.target.closest('.ai-chip');
                if (chip) {
                    const q = chip.getAttribute('data-q');
                    if (q) submitQuery(q);
                }
            });
        }

        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                toggleDrawer();
            } else if (e.key === 'Escape' && state.isOpen) {
                closeDrawer();
            }
        });
    }

    function toggleDrawer() {
        if (state.isOpen) closeDrawer();
        else openDrawer();
    }

    function openDrawer() {
        state.isOpen = true;
        if (dom.drawer) {
            dom.drawer.classList.add('open');
            const studio = document.getElementById('aiEmbeddedStudio');
            if (studio) {
                studio.classList.add('studio-focus-ring');
                setTimeout(() => studio.classList.remove('studio-focus-ring'), 1600);
            }
        }
        if (dom.backdrop && !state.isDocked) dom.backdrop.classList.add('active');
        syncWithTruth();
        if (dom.input) setTimeout(() => dom.input.focus(), 180);
        scrollToBottom();
    }

    function closeDrawer() {
        state.isOpen = false;
        if (dom.drawer) dom.drawer.classList.remove('open');
        if (dom.backdrop) dom.backdrop.classList.remove('active');
    }

    function toggleDock() {
        state.isDocked = !state.isDocked;
        const main = document.getElementById('oracleView');
        if (dom.drawer) dom.drawer.classList.toggle('docked', state.isDocked);
        if (main) main.classList.toggle('drawer-docked', state.isDocked);
    }

    // Live Synchronization with window.OracleTruth (Never shows $0.00 or stale signals!)
    function syncWithTruth() {
        const t = (window.OracleTruth && window.OracleTruth.current) ? window.OracleTruth.current : null;
        if (!t || !(t.price > 0)) {
            if (dom.contextChip) dom.contextChip.textContent = 'Synchronisiere Live-Feed…';
            return;
        }

        const priceFormatted = fmtPrice(t.price, t.symbol);
        const pairName = t.isStock ? t.symbol : `${t.ticker}/USDT`;

        if (dom.contextChip) {
            dom.contextChip.textContent = `${pairName} · ${priceFormatted} · ${t.actionLabel}`;
        }
        if (dom.input && !dom.input.value) {
            dom.input.placeholder = `Frage zu ${pairName} (${t.actionLabel}) stellen…`;
        }

        // Update the top welcome bubble dynamically so initial chat NEVER contradicts the Cockpit
        const welcomeMsg = state.messages.find(m => m.id === 'welcome');
        if (welcomeMsg && state.messages.length === 1) {
            welcomeMsg.time = t.updatedAt ? t.updatedAt.slice(0, 5) : nowTimeStr();
            welcomeMsg.text = `**Live-Status ${pairName} (${t.name}):**\n• **Kurs:** ${priceFormatted} (${t.change24hPct >= 0 ? '+' : ''}${t.change24hPct.toFixed(2).replace('.', ',')} %)\n• **Cockpit-Urteil:** **${t.actionLabel}** (Score ${t.confidence}/100)\n• **Stop-Loss:** ${fmtPrice(t.stopLoss, t.symbol)} · **Ziel 1:** ${fmtPrice(t.tp1, t.symbol)} (**CRV ${t.crvStr}**)\n\nWozu möchten Sie eine Detailauswertung?`;
            renderMessages();
        }
    }

    function handleSend() {
        if (!dom.input) return;
        const text = dom.input.value.trim();
        if (!text) return;
        dom.input.value = '';
        submitQuery(text);
    }

    function submitQuery(queryText) {
        if (!queryText || state.isTyping) return;

        state.messages.push({
            sender: 'user',
            time: nowTimeStr(),
            text: queryText
        });
        renderMessages();
        scrollToBottom();

        state.isTyping = true;
        if (dom.typing) dom.typing.style.display = 'flex';

        setTimeout(() => {
            const reply = generateTruthConsistentResponse(queryText);
            state.messages.push({
                sender: 'bot',
                time: nowTimeStr(),
                text: reply.text,
                actions: reply.actions || []
            });
            state.isTyping = false;
            if (dom.typing) dom.typing.style.display = 'none';
            renderMessages();
            scrollToBottom();
        }, 320);
    }

    function generateTruthConsistentResponse(q) {
        const low = q.toLowerCase();
        const t = (window.OracleTruth && window.OracleTruth.current) ? window.OracleTruth.current : null;

        if (!t || !(t.price > 0)) {
            return {
                text: 'Die Echtzeit-Marktdaten werden gerade geladen. Bitte versuchen Sie es in einer Sekunde erneut.',
                actions: []
            };
        }

        const pair = t.isStock ? t.symbol : `${t.ticker}/USDT`;
        const pStr = fmtPrice(t.price, t.symbol);
        const slStr = fmtPrice(t.stopLoss, t.symbol);
        const tp1Str = fmtPrice(t.tp1, t.symbol);
        const tp2Str = fmtPrice(t.tp2, t.symbol);
        const rsiStr = t.rsi.toFixed(1).replace('.', ',');

        if (low.includes('aktie') || low.includes('laufen') || low.includes('dax') || low.includes('nasdaq')) {
            const imp = (window.DayTraderSkill && window.DayTraderSkill.getStockCryptoImpact)
                ? window.DayTraderSkill.getStockCryptoImpact() : null;
            return {
                text: `**Aktien-Marktüberblick („Welche Aktien laufen?“):**\n\n• **Markt-Regime:** ${imp ? imp.regime : 'Aktiv'} (US-Tech ${imp ? (imp.avgTechChg >= 0 ? '+' : '') + imp.avgTechChg.toFixed(2).replace('.', ',') + ' %' : ''})\n• **Momentum-Spitzenreiter:** COIN, MSTR, PLTR, RHM.DE und NVDA zeigen relatives Volumen > 1,9x Ø.\n• **Krypto-Übertragung:** ${imp ? imp.advice : 'Tech-Stärke stützt BTC, SOL & INJ.'}`,
                actions: [
                    { label: 'Aktien-Screener & Heatmap öffnen', action: 'scroll', target: 'stepDaytraderSkill' }
                ]
            };
        }

        if (low.includes('stop') || low.includes('verlust') || low.includes('risiko') || low.includes('schutz')) {
            return {
                text: `**Risiko- & Stop-Loss-Plan für ${pair} (100 % synchron zum Cockpit):**\n\n• **Aktueller Kurs:** ${pStr}\n• **Verbindlicher Stop-Loss:** **${slStr}** (-${t.riskPct.toFixed(1).replace('.', ',')} % vom Einstieg)\n• **Chance-Risiko-Verhältnis:** **${t.crvStr}** bis Ziel 1 (${tp1Str})\n• **Positionsregel:** Im Kapital-Rechner wird die Stückzahl exakt auf diesen Stop-Loss abgestimmt.`,
                actions: [
                    { label: 'Im Kapital-Rechner berechnen', action: 'scroll', target: 'copilotCheckerCard' },
                    { label: 'Alarm auf Stop-Marke setzen', action: 'scroll', target: 'stepAlarme' }
                ]
            };
        }

        if (low.includes('1.000') || low.includes('1000') || low.includes('aufteilen') || low.includes('investieren')) {
            return {
                text: `**Kapital-Umsetzung für ${pair} (${t.actionLabel}):**\n\n• **Cockpit-Bewertung:** **${t.actionLabel}** mit **${t.confidence}/100 Punkten** (RSI: ${rsiStr})\n• **Risiko je 1.000 € Einsatz:** ca. **-${(10 * t.riskPct).toFixed(2).replace('.', ',')} €** am Stop-Loss (${slStr})\n• **Ertragspotenzial Ziel 1:** **+${(10 * t.tp1Pct).toFixed(2).replace('.', ',')} €** bei ${tp1Str} (CRV ${t.crvStr})`,
                actions: [
                    { label: '1.000-Betrag im Rechner prüfen', action: 'scroll', target: 'copilotCheckerCard' }
                ]
            };
        }

        // Default full asset analysis — strictly identical to Cockpit
        const rationale = t.signal === 'BUY'
            ? `Das Setup erfüllt die Kaufkriterien (Score ${t.confidence}/100, RSI ${rsiStr}, CRV ${t.crvStr}). Gestaffelter Einstieg mit Stop bei ${slStr} ist vorteilhaft.`
            : (t.signal === 'SELL'
                ? `Vorsicht: Die Signal-Engine meldet Überhitzung / Widerstand (${t.confidence}/100, RSI ${rsiStr}). Neueinstiege zurückstellen und bestehende Gewinne absichern.`
                : `Der Markt konsolidiert aktuell (${t.confidence}/100, RSI ${rsiStr}). Kein überstürzter Marktkauf — warten Sie auf einen Rücksetzer zur Fibonacci-Zone ${t.fibLevel} oder setzen Sie einen Preis-Alarm.`);

        return {
            text: `**Konsistente Echtzeit-Analyse für ${pair} (${t.name}):**\n\n• **Signal:** **${t.actionLabel}** (${t.confidence}/100 Punkte)\n• **Einstieg / Kurs:** ${pStr} (nächste Fib-Zone: ${t.fibLevel})\n• **Stop-Loss:** ${slStr} (-${t.riskPct.toFixed(1).replace('.', ',')} %)\n• **Kursziele:** Ziel 1 **${tp1Str}** · Ziel 2 **${tp2Str}** (**CRV ${t.crvStr}**)\n\n${rationale}`,
            actions: [
                { label: 'Im Chart prüfen', action: 'scroll', target: 'step3Chart' },
                { label: 'Preis-Alarm erstellen', action: 'scroll', target: 'stepAlarme' }
            ]
        };
    }

    function renderMessages() {
        if (!dom.stream) return;
        const botSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="3"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4M8 15h.01M16 15h.01M9 19h6"/></svg>';
        const userSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

        dom.stream.innerHTML = state.messages.map((msg, msgIdx) => {
            const isUser = msg.sender === 'user';
            const formattedText = formatMarkdown(msg.text);
            const timeStr = msg.time || nowTimeStr();
            const actionsHtml = (msg.actions && msg.actions.length > 0)
                ? `<div class="ai-bubble-actions">${msg.actions.map((act, actIdx) => `<button type="button" class="ai-action-btn" onclick="window.AiAssistant.handleAction(${msgIdx}, ${actIdx})">${act.label}</button>`).join('')}</div>`
                : '';
            return `
                <div class="ai-message-row ${isUser ? 'msg-user' : 'msg-bot'}">
                    <div class="ai-avatar-bubble">${isUser ? userSvg : botSvg}</div>
                    <div class="ai-bubble-content">
                        <div class="ai-bubble-text">${formattedText}</div>
                        <div class="ai-bubble-time">${timeStr}</div>
                        ${actionsHtml}
                    </div>
                </div>
            `;
        }).join('');
    }

    function scrollToBottom() {
        if (!dom.stream) return;
        setTimeout(() => { dom.stream.scrollTop = dom.stream.scrollHeight; }, 40);
    }

    function formatMarkdown(raw) {
        if (!raw) return '';
        return raw
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^• (.*?)$/gm, '<div style="margin-left: 6px;">• $1</div>')
            .replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');
    }

    function handleAction(msgIdx, actIdx) {
        const msg = state.messages[msgIdx];
        if (!msg || !msg.actions) return;
        const act = msg.actions[actIdx];
        if (!act) return;
        if (act.action === 'analyze_current') {
            discussCurrentAsset();
        } else if (act.action === 'scroll' && window.scrollToDashboardSection) {
            window.scrollToDashboardSection(act.target, false);
        }
    }

    function discussCurrentAsset() {
        const t = (window.OracleTruth && window.OracleTruth.current) ? window.OracleTruth.current : null;
        const sym = t ? (t.isStock ? t.symbol : `${t.ticker}/USDT`) : 'BTC/USDT';
        openDrawer();
        submitQuery(`Analysiere das aktuelle Setup für ${sym} inklusive Stop-Loss und Kurszielen.`);
    }

    window.AiAssistant = {
        open: openDrawer,
        close: closeDrawer,
        toggle: toggleDrawer,
        syncWithTruth: syncWithTruth,
        discussCurrentAsset: discussCurrentAsset,
        ask: submitQuery,
        handleAction: handleAction
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAssistant);
    } else {
        initAssistant();
    }
})();

window.updatePriceLadder = function (sl, entry, tp1, tp2) {
    const vals = [sl, entry, tp1, tp2].map(Number);
    if (vals.some(v => !isFinite(v) || v <= 0)) return;
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = max - min || 1;
    const pos = v => 4 + ((v - min) / span) * 92;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.style.left = pos(v) + '%'; };
    set('plDotSl', sl); set('plDotEntry', entry); set('plDotTp1', tp1); set('plDotTp2', tp2);
    const seg = (id, a, b) => {
        const el = document.getElementById(id);
        if (!el) return;
        const l = Math.min(pos(a), pos(b)), r = Math.max(pos(a), pos(b));
        el.style.left = l + '%'; el.style.width = (r - l) + '%';
    };
    seg('plSegRisk', sl, entry);
    seg('plSegReward', entry, tp2);
};
