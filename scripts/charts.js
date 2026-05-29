/* ==========================================================================
   BizFlow ERP - Engine Matemática de Gráficos SVG (Zero Dependências)
   ========================================================================== */

export const SVGChart = {
    render(containerId, dataPoints) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // Limpar container
        container.innerHTML = "";

        // Se não houver dados, exibir um estado vazio para o gráfico
        if (!dataPoints || dataPoints.length === 0) {
            container.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.85rem;">
                    Nenhuma venda registrada para gerar o gráfico.
                </div>
            `;
            return;
        }

        // Configurações do Grid de SVG responsivo
        const svgW = 600;
        const svgH = 260;
        const padLeft = 60;
        const padRight = 20;
        const padTop = 20;
        const padBottom = 40;

        const graphW = svgW - padLeft - padRight;
        const graphH = svgH - padTop - padBottom;

        // Encontrar valor máximo para escala vertical
        const values = dataPoints.map(dp => dp.value);
        const maxVal = Math.max(...values, 100); // Teto mínimo de R$ 100
        const roundedMax = Math.ceil(maxVal / 50) * 50; // arredondar teto para escala bonita

        // Criar elemento Tooltip
        const tooltip = document.createElement("div");
        tooltip.className = "chart-tooltip";
        container.appendChild(tooltip);

        // Gerar as coordenadas (X, Y) dos pontos
        const points = dataPoints.map((dp, i) => {
            const x = padLeft + (i * (graphW / (dataPoints.length - 1 || 1)));
            const ratio = dp.value / roundedMax;
            const y = padTop + graphH - (ratio * graphH);
            return { x, y, label: dp.label, value: dp.value };
        });

        // Construir caminhos (Paths) do SVG
        let linePath = `M ${points[0].x} ${points[0].y}`;
        let areaPath = `M ${points[0].x} ${padTop + graphH} L ${points[0].x} ${points[0].y}`;

        for (let i = 1; i < points.length; i++) {
            linePath += ` L ${points[i].x} ${points[i].y}`;
            areaPath += ` L ${points[i].x} ${points[i].y}`;
        }

        areaPath += ` L ${points[points.length - 1].x} ${padTop + graphH} Z`;

        // Gerar linhas de grade horizontais (GridLines)
        let gridLinesHtml = "";
        const steps = 4;
        for (let i = 0; i <= steps; i++) {
            const gridY = padTop + graphH - (i * (graphH / steps));
            const gridVal = (roundedMax / steps) * i;
            
            gridLinesHtml += `
                <!-- Linha horizontal -->
                <line x1="${padLeft}" y1="${gridY}" x2="${svgW - padRight}" y2="${gridY}" 
                      stroke="rgba(255, 255, 255, 0.05)" stroke-dasharray="4,4" stroke-width="1" />
                <!-- Rótulo do eixo Y -->
                <text x="${padLeft - 10}" y="${gridY + 4}" fill="var(--text-secondary)" 
                      font-size="10" font-weight="500" text-anchor="end">
                      R$ ${Math.round(gridVal)}
                </text>
            `;
        }

        // Gerar rótulos do eixo X (Datas)
        let xLabelsHtml = "";
        points.forEach((p, i) => {
            xLabelsHtml += `
                <text x="${p.x}" y="${svgH - 12}" fill="var(--text-secondary)" 
                      font-size="10" font-weight="500" text-anchor="middle">
                      ${p.label}
                </text>
            `;
        });

        // Desenhar círculos dos pontos e hotspots de interação
        let interactiveElementsHtml = "";
        points.forEach((p, i) => {
            interactiveElementsHtml += `
                <!-- Círculo visível -->
                <circle cx="${p.x}" cy="${p.y}" r="5" fill="#ffffff" stroke="var(--accent)" stroke-width="2.5" class="chart-point" data-index="${i}"/>
                <!-- Hotspot invisível para hover fácil -->
                <circle cx="${p.x}" cy="${p.y}" r="15" fill="transparent" style="cursor: pointer;" class="chart-hotspot" data-index="${i}"/>
            `;
        });

        // Montar HTML do SVG
        const svgHtml = `
            <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="100%" class="chart-svg-wrapper">
                <defs>
                    <!-- Gradiente Neon para a Área de Preenchimento -->
                    <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.4"/>
                        <stop offset="100%" stop-color="#06b6d4" stop-opacity="0.0"/>
                    </linearGradient>
                </defs>
                
                <!-- Grade de Fundo -->
                ${gridLinesHtml}
                
                <!-- Área Sombreada -->
                <path d="${areaPath}" fill="url(#chart-area-grad)" />
                
                <!-- Linha Principal do Gráfico -->
                <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                
                <!-- Eixos e Linhas -->
                ${xLabelsHtml}
                ${interactiveElementsHtml}
            </svg>
        `;

        container.insertAdjacentHTML("beforeend", svgHtml);

        // Registrar eventos do Tooltip interativo
        const hotspots = container.querySelectorAll(".chart-hotspot");
        const circles = container.querySelectorAll(".chart-point");

        hotspots.forEach(hotspot => {
            hotspot.addEventListener("mouseenter", (e) => {
                const idx = parseInt(hotspot.getAttribute("data-index"));
                const p = points[idx];
                const circle = circles[idx];

                // Dar destaque visual ao círculo correspondente
                circle.setAttribute("r", "7");
                circle.setAttribute("fill", "var(--accent)");
                circle.setAttribute("stroke", "#ffffff");

                // Configurar conteúdo e exibir o Tooltip
                tooltip.innerHTML = `
                    <div style="font-weight: 700; margin-bottom: 2px;">Faturamento</div>
                    <div style="color: var(--accent); font-weight: 700; font-size: 0.85rem;">R$ ${p.value.toFixed(2).replace(".", ",")}</div>
                    <div style="font-size: 0.65rem; color: var(--text-secondary); margin-top: 2px;">Dia ${p.label}</div>
                `;
                tooltip.style.display = "block";

                // Posicionamento absoluto do tooltip
                const containerRect = container.getBoundingClientRect();
                const tooltipRect = tooltip.getBoundingClientRect();
                
                // Calcular posição relativa ao container
                const rawLeft = p.x * (containerRect.width / svgW);
                const rawTop = p.y * (containerRect.height / svgH);
                
                tooltip.style.left = `${rawLeft - (tooltipRect.width / 2)}px`;
                tooltip.style.top = `${rawTop - tooltipRect.height - 10}px`;
            });

            hotspot.addEventListener("mouseleave", (e) => {
                const idx = parseInt(hotspot.getAttribute("data-index"));
                const circle = circles[idx];

                // Retornar ao estado normal do círculo
                circle.setAttribute("r", "5");
                circle.setAttribute("fill", "#ffffff");
                circle.setAttribute("stroke", "var(--accent)");

                // Esconder tooltip
                tooltip.style.display = "none";
            });
        });
    }
};
