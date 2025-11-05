import { GoogleGenAI, Type } from "@google/genai";
import type { FinancialHealthScore, HealthMetrics, ChartAccount } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

interface AiSuggestion {
    categoryId?: string;
}

const getAiTransactionSuggestion = async (
    description: string,
    transactionType: 'Despesa' | 'Receita',
    categories: ChartAccount[]
): Promise<AiSuggestion> => {
    if (!process.env.API_KEY || description.trim().length < 5 || categories.length === 0) {
        return {};
    }

    const categoryList = categories.map(c => `- ID: ${c.id}, Nome: ${c.name}, Código: ${c.code}`).join('\n');

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Analise a descrição de uma transação do tipo "${transactionType}" e sugira a categoria mais apropriada da lista fornecida.

            Descrição da Transação: "${description}"

            Lista de Categorias (${transactionType}):
            ${categoryList}

            Responda apenas com o JSON contendo o ID da categoria mais provável.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        categoryId: {
                            type: Type.STRING,
                            description: 'O ID da conta de categoria mais provável da lista fornecida.',
                        },
                    },
                    required: ['categoryId']
                },
            },
        });
        
        const text = response.text.trim();
        if (text) {
            const result = JSON.parse(text);
            // Verify if the returned categoryId is valid
            if (result.categoryId && categories.some(c => c.id === result.categoryId)) {
                return result;
            }
        }
        return {};

    } catch (error) {
        console.error("Error calling Gemini API for suggestion:", error);
        return {};
    }
};

const getFinancialHealthScore = async (metrics: HealthMetrics): Promise<FinancialHealthScore> => {
    // Mock AI analysis based on metrics
    let score = 50;
    if (metrics.income > metrics.expenses) score += 20;
    if (metrics.netWorthEnd > metrics.netWorthStart) score += 15;
    if (metrics.debtReduction > 0) score += 10;
    if ((metrics.liquidAssets / metrics.averageMonthlyExpenses) > 3) score += 15; // Emergency fund
    if (metrics.totalLiabilities / metrics.totalAssets < 0.5) score += 10;
    
    score = Math.min(Math.max(Math.round(score), 0), 100);

    let summary = "Sua saúde financeira está na média.";
    if (score > 80) summary = "Excelente! Você está no controle.";
    else if (score > 60) summary = "Bom, continue assim.";
    else if (score < 40) summary = "Atenção, há pontos a melhorar.";

    return Promise.resolve({ score, summary });
};

const generateDynamicExecutiveSummary = async (metrics: HealthMetrics): Promise<string> => {
    const netResult = metrics.income - metrics.expenses;
    const netWorthGrowth = metrics.netWorthEnd - metrics.netWorthStart;

    let summary = `<h3>Resumo Executivo para ${metrics.month}</h3>`;
    summary += `<p>Neste período, você teve um resultado líquido de <strong>${netResult.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>, com receitas de ${metrics.income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} e despesas de ${metrics.expenses.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.</p>`;
    summary += `<p>Seu patrimônio líquido apresentou um crescimento de <strong>${netWorthGrowth.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>, alcançando ${metrics.netWorthEnd.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} ao final do período.</p>`;
    
    return Promise.resolve(summary);
};

const getAiAlerts = async (metrics: HealthMetrics): Promise<string[]> => {
    const alerts: string[] = [];
    if (metrics.expenses > metrics.income) {
        alerts.push("Suas despesas superaram suas receitas neste período. Revise seus gastos.");
    }
    if (metrics.creditCardBalance > metrics.income * 0.3) {
        alerts.push("O saldo do cartão de crédito parece alto em comparação com sua receita. Tente quitar o valor total da fatura.");
    }
    const biggestChange = metrics.topExpenseChanges[0];
    if (biggestChange && biggestChange.change > 20) {
        alerts.push(`Houve um aumento significativo nos gastos com ${biggestChange.name}. Vale a pena analisar.`);
    }
    return Promise.resolve(alerts);
};

export const geminiService = {
    getAiTransactionSuggestion,
    getFinancialHealthScore,
    generateDynamicExecutiveSummary,
    getAiAlerts,
};