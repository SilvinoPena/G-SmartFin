import type { User, DreLine, DateRange, ReportNode } from '../types';

interface PdfData {
    user: User;
    dateRange: DateRange;
    balanceSheetTree: ReportNode[];
    incomeStatementData: DreLine[];
    totals: {
        totalAtivo: number;
        totalPassivo: number;
        totalPL: number;
        resultadoLiquido: number;
    };
}

const formatCurrency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const generateNodeHtml = (node: ReportNode, level: number): string => {
    if (Math.abs(node.balance) < 0.01 && node.children.length === 0) return '';
    const isTotal = !node.isAnalytic;
    const padding = level * 20;
    let html = `
        <div style="display: flex; justify-content: space-between; padding-left: ${padding}px; font-weight: ${isTotal ? 'bold' : 'normal'}; border-bottom: 1px solid #eee; padding: 4px 0;">
            <span>${node.code} - ${node.name}</span>
            <span>${formatCurrency(node.balance)}</span>
        </div>
    `;
    if (node.children) {
        html += node.children.map(child => generateNodeHtml(child, level + 1)).join('');
    }
    return html;
};

const generateDreHtml = (lines: DreLine[]): string => {
    return lines.map(line => `
        <div style="display: flex; justify-content: space-between; padding: 4px 0; font-weight: ${line.isTotal ? 'bold' : 'normal'}; border-top: ${line.isTotal ? '1px solid #ccc' : 'none'};">
            <span style="padding-left: ${line.level * 20}px;">${line.isNegative ? `(-) ${line.label}` : line.label}</span>
            <span>${formatCurrency(line.value)}</span>
        </div>
    `).join('');
};


export const generateFinancialReportPDF = (data: PdfData): void => {
    const { user, dateRange, balanceSheetTree, incomeStatementData, totals } = data;
    
    const formattedStartDate = dateRange.start.toLocaleDateString('pt-BR');
    const formattedEndDate = dateRange.end.toLocaleDateString('pt-BR');

    const content = `
        <html>
            <head>
                <title>Relatório Financeiro - G-FinWise</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; font-size: 10px; color: #333; }
                    .report-container { max-width: 800px; margin: auto; }
                    h1, h2, h3 { color: #111; }
                    h1 { font-size: 20px; text-align: center; }
                    h2 { font-size: 16px; border-bottom: 2px solid #333; padding-bottom: 5px; margin-top: 30px; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 12px; padding: 8px 0; border-top: 2px solid #333; border-bottom: 2px solid #333; margin-top: 10px; }
                    .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                </style>
            </head>
            <body>
                <div class="report-container">
                    <div class="header">
                        <h1>G-FinWise</h1>
                        <p><strong>Relatório Financeiro Pessoal</strong></p>
                        <p><strong>Usuário:</strong> ${user.fullName}</p>
                        <p><strong>Período:</strong> ${formattedStartDate} - ${formattedEndDate}</p>
                    </div>

                    <div class="summary">
                        <div>
                             <h2>Balanço Patrimonial (BP)</h2>
                             ${balanceSheetTree.map(node => generateNodeHtml(node, 0)).join('')}
                             <div class="total-row">
                                 <span>Total Ativo</span>
                                 <span>${formatCurrency(totals.totalAtivo)}</span>
                             </div>
                             <div class="total-row" style="margin-top: 2px;">
                                 <span>Total Passivo + PL</span>
                                 <span>${formatCurrency(totals.totalPassivo + totals.totalPL)}</span>
                             </div>
                        </div>

                        <div>
                            <h2>Demonstração do Resultado (DRE)</h2>
                            ${generateDreHtml(incomeStatementData)}
                        </div>
                    </div>
                </div>
            </body>
        </html>
    `;
    
    const reportWindow = window.open('', '_blank');
    if(reportWindow) {
        reportWindow.document.write(content);
        reportWindow.document.close();
        reportWindow.print();
    }
};