/* ==========================================================================
   BizFlow ERP - Componente de Vendas & PDV
   ========================================================================== */

import { AppStorage } from "../scripts/storage.js";
import { Toast } from "../scripts/notifications.js";
import { Icons } from "../assets/icons.js";

export const SalesComponent = {
    cart: [],
    selectedCustomerId: "",
    discount: 0,
    activeTab: "checkout", // "checkout" ou "history"

    render(container) {
        // Inicializar com dados do primeiro cliente disponível como padrão, se houver
        const customers = AppStorage.getCustomers();
        if (customers.length > 0 && !this.selectedCustomerId) {
            this.selectedCustomerId = customers[0].id;
        }

        this.renderLayout(container);
    },

    renderLayout(container) {
        container.innerHTML = `
            <!-- Abas do Módulo de Vendas -->
            <div style="display: flex; gap: 12px; margin-bottom: 8px;">
                <button id="tab-checkout" class="btn ${this.activeTab === "checkout" ? "btn-primary" : "btn-secondary"} btn-sm">
                    ${Icons.shoppingBag} Nova Venda (PDV)
                </button>
                <button id="tab-history" class="btn ${this.activeTab === "history" ? "btn-primary" : "btn-secondary"} btn-sm">
                    ${Icons.finance} Histórico de Vendas
                </button>
            </div>

            <div id="sales-tab-content">
                <!-- Conteúdo dinâmico da aba ativa -->
            </div>
        `;

        // Listeners de Abas
        document.getElementById("tab-checkout").addEventListener("click", () => {
            this.activeTab = "checkout";
            this.renderLayout(container);
        });
        document.getElementById("tab-history").addEventListener("click", () => {
            this.activeTab = "history";
            this.renderLayout(container);
        });

        // Renderizar conteúdo específico da aba ativa
        const contentContainer = document.getElementById("sales-tab-content");
        if (this.activeTab === "checkout") {
            this.renderCheckout(contentContainer);
        } else {
            this.renderHistory(contentContainer);
        }
    },

    /* ================================================
       ABA: REGISTRO DE VENDA (PDV)
       ================================================ */
    renderCheckout(container) {
        const customers = AppStorage.getCustomers();
        const products = AppStorage.getProducts();

        container.innerHTML = `
            <div class="pos-layout">
                <!-- Seção Esquerda: Seleção de Produtos -->
                <div class="pos-products">
                    <div class="dashboard-panel" style="gap: 16px;">
                        <h4 class="panel-title" style="display: flex; align-items: center; gap: 8px;">
                            Adicionar Produtos à Venda
                        </h4>
                        
                        <!-- Busca com Autocomplete -->
                        <div class="autocomplete-container">
                            <span class="search-icon" style="position: absolute; left: 14px; top: 12px; color: var(--text-secondary);">${Icons.search}</span>
                            <input type="text" id="pos-prod-search" class="form-control" placeholder="Digite o SKU ou nome do produto..." style="padding-left: 40px; width: 100%;">
                            <div id="pos-suggestions" class="suggestions-dropdown"></div>
                        </div>
                    </div>

                    <!-- Produtos em Destaque (Acesso Rápido) -->
                    <div class="dashboard-panel" style="flex: 1;">
                        <h4 class="panel-title">Acesso Rápido (Mais Vendidos / Em Estoque)</h4>
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px;">
                            ${products.slice(0, 6).map(p => {
                                const isOut = p.quantity === 0;
                                const isLow = p.quantity <= p.minThreshold;
                                return `
                                    <button class="btn-quick-add" data-id="${p.id}" ${isOut ? "disabled" : ""} 
                                            style="background: var(--bg-tertiary); border: 1px solid rgba(255,255,255,0.05); border-radius: var(--radius-md); padding: 16px; text-align: left; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; gap: 8px; width: 100%; position: relative; overflow: hidden;">
                                        <span style="font-size: 0.7rem; font-family: monospace; color: var(--accent); font-weight: 700;">${p.id}</span>
                                        <span style="font-size: 0.85rem; font-weight: 600; color: white; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.2; height: 32px;">${p.name}</span>
                                        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; margin-top: auto;">
                                            <span style="font-weight: 700; color: var(--success); font-size: 0.9rem;">R$ ${p.salePrice.toFixed(2).replace(".", ",")}</span>
                                            <span style="font-size: 0.75rem; color: ${isOut ? "var(--danger)" : isLow ? "var(--warning)" : "var(--text-secondary)"}; font-weight: 600;">Est: ${p.quantity}</span>
                                        </div>
                                    </button>
                                `;
                            }).join("")}
                        </div>
                    </div>
                </div>

                <!-- Seção Direita: Carrinho e Fechamento -->
                <div class="pos-cart">
                    <div class="cart-header">
                        <div class="cart-title">
                            ${Icons.sales}
                            Carrinho
                            <span class="cart-count" id="pos-cart-count">0</span>
                        </div>
                        <button id="btn-clear-cart" class="btn btn-secondary btn-sm" style="padding: 4px 8px; font-size: 0.75rem;">Limpar</button>
                    </div>

                    <!-- Items do Carrinho -->
                    <div class="cart-items" id="pos-cart-items">
                        <!-- Injetado por JS -->
                    </div>

                    <!-- Rodapé do Carrinho com Cliente, Desconto e Fechamento -->
                    <div class="cart-summary">
                        <div class="form-group" style="margin-bottom: 8px;">
                            <label class="form-label" style="font-size: 0.75rem;">Cliente da Venda *</label>
                            <select id="pos-client-select" class="form-control" style="padding: 8px 12px; font-size: 0.85rem;">
                                ${customers.map(c => `
                                    <option value="${c.id}" ${c.id === this.selectedCustomerId ? "selected" : ""}>${c.name} (${c.id})</option>
                                `).join("")}
                            </select>
                        </div>

                        <div class="form-group" style="margin-bottom: 12px;">
                            <label class="form-label" style="font-size: 0.75rem;">Desconto (R$)</label>
                            <input type="number" id="pos-discount" class="form-control" min="0" step="0.01" value="${this.discount}" style="padding: 8px 12px; font-size: 0.85rem;" placeholder="0,00">
                        </div>

                        <div class="summary-row">
                            <span>Subtotal</span>
                            <span id="pos-subtotal">R$ 0,00</span>
                        </div>
                        <div class="summary-row">
                            <span>Desconto</span>
                            <span id="pos-discount-display" class="text-danger">- R$ 0,00</span>
                        </div>
                        <div class="summary-row total">
                            <span>Total</span>
                            <span id="pos-total">R$ 0,00</span>
                        </div>

                        <button id="btn-checkout" class="btn btn-success" style="width: 100%; margin-top: 8px; padding: 12px;">
                            Finalizar Venda (Checkout)
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Listeners do PDV
        const searchInput = document.getElementById("pos-prod-search");
        const suggestions = document.getElementById("pos-suggestions");

        searchInput.addEventListener("input", (e) => this.handleProductSearch(e.target.value, suggestions));
        searchInput.addEventListener("focus", (e) => this.handleProductSearch(e.target.value, suggestions));
        
        // Fechar sugestões ao clicar fora
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".autocomplete-container")) {
                suggestions.classList.remove("active");
            }
        });

        // Registrar botões de Acesso Rápido
        document.querySelectorAll(".btn-quick-add").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-id");
                this.addToCart(id);
            });
        });

        // Registrar botões do rodapé do carrinho
        document.getElementById("btn-clear-cart").addEventListener("click", () => this.clearCart());
        document.getElementById("pos-client-select").addEventListener("change", (e) => {
            this.selectedCustomerId = e.target.value;
        });
        document.getElementById("pos-discount").addEventListener("input", (e) => {
            this.discount = parseFloat(e.target.value) || 0;
            this.updateCartUI();
        });
        document.getElementById("btn-checkout").addEventListener("click", () => this.checkout());

        // Renderizar Tabela do Carrinho
        this.updateCartUI();
    },

    handleProductSearch(query, suggestionsEl) {
        if (!query.trim()) {
            suggestionsEl.classList.remove("active");
            return;
        }

        const products = AppStorage.getProducts();
        const filtered = products.filter(p => {
            return p.id.toLowerCase().includes(query.toLowerCase()) || p.name.toLowerCase().includes(query.toLowerCase());
        });

        suggestionsEl.innerHTML = "";

        if (filtered.length === 0) {
            suggestionsEl.innerHTML = `
                <div class="suggestion-item" style="color: var(--text-muted); cursor: default;">Nenhum produto correspondente</div>
            `;
            suggestionsEl.classList.add("active");
            return;
        }

        filtered.forEach(p => {
            const isOut = p.quantity === 0;
            const item = document.createElement("div");
            item.className = "suggestion-item";
            if (isOut) {
                item.style.opacity = "0.5";
                item.style.cursor = "not-allowed";
            }
            item.innerHTML = `
                <div>
                    <span class="suggestion-name">${p.name}</span>
                    <div style="font-size: 0.75rem; color: var(--text-secondary);">SKU: ${p.id}</div>
                </div>
                <div style="text-align: right;">
                    <span style="font-weight: 700; color: var(--success);">R$ ${p.salePrice.toFixed(2).replace(".", ",")}</span>
                    <div class="suggestion-stock">Estoque: ${p.quantity} unid.</div>
                </div>
            `;

            if (!isOut) {
                item.addEventListener("click", () => {
                    this.addToCart(p.id);
                    suggestionsEl.classList.remove("active");
                    document.getElementById("pos-prod-search").value = "";
                });
            }

            suggestionsEl.appendChild(item);
        });

        suggestionsEl.classList.add("active");
    },

    addToCart(productId) {
        const products = AppStorage.getProducts();
        const product = products.find(p => p.id === productId);

        if (!product) return;

        // Verificar estoque total
        if (product.quantity === 0) {
            Toast.error("Estoque Esgotado", `O produto "${product.name}" não está disponível em estoque.`);
            return;
        }

        const cartIndex = this.cart.findIndex(item => item.productId === productId);

        if (cartIndex !== -1) {
            // Verificar limite de estoque
            if (this.cart[cartIndex].quantity + 1 > product.quantity) {
                Toast.warning(
                    "Limite de Estoque", 
                    `Não há mais unidades de "${product.name}" disponíveis em estoque além de ${product.quantity}.`
                );
                return;
            }
            this.cart[cartIndex].quantity += 1;
        } else {
            this.cart.push({
                productId: product.id,
                name: product.name,
                price: product.salePrice,
                quantity: 1
            });
        }

        Toast.info("Carrinho Atualizado", `Adicionado 1x "${product.name}" ao carrinho.`, 1500);
        this.updateCartUI();
    },

    changeCartQuantity(productId, delta) {
        const cartIndex = this.cart.findIndex(item => item.productId === productId);
        if (cartIndex === -1) return;

        const products = AppStorage.getProducts();
        const product = products.find(p => p.id === productId);

        const newQty = this.cart[cartIndex].quantity + delta;

        if (newQty <= 0) {
            this.cart.splice(cartIndex, 1);
            Toast.info("Item Removido", `Produto removido do carrinho.`, 1500);
        } else {
            if (delta > 0 && newQty > product.quantity) {
                Toast.warning("Estoque Limite", `Estoque esgotado para o produto.`);
                return;
            }
            this.cart[cartIndex].quantity = newQty;
        }

        this.updateCartUI();
    },

    clearCart() {
        this.cart = [];
        this.discount = 0;
        const discountInput = document.getElementById("pos-discount");
        if (discountInput) discountInput.value = 0;
        this.updateCartUI();
        Toast.info("Carrinho Limpo", "Todos os itens do carrinho foram removidos.");
    },

    updateCartUI() {
        const cartItemsContainer = document.getElementById("pos-cart-items");
        const cartCountEl = document.getElementById("pos-cart-count");
        
        if (!cartItemsContainer) return;

        cartItemsContainer.innerHTML = "";

        if (this.cart.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-state" style="padding: 40px 10px; height: 100%;">
                    <div class="empty-state-icon" style="transform: scale(0.85);">${Icons.shoppingBag}</div>
                    <div class="empty-state-title" style="font-size: 0.95rem;">Carrinho Vazio</div>
                    <div class="empty-state-desc" style="font-size: 0.75rem;">Clique nos botões de acesso rápido ou busque produtos para adicioná-los.</div>
                </div>
            `;
            cartCountEl.innerText = "0";
            document.getElementById("pos-subtotal").innerText = "R$ 0,00";
            document.getElementById("pos-discount-display").innerText = "- R$ 0,00";
            document.getElementById("pos-total").innerText = "R$ 0,00";
            document.getElementById("btn-checkout").disabled = true;
            return;
        }

        document.getElementById("btn-checkout").disabled = false;
        
        let subtotal = 0;
        let totalItems = 0;

        this.cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            subtotal += itemTotal;
            totalItems += item.quantity;

            const div = document.createElement("div");
            div.className = "cart-item";
            div.innerHTML = `
                <div class="cart-item-details">
                    <span class="cart-item-name">${item.name}</span>
                    <span class="cart-item-price">R$ ${item.price.toFixed(2).replace(".", ",")}</span>
                </div>
                <div class="cart-item-qty-control">
                    <button class="qty-btn btn-qty-minus" data-id="${item.productId}">&minus;</button>
                    <span class="qty-val">${item.quantity}</span>
                    <button class="qty-btn btn-qty-plus" data-id="${item.productId}">&plus;</button>
                </div>
            `;

            div.querySelector(".btn-qty-minus").addEventListener("click", () => this.changeCartQuantity(item.productId, -1));
            div.querySelector(".btn-qty-plus").addEventListener("click", () => this.changeCartQuantity(item.productId, 1));

            cartItemsContainer.appendChild(div);
        });

        // Garantir que o desconto não exceda o subtotal
        if (this.discount > subtotal) {
            this.discount = subtotal;
            const discInput = document.getElementById("pos-discount");
            if (discInput) discInput.value = subtotal;
        }

        const total = subtotal - this.discount;

        cartCountEl.innerText = totalItems;
        document.getElementById("pos-subtotal").innerText = `R$ ${subtotal.toFixed(2).replace(".", ",")}`;
        document.getElementById("pos-discount-display").innerText = `- R$ ${this.discount.toFixed(2).replace(".", ",")}`;
        document.getElementById("pos-total").innerText = `R$ ${total.toFixed(2).replace(".", ",")}`;
    },

    checkout() {
        const customers = AppStorage.getCustomers();
        if (customers.length === 0) {
            Toast.error("Checkout Bloqueado", "É necessário cadastrar ao menos 1 cliente antes de fechar vendas.");
            return;
        }

        if (this.cart.length === 0) return;

        const select = document.getElementById("pos-client-select");
        const customerId = select ? select.value : this.selectedCustomerId;

        const saleData = {
            customerId: customerId,
            items: [...this.cart],
            discount: this.discount,
            total: this.cart.reduce((acc, i) => acc + i.price * i.quantity, 0) - this.discount
        };

        const registered = AppStorage.registerSale(saleData);
        if (registered) {
            Toast.success(
                "Venda Concluída!",
                `Venda #${registered.id} registrada com sucesso. Caixa e estoques atualizados.`,
                4000
            );

            // Seletor de visualização do ERP atualizado
            const container = document.getElementById("app-content");
            
            // Limpar o carrinho local
            this.cart = [];
            this.discount = 0;

            // Recarregar layout das abas para atualizar tabelas
            this.renderLayout(container);
        } else {
            Toast.error("Erro no Checkout", "Falha interna ao processar checkout da venda.");
        }
    },

    /* ================================================
       ABA: HISTÓRICO DE VENDAS
       ================================================ */
    renderHistory(container) {
        container.innerHTML = `
            <div class="view-actions-bar">
                <div class="search-filter-group" style="flex: 1;">
                    <div class="search-input-wrapper">
                        <span class="search-icon">${Icons.search}</span>
                        <input type="text" id="sales-search" class="search-input" placeholder="Buscar por código de venda ou nome do cliente...">
                    </div>
                </div>
            </div>

            <!-- Listagem de Vendas em Tabela -->
            <div class="table-panel">
                <div class="table-responsive">
                    <table class="custom-table">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Cliente</th>
                                <th>Nº Itens</th>
                                <th>Data/Hora</th>
                                <th>Desconto</th>
                                <th>Total Geral</th>
                                <th style="text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="sales-table-body">
                            <!-- Injetado por JS -->
                        </tbody>
                    </table>
                </div>
                <div id="sales-empty-state" style="display: none;"></div>
            </div>
        `;

        document.getElementById("sales-search").addEventListener("input", () => this.updateHistoryTable());
        
        this.updateHistoryTable();
    },

    updateHistoryTable() {
        const query = document.getElementById("sales-search").value.toLowerCase();
        const sales = AppStorage.getSales();
        const customers = AppStorage.getCustomers();
        const tbody = document.getElementById("sales-table-body");
        const emptyState = document.getElementById("sales-empty-state");

        // Aplicar filtros
        const filtered = sales.filter(s => {
            const customer = customers.find(c => c.id === s.customerId);
            const clientName = customer ? customer.name.toLowerCase() : "consumidor geral";
            return s.id.toLowerCase().includes(query) || clientName.includes(query);
        });

        tbody.innerHTML = "";

        if (filtered.length === 0) {
            tbody.innerHTML = "";
            emptyState.style.display = "block";
            emptyState.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">${Icons.shoppingBag}</div>
                    <div class="empty-state-title">Nenhuma venda encontrada</div>
                    <div class="empty-state-desc">Nenhum registro de faturamento encontrado para os critérios pesquisados.</div>
                </div>
            `;
            return;
        }

        emptyState.style.display = "none";

        // Vendas mais recentes primeiro
        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

        filtered.forEach(s => {
            const customer = customers.find(c => c.id === s.customerId);
            const clientName = customer ? customer.name : "Consumidor Geral";

            const dateObj = new Date(s.date);
            const formattedDate = dateObj.toLocaleDateString("pt-BR") + " " + dateObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

            const itemCount = s.items.reduce((acc, i) => acc + i.quantity, 0);

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-family: monospace; font-weight: 700; color: var(--accent);">${s.id}</td>
                <td style="font-weight: 600;">${clientName}</td>
                <td><span class="badge badge-info">${itemCount} itens</span></td>
                <td style="color: var(--text-secondary); font-size: 0.85rem;">${formattedDate}</td>
                <td style="color: var(--danger); font-weight: 500;">
                    ${s.discount > 0 ? `R$ ${s.discount.toFixed(2).replace(".", ",")}` : "-"}
                </td>
                <td style="font-weight: 700; color: var(--success); font-size: 0.95rem;">
                    R$ ${s.total.toFixed(2).replace(".", ",")}
                </td>
                <td style="text-align: right;">
                    <button class="btn-icon btn-view-sale" data-id="${s.id}" title="Detalhar Compra" style="color: var(--primary-light);">
                        ${Icons.eye}
                    </button>
                </td>
            `;

            tr.querySelector(".btn-view-sale").addEventListener("click", () => this.openSaleDetailModal(s.id));
            tbody.appendChild(tr);
        });
    },

    openSaleDetailModal(saleId) {
        const modalContainer = document.getElementById("modal-container");
        const sale = AppStorage.getSales().find(s => s.id === saleId);
        const customer = sale ? AppStorage.getCustomers().find(c => c.id === sale.customerId) : null;

        if (!sale) return;

        const dateObj = new Date(sale.date);
        const formattedDate = dateObj.toLocaleDateString("pt-BR") + " às " + dateObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

        modalContainer.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-wrapper">
                <div class="modal-header">
                    <h3 class="modal-title">Detalhamento da Venda (${sale.id})</h3>
                    <button class="modal-close">${Icons.close}</button>
                </div>
                <div class="modal-body" style="display: flex; flex-direction: column; gap: 20px;">
                    <!-- Detalhes do Cliente -->
                    <div style="background-color: var(--bg-tertiary); padding: 16px; border-radius: var(--radius-md); display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem; border: 1px solid rgba(255,255,255,0.03);">
                        <span style="font-weight: 700; color: white;">Informações do Cliente</span>
                        <div style="display: flex; flex-direction: column; color: var(--text-secondary); gap: 4px;">
                            <span><strong>Nome:</strong> ${customer ? customer.name : "Consumidor Geral"}</span>
                            <span><strong>ID Cliente:</strong> ${customer ? customer.id : "N/A"}</span>
                            <span><strong>Data do Registro:</strong> ${formattedDate}</span>
                        </div>
                    </div>

                    <!-- Lista de Produtos -->
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        <span style="font-weight: 700; font-size: 0.85rem; padding-left: 4px;">Produtos Comprados</span>
                        <div style="display: flex; flex-direction: column; gap: 8px; max-height: 200px; overflow-y: auto;">
                            ${sale.items.map(i => `
                                <div style="display: flex; justify-content: space-between; align-items: center; background-color: rgba(255,255,255,0.015); border: 1px solid rgba(255,255,255,0.02); padding: 12px; border-radius: var(--radius-sm); font-size: 0.85rem;">
                                    <div style="display: flex; flex-direction: column;">
                                        <span style="font-weight: 600; color: white;">${i.name}</span>
                                        <span style="font-size: 0.75rem; color: var(--text-secondary);">Código: ${i.productId}</span>
                                    </div>
                                    <span style="font-weight: 600; color: var(--accent);">${i.quantity}x <span style="font-weight: 500; color: var(--text-secondary);">R$ ${i.price.toFixed(2).replace(".", ",")}</span></span>
                                </div>
                            `).join("")}
                        </div>
                    </div>

                    <!-- Resumo de Valores -->
                    <div style="display: flex; flex-direction: column; gap: 8px; border-top: 1px dashed rgba(255,255,255,0.08); padding-top: 16px;">
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--text-secondary);">
                            <span>Subtotal</span>
                            <span>R$ ${(sale.total + sale.discount).toFixed(2).replace(".", ",")}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--danger);">
                            <span>Desconto Aplicado</span>
                            <span>- R$ ${sale.discount.toFixed(2).replace(".", ",")}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 1.05rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 8px;">
                            <span style="color: white;">Faturamento Líquido</span>
                            <span style="color: var(--success);">R$ ${sale.total.toFixed(2).replace(".", ",")}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary modal-cancel">Fechar</button>
                </div>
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
    }
};
