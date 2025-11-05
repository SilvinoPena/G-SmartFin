import type { Transaction, ChartAccount, Entry } from '../types';

let MOCK_ACCOUNTS: ChartAccount[] = [];
let MOCK_TRANSACTIONS: Transaction[] = [];
let MOCK_ENTRIES: Entry[] = [];

const rawAccountsData: any[] = [
  // ... (conteúdo do plano de contas)
  { "id": "1", "code": "1", "name": "ATIVO", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": null },
  { "id": "1.1", "code": "1.1", "name": "ATIVO CIRCULANTE", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1" },
  { "id": "1.1.1", "code": "1.1.1", "name": "Caixa", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.1" },
  { "id": "1.1.1.01", "code": "1.1.1.01", "name": "Caixa Geral", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.1" },
  { "id": "1.1.2", "code": "1.1.2", "name": "Bancos Conta Movimento", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.1" },
  { "id": "1.1.2.01", "code": "1.1.2.01", "name": "Banco do Brasil", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.2" },
  { "id": "1.1.2.02", "code": "1.1.2.02", "name": "Banco Inter", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.2" },
  { "id": "1.1.2.03", "code": "1.1.2.03", "name": "Banco inter PJ", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.2" },
  { "id": "1.1.3", "code": "1.1.3", "name": "Estoques", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.1" },
  { "id": "1.1.3.01", "code": "1.1.3.01", "name": "Mercadorias para Revenda", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.3" },
  { "id": "1.1.4", "code": "1.1.4", "name": "Despesas Antecipadas", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.1" },
  { "id": "1.1.4.02", "code": "1.1.4.02", "name": "Cartão/Parcelamentos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.1.4" },
  { "name": "Assinaturas Parceladas", "parentId": "1.1.4", "type": "ATIVO", "isAnalytic": true, "isActive": true, "isReducer": false, "id": "1762195858199", "code": "1.1.4.03" },
  { "id": "1.2", "code": "1.2", "name": "ATIVO NÃO CIRCULANTE", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1" },
  { "id": "1.2.1", "code": "1.2.1", "name": "Imobilizado", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.2" },
  { "id": "1.2.1.01", "code": "1.2.1.01", "name": "Veículos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.1" },
  { "id": "1.2.1.02", "code": "1.2.1.02", "name": "Eletrônicos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.1" },
  { "id": "1.2.1.03", "code": "1.2.1.03", "name": "Máquinas", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.1" },
  { "id": "1.2.1.04", "code": "1.2.1.04", "name": "Eletrodomésticos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.1" },
  { "id": "1.2.1.09", "code": "1.2.1.09", "name": "(-) Depreciação Acumulada", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.1", "isReducer": true },
  { "id": "1.2.2", "code": "1.2.2", "name": "Consórcios não comtemplados", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.2" },
  { "id": "1.2.2.01", "code": "1.2.2.01", "name": "Carta de Consórcio não contemplado Porto", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.2" },
  { "id": "1.2.3", "code": "1.2.3", "name": "Imóveis", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.2" },
  { "id": "1.2.3.01", "code": "1.2.3.01", "name": "Imóvel com edificação", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.3" },
  { "id": "1.2.3.02", "code": "1.2.3.02", "name": "Imóvel sem edificação (Lote)", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.3" },
  { "id": "1.2.4", "code": "1.2.4", "name": "Títulos e valores mobiliários", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.2" },
  { "id": "1.2.4.01", "code": "1.2.4.01", "name": "Títulos para negociação", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.4" },
  { "id": "1.2.4.02", "code": "1.2.4.02", "name": "Títulos disponíveis para venda", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.4" },
  { "id": "1.2.4.03", "code": "1.2.4.03", "name": "Títulos Mantidos até o vencimento", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.4" },
  { "id": "1.2.5", "code": "1.2.5", "name": "Intangíveis", "type": "ATIVO", "isAnalytic": false, "isActive": true, "parentId": "1.2" },
  { "id": "1.2.5.01", "code": "1.2.5.01", "name": "Cursos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.5" },
  { "id": "1.2.5.02", "code": "1.2.5.02", "name": "Softwares e aplicativos", "type": "ATIVO", "isAnalytic": true, "isActive": true, "parentId": "1.2.5" },
  { "id": "2", "code": "2", "name": "PASSIVO", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": null },
  { "id": "2.1", "code": "2.1", "name": "PASSIVO CIRCULANTE", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2" },
  { "id": "2.1.1", "code": "2.1.1", "name": "Fornecedores", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.1" },
  { "id": "2.1.1.01", "code": "2.1.1.01", "name": "Fornecedores Nacionais", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.1" },
  { "id": "2.1.2", "code": "2.1.2", "name": "Obrigações Sociais e Trabalhistas", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.1" },
  { "id": "2.1.2.01", "code": "2.1.2.01", "name": "Salários a Pagar", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.2" },
  { "id": "2.1.3", "code": "2.1.3", "name": "Faturas", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.1" },
  { "id": "2.1.3.01", "code": "2.1.3.01", "name": "Fatura Visa Banco do Brasil", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.3" },
  { "id": "2.1.3.02", "code": "2.1.3.02", "name": "Fatura Mastercard Banco do Brasil", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.3" },
  { "id": "2.1.3.03", "code": "2.1.3.03", "name": "Fatura MasterCard Inter", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.3" },
  { "id": "2.1.3.04", "code": "2.1.3.04", "name": "Fatura MasterCard Inter PJ", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.3" },
  { "id": "2.1.4", "code": "2.1.4", "name": "Empréstimos de curto prazo", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.1" },
  { "id": "2.1.4.01", "code": "2.1.4.01", "name": "Empréstimo cheque especial Banco do Brasil", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.4" },
  { "id": "2.1.4.02", "code": "2.1.4.02", "name": "Empréstimos de curto prazo", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.1.4" },
  { "id": "2.2", "code": "2.2", "name": "PASSIVO NÃO CIRCULANTE", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2" },
  { "id": "2.2.1", "code": "2.2.1", "name": "Financiamentos", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.2" },
  { "id": "2.2.1.01", "code": "2.2.1.01", "name": "Financiamentos a Longo Prazo", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.2.1" },
  { "id": "2.2.2", "code": "2.2.2", "name": "Empréstimo de longo prazo", "type": "PASSIVO", "isAnalytic": false, "isActive": true, "parentId": "2.2" },
  { "id": "2.2.2.01", "code": "2.2.2.01", "name": "Empréstimos de Longo Prazo a pagar", "type": "PASSIVO", "isAnalytic": true, "isActive": true, "parentId": "2.2.2" },
  { "id": "3", "code": "3", "name": "PATRIMÔNIO LÍQUIDO", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": null },
  { "id": "3.1", "code": "3.1", "name": "Capital Social", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": "3" },
  { "id": "3.1.1.01", "code": "3.1.1.01", "name": "Capital Social Subscrito", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.1" },
  { "id": "3.2", "code": "3.2", "name": "Lucros ou Prejuízos Acumulados", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": "3" },
  { "id": "3.2.1.01", "code": "3.2.1.01", "name": "Lucros Acumulados", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.2" },
  { "id": "3.3", "code": "3.3", "name": "Reservas de Capital", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": "3" },
  { "id": "3.3.01", "code": "3.3.01", "name": "Ágio na Emissão de Ações", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.3" },
  { "id": "3.3.02", "code": "3.3.02", "name": "Alienação de Partes Beneficiárias", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.3" },
  { "id": "3.3.03", "code": "3.3.03", "name": "Alienação de Bônus de Subscrição", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.3" },
  { "id": "3.3.04", "code": "3.3.04", "name": "Prêmios na Emissão de Debêntures", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.3" },
  { "id": "3.4", "code": "3.4", "name": "Reservas de lucro", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": "3" },
  { "id": "3.4.01", "code": "3.4.01", "name": "Reserva Legal", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.02", "code": "3.4.02", "name": "Reserva Estatutária", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.03", "code": "3.4.03", "name": "Reserva para Contingências", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.04", "code": "3.4.04", "name": "Reserva de Incentivos Fiscais", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.05", "code": "3.4.05", "name": "Reserva de Lucros a Realizar", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.06", "code": "3.4.06", "name": "Reserva de Retenção de Lucros (Orçamento de Capital)", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.4.07", "code": "3.4.07", "name": "Reserva Especial para Dividendos Não Distribuídos", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.4" },
  { "id": "3.5", "code": "3.5", "name": "AAP", "type": "PL", "isAnalytic": false, "isActive": true, "parentId": "3" },
  { "id": "3.5.01", "code": "3.5.01", "name": "Ajuste de Avaliação Patrimonial", "type": "PL", "isAnalytic": true, "isActive": true, "parentId": "3.5" },
  { "id": "4", "code": "4", "name": "RECEITAS", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": null },
  { "id": "4.1", "code": "4.1", "name": "Receita Operacional", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": "4" },
  { "id": "4.1.01", "code": "4.1.01", "name": "Venda de Serviços", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.1" },
  { "id": "4.1.02", "code": "4.1.02", "name": "Venda de Mercadorias", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.1" },
  { "id": "4.2", "code": "4.2", "name": "Receita Financeira", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": "4" },
  { "id": "4.2.01", "code": "4.2.01", "name": "Dividendos", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.2" },
  { "id": "4.2.02", "code": "4.2.02", "name": "Rendimento de Aplicações", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.2" },
  { "id": "4.3", "code": "4.3", "name": "Outras Receitas", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": "4" },
  { "id": "4.3.01", "code": "4.3.01", "name": "Reembolsos", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.3" },
  { "id": "4.3.1", "code": "4.3.1", "name": "Outras Receitas Operacionais", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": "4.3" },
  { "id": "4.3.1.01", "code": "4.3.1.01", "name": "Ganho na Venda de Ativo", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.3.1" },
  { "id": "4.4", "code": "4.4", "name": "Deduções da Receita Bruta", "type": "RECEITA", "isAnalytic": false, "isActive": true, "parentId": "4", "isReducer": true },
  { "id": "4.4.01", "code": "4.4.01", "name": "Impostos Sobre Vendas", "type": "RECEITA", "isAnalytic": true, "isActive": true, "parentId": "4.4", "isReducer": true },
  { "id": "5", "code": "5", "name": "DESPESAS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": null },
  { "id": "5.1", "code": "5.1", "name": "Despesas com Vendas", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5" },
  { "id": "5.1.1.01", "code": "5.1.1.01", "name": "Marketing e Publicidade", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.1" },
  { "id": "5.2", "code": "5.2", "name": "Despesas Administrativas", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5" },
  { "id": "5.2.1", "code": "5.2.1", "name": "MORADIA", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.1.01", "code": "5.2.1.01", "name": "Salários e Encargos Administrativos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.02", "code": "5.2.1.02", "name": "Água", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.03", "code": "5.2.1.03", "name": "Energia", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.04", "code": "5.2.1.04", "name": "Internet", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.05", "code": "5.2.1.05", "name": "IPTU/TAXAS", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.06", "code": "5.2.1.06", "name": "Aluguel", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.07", "code": "5.2.1.07", "name": "Telefone", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.08", "code": "5.2.1.08", "name": "Assinaturas de Softwares e Aplicativos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.09", "code": "5.2.1.09", "name": "Móveis", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.10", "code": "5.2.1.10", "name": "Eletrônicos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.11", "code": "5.2.1.11", "name": "Eletrodomésticos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.12", "code": "5.2.1.12", "name": "Peças, Serviços e reparos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.1.13", "code": "5.2.1.13", "name": "Gás", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.1" },
  { "id": "5.2.2", "code": "5.2.2", "name": "IMPOSTOS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.2.01", "code": "5.2.2.01", "name": "Aluguel do Escritório", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.2" },
  { "id": "5.2.2.02", "code": "5.2.2.02", "name": "Guia DAS", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.2" },
  { "id": "5.2.3", "code": "5.2.3", "name": "ALIMENTAÇÃO", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.3.01", "code": "5.2.3.01", "name": "Despesa com Depreciação", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.3" },
  { "id": "5.2.3.02", "code": "5.2.3.02", "name": "Supermercado", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.3" },
  { "id": "5.2.3.03", "code": "5.2.3.03", "name": "Padaria", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.3" },
  { "id": "5.2.3.04", "code": "5.2.3.04", "name": "Açougue", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.3" },
  { "id": "5.2.3.05", "code": "5.2.3.05", "name": "Hortifruti", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.3" },
  { "id": "5.2.4", "code": "5.2.4", "name": "TRANSPORTES", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.4.01", "code": "5.2.4.01", "name": "Combustível", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.4.02", "code": "5.2.4.02", "name": "Manutenção", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.4.03", "code": "5.2.4.03", "name": "Estacionamento/Pedágio", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.4.04", "code": "5.2.4.04", "name": "Táxi/Uber", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.4.05", "code": "5.2.4.05", "name": "Seguro do carro", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.4.06", "code": "5.2.4.06", "name": "IPVA e Licenciamento", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.4" },
  { "id": "5.2.5", "code": "5.2.5", "name": "EDUCAÇÃO", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.5.01", "code": "5.2.5.01", "name": "Cursos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.5" },
  { "id": "5.2.5.02", "code": "5.2.5.02", "name": "Papelaria", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.5" },
  { "id": "5.2.5.03", "code": "5.2.5.03", "name": "Colégio/Faculdade", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.5" },
  { "id": "5.2.5.04", "code": "5.2.5.04", "name": "Concursos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.5" },
  { "id": "5.2.6", "code": "5.2.6", "name": "LAZER", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.6.01", "code": "5.2.6.01", "name": "Despesa com lazer", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.6" },
  { "id": "5.2.6.02", "code": "5.2.6.02", "name": "Viagens", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.6" },
  { "id": "5.2.6.03", "code": "5.2.6.03", "name": "Lanchonetes, Bares e cafés", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.6" },
  { "id": "5.2.6.04", "code": "5.2.6.04", "name": "Brinquedos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.6" },
  { "id": "5.2.6.05", "code": "5.2.6.05", "name": "Passeios, Parques, Shopping e cinemas", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.6" },
  { "id": "5.2.7", "code": "5.2.7", "name": "SAÚDE", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.7.01", "code": "5.2.7.01", "name": "Plano de Saúde", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.7" },
  { "id": "5.2.7.02", "code": "5.2.7.02", "name": "Medicamentos", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.7" },
  { "id": "5.2.7.03", "code": "5.2.7.03", "name": "Consultas médicas", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.7" },
  { "id": "5.2.8", "code": "5.2.8", "name": "VESTUÁRIO", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.8.01", "code": "5.2.8.01", "name": "Roupas", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.8" },
  { "id": "5.2.8.02", "code": "5.2.8.02", "name": "Calçados", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.8" },
  { "id": "5.2.8.03", "code": "5.2.8.03", "name": "Meias", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.8" },
  { "id": "5.2.8.04", "code": "5.2.8.04", "name": "Bijuterias", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.8" },
  { "id": "5.2.9", "code": "5.2.9", "name": "OUTRAS DESPESAS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.2" },
  { "id": "5.2.9.01", "code": "5.2.9.01", "name": "Outras despesas", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.2.9" },
  { "id": "5.3", "code": "5.3", "name": "DESPESAS FINANCEIRAS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5" },
  { "id": "5.3.1", "code": "5.3.1", "name": "SERVIÇOS FINANCEIROS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.3" },
  { "id": "5.3.1.01", "code": "5.3.1.01", "name": "Despesas com Juros", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.3.1" },
  { "id": "5.3.1.02", "code": "5.3.1.02", "name": "Tarifas Bancárias", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.3.1" },
  { "id": "5.4", "code": "5.4", "name": "DOAÇÕES", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5" },
  { "id": "5.4.01", "code": "5.4.01", "name": "Dízimos, ofertas e doações", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.4" },
  { "id": "5.5", "code": "5.5", "name": "Outras Despesas", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5" },
  { "id": "5.5.1", "code": "5.5.1", "name": "Outras Despesas Operacionais", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": "5.5" },
  { "id": "5.5.1.01", "code": "5.5.1.01", "name": "Perda na Venda de Ativo", "type": "DESPESA", "isAnalytic": true, "isActive": true, "parentId": "5.5.1" },
  { "id": "6", "code": "6", "name": "CUSTOS", "type": "DESPESA", "isAnalytic": false, "isActive": true, "parentId": null }
];

const mapApiAccountToAccount = (apiAccount: any): ChartAccount => {
  return {
    id: String(apiAccount.id),
    code: apiAccount.code,
    name: apiAccount.name,
    type: (apiAccount.type.toUpperCase().replace('Ç', 'C').replace('Ô', 'O').replace('Ú', 'U').replace(' ', '_') as any),
    isAnalytic: apiAccount.isAnalytic,
    parentId: apiAccount.parentId || null,
    isReducer: apiAccount.isReducer || false,
    isActive: apiAccount.isActive !== undefined ? apiAccount.isActive : true,
  };
};

MOCK_ACCOUNTS = rawAccountsData.map(mapApiAccountToAccount);

// Mock Supabase Service
export const supabaseService = {
  getAccounts: async (): Promise<ChartAccount[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_ACCOUNTS]), 200));
  },
  getTransactions: async (): Promise<Transaction[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_TRANSACTIONS].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())), 300));
  },
  getEntries: async (): Promise<Entry[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_ENTRIES]), 300));
  },
  saveTransaction: async (transaction: Transaction, entries: Entry[]): Promise<void> => {
     const txIndex = MOCK_TRANSACTIONS.findIndex(t => t.id === transaction.id);
     if (txIndex > -1) {
        MOCK_TRANSACTIONS[txIndex] = transaction;
     } else {
        MOCK_TRANSACTIONS.unshift(transaction);
     }
     
     // Remove old entries for this transaction
     MOCK_ENTRIES = MOCK_ENTRIES.filter(e => e.transactionId !== transaction.id);
     // Add new entries
     MOCK_ENTRIES.push(...entries);

    return new Promise(resolve => setTimeout(() => resolve(), 300));
  },
  importData: async (data: { transactions: Transaction[], entries: Entry[] }): Promise<void> => {
      MOCK_TRANSACTIONS = data.transactions;
      MOCK_ENTRIES = data.entries;
      return new Promise(resolve => setTimeout(() => resolve(), 300));
  },
  addAccount: async (account: ChartAccount): Promise<ChartAccount> => {
    MOCK_ACCOUNTS.push(account);
    return new Promise(resolve => setTimeout(() => resolve(account), 300));
  },
  updateAccountName: async (id: string, name: string): Promise<ChartAccount | null> => {
    const accountIndex = MOCK_ACCOUNTS.findIndex(a => a.id === id);
    if (accountIndex > -1) {
      MOCK_ACCOUNTS[accountIndex].name = name;
      return new Promise(resolve => setTimeout(() => resolve(MOCK_ACCOUNTS[accountIndex]), 300));
    }
    return null;
  },
  toggleAccountActive: async (id: string): Promise<ChartAccount | null> => {
    const accountIndex = MOCK_ACCOUNTS.findIndex(a => a.id === id);
    if (accountIndex > -1) {
      MOCK_ACCOUNTS[accountIndex].isActive = !MOCK_ACCOUNTS[accountIndex].isActive;
      return new Promise(resolve => setTimeout(() => resolve(MOCK_ACCOUNTS[accountIndex]), 300));
    }
    return null;
  },
  deleteAccount: async (id: string): Promise<boolean> => {
    const hasChildren = MOCK_ACCOUNTS.some(a => a.parentId === id);
    if (hasChildren) {
      alert("Não é possível excluir contas que possuem contas filhas.");
      return false;
    }
    const isUsedInEntry = MOCK_ENTRIES.some(entry => entry.items.some(item => item.accountId === id));
    if (isUsedInEntry) {
        alert("Não é possível excluir contas que já foram utilizadas em transações.");
        return false;
    }
    const initialLength = MOCK_ACCOUNTS.length;
    MOCK_ACCOUNTS = MOCK_ACCOUNTS.filter(a => a.id !== id);
    return new Promise(resolve => setTimeout(() => resolve(MOCK_ACCOUNTS.length < initialLength), 300));
  },
  importAccounts: (accounts: ChartAccount[]): void => {
      MOCK_ACCOUNTS = accounts;
  }
};