/* ==========================================================================
   BizFlow ERP - Motor de Notificações Toast Premium
   ========================================================================== */

import { Icons } from "../assets/icons.js";

class ToastNotifier {
    constructor() {
        this.containerId = "toast-container";
    }

    getContainer() {
        let container = document.getElementById(this.containerId);
        if (!container) {
            container = document.createElement("div");
            container.id = this.containerId;
            container.className = "toast-container";
            document.body.appendChild(container);
        }
        return container;
    }

    show({ title, message, type = "info", duration = 4000 }) {
        const container = this.getContainer();
        
        // Elemento da Notificação Toast
        const toast = document.createElement("div");
        toast.className = `toast`;
        
        // Atribuir cor customizada baseada no tipo
        let toastColor = "#3b82f6"; // Info (Blue)
        let iconSvg = Icons.infoCircle;
        
        if (type === "success") {
            toastColor = "#10b981"; // Green
            iconSvg = Icons.checkCircle;
        } else if (type === "warning") {
            toastColor = "#f59e0b"; // Orange/Yellow
            iconSvg = Icons.infoCircle; // warning uses infoCircle styled warning
        } else if (type === "danger" || type === "error") {
            toastColor = "#ef4444"; // Red
            iconSvg = Icons.alertCircle;
        }
        
        toast.style.setProperty("--toast-color", toastColor);
        
        toast.innerHTML = `
            <div class="toast-icon" style="color: ${toastColor}; display: flex;">
                ${iconSvg}
            </div>
            <div class="toast-body">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">&times;</button>
            <div class="toast-progress"></div>
        `;
        
        container.appendChild(toast);
        
        // Animação da barra de progresso do timer
        const progressBar = toast.querySelector(".toast-progress");
        progressBar.style.transition = `width ${duration}ms linear`;
        // Forçar reflow para iniciar a transição
        requestAnimationFrame(() => {
            progressBar.style.width = "0%";
        });
        
        // Ações de fechamento
        const closeBtn = toast.querySelector(".toast-close");
        const removeToast = () => {
            if (toast.classList.contains("removing")) return;
            toast.classList.add("removing");
            toast.addEventListener("animationend", () => {
                toast.remove();
            });
        };
        
        closeBtn.addEventListener("click", removeToast);
        
        // Timer de auto-remoção
        const autoRemoveTimeout = setTimeout(removeToast, duration);
        
        // Limpeza de timeout se fechado manualmente
        closeBtn.addEventListener("click", () => clearTimeout(autoRemoveTimeout));
    }

    success(title, message, duration) {
        this.show({ title, message, type: "success", duration });
    }

    error(title, message, duration) {
        this.show({ title, message, type: "danger", duration });
    }

    warning(title, message, duration) {
        this.show({ title, message, type: "warning", duration });
    }

    info(title, message, duration) {
        this.show({ title, message, type: "info", duration });
    }
}

export const Toast = new ToastNotifier();
