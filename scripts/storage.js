/* ==========================================================================
   BizFlow ERP - Gerenciamento e Persistência de Dados (LocalStorage)
   ========================================================================== */

const STORAGE_KEYS = {
    PRODUCTS: "bizflow_products",
    CUSTOMERS: "bizflow_customers",
    SALES: "bizflow_sales",
    TRANSACTIONS: "bizflow_transactions"
};

// Dados fictícios de alta qualidade (Seeds) para o primeiro carregamento
const MOCK_PRODUCTS = [
    { id: "PROD-0001", name: "Café Gourmet Moído 500g", costPrice: 12.50, salePrice: 24.90, quantity: 15, minThreshold: 5 },
    { id: "PROD-0002", name: "Açúcar Demerara Orgânico 1kg", costPrice: 4.20, salePrice: 8.50, quantity: 30, minThreshold: 10 },
    { id: "PROD-0003", name: "Copo Térmico Premium 473ml", costPrice: 45.00, salePrice: 89.90, quantity: 4, minThreshold: 5 }, // Baixo estoque!
    { id: "PROD-0004", name: "Cápsulas de Espresso (C/ 10)", costPrice: 18.00, salePrice: 32.00, quantity: 22, minThreshold: 6 },
    { id: "PROD-0005", name: "Pão de Queijo Congelado 1kg", costPrice: 15.00, salePrice: 29.90, quantity: 2, minThreshold: 3 } // Baixo estoque!
];

const MOCK_CUSTOMERS = [
    { id: "CUST-0001", name: "Ana Silva Martins", email: "ana.silva@gmail.com", phone: "(11) 98765-4321", registeredAt: "2026-05-15" },
    { id: "CUST-0002", name: "Lucas Rodrigues Santos", email: "lucas.rodrigues@hotmail.com", phone: "(21) 99888-7766", registeredAt: "2026-05-18" },
    { id: "CUST-0003", name: "Mariana Costa Souza", email: "mariana.costa@outlook.com", phone: "(31) 97766-5544", registeredAt: "2026-05-20" }
];

// As datas serão geradas retroativamente em relação ao momento atual (maio de 2026) para gráficos coerentes
const MOCK_SALES = [
    { 
        id: "SALE-0001", 
        customerId: "CUST-0001", 
        items: [
            { productId: "PROD-0001", name: "Café Gourmet Moído 500g", quantity: 2, price: 24.90 }, 
            { productId: "PROD-0002", name: "Açúcar Demerara Orgânico 1kg", quantity: 1, price: 8.50 }
        ], 
        total: 58.30, 
        discount: 0, 
        date: "2026-05-20T14:30:00Z" 
    },
    { 
        id: "SALE-0002", 
        customerId: "CUST-0002", 
        items: [
            { productId: "PROD-0003", name: "Copo Térmico Premium 473ml", quantity: 1, price: 89.90 }
        ], 
        total: 89.90, 
        discount: 0, 
        date: "2026-05-22T10:15:00Z" 
    },
    { 
        id: "SALE-0003", 
        customerId: "CUST-0003", 
        items: [
            { productId: "PROD-0004", name: "Cápsulas de Espresso (C/ 10)", quantity: 3, price: 32.00 }, 
            { productId: "PROD-0001", name: "Café Gourmet Moído 500g", quantity: 1, price: 24.90 }
        ], 
        total: 115.90, 
        discount: 5.00, 
        date: "2026-05-25T16:45:00Z" 
    }
];

const MOCK_TRANSACTIONS = [
    { id: "TX-0001", type: "income", amount: 58.30, description: "Venda #SALE-0001", category: "Vendas", date: "2026-05-20T14:30:00Z" },
    { id: "TX-0002", type: "income", amount: 89.90, description: "Venda #SALE-0002", category: "Vendas", date: "2026-05-22T10:15:00Z" },
    { id: "TX-0003", type: "income", amount: 115.90, description: "Venda #SALE-0003", category: "Vendas", date: "2026-05-25T16:45:00Z" },
    { id: "TX-0004", type: "expense", amount: 120.00, description: "Assinatura Mensal ERP", category: "Operacional", date: "2026-05-10T08:00:00Z" },
    { id: "TX-0005", type: "expense", amount: 450.00, description: "Energia Elétrica", category: "Utilidades", date: "2026-05-15T10:00:00Z" },
    { id: "TX-0006", type: "expense", amount: 280.00, description: "Material de Limpeza e Café", category: "Manutenção", date: "2026-05-18T11:30:00Z" }
];

export const AppStorage = {
    // Inicialização da base e injeção das Seeds
    init() {
        if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(MOCK_PRODUCTS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
            localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(MOCK_CUSTOMERS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.SALES)) {
            localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(MOCK_SALES));
        }
        if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
            localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(MOCK_TRANSACTIONS));
        }
    },

    /* ================================================
       MÓDULO: PRODUTOS (ESTOQUE)
       ================================================ */
    getProducts() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
    },

    saveProduct(productData) {
        const products = this.getProducts();
        if (productData.id && productData.id !== "new") {
            // Edição
            const index = products.findIndex(p => p.id === productData.id);
            if (index !== -1) {
                products[index] = {
                    ...products[index],
                    name: productData.name,
                    costPrice: parseFloat(productData.costPrice),
                    salePrice: parseFloat(productData.salePrice),
                    quantity: parseInt(productData.quantity),
                    minThreshold: parseInt(productData.minThreshold)
                };
            }
        } else {
            // Novo Produto - Gerar SKU sequencial
            const nextNum = products.length > 0 
                ? Math.max(...products.map(p => {
                    const num = parseInt(p.id.replace("PROD-", ""));
                    return isNaN(num) ? 0 : num;
                })) + 1 
                : 1;
            const newSku = `PROD-${String(nextNum).padStart(4, "0")}`;
            
            products.push({
                id: newSku,
                name: productData.name,
                costPrice: parseFloat(productData.costPrice),
                salePrice: parseFloat(productData.salePrice),
                quantity: parseInt(productData.quantity),
                minThreshold: parseInt(productData.minThreshold)
            });
        }
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
        return true;
    },

    deleteProduct(productId) {
        let products = this.getProducts();
        products = products.filter(p => p.id !== productId);
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
        return true;
    },

    updateProductStock(productId, quantityToSubtract) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === productId);
        if (index !== -1) {
            products[index].quantity = Math.max(0, products[index].quantity - quantityToSubtract);
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
            return true;
        }
        return false;
    },

    getLowStockCount() {
        const products = this.getProducts();
        return products.filter(p => p.quantity <= p.minThreshold).length;
    },

    /* ================================================
       MÓDULO: CLIENTES
       ================================================ */
    getCustomers() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) || [];
    },

    saveCustomer(customerData) {
        const customers = this.getCustomers();
        if (customerData.id && customerData.id !== "new") {
            // Edição
            const index = customers.findIndex(c => c.id === customerData.id);
            if (index !== -1) {
                customers[index] = {
                    ...customers[index],
                    name: customerData.name,
                    email: customerData.email,
                    phone: customerData.phone
                };
            }
        } else {
            // Novo Cliente - Gerar ID sequencial
            const nextNum = customers.length > 0 
                ? Math.max(...customers.map(c => {
                    const num = parseInt(c.id.replace("CUST-", ""));
                    return isNaN(num) ? 0 : num;
                })) + 1 
                : 1;
            const newId = `CUST-${String(nextNum).padStart(4, "0")}`;
            
            customers.push({
                id: newId,
                name: customerData.name,
                email: customerData.email,
                phone: customerData.phone,
                registeredAt: new Date().toISOString().split("T")[0]
            });
        }
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
        return true;
    },

    deleteCustomer(customerId) {
        let customers = this.getCustomers();
        customers = customers.filter(c => c.id !== customerId);
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
        return true;
    },

    /* ================================================
       MÓDULO: VENDAS
       ================================================ */
    getSales() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES)) || [];
    },

    registerSale(saleData) {
        const sales = this.getSales();
        
        // Gerar código de venda sequencial
        const nextNum = sales.length > 0 
            ? Math.max(...sales.map(s => {
                const num = parseInt(s.id.replace("SALE-", ""));
                return isNaN(num) ? 0 : num;
            })) + 1 
            : 1;
        const newSaleId = `SALE-${String(nextNum).padStart(4, "0")}`;
        
        const completeSale = {
            id: newSaleId,
            customerId: saleData.customerId,
            items: saleData.items, // {productId, name, quantity, price}
            total: parseFloat(saleData.total),
            discount: parseFloat(saleData.discount || 0),
            date: new Date().toISOString()
        };

        // 1. Salvar a venda
        sales.push(completeSale);
        localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));

        // 2. Deduzir o estoque de cada produto vendido
        completeSale.items.forEach(item => {
            this.updateProductStock(item.productId, item.quantity);
        });

        // 3. Registrar transação financeira de Entrada (Income)
        const customer = this.getCustomers().find(c => c.id === saleData.customerId);
        const customerName = customer ? customer.name : "Consumidor Geral";
        this.addTransaction({
            type: "income",
            amount: completeSale.total,
            description: `Venda #${newSaleId} - ${customerName}`,
            category: "Vendas"
        });

        return completeSale;
    },

    /* ================================================
       MÓDULO: FINANCEIRO
       ================================================ */
    getTransactions() {
        const txs = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) || [];
        // Ordenar por data decrescente para o livro caixa
        return txs.sort((a, b) => new Date(b.date) - new Date(a.date));
    },

    addTransaction(txData) {
        const transactions = this.getTransactions();
        
        const nextNum = transactions.length > 0 
            ? Math.max(...transactions.map(t => {
                const num = parseInt(t.id.replace("TX-", ""));
                return isNaN(num) ? 0 : num;
            })) + 1 
            : 1;
        const newTxId = `TX-${String(nextNum).padStart(4, "0")}`;

        transactions.push({
            id: newTxId,
            type: txData.type, // "income" ou "expense"
            amount: parseFloat(txData.amount),
            description: txData.description,
            category: txData.category || "Geral",
            date: txData.date || new Date().toISOString()
        });

        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
        return true;
    },

    deleteTransaction(txId) {
        let transactions = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) || [];
        transactions = transactions.filter(t => t.id !== txId);
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
        return true;
    },

    /* ================================================
       MÓDULO: ESTATÍSTICAS / MÉTRICAS GLOBAIS
       ================================================ */
    getDashboardMetrics() {
        const sales = this.getSales();
        const products = this.getProducts();
        const customers = this.getCustomers();
        const transactions = this.getTransactions();

        // 1. Total faturado em vendas
        const totalSalesVal = sales.reduce((acc, s) => acc + s.total, 0);

        // 2. Lucro Estimado:
        // Lucro de Vendas = Preço Venda * Qtde - Preço Custo * Qtde.
        // Vamos percorrer todas as vendas e calcular com base no custo dos produtos na época da venda.
        let estimatedProfit = 0;
        sales.forEach(sale => {
            let saleCost = 0;
            sale.items.forEach(item => {
                const prod = products.find(p => p.id === item.productId);
                const cost = prod ? prod.costPrice : item.price * 0.5; // fallback se deletado
                saleCost += cost * item.quantity;
            });
            estimatedProfit += (sale.total - saleCost);
        });

        // 3. Caixa rápido (Total de Entradas - Total de Saídas)
        const totalIncome = transactions
            .filter(t => t.type === "income")
            .reduce((acc, t) => acc + t.amount, 0);
        const totalExpense = transactions
            .filter(t => t.type === "expense")
            .reduce((acc, t) => acc + t.amount, 0);
        const currentBalance = totalIncome - totalExpense;

        return {
            totalSales: sales.length,
            totalSalesAmount: totalSalesVal,
            totalProducts: products.length,
            totalCustomers: customers.length,
            estimatedProfit: Math.max(0, estimatedProfit),
            currentBalance,
            totalIncome,
            totalExpense,
            lowStockCount: this.getLowStockCount()
        };
    }
};
