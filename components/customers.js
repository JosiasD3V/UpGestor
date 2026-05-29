/* ==========================================================================
   BizFlow ERP - Componente de Clientes
   ========================================================================== */

import { AppStorage } from "../scripts/storage.js";
import { Toast } from "../scripts/notifications.js";
import { Icons } from "../assets/icons.js";

export const CustomersComponent = {
    render(container) {
        container.innerHTML = `
            <!-- Painel de Ações do Topo -->
            <div class="view-actions-bar">
                <div class="search-filter-group">
                    <div class="search-input-wrapper">
                        <span class="search-icon">${Icons.search}</span>
                        <input type="text" id="cust-search" class="search-input" placeholder="Buscar por nome, email ou telefone...">
                    </div>
                </div>
                <button id="btn-new-customer" class="btn btn-primary">
                    ${Icons.plus}
                    Novo Cliente
                </button>
            </div>

            <!-- Listagem de Clientes em Tabela -->
            <div class="table-panel">
                <div class="table-responsive">
                    <table class="custom-table">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Nome Completo</th>
                                <th>Email</th>
                                <th>Telefone</th>
                                <th>Data Cadastro</th>
                                <th>Faturamento Gerado</th>
                                <th style="text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="customers-table-body">
                            <!-- Injetado por JS -->
                        </tbody>
                    </table>
                </div>
                <div id="customers-empty-state" style="display: none;"></div>
            </div>
        `;

        // Registrar Listeners
        document.getElementById("cust-search").addEventListener("input", () => this.updateTable());
        document.getElementById("btn-new-customer").addEventListener("click", () => this.openCustomerModal());

        // Carregar Tabela Inicial
        this.updateTable();
    },

    updateTable() {
        const query = document.getElementById("cust-search").value.toLowerCase();
        const customers = AppStorage.getCustomers();
        const sales = AppStorage.getSales();
        const tbody = document.getElementById("customers-table-body");
        const emptyState = document.getElementById("customers-empty-state");

        // Aplicar busca
        const filtered = customers.filter(c => {
            return c.id.toLowerCase().includes(query) ||
                   c.name.toLowerCase().includes(query) ||
                   c.email.toLowerCase().includes(query) ||
                   c.phone.toLowerCase().includes(query);
        });

        tbody.innerHTML = "";

        if (filtered.length === 0) {
            tbody.innerHTML = "";
            emptyState.style.display = "block";
            emptyState.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">${Icons.users}</div>
                    <div class="empty-state-title">Nenhum cliente encontrado</div>
                    <div class="empty-state-desc">Nenhum cadastro corresponde à sua pesquisa. Adicione um novo cliente.</div>
                </div>
            `;
            return;
        }

        emptyState.style.display = "none";
        
        filtered.forEach(c => {
            // Calcular o Faturamento Gerado (Soma das vendas para esse cliente)
            const clientSales = sales.filter(s => s.customerId === c.id);
            const totalSpent = clientSales.reduce((acc, s) => acc + s.total, 0);

            // Formatação de data
            const dateParts = c.registeredAt.split("-");
            const formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-family: monospace; font-weight: 600; color: var(--accent);">${c.id}</td>
                <td style="font-weight: 600;">${c.name}</td>
                <td style="color: var(--text-secondary);">${c.email}</td>
                <td>${c.phone}</td>
                <td style="color: var(--text-secondary);">${formattedDate}</td>
                <td style="font-weight: 700; color: var(--success);">R$ ${totalSpent.toFixed(2).replace(".", ",")}</td>
                <td style="text-align: right;">
                    <div class="actions-cell" style="justify-content: flex-end;">
                        <button class="btn-icon btn-history" data-id="${c.id}" title="Ver Histórico de Compras" style="color: var(--info);">
                            ${Icons.eye}
                        </button>
                        <button class="btn-icon btn-edit" data-id="${c.id}" title="Editar Cadastro">
                            ${Icons.edit}
                        </button>
                        <button class="btn-icon btn-delete btn-icon-delete" data-id="${c.id}" title="Excluir Cliente">
                            ${Icons.delete}
                        </button>
                    </div>
                </td>
            `;

            // Registrar os cliques dos botões de ações
            tr.querySelector(".btn-history").addEventListener("click", () => this.openCustomerHistoryModal(c.id));
            tr.querySelector(".btn-edit").addEventListener("click", () => this.openCustomerModal(c.id));
            tr.querySelector(".btn-delete").addEventListener("click", () => this.deleteCustomer(c.id));

            tbody.appendChild(tr);
        });
    },

    openCustomerModal(customerId = "new") {
        const modalContainer = document.getElementById("modal-container");
        const isEdit = customerId !== "new";
        let customer = { name: "", email: "", phone: "" };

        if (isEdit) {
            const found = AppStorage.getCustomers().find(c => c.id === customerId);
            if (found) customer = { ...found };
        }

        modalContainer.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-wrapper">
                <div class="modal-header">
                    <h3 class="modal-title">${isEdit ? `Editar Cliente (${customerId})` : "Novo Cliente"}</h3>
                    <button class="modal-close">${Icons.close}</button>
                </div>
                <form id="customer-form">
                    <input type="hidden" name="id" value="${customerId}">
                    <div class="modal-body">
                        <div class="form-grid">
                            <div class="form-group col-full">
                                <label class="form-label">Nome Completo *</label>
                                <input type="text" name="name" class="form-control" placeholder="Ex: João da Silva" required value="${customer.name}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">E-mail *</label>
                                <input type="email" name="email" class="form-control" placeholder="joao@gmail.com" required value="${customer.email}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Telefone / WhatsApp *</label>
                                <input type="text" name="phone" class="form-control" placeholder="(11) 99999-9999" required value="${customer.phone}">
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary modal-cancel">Cancelar</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? "Salvar Lançamento" : "Cadastrar Cliente"}</button>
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

        modalContainer.querySelector("#customer-form").addEventListener("submit", (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                id: formData.get("id"),
                name: formData.get("name").trim(),
                email: formData.get("email").trim(),
                phone: formData.get("phone").trim()
            };

            const success = AppStorage.saveCustomer(data);
            if (success) {
                Toast.success(
                    isEdit ? "Cadastro Atualizado" : "Cliente Cadastrado",
                    `O cliente "${data.name}" foi salvo no banco de dados.`,
                    3500
                );
                closeModal();
                this.updateTable();
            } else {
                Toast.error("Erro no Cadastro", "Não foi possível cadastrar o cliente.");
            }
        });
    },

    openCustomerHistoryModal(customerId) {
        const modalContainer = document.getElementById("modal-container");
        const customer = AppStorage.getCustomers().find(c => c.id === customerId);
        const sales = AppStorage.getSales().filter(s => s.customerId === customerId);

        if (!customer) return;

        let historyHtml = "";
        if (sales.length === 0) {
            historyHtml = `
                <div class="empty-state" style="padding: 30px 0;">
                    <div class="empty-state-icon">${Icons.shoppingBag}</div>
                    <div class="empty-state-title" style="font-size: 0.95rem;">Sem compras registradas</div>
                    <div class="empty-state-desc" style="font-size: 0.8rem;">Este cliente ainda não realizou compras em nossa plataforma.</div>
                </div>
            `;
        } else {
            historyHtml = `
                <div style="display: flex; flex-direction: column; gap: 16px;">
                    ${sales.map(s => {
                        const dateObj = new Date(s.date);
                        const formattedDate = dateObj.toLocaleDateString("pt-BR") + " " + dateObj.toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' });
                        
                        return `
                            <div style="background-color: var(--bg-tertiary); border: 1px solid rgba(255, 255, 255, 0.05); padding: 16px; border-radius: var(--radius-md);">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px dashed rgba(255,255,255,0.06); padding-bottom: 8px;">
                                    <span style="font-family: monospace; font-weight: 700; color: var(--accent);">${s.id}</span>
                                    <span style="font-size: 0.75rem; color: var(--text-secondary);">${formattedDate}</span>
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 6px;">
                                    ${s.items.map(i => `
                                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                            <span style="color: var(--text-primary);">${i.name} <strong style="color: var(--text-secondary);">x${i.quantity}</strong></span>
                                            <span style="font-weight: 500;">R$ ${(i.price * i.quantity).toFixed(2).replace(".", ",")}</span>
                                        </div>
                                    `).join("")}
                                </div>
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 8px; font-weight: 700;">
                                    <span style="font-size: 0.8rem; color: var(--text-secondary);">Total Geral ${s.discount > 0 ? `(Desconto R$ ${s.discount.toFixed(2).replace(".", ",")})` : ""}</span>
                                    <span style="color: var(--success); font-size: 0.95rem;">R$ ${s.total.toFixed(2).replace(".", ",")}</span>
                                </div>
                            </div>
                        `;
                    }).join("")}
                </div>
            `;
        }

        modalContainer.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-wrapper modal-lg">
                <div class="modal-header">
                    <h3 class="modal-title">Histórico de Compras - ${customer.name}</h3>
                    <button class="modal-close">${Icons.close}</button>
                </div>
                <div class="modal-body" style="background-color: rgba(0,0,0,0.1);">
                    ${historyHtml}
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary modal-cancel">Fechar Visualização</button>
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
    },

    deleteCustomer(customerId) {
        if (confirm(`Deseja realmente remover o cliente ${customerId} do sistema?`)) {
            const success = AppStorage.deleteCustomer(customerId);
            if (success) {
                Toast.success("Cliente Removido", `O cliente ${customerId} foi excluído do sistema.`, 3000);
                this.updateTable();
            } else {
                Toast.error("Erro na Remoção", "Não foi possível remover o cliente.");
            }
        }
    }
};
