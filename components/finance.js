/* ==========================================================================
   BizFlow ERP - Componente Financeiro
   ========================================================================== */

import { AppStorage } from "../scripts/storage.js";
import { Toast } from "../scripts/notifications.js";
import { Icons } from "../assets/icons.js";

export const FinanceComponent = {
    render(container) {
        container.innerHTML = `
            <!-- Cabeçalho e Métricas do Financeiro -->
            <div class="finance-header">
                <!-- Entradas -->
                <div class="fin-card" style="--fin-border: var(--success);">
                    <div class="fin-title">Total Entradas (Receitas)</div>
                    <div class="fin-value text-success" id="fin-income">R$ 0,00</div>
                    <span style="font-size: 0.75rem; color: var(--text-secondary);">Faturamento acumulado</span>
                </div>
                <!-- Saídas -->
                <div class="fin-card" style="--fin-border: var(--danger);">
                    <div class="fin-title">Total Saídas (Despesas)</div>
                    <div class="fin-value text-danger" id="fin-expense">R$ 0,00</div>
                    <div class="progress-bar-container">
                        <div id="fin-ratio-bar" class="progress-bar" style="background-color: var(--danger); width: 0%;"></div>
                    </div>
                </div>
                <!-- Saldo Geral -->
                <div class="fin-card" style="--fin-border: var(--accent);">
                    <div class="fin-title">Saldo Líquido em Caixa</div>
                    <div class="fin-value" id="fin-balance">R$ 0,00</div>
                    <span style="font-size: 0.75rem; color: var(--text-secondary);" id="fin-balance-status">Saúde financeira estável</span>
                </div>
            </div>

            <!-- Painel de Ações do Fluxo de Caixa -->
            <div class="view-actions-bar">
                <div class="search-filter-group">
                    <div class="search-input-wrapper">
                        <span class="search-icon">${Icons.search}</span>
                        <input type="text" id="fin-search" class="search-input" placeholder="Buscar por descrição ou categoria...">
                    </div>
                    <select id="fin-filter-type" class="filter-select">
                        <option value="all">Todos os Lançamentos</option>
                        <option value="income">Entradas (Receitas)</option>
                        <option value="expense">Saídas (Despesas)</option>
                    </select>
                </div>
                <button id="btn-new-expense" class="btn btn-danger">
                    ${Icons.plus}
                    Lançar Despesa
                </button>
            </div>

            <!-- Listagem do Livro Caixa -->
            <div class="table-panel">
                <div class="table-responsive">
                    <table class="custom-table">
                        <thead>
                            <tr>
                                <th>Transação</th>
                                <th>Descrição / Origem</th>
                                <th>Categoria</th>
                                <th>Tipo</th>
                                <th>Data/Hora</th>
                                <th>Valor</th>
                                <th style="text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="finance-table-body">
                            <!-- Injetado por JS -->
                        </tbody>
                    </table>
                </div>
                <div id="finance-empty-state" style="display: none;"></div>
            </div>
        `;

        // Registrar Listeners
        document.getElementById("fin-search").addEventListener("input", () => this.updateView());
        document.getElementById("fin-filter-type").addEventListener("change", () => this.updateView());
        document.getElementById("btn-new-expense").addEventListener("click", () => this.openExpenseModal());

        // Atualizar Métricas e Tabela
        this.updateView();
    },

    updateView() {
        const query = document.getElementById("fin-search").value.toLowerCase();
        const typeFilter = document.getElementById("fin-filter-type").value;
        
        // 1. Recalcular e renderizar os cards de métricas
        const stats = AppStorage.getDashboardMetrics();
        
        document.getElementById("fin-income").innerText = `R$ ${stats.totalIncome.toFixed(2).replace(".", ",")}`;
        document.getElementById("fin-expense").innerText = `R$ ${stats.totalExpense.toFixed(2).replace(".", ",")}`;
        
        const balanceEl = document.getElementById("fin-balance");
        balanceEl.innerText = `R$ ${stats.currentBalance.toFixed(2).replace(".", ",")}`;
        
        if (stats.currentBalance >= 0) {
            balanceEl.className = "fin-value text-success";
            document.getElementById("fin-balance-status").innerText = "Caixa superavitário (positivo)";
            document.getElementById("fin-balance-status").style.color = "var(--success)";
        } else {
            balanceEl.className = "fin-value text-danger";
            document.getElementById("fin-balance-status").innerText = "Caixa deficitário (negativo)";
            document.getElementById("fin-balance-status").style.color = "var(--danger)";
        }

        // Barra de progresso de custos em relação a receitas
        const ratioBar = document.getElementById("fin-ratio-bar");
        if (stats.totalIncome > 0) {
            const percentage = Math.min(100, (stats.totalExpense / stats.totalIncome) * 100);
            ratioBar.style.width = `${percentage}%`;
        } else {
            ratioBar.style.width = stats.totalExpense > 0 ? "100%" : "0%";
        }

        // Atualizar quick cash no topo
        const quickCash = document.getElementById("quick-cash");
        if (quickCash) {
            quickCash.innerText = `R$ ${stats.currentBalance.toFixed(2).replace(".", ",")}`;
            if (stats.currentBalance < 0) {
                quickCash.className = "quick-stat-value text-danger";
            } else {
                quickCash.className = "quick-stat-value text-success";
            }
        }

        // 2. Aplicar busca e filtros na tabela
        const transactions = AppStorage.getTransactions();
        const tbody = document.getElementById("finance-table-body");
        const emptyState = document.getElementById("finance-empty-state");

        const filtered = transactions.filter(t => {
            const matchesQuery = t.description.toLowerCase().includes(query) || t.category.toLowerCase().includes(query);
            const matchesType = typeFilter === "all" || t.type === typeFilter;
            return matchesQuery && matchesType;
        });

        tbody.innerHTML = "";

        if (filtered.length === 0) {
            tbody.innerHTML = "";
            emptyState.style.display = "block";
            emptyState.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">${Icons.finance}</div>
                    <div class="empty-state-title">Sem transações financeiras</div>
                    <div class="empty-state-desc">Nenhum lançamento contábil coincide com os filtros aplicados.</div>
                </div>
            `;
            return;
        }

        emptyState.style.display = "none";

        filtered.forEach(t => {
            const dateObj = new Date(t.date);
            const formattedDate = dateObj.toLocaleDateString("pt-BR") + " " + dateObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

            const isIncome = t.type === "income";
            const badge = isIncome 
                ? `<span class="badge badge-success">Receita (Entrada)</span>` 
                : `<span class="badge badge-danger">Despesa (Saída)</span>`;
            
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-family: monospace; font-weight: 600; color: var(--text-secondary);">${t.id}</td>
                <td style="font-weight: 500;">${t.description}</td>
                <td><span class="badge badge-info">${t.category}</span></td>
                <td>${badge}</td>
                <td style="color: var(--text-secondary); font-size: 0.85rem;">${formattedDate}</td>
                <td style="font-weight: 700; color: ${isIncome ? "var(--success)" : "var(--danger)"};">
                    ${isIncome ? "+" : "-"} R$ ${t.amount.toFixed(2).replace(".", ",")}
                </td>
                <td style="text-align: right;">
                    <button class="btn-icon btn-delete btn-icon-delete" data-id="${t.id}" title="Reverter Lançamento">
                        ${Icons.delete}
                    </button>
                </td>
            `;

            tr.querySelector(".btn-delete").addEventListener("click", () => this.deleteTransaction(t.id));
            tbody.appendChild(tr);
        });
    },

    openExpenseModal() {
        const modalContainer = document.getElementById("modal-container");
        
        modalContainer.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-wrapper">
                <div class="modal-header">
                    <h3 class="modal-title">Lançar Nova Despesa (Saída)</h3>
                    <button class="modal-close">${Icons.close}</button>
                </div>
                <form id="expense-form">
                    <div class="modal-body">
                        <div class="form-grid">
                            <div class="form-group col-full">
                                <label class="form-label">Descrição da Despesa *</label>
                                <input type="text" name="description" class="form-control" placeholder="Ex: Fornecedor de café, Conta de Internet" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Valor (R$) *</label>
                                <input type="number" name="amount" class="form-control" step="0.01" min="0.01" placeholder="0,00" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Categoria *</label>
                                <select name="category" class="form-control" required>
                                    <option value="Operacional">Operacional</option>
                                    <option value="Fornecedores">Fornecedores</option>
                                    <option value="Utilidades">Utilidades (Luz, Água...)</option>
                                    <option value="Impostos">Tributos / Impostos</option>
                                    <option value="Manutenção">Manutenção</option>
                                    <option value="Marketing">Marketing / Divulgação</option>
                                    <option value="Outros">Outros</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary modal-cancel">Cancelar</button>
                        <button type="submit" class="btn btn-danger">Confirmar Lançamento</button>
                    </div>
                </form>
            </div>
        `;

        modalContainer.classList.add("active");

        const closeModal = () => {
            modalContainer.classList.remove("active");
            modalContainer.innerHTML = "";
        };

        modalContainer.querySelector(".modal-close").addEventListener("click", closeModal);
        modalContainer.querySelector(".modal-cancel").addEventListener("click", closeModal);
        modalContainer.querySelector(".modal-backdrop").addEventListener("click", closeModal);

        modalContainer.querySelector("#expense-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                type: "expense",
                description: formData.get("description").trim(),
                amount: formData.get("amount"),
                category: formData.get("category")
            };

            const success = AppStorage.addTransaction(data);
            if (success) {
                Toast.success(
                    "Despesa Lançada",
                    `O débito de R$ ${parseFloat(data.amount).toFixed(2).replace(".", ",")} foi registrado.`,
                    3500
                );
                closeModal();
                this.updateView();
            } else {
                Toast.error("Erro Financeiro", "Não foi possível registrar o lançamento.");
            }
        });
    },

    deleteTransaction(txId) {
        if (confirm(`Deseja realmente excluir permanentemente o lançamento financeiro ${txId}?`)) {
            const success = AppStorage.deleteTransaction(txId);
            if (success) {
                Toast.success("Lançamento Removido", `O registro ${txId} foi apagado do livro caixa.`, 3000);
                this.updateView();
            } else {
                Toast.error("Erro Financeiro", "Não foi possível remover a transação.");
            }
        }
    }
};
