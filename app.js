

// 1. ABSTRACTION & INTERFACES

class FinancialInstrument {
    #symbol;
    #name;
    #historicalData; // Now holds OHLCV data

    constructor(symbol, name, historicalData) {
        if (new.target === FinancialInstrument) {
            throw new Error("Cannot instantiate abstract class FinancialInstrument.");
        }
        this.#symbol = symbol;
        this.#name = name;
        this.#historicalData = historicalData; 
        /* Data shape: { time: 'YYYY-MM-DD', open: num, high: num, low: num, close: num, value: num (volume) } */
    }

    getSymbol() { return this.#symbol; }
    getName() { return this.#name; }
    getHistoricalData() { return this.#historicalData; }

    getDetails() {
        throw new Error("Method 'getDetails()' must be implemented.");
    }
}

class IAnalyzer {
    constructor() {
        if (new.target === IAnalyzer) {
            throw new Error("Cannot instantiate interface IAnalyzer.");
        }
    }
    analyze(data) { throw new Error("Method 'analyze()' must be implemented."); }
    getName() { throw new Error("Method 'getName()' must be implemented."); }
}


// 2. INHERITANCE


class Stock extends FinancialInstrument {
    constructor(symbol, name, historicalData, sector) {
        super(symbol, name, historicalData);
        this.sector = sector;
    }
    getDetails() {
        return `${this.getName()} (${this.getSymbol()}) - Sector: ${this.sector}`;
    }
}


// 3. POLYMORPHISM


class LinearTrendAnalyzer extends IAnalyzer {
    getName() { return "Linear Regression"; }

    analyze(data) {
        if (data.length < 2) return [];
        // Use close prices for trends
        const firstPrice = data[0].close;
        const lastPrice = data[data.length - 1].close;
        const slope = (lastPrice - firstPrice) / data.length;

        const trendLine = data.map((d, index) => firstPrice + slope * index);

        const projection = [];
        for (let i = 1; i <= 5; i++) {
            projection.push(lastPrice + slope * i);
        }

        return {
            trendLine,
            projection,
            description: slope > 0 ? "Bullish (Upward)" : "Bearish (Downward)"
        };
    }
}

class SMATrendAnalyzer extends IAnalyzer {
    constructor(period = 3) {
        super();
        this.period = period;
    }
    getName() { return `Simple Moving Average (${this.period}-day)`; }

    analyze(data) {
        if (data.length < this.period) return [];
        const trendLine = [];
        
        for (let i = 0; i < data.length; i++) {
            if (i < this.period - 1) {
                trendLine.push(null);
                continue;
            }
            let sum = 0;
            for (let j = 0; j < this.period; j++) {
                sum += data[i - j].close;
            }
            trendLine.push(sum / this.period);
        }

        const lastSMA = trendLine[trendLine.length - 1];
        const prevSMA = trendLine[trendLine.length - 2] || lastSMA;
        const slope = lastSMA - prevSMA;

        const projection = [];
        for (let i = 1; i <= 5; i++) {
            projection.push(lastSMA + slope * i);
        }

        return {
            trendLine,
            projection,
            description: slope > 0 ? "Positive Momentum" : "Negative Momentum"
        };
    }
}


// 4. LOGIC


class ProfitLossCalculator {
    static calculateReturns(buyPrice, sellPrice, quantity) {
        const investment = buyPrice * quantity;
        const returnVal = sellPrice * quantity;
        const profitLoss = returnVal - investment;
        const percentage = (profitLoss / investment) * 100;

        return {
            amount: profitLoss,
            percentage: percentage,
            isProfit: profitLoss >= 0
        };
    }
}

class BullseyeApp {
    constructor() {
        this.stocks = this.initializeMockData();
        this.currentStock = this.stocks["AAPL"];
        
        // Charts
        this.tvChart = null;
        this.candlestickSeries = null;
        this.volumeSeries = null;
        this.trendChartInstance = null;

        // Analyzers
        this.analyzers = {
            'none': null,
            'linear': new LinearTrendAnalyzer(),
            'sma': new SMATrendAnalyzer(5)
        };
        this.currentAnalyzer = this.analyzers['none'];

        this.initUI();
    }

    initializeMockData() {
        // Generate OHLCV data
        const generateData = (startPrice, volatility) => {
            let closePrice = startPrice;
            const data = [];
            const today = new Date();
            // Generate last 60 days
            for (let i = 60; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(today.getDate() - i);
                
                // Avoid weekends
                if(date.getDay() === 0 || date.getDay() === 6) continue;

                const open = closePrice + (Math.random() - 0.5) * volatility;
                const high = Math.max(open, closePrice) + Math.random() * volatility;
                const low = Math.min(open, closePrice) - Math.random() * volatility;
                closePrice = open + (Math.random() - 0.5) * volatility * 2; // Next close

                // Volume
                const volume = Math.floor(Math.random() * 100000) + 50000;
                
                // Fix timezone issue by formatting local date
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');

                data.push({
                    time: `${year}-${month}-${day}`,
                    open: parseFloat(open.toFixed(2)),
                    high: parseFloat(high.toFixed(2)),
                    low: parseFloat(low.toFixed(2)),
                    close: parseFloat(closePrice.toFixed(2)),
                    value: volume // for lightweight-charts volume
                });
            }
            return data;
        };

        return {
            "AAPL": new Stock("AAPL", "Apple Inc.", generateData(150, 2), "Technology"),
            "TSLA": new Stock("TSLA", "Tesla Inc.", generateData(180, 5), "Automotive"),
            "RELIANCE": new Stock("RELIANCE", "Reliance Ind.", generateData(2500, 20), "Conglomerate")
        };
    }

    initUI() {
        // Navigation Logic
        const navBtns = document.querySelectorAll('.nav-btn');
        const sections = document.querySelectorAll('.view-section');

        navBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Update buttons
                navBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Update views
                const targetId = btn.getAttribute('data-target');
                sections.forEach(sec => sec.classList.remove('active'));
                document.getElementById(targetId).classList.add('active');

                // Re-render chart if navigating to it (fixes sizing issues)
                if(targetId === 'view-market') this.renderMarketOverview();
                if(targetId === 'view-trends') this.renderTrendChart();
            });
        });

        // Global Stock Selector
        document.getElementById('global-stock-selector').addEventListener('change', (e) => {
            this.currentStock = this.stocks[e.target.value];
            this.renderMarketOverview();
            this.renderTrendChart();
        });

        // Trend Selector
        document.getElementById('trend-selector').addEventListener('change', (e) => {
            this.currentAnalyzer = this.analyzers[e.target.value];
            this.renderTrendChart();
        });

        // Profit/Loss Form
        document.getElementById('pnl-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleProfitLossSubmit();
        });

        // Initial Renders
        this.renderMarketOverview();
        this.renderTrendChart();
    }

    renderMarketOverview() {
        const container = document.getElementById('tv-chart');
        const data = this.currentStock.getHistoricalData();

        if (!this.tvChart) {
            this.tvChart = LightweightCharts.createChart(container, {
                autoSize: true, // Fix width issue
                height: 500,
                layout: {
                    background: { type: 'solid', color: '#14171d' },
                    textColor: '#8b949e',
                },
                grid: {
                    vertLines: { color: 'rgba(255, 255, 255, 0.05)' },
                    horzLines: { color: 'rgba(255, 255, 255, 0.05)' },
                },
                crosshair: {
                    mode: LightweightCharts.CrosshairMode.Normal,
                },
                rightPriceScale: {
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                },
                timeScale: {
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                },
            });

            this.candlestickSeries = this.tvChart.addCandlestickSeries({
                upColor: '#00e676',
                downColor: '#ff5252',
                borderDownColor: '#ff5252',
                borderUpColor: '#00e676',
                wickDownColor: '#ff5252',
                wickUpColor: '#00e676',
            });

            this.volumeSeries = this.tvChart.addHistogramSeries({
                color: 'rgba(0, 230, 118, 0.3)',
                priceFormat: { type: 'volume' },
                priceScaleId: '', // overlay
                scaleMargins: {
                    top: 0.8,
                    bottom: 0,
                },
            });
        }

        // Separate data specifically for candlestick to avoid 'value' property errors
        const candleData = data.map(d => ({
            time: d.time,
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close
        }));

        this.candlestickSeries.setData(candleData);
        
        // Format volume data colors
        const volumeData = data.map(d => ({
            time: d.time,
            value: d.value,
            color: d.close >= d.open ? 'rgba(0, 230, 118, 0.4)' : 'rgba(255, 82, 82, 0.4)'
        }));
        
        this.volumeSeries.setData(volumeData);
        this.tvChart.timeScale().fitContent();
    }

    renderTrendChart() {
        const ctx = document.getElementById('trendChart').getContext('2d');
        const data = this.currentStock.getHistoricalData();
        
        const labels = data.map(d => d.time);
        const prices = data.map(d => d.close);

        const datasets = [{
            label: `${this.currentStock.getSymbol()} Close Price`,
            data: prices,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            borderWidth: 2,
            tension: 0.3,
            fill: true,
            pointRadius: 2
        }];

        let trendOutput = "Select a trend model to see future projections.";

        if (this.currentAnalyzer) {
            const analysis = this.currentAnalyzer.analyze(data);
            
            datasets.push({
                label: `${this.currentAnalyzer.getName()} Trend`,
                data: analysis.trendLine,
                borderColor: '#ffeb3b',
                borderWidth: 2,
                borderDash: [5, 5],
                pointRadius: 0,
                fill: false
            });

            const projLabels = [];
            const lastDate = new Date(labels[labels.length - 1]);
            for(let i=1; i<=5; i++) {
                const d = new Date(lastDate);
                // Skip weekends for basic projection
                if(d.getDay() === 5) d.setDate(d.getDate() + 3);
                else d.setDate(d.getDate() + 1);
                projLabels.push(d.toISOString().split('T')[0]);
            }
            
            const paddedProjection = Array(labels.length - 1).fill(null);
            paddedProjection.push(prices[prices.length-1]);
            paddedProjection.push(...analysis.projection.slice(1));

            datasets.push({
                label: `5-Day Forecast`,
                data: paddedProjection,
                borderColor: '#00e676',
                borderWidth: 2,
                borderDash: [2, 2],
                pointRadius: 4,
                pointBackgroundColor: '#00e676',
                fill: false
            });

            labels.push(...projLabels);
            
            trendOutput = `<strong>Model:</strong> ${this.currentAnalyzer.getName()} <br> <strong>Signal:</strong> ${analysis.description} <br> <strong>Projected Price (Day 5):</strong> ₹/$ ${analysis.projection[4].toFixed(2)}`;
        }

        document.getElementById('trend-output').innerHTML = trendOutput;

        if (this.trendChartInstance) {
            this.trendChartInstance.destroy();
        }

        this.trendChartInstance = new Chart(ctx, {
            type: 'line',
            data: { labels: labels, datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#e0e6ed' } }
                },
                scales: {
                    x: { ticks: { color: '#8b949e', maxTicksLimit: 10 }, grid: { color: 'rgba(255,255,255,0.05)' } },
                    y: { ticks: { color: '#8b949e' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    }

    handleProfitLossSubmit() {
        const buyPrice = parseFloat(document.getElementById('buy-price').value);
        const sellPrice = parseFloat(document.getElementById('sell-price').value);
        const quantity = parseFloat(document.getElementById('quantity').value);

        if (isNaN(buyPrice) || isNaN(sellPrice) || isNaN(quantity) || quantity <= 0) {
            alert("Please enter valid numerical values.");
            return;
        }

        const result = ProfitLossCalculator.calculateReturns(buyPrice, sellPrice, quantity);
        
        const resultDiv = document.getElementById('pnl-result');
        const statusEl = document.getElementById('pnl-status');
        const amountEl = document.getElementById('pnl-amount');
        const percentEl = document.getElementById('pnl-percent');

        resultDiv.className = 'pnl-result'; // reset classes
        resultDiv.classList.remove('hidden');

        amountEl.textContent = `₹ / $ ${Math.abs(result.amount).toFixed(2)}`;
        percentEl.textContent = `${Math.abs(result.percentage).toFixed(2)}%`;

        if (result.amount > 0) {
            resultDiv.classList.add('profit');
            statusEl.textContent = 'PROFIT';
        } else if (result.amount < 0) {
            resultDiv.classList.add('loss');
            statusEl.textContent = 'LOSS';
        } else {
            resultDiv.classList.add('neutral');
            statusEl.textContent = 'BREAK EVEN';
        }
    }
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    new BullseyeApp();
});
