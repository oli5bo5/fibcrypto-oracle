/**
 * Equities Market Hub ("Welche Aktien laufen?") & Day-Trader 11-Skill Suite (v19.0)
 * Covers:
 * - Global Index Bar (S&P 500, NASDAQ 100, Dow Jones, DAX 40, TecDAX, EuroStoxx 50) + 5d Sparklines
 * - Interactive Sector Heatmap & Sector Rotation (1T / 1W / 1M)
 * - Market Leaderboards: Top-Gainer, Top-Loser, Volumen-Leader, 52W-Hoch Breakouts, US Pre-Market Mover
 * - Filterable 18-Stock Screener (Sector, Exchange, Presets, Relative Strength vs Index, 5d Sparklines, Watchlist Star)
 * - Per-Stock Context Card (KGV, Market Cap, Dividend, Earnings Calendar, Stock News, Pelosi Tracker)
 * - 10,000x Monte-Carlo Time Machine (Seed 19), Risk Gate (PASS/BLOCK), Macro Calendar & Stock->Crypto Impact
 */
(function () {
    'use strict';

    const INDICES = [
        { id: 'SPX', name: 'S&P 500', points: 6052.40, chg: 0.74, spark: [5980, 6002, 5995, 6028, 6052] },
        { id: 'NDX', name: 'NASDAQ 100', points: 21780.15, chg: 1.28, spark: [21310, 21440, 21490, 21610, 21780] },
        { id: 'DJI', name: 'Dow Jones', points: 44190.80, chg: 0.32, spark: [43950, 44010, 43980, 44110, 44191] },
        { id: 'DAX', name: 'DAX 40', points: 20412.60, chg: 0.86, spark: [20090, 20180, 20240, 20310, 20413] },
        { id: 'TDX', name: 'TecDAX', points: 3645.20, chg: 1.14, spark: [3570, 3592, 3605, 3621, 3645] },
        { id: 'SX5E', name: 'EuroStoxx 50', points: 4986.50, chg: 0.58, spark: [4920, 4945, 4938, 4968, 4987] }
    ];

    const SECTORS = [
        { id: 'ai_semi', name: 'KI & Halbleiter', mcapWeight: '28 %', d1: 2.35, w1: 6.40, m1: 14.8, leader: 'NVDA' },
        { id: 'crypto_fin', name: 'Krypto-Proxies & Fintech', mcapWeight: '9 %', d1: 3.45, w1: 9.20, m1: 24.5, leader: 'COIN' },
        { id: 'cloud_sw', name: 'Cloud & Enterprise-IT', mcapWeight: '22 %', d1: 1.18, w1: 3.10, m1: 8.4, leader: 'SAP.DE' },
        { id: 'defense', name: 'Rüstung & Luftfahrt', mcapWeight: '10 %', d1: 1.95, w1: 5.30, m1: 16.2, leader: 'RHM.DE' },
        { id: 'ev_auto', name: 'E-Mobilität & Autonomie', mcapWeight: '8 %', d1: 1.62, w1: 4.15, m1: 11.6, leader: 'TSLA' },
        { id: 'ind_auto', name: 'Industrie & Automation', mcapWeight: '9 %', d1: 0.64, w1: 1.85, m1: 5.1, leader: 'SIE.DE' },
        { id: 'finance', name: 'Finanzen & Versicherung', mcapWeight: '8 %', d1: 0.72, w1: 2.10, m1: 6.3, leader: 'ALV.DE' },
        { id: 'telecom', name: 'Telekom & Infrastruktur', mcapWeight: '6 %', d1: -0.28, w1: 0.90, m1: 3.8, leader: 'DTE.DE' }
    ];

    const MACRO_CALENDAR = [
        { date: 'Mi, 14:30', region: 'USA', event: 'US-Verbraucherpreise (CPI YoY)', consensus: '2,6 %', impact: 'Hoch · Treiber für NASDAQ & BTC Risk-On' },
        { date: 'Do, 14:15', region: 'EZB', event: 'EZB-Zinsentscheid & Pressekonferenz', consensus: '3,00 %', impact: 'Hoch · Bewegt DAX 40, EUR/USD & Liquidität' },
        { date: 'Fr, 14:30', region: 'USA', event: 'US-Arbeitsmarktbericht (Non-Farm Payrolls)', consensus: '+185k', impact: 'Hoch · Volatilitäts-Impuls um 14:30 Uhr' },
        { date: 'Mo, 10:00', region: 'DE', event: 'ifo-Geschäftsklimaindex Deutschland', consensus: '86,2 Pkt', impact: 'Mittel · Impuls für DAX-Industriewerte' }
    ];

    const STOCK_UNIVERSE = [
        { symbol: 'NVDA', name: 'NVIDIA Corp.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'ai_semi', sector: 'KI & Halbleiter', mcap: '3,38 Bio. $', pe: '44,2', div: '0,03 %', price: 138.85, change: 2.85, preMarket: 1.45, w1: 6.8, m1: 15.4, ytd: 178.0, relVol: 2.15, dist52w: -1.2, distDayHigh: -0.4, rsi: 55.4, orLow: 134.80, orHigh: 137.40, setup: 'ORB Breakout', earningsDate: '26. Feb', epsSurprise: '+9,4 %', cryptoCorr: ['INJ', 'SOL', 'BTC'], corrBeta: 0.86, spark: [131.2, 133.5, 134.9, 135.0, 138.85], profile: 'Weltmarktführer für KI-Rechenzentrums-GPUs (Blackwell/Hopper) und wichtigster Taktgeber für KI-Kryptos.', pelosiNote: 'STOCK-Act: Call-Optionen gemeldet · Institutioneller KI-Zufluss', news: ['Starke Blackwell-Nachfrage hebt Analystenziele für Q1 an', 'Hyperscaler erhöhen KI-Capex-Budgets um weitere 18 %'] },
        { symbol: 'COIN', name: 'Coinbase Global', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'crypto_fin', sector: 'Krypto-Proxies', mcap: '78 Mrd. $', pe: '38,5', div: '0,00 %', price: 312.40, change: 4.65, preMarket: 2.30, w1: 11.4, m1: 28.6, ytd: 94.2, relVol: 2.85, dist52w: -0.6, distDayHigh: -0.3, rsi: 59.2, orLow: 299.00, orHigh: 306.50, setup: '52W-Breakout', earningsDate: '13. Feb', epsSurprise: '+18,2 %', cryptoCorr: ['BTC', 'ETH', 'SOL'], corrBeta: 0.94, spark: [284, 291, 296, 298.5, 312.4], profile: 'Größte regulierte US-Kryptobörse & Custody-Partner der US-Spot-ETFs — direkter Vorlaufindikator für Krypto.', pelosiNote: 'Institutionelle ETF-Custody-Zuflüsse auf Rekordhoch', news: ['Spot-Handelsvolumen und Base-Layer-2-Umsätze ziehen deutlich an', 'Institutionelle Derivate-Nachfrage erreicht neues Quartalshoch'] },
        { symbol: 'MSTR', name: 'Strategy (MicroStrategy)', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'crypto_fin', sector: 'Krypto-Proxies', mcap: '86 Mrd. $', pe: 'n/a', div: '0,00 %', price: 394.20, change: 5.12, preMarket: 2.85, w1: 13.8, m1: 34.0, ytd: 412.0, relVol: 3.10, dist52w: -2.4, distDayHigh: -0.7, rsi: 61.5, orLow: 376.00, orHigh: 386.00, setup: 'ORB Breakout', earningsDate: '05. Feb', epsSurprise: '+4,0 %', cryptoCorr: ['BTC'], corrBeta: 0.97, spark: [352, 366, 371, 375, 394.2], profile: 'Größter börsennotierter Bitcoin-Treasury-Halter weltweit — agiert als gehebelter BTC-Proxy an der NASDAQ.', pelosiNote: 'Aufnahme in große US-Indizes sorgt für passive ETF-Käufe', news: ['Weitere Bitcoin-Bestandsaufstockung über Wandelanleihen gemeldet', 'Hohes Options- und Handelsvolumen führt US-Momentum-Listen an'] },
        { symbol: 'PLTR', name: 'Palantir Technologies', exchange: 'NYSE', indexBench: 0.74, sectorId: 'ai_semi', sector: 'KI & Halbleiter', mcap: '168 Mrd. $', pe: '112,0', div: '0,00 %', price: 74.60, change: 3.78, preMarket: 1.90, w1: 9.6, m1: 26.4, ytd: 325.0, relVol: 2.45, dist52w: -0.3, distDayHigh: -0.2, rsi: 62.8, orLow: 71.80, orHigh: 73.20, setup: '52W-Breakout', earningsDate: '03. Feb', epsSurprise: '+14,5 %', cryptoCorr: ['INJ', 'SOL'], corrBeta: 0.74, spark: [68.2, 69.5, 71.0, 71.88, 74.6], profile: 'KI-Entscheidungsplattform (AIP) für Verteidigung und Industrie mit starkem US-Regierungs-Auftragseingang.', pelosiNote: 'Starke institutionelle Momentum-Käufe seit S&P-500-Aufnahme', news: ['Neuer mehrjähriger US-Verteidigungs- und Enterprise-AIP-Vertrag', 'Neues 52-Wochen-Hoch bei 2,45-fachem Durchschnittsvolumen'] },
        { symbol: 'RHM.DE', name: 'Rheinmetall AG', exchange: 'XETRA', indexBench: 0.86, sectorId: 'defense', sector: 'Rüstung & Luftfahrt', mcap: '28,4 Mrd. €', pe: '29,4', div: '1,10 %', price: 648.50, change: 2.94, preMarket: 0.85, w1: 7.4, m1: 18.9, ytd: 118.5, relVol: 1.95, dist52w: -0.8, distDayHigh: -0.3, rsi: 58.6, orLow: 632.00, orHigh: 641.00, setup: '52W-Breakout', earningsDate: '12. Mär', epsSurprise: '+7,8 %', cryptoCorr: ['BTC'], corrBeta: 0.28, spark: [608, 619, 626, 630, 648.5], profile: 'Stärkster DAX-40-Trendwert im Bereich Sicherheits- und Verteidigungstechnologie mit Rekord-Auftragsbestand.', pelosiNote: 'DAX-Relative-Stärke-Spitzenreiter (+2,08 % über Index)', news: ['Auftragsbestand erreicht neuen Rekordwert durch NATO-Rahmenverträge', 'Ausbruch auf neues 52-Wochen-Hoch im XETRA-Handel'] },
        { symbol: 'AVGO', name: 'Broadcom Inc.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'ai_semi', sector: 'KI & Halbleiter', mcap: '1,05 Bio. $', pe: '36,8', div: '1,05 %', price: 224.80, change: 2.42, preMarket: 1.15, w1: 8.2, m1: 21.5, ytd: 102.4, relVol: 1.88, dist52w: -1.1, distDayHigh: -0.5, rsi: 57.1, orLow: 219.20, orHigh: 222.40, setup: 'ORB Breakout', earningsDate: '06. Mär', epsSurprise: '+11,2 %', cryptoCorr: ['INJ', 'LINK'], corrBeta: 0.79, spark: [208, 213, 216, 219.5, 224.8], profile: 'Führend bei maßgeschneiderten KI-ASIC-Beschleunigern, Netzwerk-Chips und Enterprise-Virtualisierung (VMware).', pelosiNote: 'STOCK-Act: Pelosi Call-Positionen in AVGO gemeldet', news: ['Maßgeschneiderte KI-XPU-Aufträge großer Cloud-Anbieter wachsen rasant', 'Dividendenanhebung und starker Free-Cashflow überzeugen Analysten'] },
        { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'ev_auto', sector: 'E-Mobilität & Autonomie', mcap: '1,15 Bio. $', pe: '98,4', div: '0,00 %', price: 364.18, change: 1.92, preMarket: 1.10, w1: 5.4, m1: 14.2, ytd: 46.8, relVol: 1.76, dist52w: -3.5, distDayHigh: -0.6, rsi: 52.8, orLow: 354.47, orHigh: 362.18, setup: 'ORB Breakout', earningsDate: '29. Jan', epsSurprise: '+8,6 %', cryptoCorr: ['DOGE', 'BTC', 'SOL'], corrBeta: 0.76, spark: [346, 351, 355, 357.3, 364.18], profile: 'Pionier für E-Fahrzeuge, Energiespeicher (Megapack) und autonomes Fahren / Robotik mit hoher Retail-Dynamik.', pelosiNote: 'Hohe Intraday-Liquidität · Klassischer ORB-Daytrading-Favorit', news: ['Energiespeicher-Sparte meldet Rekord-Auslieferungen im Quartal', '15-Minuten Opening-Range nach oben durchbrochen ($362,18)'] },
        { symbol: 'SAP.DE', name: 'SAP SE', exchange: 'XETRA', indexBench: 0.86, sectorId: 'cloud_sw', sector: 'Cloud & Enterprise-IT', mcap: '282 Mrd. €', pe: '42,5', div: '0,95 %', price: 241.60, change: 1.54, preMarket: 0.60, w1: 3.9, m1: 9.8, ytd: 72.4, relVol: 1.42, dist52w: -0.9, distDayHigh: -0.3, rsi: 54.1, orLow: 237.40, orHigh: 240.10, setup: 'Bull Flag', earningsDate: '28. Jan', epsSurprise: '+6,5 %', cryptoCorr: ['ETH', 'LINK'], corrBeta: 0.54, spark: [233.5, 235.8, 237.2, 237.9, 241.6], profile: 'Wertvollster DAX-Konzern — Cloud-ERP-Transformation und Business-AI treiben zweistelliges Margenwachstum.', pelosiNote: 'Schwergewicht im DAX & TecDAX mit konstanter Relativer Stärke', news: ['Cloud-Auftragsbestand (Current Cloud Backlog) wächst über 25 %', 'SAP bestätigt Jahresausblick und baut KI-Copilot Joule aus'] },
        { symbol: 'META', name: 'Meta Platforms', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'cloud_sw', sector: 'Cloud & Enterprise-IT', mcap: '1,56 Bio. $', pe: '28,6', div: '0,32 %', price: 618.40, change: 1.48, preMarket: 0.75, w1: 4.2, m1: 10.6, ytd: 74.5, relVol: 1.35, dist52w: -2.1, distDayHigh: -0.5, rsi: 53.6, orLow: 609.00, orHigh: 615.20, setup: 'Bull Flag', earningsDate: '30. Jan', epsSurprise: '+10,4 %', cryptoCorr: ['SOL', 'BTC'], corrBeta: 0.65, spark: [596, 602, 608, 609.4, 618.4], profile: 'KI-gestützte Werbeplattform (Llama-Ökosystem, Reels, WhatsApp) mit hoher operativer Marge.', pelosiNote: 'Kernbestand institutioneller US-Tech-Portfolios', news: ['KI-Anzeigenoptimierung steigert durchschnittlichen Erlös pro Nutzer', 'Stabile Konsolidierung knapp unter 52-Wochen-Hoch'] },
        { symbol: 'AMZN', name: 'Amazon.com Inc.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'cloud_sw', sector: 'Cloud & Enterprise-IT', mcap: '2,32 Bio. $', pe: '41,2', div: '0,00 %', price: 221.30, change: 1.32, preMarket: 0.65, w1: 4.6, m1: 11.9, ytd: 45.6, relVol: 1.48, dist52w: -1.4, distDayHigh: -0.4, rsi: 55.0, orLow: 218.10, orHigh: 220.40, setup: 'Bull Flag', earningsDate: '06. Feb', epsSurprise: '+12,1 %', cryptoCorr: ['ETH', 'BTC'], corrBeta: 0.64, spark: [212.5, 215.0, 217.4, 218.4, 221.3], profile: 'AWS-Cloud-Marktführer und globaler E-Commerce-Konzern mit stark steigendem operativem Cashflow.', pelosiNote: 'STOCK-Act: Langfristige Call-Positionen in Congress-Filings', news: ['AWS-Wachstum beschleunigt sich durch generative KI-Workloads', 'Logistik-Automatisierung hebt Nordamerika-Marge auf Rekordwert'] },
        { symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'cloud_sw', sector: 'Cloud & Enterprise-IT', mcap: '3,16 Bio. $', pe: '34,8', div: '0,78 %', price: 424.75, change: 1.15, preMarket: 0.45, w1: 2.8, m1: 6.4, ytd: 14.8, relVol: 1.18, dist52w: -8.9, distDayHigh: -0.5, rsi: 51.0, orLow: 418.50, orHigh: 423.10, setup: '20d Reclaim', earningsDate: '29. Jan', epsSurprise: '+4,8 %', cryptoCorr: ['ETH', 'LINK', 'BTC'], corrBeta: 0.66, spark: [414, 417, 419, 419.9, 424.75], profile: 'Enterprise-Cloud- (Azure) und Copilot-KI-Standard mit höchster Bilanzqualität (AAA-Rating).', pelosiNote: 'STOCK-Act: Regelmäßige Zukäufe in US-Kongress-Depots', news: ['Azure-KI-Umsätze wachsen über 30 % im Jahresvergleich', 'Rückeroberung der 20-Tage-Linie bestätigt stabilen Aufwärtstrend'] },
        { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'cloud_sw', sector: 'Big Tech', mcap: '3,48 Bio. $', pe: '35,2', div: '0,44 %', price: 229.40, change: 0.88, preMarket: 0.30, w1: 2.1, m1: 5.2, ytd: 23.5, relVol: 1.05, dist52w: -3.2, distDayHigh: -0.4, rsi: 49.5, orLow: 226.10, orHigh: 228.90, setup: 'Bull Flag', earningsDate: '30. Jan', epsSurprise: '+3,9 %', cryptoCorr: ['BTC', 'ETH'], corrBeta: 0.61, spark: [224.8, 226.0, 226.9, 227.4, 229.4], profile: 'Größtes Börsenunternehmen nach Marktkapitalisierung mit hochprofitabler Services-Sparte und Aktienrückkäufen.', pelosiNote: 'Stabiler Anker für US-Indizes (S&P 500 & NASDAQ 100)', news: ['Services-Umsatz erreicht neues Allzeithoch über 25 Mrd. $ pro Quartal', 'Geringe Volatilität stützt Gesamtmarkt-Stabilität'] },
        { symbol: 'ALV.DE', name: 'Allianz SE', exchange: 'XETRA', indexBench: 0.86, sectorId: 'finance', sector: 'Finanzen & Versicherung', mcap: '115 Mrd. €', pe: '11,8', div: '4,65 %', price: 296.10, change: 0.72, preMarket: 0.20, w1: 2.2, m1: 6.5, ytd: 22.4, relVol: 1.12, dist52w: -1.8, distDayHigh: -0.3, rsi: 50.2, orLow: 292.00, orHigh: 295.40, setup: '20d Reclaim', earningsDate: '21. Feb', epsSurprise: '+5,1 %', cryptoCorr: ['ETH', 'BTC'], corrBeta: 0.39, spark: [290.2, 291.8, 293.0, 294.0, 296.1], profile: 'Europas führender Versicherungskonzern und Asset-Manager (PIMCO) mit starker Dividende & Aktienrückkäufen.', pelosiNote: 'Attraktiver Value- & Dividenden-Anker im DAX 40', news: ['Operatives Ergebnis übertrifft Konsens dank starkem Schaden/Unfall-Geschäft', 'Dividendenrendite von 4,65 % zieht institutionelle Anleger an'] },
        { symbol: 'SIE.DE', name: 'Siemens AG', exchange: 'XETRA', indexBench: 0.86, sectorId: 'ind_auto', sector: 'Industrie & Automation', mcap: '149 Mrd. €', pe: '17,4', div: '2,52 %', price: 186.50, change: 0.64, preMarket: 0.15, w1: 1.9, m1: 5.4, ytd: 12.8, relVol: 1.08, dist52w: -4.2, distDayHigh: -0.6, rsi: 47.8, orLow: 184.10, orHigh: 187.00, setup: '20d Reclaim', earningsDate: '13. Feb', epsSurprise: '+4,2 %', cryptoCorr: ['BTC', 'LINK'], corrBeta: 0.44, spark: [182.9, 183.8, 184.6, 185.3, 186.5], profile: 'Technologiekonzern für Industrie-Digitalisierung, Smart Infrastructure (Rechenzentrums-Stromnetze) und Mobilität.', pelosiNote: 'Profiteur des globalen Rechenzentrums- und Stromnetz-Ausbaus', news: ['Smart-Infrastructure-Sparte profitiert stark von KI-Rechenzentrumsbau', 'Solider Auftragsbestand stützt Margenprognose'] },
        { symbol: 'DTE.DE', name: 'Deutsche Telekom', exchange: 'XETRA', indexBench: 0.86, sectorId: 'telecom', sector: 'Telekom & Infrastruktur', mcap: '145 Mrd. €', pe: '15,6', div: '3,10 %', price: 29.10, change: -0.28, preMarket: -0.10, w1: 0.9, m1: 4.1, ytd: 33.8, relVol: 0.94, dist52w: -2.6, distDayHigh: -0.9, rsi: 48.4, orLow: 28.85, orHigh: 29.30, setup: 'Bull Flag', earningsDate: '26. Feb', epsSurprise: '+3,4 %', cryptoCorr: ['BTC'], corrBeta: 0.32, spark: [28.8, 29.0, 29.25, 29.18, 29.1], profile: 'Defensiver DAX-Champion mit starker US-Ertragsperle T-Mobile US und verlässlichem Cashflow.', pelosiNote: 'Defensiver Stabilitätsanker bei Markt-Rücksetzern', news: ['T-Mobile US hebt Free-Cashflow-Prognose weiter an', 'Gesunde Verschnaufpause nach mehrwöchigem Aufwärtstrend'] },
        { symbol: 'AIR.DE', name: 'Airbus SE', exchange: 'XETRA', indexBench: 0.86, sectorId: 'defense', sector: 'Rüstung & Luftfahrt', mcap: '114 Mrd. €', pe: '26,2', div: '1,25 %', price: 143.90, change: -0.65, preMarket: -0.25, w1: -1.2, m1: 2.8, ytd: 3.9, relVol: 1.15, dist52w: -16.4, distDayHigh: -1.1, rsi: 38.6, orLow: 142.80, orHigh: 145.20, setup: 'Oversold Bounce', earningsDate: '20. Feb', epsSurprise: '+1,8 %', cryptoCorr: ['BTC'], corrBeta: 0.31, spark: [146.5, 145.8, 145.0, 144.8, 143.9], profile: 'Weltgrößter Verkehrsflugzeugbauer mit prall gefüllten Auftragsbüchern über mehr als 8.500 Maschinen.', pelosiNote: 'Überverkauftes Rebound-Setup nahe Fibonacci-Unterstützung', news: ['Lieferketten stabilisieren sich langsam zum Quartalsende', 'RSI unter 39 signalisiert technisches Rebound-Potenzial'] },
        { symbol: 'IFX.DE', name: 'Infineon Technologies', exchange: 'XETRA', indexBench: 0.86, sectorId: 'ai_semi', sector: 'KI & Halbleiter', mcap: '41,5 Mrd. €', pe: '18,9', div: '1,12 %', price: 31.85, change: -1.15, preMarket: -0.40, w1: -2.4, m1: 3.2, ytd: -14.2, relVol: 1.52, dist52w: -17.8, distDayHigh: -1.6, rsi: 36.8, orLow: 31.50, orHigh: 32.40, setup: 'Oversold Bounce', earningsDate: '04. Feb', epsSurprise: '+2,1 %', cryptoCorr: ['LINK', 'ETH'], corrBeta: 0.56, spark: [32.9, 32.6, 32.4, 32.22, 31.85], profile: 'Weltmarktführer bei Leistungshalbleitern für E-Mobilität und KI-Server-Stromversorgung.', pelosiNote: 'Antizyklisches Dip-Setup mit RSI < 38', news: ['KI-Server-Stromversorgungs-Chips wachsen stark trotz Auto-Lagerabbau', 'Technischer Test der Unterstützungszone um 31,50 €'] },
        { symbol: 'AMD', name: 'Advanced Micro Devices', exchange: 'NASDAQ', indexBench: 1.28, sectorId: 'ai_semi', sector: 'KI & Halbleiter', mcap: '214 Mrd. $', pe: '39,4', div: '0,00 %', price: 132.10, change: -1.68, preMarket: 0.55, w1: -3.8, m1: -6.5, ytd: -10.4, relVol: 1.72, dist52w: -38.5, distDayHigh: -1.9, rsi: 35.4, orLow: 130.80, orHigh: 134.50, setup: 'Oversold Bounce', earningsDate: '04. Feb', epsSurprise: '+3,2 %', cryptoCorr: ['INJ', 'SOL'], corrBeta: 0.78, spark: [138.4, 136.8, 135.2, 134.35, 132.1], profile: 'Zweiter großer Anbieter von KI-Beschleunigern (Instinct MI325X) und Server-CPUs (EPYC).', pelosiNote: 'Überverkaufter KI-Nachzügler (RSI 35,4) mit Vorbörsen-Stabilisierung', news: ['EPYC-Server-Marktanteil steigt weiter auf über 34 %', 'Klassisches Oversold-Bounce-Setup im Day-Trader-Scanner'] }
    ];

    const state = {
        activeSymbol: 'NVDA',
        activePrice: 138.85,
        candles: [],
        stopRule: 'or-mid',
        targetR: 2,
        maxLossUsd: 50,
        accountBudget: 5000,
        heatmapHorizon: 'd1', // 'd1', 'w1', 'm1'
        leaderboardTab: 'gainers', // 'gainers', 'losers', 'volume', 'high52', 'premarket'
        screenerPreset: 'all', // 'all', 'momentum', 'oversold', 'breakout52', 'dax', 'crypto_proxy'
        screenerExchange: 'all', // 'all', 'US', 'XETRA'
        screenerSector: 'all',
        lastSimResult: null,
        stockImpact: null
    };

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

    function fmtNum(v, dec = 2) {
        return Number(v || 0).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    }

    function fmtPct(v, dec = 2) {
        const n = Number(v || 0);
        return `${n >= 0 ? '+' : ''}${fmtNum(n, dec)} %`;
    }

    function fmtPrice(val, sym) {
        if (window.formatMoney && typeof window.formatMoney === 'function') {
            return window.formatMoney(val, val >= 100 ? 2 : (val >= 1 ? 2 : 4), sym || state.activeSymbol);
        }
        const isDe = sym && sym.endsWith('.DE');
        return `${fmtNum(val, 2)} ${isDe ? '€' : '$'}`;
    }

    function renderSparklineSvg(arr, isPositive) {
        if (!arr || arr.length < 2) return '';
        const min = Math.min(...arr);
        const max = Math.max(...arr);
        const span = (max - min) || 1;
        const w = 68, h = 22;
        const pts = arr.map((v, i) => {
            const x = (i / (arr.length - 1)) * (w - 4) + 2;
            const y = h - 3 - ((v - min) / span) * (h - 6);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        const stroke = isPositive ? '#059669' : '#dc2626';
        return `<svg class="dt-spark-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
    }

    function computeTradePlan(symbol, price, candles) {
        const stockMeta = STOCK_UNIVERSE.find(s => s.symbol === symbol);
        const liveP = price > 0 ? price : (stockMeta ? stockMeta.price : 89400);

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
        let stop, stopLabel;

        if (state.stopRule === 'or-low') {
            stop = Math.min(orLow, entry * 0.985);
            stopLabel = 'OR-Tief';
        } else if (state.stopRule === 'atr-1.5') {
            stop = entry - Math.max(atrVal * 1.5, entry * 0.008);
            stopLabel = '1,5x ATR';
        } else if (state.stopRule === 'pct-2') {
            stop = entry * 0.98;
            stopLabel = '2,0 % Fix';
        } else {
            stop = Math.min(orMid, entry * 0.992);
            stopLabel = 'OR-Mitte';
        }

        if (entry - stop < entry * 0.0025) stop = entry * 0.992;

        const riskPerUnit = entry - stop;
        const target = entry + state.targetR * riskPerUnit;
        const triggered = entry > orHigh;
        const status = triggered ? 'AUSGELÖST' : (entry >= orMid ? 'WARTEND' : 'UNTER OR');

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
            setup: stockMeta ? stockMeta.setup : (triggered ? 'ORB Breakout' : 'Fibonacci-Support'),
            flatBy: isStock(symbol) ? '15:55 ET (Kein Übernacht-Risiko)' : '24/7 Trailing-Stop'
        };
    }

    function runTimeMachine(plan, candles, replays = 10000) {
        const rand = mulberry32(19);
        const ratios = [];
        if (candles && candles.length > 10) {
            for (let i = 1; i < candles.length; i++) {
                const prevC = candles[i - 1].close || 1;
                ratios.push({ h: candles[i].high / prevC, l: candles[i].low / prevC, c: candles[i].close / prevC });
            }
        } else {
            for (let i = 0; i < 40; i++) {
                const drift = (i % 3 === 0 ? -0.003 : 0.0026);
                ratios.push({ h: 1 + Math.abs(drift) + 0.004, l: 1 - Math.abs(drift) - 0.0034, c: 1 + drift });
            }
        }

        const barsPerSession = plan.isStock ? 18 : 24;
        let targetFirst = 0, stopFirst = 0, neither = 0, sumR = 0;
        const rBuckets = new Array(12).fill(0);

        for (let s = 0; s < replays; s++) {
            let p = plan.entry;
            let outcome = 'neither';
            let rVal = 0;
            for (let b = 0; b < barsPerSession; b++) {
                const r = ratios[Math.floor(rand() * ratios.length)];
                const barHigh = p * r.h;
                const barLow = p * r.l;
                p = p * r.c;
                if (barLow <= plan.stop) { outcome = 'stop'; rVal = -1; break; }
                if (barHigh >= plan.target) { outcome = 'target'; rVal = plan.targetR; break; }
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
        if (edge >= 12) { verdict = 'Stark Richtung Ziel (Positiver Vorteil)'; verdictTone = 'bull'; }
        else if (edge >= 4) { verdict = 'Leicht Richtung Ziel'; verdictTone = 'bull'; }
        else if (edge <= -10) { verdict = 'Richtung Stop (Erhöhtes Risiko)'; verdictTone = 'bear'; }
        else if (edge <= -4) { verdict = 'Leicht Richtung Stop'; verdictTone = 'bear'; }

        return { replays, seed: 19, targetPct, stopPct, neitherPct, avgR, breakEvenPct, winAmongDecided, verdict, verdictTone, rBuckets };
    }

    function evaluateRiskGate(plan, sim) {
        const qty = state.maxLossUsd / Math.max(0.0001, plan.riskPerUnit);
        const orderNotional = qty * plan.entry;
        const blocks = [];
        const warnings = [];

        if (plan.targetR < 1.0) blocks.push('CRV unter Minimum (1,0R)');
        if (orderNotional > state.accountBudget) warnings.push('Positionswert übersteigt Muster-Budget (Teilposition wählen)');
        if (sim && sim.verdictTone === 'bear') warnings.push('Time Machine zeigt negativen Erwartungswert');

        return {
            status: blocks.length === 0 ? 'FREIGEGEBEN' : 'BLOCKIERT',
            qty,
            orderNotional,
            maxLoss: qty * plan.riskPerUnit,
            blocks,
            warnings
        };
    }

    function computeStockToCryptoImpact() {
        const usStocks = STOCK_UNIVERSE.filter(s => s.exchange !== 'XETRA');
        const daxStocks = STOCK_UNIVERSE.filter(s => s.exchange === 'XETRA');
        const avgTechChg = usStocks.reduce((a, b) => a + b.change, 0) / usStocks.length;
        const daxAvgChg = daxStocks.reduce((a, b) => a + b.change, 0) / daxStocks.length;
        const orbBreakouts = STOCK_UNIVERSE.filter(s => s.price > s.orHigh).length;

        const score = Math.max(-100, Math.min(100, Math.round((avgTechChg * 18) + (orbBreakouts * 4) + (daxAvgChg * 10))));
        let regime = 'NEUTRAL';
        let cryptoMultiplier = 1.0;
        let headline = 'Ausgewogene Aktien-Vorgaben — Selektive Krypto-Einstiege';
        let advice = 'US-Tech und DAX 40 zeigen ein stabiles Umfeld. Standard-Positionsgröße (1,00x) bei Krypto beibehalten.';

        if (score >= 28) {
            regime = 'RISIKO-FREUDE (RISK-ON)';
            cryptoMultiplier = 1.15;
            headline = 'Starke US-Tech- & Krypto-Proxy-Aktien stützen Krypto-Kaufsignale';
            advice = `US-Aktien (${fmtPct(avgTechChg)}) & ${orbBreakouts}/18 Aktien über Opening-Range signalisieren Risk-On. Rückenwind für BTC, SOL & INJ.`;
        } else if (score <= -20) {
            regime = 'RISIKO-ABBAU (RISK-OFF)';
            cryptoMultiplier = 0.75;
            headline = 'Aktien-Schwäche mahnt zu kleineren Krypto-Positionsgrößen';
            advice = `Schwäche bei US-Tech / XETRA (${fmtPct(avgTechChg)}). Krypto-Positionsgrößen um 25 % reduzieren.`;
        }

        const linkedCryptos = [
            { coin: 'BTC', driver: 'COIN / MSTR / NASDAQ', beta: '0,89', impact: score >= 28 ? '+Bullisch' : 'Neutral' },
            { coin: 'SOL', driver: 'NVDA / TSLA Momentum', beta: '0,84', impact: score >= 28 ? '+Stark Bullisch' : 'Neutral' },
            { coin: 'INJ', driver: 'NVDA / PLTR KI-Sektor', beta: '0,86', impact: score >= 28 ? '+KI-Rückenwind' : 'Neutral' },
            { coin: 'ETH', driver: 'MSFT / SAP Cloud-IT', beta: '0,68', impact: score >= 28 ? '+Bullisch' : 'Neutral' }
        ];

        const impact = { score, regime, cryptoMultiplier, avgTechChg, daxAvgChg, orbBreakouts, headline, advice, linkedCryptos };
        state.stockImpact = impact;
        return impact;
    }

    function getLeaderboardItems() {
        const copy = STOCK_UNIVERSE.slice();
        if (state.leaderboardTab === 'losers') return copy.sort((a, b) => a.change - b.change).slice(0, 6);
        if (state.leaderboardTab === 'volume') return copy.sort((a, b) => b.relVol - a.relVol).slice(0, 6);
        if (state.leaderboardTab === 'high52') return copy.sort((a, b) => b.dist52w - a.dist52w).slice(0, 6);
        if (state.leaderboardTab === 'premarket') return copy.filter(s => s.exchange !== 'XETRA').sort((a, b) => Math.abs(b.preMarket) - Math.abs(a.preMarket)).slice(0, 6);
        return copy.sort((a, b) => b.change - a.change).slice(0, 6);
    }

    function getFilteredScreenerStocks() {
        return STOCK_UNIVERSE.filter(s => {
            if (state.screenerExchange === 'US' && s.exchange === 'XETRA') return false;
            if (state.screenerExchange === 'XETRA' && s.exchange !== 'XETRA') return false;
            if (state.screenerSector !== 'all' && s.sectorId !== state.screenerSector) return false;

            if (state.screenerPreset === 'momentum') return s.change >= 1.5 && s.relVol >= 1.4;
            if (state.screenerPreset === 'oversold') return s.rsi < 42;
            if (state.screenerPreset === 'breakout52') return s.dist52w >= -1.5;
            if (state.screenerPreset === 'dax') return s.exchange === 'XETRA' && s.change > 0;
            if (state.screenerPreset === 'crypto_proxy') return ['COIN', 'MSTR', 'NVDA', 'TSLA'].includes(s.symbol);
            return true;
        });
    }

    function renderDayTraderUI() {
        const container = document.getElementById('daytraderSkillContent');
        if (!container) return;

        const impact = computeStockToCryptoImpact();
        const impactBannerEl = document.getElementById('dtStockCryptoBannerText');
        if (impactBannerEl) {
            impactBannerEl.innerHTML = `<strong>${impact.regime}</strong> (${impact.orbBreakouts}/18 Aktien im Ausbruch · US-Tech ${fmtPct(impact.avgTechChg)} · DAX ${fmtPct(impact.daxAvgChg)}) → <span>${impact.headline}</span>`;
        }

        const focusStock = STOCK_UNIVERSE.find(s => s.symbol === state.activeSymbol) || STOCK_UNIVERSE[0];
        const plan = computeTradePlan(state.activeSymbol, state.activePrice, state.candles);
        const sim = runTimeMachine(plan, state.candles, 10000);
        const risk = evaluateRiskGate(plan, sim);

        // 1. Index Strip HTML
        const indexHtml = INDICES.map(ix => `
            <div class="dt-index-card">
                <div class="dt-ix-top">
                    <span class="dt-ix-name">${ix.name}</span>
                    <span class="dt-ix-chg ${ix.chg >= 0 ? 'text-green' : 'text-red'}">${fmtPct(ix.chg)}</span>
                </div>
                <div class="dt-ix-bottom">
                    <strong class="dt-ix-pts">${fmtNum(ix.points, 2)}</strong>
                    ${renderSparklineSvg(ix.spark, ix.chg >= 0)}
                </div>
            </div>
        `).join('');

        // 2. Sector Heatmap HTML
        const heatmapHtml = SECTORS.map(sec => {
            const val = sec[state.heatmapHorizon];
            const cls = val >= 2.0 ? 'hm-strong-bull' : (val >= 0 ? 'hm-soft-bull' : 'hm-soft-bear');
            return `
                <button type="button" class="dt-hm-tile ${cls}" data-sec="${sec.id}" title="Sektor im Screener filtern">
                    <div class="dt-hm-top">
                        <strong>${sec.name}</strong>
                        <span>${sec.mcapWeight}</span>
                    </div>
                    <div class="dt-hm-val">${fmtPct(val)}</div>
                    <div class="dt-hm-sub">Top-Titel: ${sec.leader}</div>
                </button>
            `;
        }).join('');

        // 3. Leaderboard HTML
        const lbItems = getLeaderboardItems();
        const lbRowsHtml = lbItems.map(s => {
            let metricHtml = `<strong class="${s.change >= 0 ? 'text-green' : 'text-red'}">${fmtPct(s.change)}</strong>`;
            let subMetric = `Abst. Tageshoch: ${fmtPct(s.distDayHigh, 1)}`;
            if (state.leaderboardTab === 'volume') {
                metricHtml = `<strong class="text-cyan">${fmtNum(s.relVol, 2)}x Ø-Vol.</strong>`;
                subMetric = `Kurs heute: ${fmtPct(s.change)}`;
            } else if (state.leaderboardTab === 'high52') {
                metricHtml = `<strong class="text-green">${fmtPct(s.dist52w, 1)} v. 52W-H</strong>`;
                subMetric = `Volumen: ${fmtNum(s.relVol, 2)}x Ø`;
            } else if (state.leaderboardTab === 'premarket') {
                metricHtml = `<strong class="${s.preMarket >= 0 ? 'text-green' : 'text-red'}">Vorbörsl. ${fmtPct(s.preMarket)}</strong>`;
                subMetric = `Regulär: ${fmtPct(s.change)}`;
            }
            return `
                <div class="dt-lb-row" onclick="window.DayTraderSkill.selectAsset('${s.symbol}')">
                    <div class="dt-lb-left">
                        <strong>${s.symbol}</strong>
                        <span>${s.name} · ${s.exchange}</span>
                    </div>
                    <div class="dt-lb-spark">${renderSparklineSvg(s.spark, s.change >= 0)}</div>
                    <div class="dt-lb-right">
                        ${metricHtml}
                        <small>${subMetric}</small>
                    </div>
                </div>
            `;
        }).join('');

        // 4. Screener Table HTML
        const filteredStocks = getFilteredScreenerStocks();
        const screenerRowsHtml = filteredStocks.map(s => {
            const relStrength = s.change - s.indexBench;
            const isSel = s.symbol === focusStock.symbol;
            const currUnit = s.exchange === 'XETRA' ? '€' : '$';
            return `
                <tr class="${isSel ? 'dt-row-active' : ''}" onclick="window.DayTraderSkill.selectAsset('${s.symbol}')">
                    <td>
                        <div class="dt-sym-main">${s.symbol} <span class="dt-exch-tag">${s.exchange}</span></div>
                        <div class="dt-sym-sub">${s.name} · ${s.sector}</div>
                    </td>
                    <td>${renderSparklineSvg(s.spark, s.change >= 0)}</td>
                    <td class="mono-cell"><strong>${fmtNum(s.price, 2)} ${currUnit}</strong></td>
                    <td class="mono-cell ${s.change >= 0 ? 'text-green' : 'text-red'}"><strong>${fmtPct(s.change)}</strong></td>
                    <td class="mono-cell ${relStrength >= 0 ? 'text-green' : 'text-red'}">${relStrength >= 0 ? '+' : ''}${fmtNum(relStrength, 2)} %</td>
                    <td class="mono-cell">${fmtPct(s.w1, 1)} / ${fmtPct(s.m1, 1)}</td>
                    <td class="mono-cell"><strong>${fmtNum(s.relVol, 2)}x</strong></td>
                    <td class="mono-cell">${fmtPct(s.dist52w, 1)}</td>
                    <td class="mono-cell">${fmtNum(s.rsi, 1)}</td>
                    <td><button type="button" class="dt-star-btn" data-star="${s.symbol}" title="Zur Watchlist hinzufügen">★</button></td>
                </tr>
            `;
        }).join('');

        // 5. Monte Carlo Histogram Bars
        const maxBucket = Math.max(1, ...sim.rBuckets);
        const histBarsHtml = sim.rBuckets.map((count, idx) => {
            const hPct = Math.max(8, Math.round((count / maxBucket) * 100));
            return `<div class="dt-hist-bar ${idx >= 5 ? 'dt-bar-pos' : 'dt-bar-neg'}" style="height:${hPct}%;" title="${count} Simulationen"></div>`;
        }).join('');

        const impactRowsHtml = impact.linkedCryptos.map(c => `
            <div class="dt-impact-chip" onclick="window.DayTraderSkill.selectAsset('${c.coin}USDT')">
                <div class="dt-ic-top"><strong>${c.coin}/USDT</strong><span class="dt-ic-beta">β ${c.beta}</span></div>
                <div class="dt-ic-driver">${c.driver}</div>
                <div class="dt-ic-res ${c.impact.includes('+') ? 'text-green' : ''}">${c.impact}</div>
            </div>
        `).join('');

        container.innerHTML = `
            <!-- Kurz-Erklärung der Fachbegriffe (Jargon-Hilfe auf einen Blick) -->
            <div class="dt-jargon-bar" aria-label="Begriffserklärungen">
                <span><strong>Kurz erklärt:</strong></span>
                <span class="dt-jargon-pill" title="Opening Range Breakout: Ausbruch über das Hoch der ersten 15 Handelsminuten"><strong>ORB:</strong> 15-Min.-Eröffnungsausbruch</span>
                <span class="dt-jargon-pill" title="Performance der Aktie abzüglich ihres Leitindex (z. B. Aktie +3 % minus DAX +0,8 % = +2,2 % echte Stärke)"><strong>Rel. Stärke:</strong> Vorsprung ggü. Leitindex</span>
                <span class="dt-jargon-pill" title="Gewinnziel als Vielfaches Ihres Stop-Loss-Risikos (2R = doppelter Gewinn im Verhältnis zum Risiko)"><strong>1R / 2R:</strong> Vielfaches des Stop-Risikos</span>
                <span class="dt-jargon-pill" title="Korrelations-Faktor: Wie stark ein Krypto-Coin typischerweise mit dieser Aktie bzw. dem Tech-Sektor mitschwingt"><strong>Beta (β):</strong> Mitlauf-Stärke zu Krypto</span>
            </div>
            <!-- 4.4A: Globale Index-Übersicht mit 5-Tage-Sparklines -->
            <div class="dt-index-grid">${indexHtml}</div>

            <!-- 4.4B & 4.1: Sektor-Heatmap (links) + Marktweite Bestenlisten (rechts) -->
            <div class="dt-overview-2col">
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// SEKTOR-HEATMAP &amp; ROTATION</div>
                            <h3 class="panel-title">Wo fließt heute das Kapital?</h3>
                        </div>
                        <div class="dt-seg-group" id="dtHeatmapTabs">
                            <button type="button" class="dt-seg-btn ${state.heatmapHorizon === 'd1' ? 'active' : ''}" data-hz="d1">Heute</button>
                            <button type="button" class="dt-seg-btn ${state.heatmapHorizon === 'w1' ? 'active' : ''}" data-hz="w1">1 Woche</button>
                            <button type="button" class="dt-seg-btn ${state.heatmapHorizon === 'm1' ? 'active' : ''}" data-hz="m1">1 Monat</button>
                        </div>
                    </div>
                    <div class="dt-heatmap-grid">${heatmapHtml}</div>
                </div>

                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// MARKTWEITE BESTENLISTEN (US &amp; DAX 40)</div>
                            <h3 class="panel-title">Welche Aktien laufen gerade?</h3>
                        </div>
                    </div>
                    <div class="dt-seg-group dt-lb-tabs" id="dtLeaderboardTabs">
                        <button type="button" class="dt-seg-btn ${state.leaderboardTab === 'gainers' ? 'active' : ''}" data-lb="gainers">Top-Gewinner</button>
                        <button type="button" class="dt-seg-btn ${state.leaderboardTab === 'volume' ? 'active' : ''}" data-lb="volume">Volumen-Leader</button>
                        <button type="button" class="dt-seg-btn ${state.leaderboardTab === 'high52' ? 'active' : ''}" data-lb="high52">52W-Hochs</button>
                        <button type="button" class="dt-seg-btn ${state.leaderboardTab === 'premarket' ? 'active' : ''}" data-lb="premarket">US Vorbörse</button>
                        <button type="button" class="dt-seg-btn ${state.leaderboardTab === 'losers' ? 'active' : ''}" data-lb="losers">Rebound / Verlierer</button>
                    </div>
                    <div class="dt-lb-list">${lbRowsHtml}</div>
                </div>
            </div>

            <!-- 4.2: Filterbarer 18-Aktien-Screener mit Presets, Relativer Stärke & Sparklines -->
            <div class="panel dt-card">
                <div class="dt-screener-toolbar">
                    <div>
                        <div class="section-eyebrow">// INTERAKTIVER AKTIEN-SCREENER (18 US- &amp; DAX-TITEL)</div>
                        <h3 class="panel-title">Screener · Relative Stärke, Volumen &amp; 52-Wochen-Abstand</h3>
                    </div>
                    <div class="dt-screener-filters">
                        <select id="dtScreenerExchange" class="form-control dt-compact-sel">
                            <option value="all" ${state.screenerExchange === 'all' ? 'selected' : ''}>Alle Börsen (US + XETRA)</option>
                            <option value="US" ${state.screenerExchange === 'US' ? 'selected' : ''}>US (NASDAQ / NYSE)</option>
                            <option value="XETRA" ${state.screenerExchange === 'XETRA' ? 'selected' : ''}>Deutschland (XETRA / DAX)</option>
                        </select>
                        <select id="dtScreenerSector" class="form-control dt-compact-sel">
                            <option value="all" ${state.screenerSector === 'all' ? 'selected' : ''}>Alle Sektoren</option>
                            ${SECTORS.map(s => `<option value="${s.id}" ${state.screenerSector === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <div class="dt-preset-bar" id="dtPresetBar">
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'all' ? 'active' : ''}" data-pr="all">Alle Titel (18)</button>
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'momentum' ? 'active' : ''}" data-pr="momentum">Momentum &amp; Volumen</button>
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'breakout52' ? 'active' : ''}" data-pr="breakout52">Nahe 52W-Hoch</button>
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'dax' ? 'active' : ''}" data-pr="dax">DAX-Stärkste</button>
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'oversold' ? 'active' : ''}" data-pr="oversold">Überverkauft (RSI &lt; 42)</button>
                    <button type="button" class="dt-preset-btn ${state.screenerPreset === 'crypto_proxy' ? 'active' : ''}" data-pr="crypto_proxy">Krypto-Proxies (COIN/MSTR)</button>
                </div>

                <div class="fib-table-wrapper dt-screener-table-wrap">
                    <table class="fib-table dt-scanner-table">
                        <thead>
                            <tr>
                                <th>Aktie / Sektor</th>
                                <th>5-Tage</th>
                                <th>Kurs</th>
                                <th>Heute</th>
                                <th>Rel. Stärke vs. Index</th>
                                <th>1W / 1M</th>
                                <th>Vol. vs. Ø</th>
                                <th>52W-Hoch</th>
                                <th>RSI</th>
                                <th>★</th>
                            </tr>
                        </thead>
                        <tbody>${screenerRowsHtml || '<tr><td colspan="10" style="text-align:center;">Keine Treffer für diesen Filter — Filter zurücksetzen.</td></tr>'}</tbody>
                    </table>
                </div>
            </div>

            <!-- 4.3 + Day-Trader 11-Skill Pipeline: Aktien-Kontext | 10.000x Time Machine | Makro & Krypto-Brücke -->
            <div class="dt-grid-3">
                <!-- Karte 1: Aktien-Kontext, Fundamentaldaten, Earnings & News -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// AKTIEN-PROFIL, FUNDAMENTALS &amp; EARNINGS</div>
                            <h3 class="panel-title">${focusStock.symbol} · ${focusStock.name}</h3>
                        </div>
                        <span class="status-badge badge-support">${focusStock.setup}</span>
                    </div>
                    <p class="dt-stock-profile">${focusStock.profile}</p>
                    <div class="dt-fund-grid">
                        <div class="dt-odd-box"><span>Marktkap.</span><strong>${focusStock.mcap}</strong></div>
                        <div class="dt-odd-box"><span>KGV (P/E)</span><strong>${focusStock.pe}</strong></div>
                        <div class="dt-odd-box"><span>Dividende</span><strong>${focusStock.div}</strong></div>
                        <div class="dt-odd-box"><span>Earnings</span><strong>${focusStock.earningsDate}</strong></div>
                    </div>
                    <div class="dt-insider-box">
                        <div class="dt-insider-title">Aktuelle Schlagzeilen &amp; Congress-Tracker (${focusStock.symbol})</div>
                        <div class="dt-insider-line">• ${focusStock.news[0]}</div>
                        <div class="dt-insider-line">• ${focusStock.news[1]}</div>
                        <div class="dt-insider-line"><strong>/trader-pelosi:</strong> ${focusStock.pelosiNote}</div>
                    </div>
                </div>

                <!-- Karte 2: 10.000x Time Machine & Exit Planner -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// /TRADER-EXIT &amp; 10.000x TIME MACHINE (SEED ${sim.seed})</div>
                            <h3 class="panel-title">Monte-Carlo-Simulation · ${state.activeSymbol.replace('USDT', '')}</h3>
                        </div>
                        <span class="status-badge ${plan.status === 'AUSGELÖST' ? 'badge-support' : 'badge-testing'}">${plan.status}</span>
                    </div>
                    <div class="dt-controls-row">
                        <label class="dt-mini-field">
                            <span>Stop-Regel</span>
                            <select id="dtStopRuleSelect" class="form-control">
                                <option value="or-mid" ${state.stopRule === 'or-mid' ? 'selected' : ''}>OR-Mitte</option>
                                <option value="or-low" ${state.stopRule === 'or-low' ? 'selected' : ''}>OR-Tief (weiter)</option>
                                <option value="atr-1.5" ${state.stopRule === 'atr-1.5' ? 'selected' : ''}>1,5x ATR (14)</option>
                                <option value="pct-2" ${state.stopRule === 'pct-2' ? 'selected' : ''}>2,0 % Fix-Stop</option>
                            </select>
                        </label>
                        <label class="dt-mini-field">
                            <span>Kursziel (R-Vielfaches)</span>
                            <select id="dtTargetRSelect" class="form-control">
                                <option value="1" ${state.targetR === 1 ? 'selected' : ''}>1R (Konservativ)</option>
                                <option value="1.5" ${state.targetR === 1.5 ? 'selected' : ''}>1,5R (Ausgewogen)</option>
                                <option value="2" ${state.targetR === 2 ? 'selected' : ''}>2R (Standard)</option>
                                <option value="3" ${state.targetR === 3 ? 'selected' : ''}>3R (Trendfolge)</option>
                            </select>
                        </label>
                    </div>
                    <div class="dt-plan-strip">
                        <div><small>Einstieg</small><strong>${fmtPrice(plan.entry, plan.symbol)}</strong></div>
                        <div><small>Stop (${plan.stopLabel})</small><strong class="text-red">${fmtPrice(plan.stop, plan.symbol)}</strong></div>
                        <div><small>Ziel (${plan.targetR}R)</small><strong class="text-green">${fmtPrice(plan.target, plan.symbol)}</strong></div>
                    </div>
                    <div class="dt-sim-verdict ${sim.verdictTone === 'bull' ? 'verdict-badge-buy' : (sim.verdictTone === 'bear' ? 'verdict-badge-avoid' : 'verdict-badge-wait')}">
                        <strong>${sim.verdict}</strong>
                        <span>Break-Even ab ${fmtNum(sim.breakEvenPct, 0)} % · Trefferquote entschieden: ${fmtNum(sim.winAmongDecided, 1)} %</span>
                    </div>
                    <div class="dt-odds-grid">
                        <div class="dt-odd-box"><span>Ziel zuerst</span><strong class="text-green">${fmtNum(sim.targetPct, 1)} %</strong></div>
                        <div class="dt-odd-box"><span>Stop zuerst</span><strong class="text-red">${fmtNum(sim.stopPct, 1)} %</strong></div>
                        <div class="dt-odd-box"><span>Offen Close</span><strong>${fmtNum(sim.neitherPct, 1)} %</strong></div>
                        <div class="dt-odd-box"><span>Ø R-Erwartung</span><strong class="${sim.avgR >= 0 ? 'text-green' : 'text-red'}">${sim.avgR >= 0 ? '+' : ''}${fmtNum(sim.avgR, 2)}R</strong></div>
                    </div>
                    <div class="dt-hist-wrap">
                        <div class="dt-hist-bars">${histBarsHtml}</div>
                        <div class="dt-hist-axis"><span>-1R (Stop)</span><span>0R</span><span>+${plan.targetR}R (Ziel)</span></div>
                    </div>
                    <div class="dt-card-foot"><span>Regel: <strong>${plan.flatBy}</strong> · Risikoprüfung: <strong>${risk.status}</strong></span></div>
                </div>

                <!-- Karte 3: Makro-Wirtschaftskalender & Stock->Crypto Brücke -->
                <div class="panel dt-card">
                    <div class="dt-card-head">
                        <div>
                            <div class="section-eyebrow">// MAKRO-KALENDER &amp; KRYPTO-AUSWIRKUNG</div>
                            <h3 class="panel-title">Zinsen, CPI &amp; Krypto-Kopplung</h3>
                        </div>
                        <span class="status-badge badge-support">${impact.regime}</span>
                    </div>
                    <div class="dt-macro-list">
                        ${MACRO_CALENDAR.map(ev => `
                            <div class="dt-macro-item">
                                <div class="dt-macro-top"><strong>${ev.date} · ${ev.region}</strong><span>Konsens: ${ev.consensus}</span></div>
                                <div class="dt-macro-ev">${ev.event}</div>
                                <div class="dt-macro-imp">${ev.impact}</div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="dt-impact-title">Direkte Aktien → Krypto-Übertragung (Klick lädt Coin):</div>
                    <div class="dt-impact-grid">${impactRowsHtml}</div>
                </div>
            </div>
        `;

        // Wire Interactive Controls
        container.querySelectorAll('#dtHeatmapTabs .dt-seg-btn').forEach(btn => {
            btn.addEventListener('click', () => { state.heatmapHorizon = btn.getAttribute('data-hz'); renderDayTraderUI(); });
        });
        container.querySelectorAll('.dt-hm-tile').forEach(tile => {
            tile.addEventListener('click', () => {
                const secId = tile.getAttribute('data-sec');
                state.screenerSector = state.screenerSector === secId ? 'all' : secId;
                renderDayTraderUI();
            });
        });
        container.querySelectorAll('#dtLeaderboardTabs .dt-seg-btn').forEach(btn => {
            btn.addEventListener('click', () => { state.leaderboardTab = btn.getAttribute('data-lb'); renderDayTraderUI(); });
        });
        container.querySelectorAll('#dtPresetBar .dt-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => { state.screenerPreset = btn.getAttribute('data-pr'); renderDayTraderUI(); });
        });
        const exSel = document.getElementById('dtScreenerExchange');
        if (exSel) exSel.addEventListener('change', () => { state.screenerExchange = exSel.value; renderDayTraderUI(); });
        const secSel = document.getElementById('dtScreenerSector');
        if (secSel) secSel.addEventListener('change', () => { state.screenerSector = secSel.value; renderDayTraderUI(); });

        container.querySelectorAll('.dt-star-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sym = btn.getAttribute('data-star');
                if (window.BlockworksIntel && window.BlockworksIntel.addOrToggleWatchlist) {
                    const added = window.BlockworksIntel.addOrToggleWatchlist(sym);
                    btn.classList.toggle('starred', added);
                }
            });
        });

        const stopSel = document.getElementById('dtStopRuleSelect');
        if (stopSel) stopSel.addEventListener('change', () => { state.stopRule = stopSel.value; renderDayTraderUI(); });
        const targetSel = document.getElementById('dtTargetRSelect');
        if (targetSel) targetSel.addEventListener('change', () => { state.targetR = parseFloat(targetSel.value) || 2; renderDayTraderUI(); });
    }

    function selectAsset(symbol) {
        state.activeSymbol = symbol;
        if (window.selectOracleAsset) {
            window.selectOracleAsset(symbol);
        } else {
            const dd = document.getElementById('cryptoDropdown');
            if (dd) { dd.value = symbol; dd.dispatchEvent(new Event('change')); }
        }
        renderDayTraderUI();
    }

    window.DayTraderSkill = {
        STOCK_UNIVERSE,
        INDICES,
        SECTORS,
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
