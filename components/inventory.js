/* ==========================================================================
   BizFlow ERP - Componente de Estoque (Produtos)
   ========================================================================== */

import { AppStorage } from "../scripts/storage.js";
import { Toast } from "../scripts/notifications.js";
import { Icons } from "../assets/icons.js";

export const InventoryComponent = {
    render(container) {
        container.innerHTML = `
            <!-- Painel de Ações do Topo -->
            <div class="view-actions-bar">
                <div class="search-filter-group">
                    <div class="search-input-wrapper">
                        <span class="search-icon">${Icons.search}</span>
                        <input type="text" id="prod-search" class="search-input" placeholder="Buscar por SKU ou nome do produto...">
                    </div>
                    <select id="prod-filter" class="filter-select">
                        <option value="all">Todos os Status</option>
                        <option value="normal">Estoque Normal</option>
                        <option value="low">Estoque Baixo</option>
                        <option value="empty">Sem Estoque (Zerar)</option>
                    </select>
                </div>
                <button id="btn-new-product" class="btn btn-primary">
                    ${Icons.plus}
                    Novo Produto
                </button>
            </div>

            <!-- Listagem de Produtos em Tabela -->
            <div class="table-panel">
                <div class="table-responsive">
                    <table class="custom-table">
                        <thead>
                            <tr>
                                <th>Código/SKU</th>
                                <th>Nome do Produto</th>
                                <th>Preço Custo</th>
                                <th>Preço Venda</th>
                                <th>Qtd. Estoque</th>
                                <th>Estoque Mín.</th>
                                <th>Status</th>
                                <th style="text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="products-table-body">
                            <!-- Injetado por JS -->
                        </tbody>
                    </table>
                </div>
                <div id="products-empty-state" style="display: none;"></div>
            </div>
        `;

        // Registrar Listeners
        document.getElementById("prod-search").addEventListener("input", () => this.updateTable());
        document.getElementById("prod-filter").addEventListener("change", () => this.updateTable());
        document.getElementById("btn-new-product").addEventListener("click", () => this.openProductModal());

        // Carregar Tabela Inicial
        this.updateTable();
    },

    updateTable() {
        const query = document.getElementById("prod-search").value.toLowerCase();
        const filter = document.getElementById("prod-filter").value;
        const products = AppStorage.getProducts();
        const tbody = document.getElementById("products-table-body");
        const emptyState = document.getElementById("products-empty-state");

        // Aplicar busca e filtros
        const filtered = products.filter(p => {
            const matchesQuery = p.id.toLowerCase().includes(query) || p.name.toLowerCase().includes(query);
            
            const isLow = p.quantity <= p.minThreshold && p.quantity > 0;
            const isEmpty = p.quantity === 0;
            const isNormal = p.quantity > p.minThreshold;

            let matchesFilter = true;
            if (filter === "normal") matchesFilter = isNormal;
            else if (filter === "low") matchesFilter = isLow;
            else if (filter === "empty") matchesFilter = isEmpty;

            return matchesQuery && matchesFilter;
        });

        tbody.innerHTML = "";

        if (filtered.length === 0) {
            tbody.innerHTML = "";
            emptyState.style.display = "block";
            emptyState.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">${Icons.package}</div>
                    <div class="empty-state-title">Nenhum produto encontrado</div>
                    <div class="empty-state-desc">Tente ajustar sua busca ou adicione um novo produto ao estoque.</div>
                </div>
            `;
            return;
        }

        emptyState.style.display = "none";
        
        filtered.forEach(p => {
            let statusBadge = "";
            if (p.quantity === 0) {
                statusBadge = `<span class="badge badge-danger">Sem Estoque</span>`;
            } else if (p.quantity <= p.minThreshold) {
                statusBadge = `<span class="badge badge-warning">Estoque Baixo</span>`;
            } else {
                statusBadge = `<span class="badge badge-success">Normal</span>`;
            }

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-family: monospace; font-weight: 600; color: var(--accent);">${p.id}</td>
                <td style="font-weight: 500;">${p.name}</td>
                <td>R$ ${p.costPrice.toFixed(2).replace(".", ",")}</td>
                <td style="font-weight: 600;">R$ ${p.salePrice.toFixed(2).replace(".", ",")}</td>
                <td style="font-weight: 600; ${p.quantity <= p.minThreshold ? "color: var(--warning);" : ""}">${p.quantity} unid.</td>
                <td style="color: var(--text-secondary);">${p.minThreshold} unid.</td>
                <td>${statusBadge}</td>
                <td style="text-align: right;">
                    <div class="actions-cell" style="justify-content: flex-end;">
                        <button class="btn-icon btn-edit" data-id="${p.id}" title="Editar Produto">
                            ${Icons.edit}
                        </button>
                        <button class="btn-icon btn-delete btn-icon-delete" data-id="${p.id}" title="Excluir Produto">
                            ${Icons.delete}
                        </button>
                    </div>
                </td>
            `;

            // Registrar os cliques dos botões de ações
            tr.querySelector(".btn-edit").addEventListener("click", () => this.openProductModal(p.id));
            tr.querySelector(".btn-delete").addEventListener("click", () => this.deleteProduct(p.id));

            tbody.appendChild(tr);
        });

        // Atualizar o badge de alerta crítico no Topbar (notificações)
        const badge = document.getElementById("low-stock-badge");
        const lowStockCount = AppStorage.getLowStockCount();
        if (badge) {
            if (lowStockCount > 0) {
                badge.innerText = lowStockCount;
                badge.style.display = "flex";
            } else {
                badge.style.display = "none";
            }
        }
    },

    openProductModal(productId = "new") {
        const modalContainer = document.getElementById("modal-container");
        const isEdit = productId !== "new";
        let product = { name: "", costPrice: "", salePrice: "", quantity: "", minThreshold: 3 };

        if (isEdit) {
            const found = AppStorage.getProducts().find(p => p.id === productId);
            if (found) product = { ...found };
        }

        modalContainer.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-wrapper">
                <div class="modal-header">
                    <h3 class="modal-title">${isEdit ? `Editar Produto (${productId})` : "Novo Produto"}</h3>
                    <button class="modal-close">${Icons.close}</button>
                </div>
                <form id="product-form">
                    <input type="hidden" name="id" value="${productId}">
                    <div class="modal-body">
                        <div class="form-grid">
                            <div class="form-group col-full">
                                <label class="form-label">Nome do Produto *</label>
                                <input type="text" name="name" class="form-control" placeholder="Ex: Café Tradicional 500g" required value="${product.name}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Preço Custo (R$) *</label>
                                <input type="number" name="costPrice" class="form-control" step="0.01" min="0" placeholder="0,00" required value="${product.costPrice}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Preço Venda (R$) *</label>
                                <input type="number" name="salePrice" class="form-control" step="0.01" min="0" placeholder="0,00" required value="${product.salePrice}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Quantidade Inicial *</label>
                                <input type="number" name="quantity" class="form-control" min="0" placeholder="0" required value="${product.quantity}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Alerta Estoque Mín. *</label>
                                <input type="number" name="minThreshold" class="form-control" min="0" placeholder="3" required value="${product.minThreshold}">
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary modal-cancel">Cancelar</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? "Salvar Alterações" : "Adicionar Produto"}</button>
                    </div>
                </form>
            </div>
        `;

        modalContainer.classList.add("active");

        // Handlers de Fechamento do Modal
        const closeModal = () => {
            modalContainer.classList.remove("active");
            modalContainer.innerHTML = "";
        };

        modalContainer.querySelector(".modal-close").addEventListener("click", closeModal);
        modalContainer.querySelector(".modal-cancel").addEventListener("click", closeModal);
        modalContainer.querySelector(".modal-backdrop").addEventListener("click", closeModal);

        // Submit do Form
        modalContainer.querySelector("#product-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                id: formData.get("id"),
                name: formData.get("name").trim(),
                costPrice: formData.get("costPrice"),
                salePrice: formData.get("salePrice"),
                quantity: formData.get("quantity"),
                minThreshold: formData.get("minThreshold")
            };

            // Validações lógicas rápidas
            if (parseFloat(data.salePrice) <= parseFloat(data.costPrice)) {
                Toast.warning(
                    "Atenção Financeira", 
                    "O preço de venda é menor ou igual ao preço de custo. Isso causará margens negativas!"
                );
            }

            const success = AppStorage.saveProduct(data);
            if (success) {
                Toast.success(
                    isEdit ? "Produto Editado" : "Produto Adicionado",
                    `O produto "${data.name}" foi salvo com sucesso no estoque.`,
                    3500
                );
                closeModal();
                this.updateTable();
            } else {
                Toast.error("Erro no Estoque", "Não foi possível salvar o produto.");
            }
        });
    },

    deleteProduct(productId) {
        if (confirm(`Deseja realmente excluir permanentemente o produto ${productId}?`)) {
            const success = AppStorage.deleteProduct(productId);
            if (success) {
                Toast.success("Produto Excluído", `O produto ${productId} foi excluído do estoque.`, 3000);
                this.updateTable();
            } else {
                Toast.error("Erro na Exclusão", "Não foi possível excluir o produto.");
            }
        }
    }
};
