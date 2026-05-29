/* ==========================================================================
   BizFlow ERP - Componente do Dashboard
   ========================================================================== */

import { AppStorage } from "../scripts/storage.js";
import { SVGChart } from "../scripts/charts.js";
import { Icons } from "../assets/icons.js";

export const DashboardComponent = {
    render(container) {
        // 1. Coletar dados consolidados do LocalStorage
        const stats = AppStorage.getDashboardMetrics();
        const products = AppStorage.getProducts();
        
        // Alertas de estoque crítico
        let stockAlertText = "Todos os itens normalizados";
        let stockAlertStyle = "color: var(--success);";
        if (stats.lowStockCount > 0) {
            stockAlertText = `${stats.lowStockCount} produto(s) com estoque baixo!`;
            stockAlertStyle = "color: var(--warning); font-weight: 600;";
        }

        container.innerHTML = `
            <!-- Grid de Cards Indicadores (KPIs) -->
            <div class="kpi-grid">
                <!-- Card 1: Faturamento Total -->
                <div class="kpi-card" style="--kpi-color: var(--primary);">
                    <div class="kpi-info">
                        <span class="kpi-label">Faturamento Total</span>
                        <span class="kpi-value">R$ ${stats.totalSalesAmount.toFixed(2).replace(".", ",")}</span>
                        <span class="kpi-trend text-success">
                            ${Icons.trendingUp} +12.4% este mês
                        </span>
                    </div>
                    <div class="kpi-icon-wrapper">
                        ${Icons.sales}
                    </div>
                </div>

                <!-- Card 2: Estoque -->
                <div class="kpi-card" style="--kpi-color: var(--warning);">
                    <div class="kpi-info">
                        <span class="kpi-label">Produtos em Estoque</span>
                        <span class="kpi-value">${stats.totalProducts}</span>
                        <span class="kpi-trend" style="${stockAlertStyle}">
                            ${stockAlertText}
                        </span>
                    </div>
                    <div class="kpi-icon-wrapper">
                        ${Icons.inventory}
                    </div>
                </div>

                <!-- Card 3: Clientes -->
                <div class="kpi-card" style="--kpi-color: var(--info);">
                    <div class="kpi-info">
                        <span class="kpi-label">Clientes Cadastrados</span>
                        <span class="kpi-value">${stats.totalCustomers}</span>
                        <span class="kpi-trend" style="color: var(--info); font-weight: 500;">
                            Ativos em carteira
                        </span>
                    </div>
                    <div class="kpi-icon-wrapper">
                        ${Icons.customers}
                    </div>
                </div>

                <!-- Card 4: Lucro Estimado -->
                <div class="kpi-card" style="--kpi-color: var(--success);">
                    <div class="kpi-info">
                        <span class="kpi-label">Lucro Estimado</span>
                        <span class="kpi-value">R$ ${stats.estimatedProfit.toFixed(2).replace(".", ",")}</span>
                        <span class="kpi-trend text-success">
                            Margem saudável
                        </span>
                    </div>
                    <div class="kpi-icon-wrapper">
                        ${Icons.finance}
                    </div>
                </div>
            </div>

            <!-- Dashboard Row: Gráficos e Atividades -->
            <div class="dashboard-row">
                <!-- Painel da Esquerda: Gráfico SVG de Vendas -->
                <div class="dashboard-panel">
                    <div class="panel-header">
                        <h4 class="panel-title">Curva de Faturamento Diário (Últimos 7 Dias)</h4>
                    </div>
                    <div class="chart-container" id="sales-trend-chart">
                        <!-- Injetado por charts.js -->
                    </div>
                </div>

                <!-- Painel da Direita: Atividades Recentes e Estoque Crítico -->
                <div class="dashboard-panel">
                    <div class="panel-header">
                        <h4 class="panel-title">Atividades Recentes</h4>
                    </div>
                    <div class="recent-activities-list" id="dashboard-activities">
                        <!-- Injetado por JS -->
                    </div>
                </div>
            </div>
        `;

        // 2. Renderizar gráfico matemático de faturamento diário
        this.renderTrendChart();

        // 3. Renderizar log de atividades recentes
        this.renderActivities();
    },

    renderTrendChart() {
        const sales = AppStorage.getSales();
        const dataPoints = [];

        // Gerar os últimos 7 dias retroativos a partir de hoje
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            
            // Formatador para "DD/MM"
            const day = String(date.getDate()).padStart(2, "0");
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const label = `${day}/${month}`;
            
            // Filtrar vendas desse dia e somar totais
            const dateStr = date.toISOString().split("T")[0]; // YYYY-MM-DD
            const daySales = sales.filter(s => s.date.startsWith(dateStr));
            const sumTotal = daySales.reduce((acc, s) => acc + s.total, 0);

            dataPoints.push({ label, value: sumTotal });
        }

        SVGChart.render("sales-trend-chart", dataPoints);
    },

    renderActivities() {
        const sales = AppStorage.getSales();
        const transactions = AppStorage.getTransactions();
        const products = AppStorage.getProducts();
        
        const listContainer = document.getElementById("dashboard-activities");
        if (!listContainer) return;

        listContainer.innerHTML = "";

        // Unificar as atividades para criar uma timeline realista
        const activities = [];

        // 1. Pegar até 3 despesas recentes
        transactions
            .filter(t => t.type === "expense")
            .slice(0, 3)
            .forEach(t => {
                activities.push({
                    type: "expense",
                    title: `Despesa Lançada`,
                    description: `${t.description} (- R$ ${t.amount.toFixed(2).replace(".", ",")})`,
                    date: t.date,
                    color: "var(--danger)"
                });
            });

        // 2. Pegar até 4 vendas recentes
        sales.slice(0, 4).forEach(s => {
            activities.push({
                type: "sale",
                title: `Nova Venda Registrada`,
                description: `Venda #${s.id} finalizada com sucesso (+ R$ ${s.total.toFixed(2).replace(".", ",")})`,
                date: s.date,
                color: "var(--success)"
            });
        });

        // 3. Pegar produtos críticos no estoque
        products
            .filter(p => p.quantity <= p.minThreshold)
            .slice(0, 2)
            .forEach(p => {
                activities.push({
                    type: "alert",
                    title: `Estoque Crítico`,
                    description: `O produto "${p.name}" atingiu limite baixo (Restam ${p.quantity} unid.)`,
                    date: new Date().toISOString(), // Alerta em tempo real
                    color: "var(--warning)"
                });
            });

        // Se não houver atividades
        if (activities.length === 0) {
            listContainer.innerHTML = `
                <div style="color: var(--text-muted); font-size: 0.85rem; padding: 20px 0; text-align: center;">
                    Nenhuma atividade operacional recente para exibir.
                </div>
            `;
            return;
        }

        // Ordenar atividades por data de forma decrescente
        activities.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Pegar no máximo 5 itens na lista do dashboard
        activities.slice(0, 5).forEach(act => {
            const dateObj = new Date(act.date);
            const timeStr = dateObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

            const div = document.createElement("div");
            div.className = "activity-item";
            div.style.setProperty("--activity-color", act.color);
            div.innerHTML = `
                <div class="activity-details">
                    <div class="activity-dot"></div>
                    <div>
                        <div class="activity-text">${act.title}</div>
                        <div class="activity-desc">${act.description}</div>
                    </div>
                </div>
                <div class="activity-time">${timeStr}</div>
            `;
            listContainer.appendChild(div);
        });
    }
};
