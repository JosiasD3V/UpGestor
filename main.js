/* ==========================================================================
   BizFlow ERP - Inicializador e Roteador SPA Principal
   ========================================================================== */

import { AppStorage } from "./scripts/storage.js";
import { Toast } from "./scripts/notifications.js";
import { Icons } from "./assets/icons.js";

// Importar Componentes de Visualização (Views)
import { DashboardComponent } from "./components/dashboard.js";
import { InventoryComponent } from "./components/inventory.js";
import { CustomersComponent } from "./components/customers.js";
import { SalesComponent } from "./components/sales.js";
import { FinanceComponent } from "./components/finance.js";

// Roteador de Telas (Views Mapping)
const VIEWS = {
    dashboard: {
        component: DashboardComponent,
        title: "Dashboard",
        subtitle: "Visão geral e indicadores de performance do seu negócio."
    },
    inventory: {
        component: InventoryComponent,
        title: "Estoque (Produtos)",
        subtitle: "Controle de inventário de mercadorias, SKUs e limites mínimos."
    },
    customers: {
        component: CustomersComponent,
        title: "Clientes",
        subtitle: "Histórico de compras e banco de dados de clientes."
    },
    sales: {
        component: SalesComponent,
        title: "PDV & Vendas",
        subtitle: "Registro de vendas no balcão e histórico de faturamento."
    },
    finance: {
        component: FinanceComponent,
        title: "Financeiro (Livro Caixa)",
        subtitle: "Controle de receitas de vendas e lançamento de despesas operacionais."
    }
};

// Inicialização da Aplicação
function init() {
    // 1. Inicializar Banco de Dados Local (LocalStorage)
    AppStorage.init();

    // 2. Injetar Ícones SVG Nativos nos Menus do index.html
    injectMenuIcons();

    // 3. Registrar eventos de navegação lateral (Sidebar)
    setupNavigation();

    // 4. Configurar Responsividade Mobile (Hamburguer / Fechar Sidebar)
    setupMobileResponsive();

    // 5. Atualizar Quick metrics iniciais no cabeçalho
    updateHeaderMetrics();

    // 6. Remover Loading Inicial e Executar Rota Atual
    const initialLoading = document.getElementById("initial-loading");
    if (initialLoading) {
        initialLoading.style.opacity = "0";
        setTimeout(() => {
            initialLoading.remove();
            // Executar roteador na rota inicial
            navigateByHash();
        }, 300);
    }

    // Ouvir alterações de hash (Navegação SPA)
    window.addEventListener("hashchange", navigateByHash);

    // Boas-vindas rápida no console
    console.log("%c BizFlow ERP - Carregado com Sucesso! ", "background: #02162b; color: #06b6d4; font-size: 14px; font-weight: bold;");
}

// Injeção de Ícones SVG nos Contêineres Específicos
function injectMenuIcons() {
    document.getElementById("icon-dashboard").innerHTML = Icons.dashboard;
    document.getElementById("icon-inventory").innerHTML = Icons.inventory;
    document.getElementById("icon-customers").innerHTML = Icons.customers;
    document.getElementById("icon-sales").innerHTML = Icons.sales;
    document.getElementById("icon-finance").innerHTML = Icons.finance;
    document.getElementById("icon-bell").innerHTML = Icons.bell;
}

// Navegação Baseada no Hash da URL (#dashboard, #inventory...)
function navigateByHash() {
    const hash = window.location.hash.replace("#", "") || "dashboard";
    const view = VIEWS[hash];

    if (!view) {
        // Rota fallback de erro
        window.location.hash = "#dashboard";
        return;
    }

    // 1. Atualizar Títulos no Header
    document.getElementById("page-title").innerText = view.title;
    document.getElementById("page-subtitle").innerText = view.subtitle;

    // 2. Ativar Link correspondente na Sidebar
    document.querySelectorAll(".nav-link").forEach(link => {
        if (link.getAttribute("data-view") === hash) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    // 3. Renderizar o Componente da View
    const contentContainer = document.getElementById("app-content");
    contentContainer.innerHTML = ""; // Limpar conteúdo antigo

    // Mostrar uma animação suave de transição (fade-in)
    contentContainer.style.opacity = "0";
    contentContainer.style.transform = "translateY(5px)";
    contentContainer.style.transition = "opacity 0.2s ease, transform 0.2s ease";

    // Executar renderização
    view.component.render(contentContainer);

    // Forçar reflow e aplicar fade-in
    requestAnimationFrame(() => {
        contentContainer.style.opacity = "1";
        contentContainer.style.transform = "translateY(0)";
    });

    // 4. Fechar Sidebar se estiver no Mobile
    closeMobileSidebar();

    // 5. Atualizar Métricas do Header (Caixa e estoque crítico)
    updateHeaderMetrics();
}

// Configuração de Cliques nos Links da Sidebar
function setupNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const targetView = link.getAttribute("data-view");
            window.location.hash = `#${targetView}`;
        });
    });
}

// Responsividade e Gestão de Eventos Mobile
function setupMobileResponsive() {
    const toggleBtn = document.getElementById("mobile-toggle");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    toggleBtn.addEventListener("click", () => {
        sidebar.classList.toggle("active");
        overlay.classList.toggle("active");
    });

    overlay.addEventListener("click", () => {
        closeMobileSidebar();
    });
}

function closeMobileSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    if (sidebar && overlay) {
        sidebar.classList.remove("active");
        overlay.classList.remove("active");
    }
}

// Atualiza Dinamicamente os Valores Rápidos do Header (Topbar)
function updateHeaderMetrics() {
    const stats = AppStorage.getDashboardMetrics();
    const cashEl = document.getElementById("quick-cash");
    const badgeEl = document.getElementById("low-stock-badge");

    if (cashEl) {
        cashEl.innerText = `R$ ${stats.currentBalance.toFixed(2).replace(".", ",")}`;
        if (stats.currentBalance < 0) {
            cashEl.className = "quick-stat-value text-danger";
        } else {
            cashEl.className = "quick-stat-value text-success";
        }
    }

    if (badgeEl) {
        if (stats.lowStockCount > 0) {
            badgeEl.innerText = stats.lowStockCount;
            badgeEl.style.display = "flex";
        } else {
            badgeEl.style.display = "none";
        }
    }
}

// Executar inicialização quando o DOM estiver pronto
window.addEventListener("DOMContentLoaded", init);
