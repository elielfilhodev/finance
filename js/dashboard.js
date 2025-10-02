// Dashboard - Controle Financeiro Familiar

// Categorias disponíveis
const categorias = {
    receita: [
        'Salário',
        'Freelance',
        'Investimentos',
        'Vendas',
        'Outros'
    ],
    despesa: [
        'Alimentação',
        'Transporte',
        'Moradia',
        'Saúde',
        'Educação',
        'Lazer',
        'Roupas',
        'Contas',
        'Outros'
    ]
};

// Variáveis globais
let transacoes = [];
let usuarioAtual = null;

// Elementos do DOM
const nomeUsuarioElement = document.getElementById('nomeUsuario');
const logoutBtn = document.getElementById('logoutBtn');
const transacaoForm = document.getElementById('transacaoForm');
const tipoTransacao = document.getElementById('tipoTransacao');
const categoriaTransacao = document.getElementById('categoriaTransacao');
const dataTransacao = document.getElementById('dataTransacao');
const limparDadosBtn = document.getElementById('limparDadosBtn');

// Elementos dos totais
const totalReceitas = document.getElementById('totalReceitas');
const totalDespesas = document.getElementById('totalDespesas');
const saldoTotal = document.getElementById('saldoTotal');
const totalTransacoesElement = document.getElementById('totalTransacoes');

// Função para verificar autenticação
function verificarAutenticacao() {
    const usuarioLogado = window.FinanceiroFamiliar.verificarUsuarioLogado();
    
    if (!usuarioLogado) {
        alert('Você precisa fazer login para acessar esta página.');
        window.location.href = 'index.html';
        return false;
    }
    
    usuarioAtual = usuarioLogado;
    nomeUsuarioElement.textContent = usuarioAtual.nome;
    return true;
}

// Função para carregar dados salvos
async function carregarDados() {
    try {
        // Tenta carregar da API primeiro, depois localStorage como fallback
        transacoes = await window.FinanceiroAPI.modoHibrido.listarTransacoes();
        atualizarInterface();
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        window.FinanceiroAPI.APIUtils.exibirErro(error);
    }
}

// Função para salvar dados
function salvarDados() {
    localStorage.setItem('transacoesFinanceiras', JSON.stringify(transacoes));
}

// Função para formatar valor em moeda
function formatarMoeda(valor) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
}

// Função para formatar data
function formatarData(data) {
    return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR');
}

// Função para atualizar categorias baseado no tipo
function atualizarCategorias() {
    const tipo = tipoTransacao.value;
    categoriaTransacao.innerHTML = '<option value="">Selecione a categoria</option>';
    
    if (tipo && categorias[tipo]) {
        categorias[tipo].forEach(categoria => {
            const option = document.createElement('option');
            option.value = categoria;
            option.textContent = categoria;
            categoriaTransacao.appendChild(option);
        });
    }
}

// Função para adicionar transação
async function adicionarTransacao(dados) {
    try {
        const dadosTransacao = {
            tipo: dados.tipo,
            descricao: dados.descricao,
            valor: parseFloat(dados.valor),
            categoria: dados.categoria,
            data: dados.data,
            usuario: usuarioAtual.nome
        };
        
        const novaTransacao = await window.FinanceiroAPI.modoHibrido.criarTransacao(dadosTransacao);
        
        // Recarrega os dados para manter sincronização
        await carregarDados();
        
        // Limpa o formulário
        transacaoForm.reset();
        dataTransacao.value = new Date().toISOString().split('T')[0];
        
        return novaTransacao;
    } catch (error) {
        console.error('Erro ao adicionar transação:', error);
        window.FinanceiroAPI.APIUtils.exibirErro(error);
        throw error;
    }
}

// Função para remover transação
async function removerTransacao(id) {
    try {
        await window.FinanceiroAPI.modoHibrido.deletarTransacao(id);
        await carregarDados(); // Recarrega os dados
    } catch (error) {
        console.error('Erro ao remover transação:', error);
        window.FinanceiroAPI.APIUtils.exibirErro(error);
    }
}

// Função para calcular totais
async function calcularTotais() {
    try {
        const resumo = await window.FinanceiroAPI.modoHibrido.obterResumo();
        return {
            receitas: resumo.total_receitas,
            despesas: resumo.total_despesas,
            saldo: resumo.saldo,
            total: resumo.total_transacoes
        };
    } catch (error) {
        console.error('Erro ao calcular totais:', error);
        // Fallback para cálculo local
        let receitas = 0;
        let despesas = 0;
        
        transacoes.forEach(transacao => {
            if (transacao.tipo === 'receita') {
                receitas += transacao.valor;
            } else {
                despesas += transacao.valor;
            }
        });
        
        return {
            receitas,
            despesas,
            saldo: receitas - despesas,
            total: transacoes.length
        };
    }
}

// Função para atualizar cards de resumo
async function atualizarResumo() {
    const totais = await calcularTotais();
    
    totalReceitas.textContent = formatarMoeda(totais.receitas);
    totalDespesas.textContent = formatarMoeda(totais.despesas);
    saldoTotal.textContent = formatarMoeda(totais.saldo);
    totalTransacoesElement.textContent = totais.total;
    
    // Atualiza cor do saldo
    const saldoCard = saldoTotal.closest('.card');
    saldoCard.className = saldoCard.className.replace(/bg-\w+/, '');
    if (totais.saldo > 0) {
        saldoCard.classList.add('bg-success');
    } else if (totais.saldo < 0) {
        saldoCard.classList.add('bg-danger');
    } else {
        saldoCard.classList.add('bg-info');
    }
}

// Função para atualizar lista de transações recentes
function atualizarTransacoesRecentes() {
    const listaElement = document.getElementById('listaTransacoes');
    const transacoesRecentes = transacoes
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 5);
    
    if (transacoesRecentes.length === 0) {
        listaElement.innerHTML = '<p class="text-muted text-center">Nenhuma transação encontrada.</p>';
        return;
    }
    
    listaElement.innerHTML = transacoesRecentes.map(transacao => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
            <div>
                <strong>${transacao.descricao}</strong><br>
                <small class="text-muted">${transacao.categoria} • ${formatarData(transacao.data)}</small>
            </div>
            <div class="text-end">
                <span class="badge ${transacao.tipo === 'receita' ? 'bg-success' : 'bg-danger'}">
                    ${transacao.tipo === 'receita' ? '+' : '-'} ${formatarMoeda(transacao.valor)}
                </span><br>
                <small class="text-muted">${transacao.usuario}</small>
            </div>
        </div>
    `).join('');
}

// Função para atualizar tabela de transações
function atualizarTabelaTransacoes() {
    const tabelaElement = document.getElementById('tabelaTransacoes');
    
    if (transacoes.length === 0) {
        tabelaElement.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Nenhuma transação encontrada.</td></tr>';
        return;
    }
    
    const transacoesOrdenadas = transacoes.sort((a, b) => new Date(b.data) - new Date(a.data));
    
    tabelaElement.innerHTML = transacoesOrdenadas.map(transacao => `
        <tr>
            <td>${formatarData(transacao.data)}</td>
            <td>
                <span class="badge ${transacao.tipo === 'receita' ? 'bg-success' : 'bg-danger'}">
                    ${transacao.tipo.charAt(0).toUpperCase() + transacao.tipo.slice(1)}
                </span>
            </td>
            <td>${transacao.descricao}</td>
            <td>${transacao.categoria}</td>
            <td class="${transacao.tipo === 'receita' ? 'text-success' : 'text-danger'}">
                ${transacao.tipo === 'receita' ? '+' : '-'} ${formatarMoeda(transacao.valor)}
            </td>
            <td>${transacao.usuario}</td>
            <td>
                <button class="btn btn-outline-danger btn-sm" onclick="confirmarRemocao(${transacao.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Função para atualizar toda a interface
async function atualizarInterface() {
    await atualizarResumo();
    atualizarTransacoesRecentes();
    atualizarTabelaTransacoes();
}

// Função para confirmar remoção
function confirmarRemocao(id) {
    const transacao = transacoes.find(t => t.id === id);
    if (!transacao) return;
    
    const modal = new bootstrap.Modal(document.getElementById('confirmModal'));
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmBtn = document.getElementById('confirmBtn');
    
    confirmMessage.textContent = `Tem certeza que deseja remover a transação "${transacao.descricao}" no valor de ${formatarMoeda(transacao.valor)}?`;
    
    confirmBtn.onclick = async () => {
        await removerTransacao(id);
        modal.hide();
    };
    
    modal.show();
}

// Função para limpar todos os dados
function limparTodosOsDados() {
    const modal = new bootstrap.Modal(document.getElementById('confirmModal'));
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmBtn = document.getElementById('confirmBtn');
    
    confirmMessage.textContent = 'Tem certeza que deseja remover TODAS as transações? Esta ação não pode ser desfeita.';
    
    confirmBtn.onclick = () => {
        transacoes = [];
        salvarDados();
        atualizarInterface();
        modal.hide();
        alert('Todos os dados foram removidos com sucesso!');
    };
    
    modal.show();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Verifica autenticação
    if (!verificarAutenticacao()) {
        return;
    }
    
    // Carrega dados salvos
    carregarDados();
    
    // Define data atual como padrão
    dataTransacao.value = new Date().toISOString().split('T')[0];
    
    // Event listener para mudança de tipo de transação
    tipoTransacao.addEventListener('change', atualizarCategorias);
    
    // Event listener para o formulário de transação
    transacaoForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        
        const formData = new FormData(transacaoForm);
        const dados = {
            tipo: formData.get('tipoTransacao') || tipoTransacao.value,
            descricao: formData.get('descricaoTransacao') || document.getElementById('descricaoTransacao').value,
            valor: formData.get('valorTransacao') || document.getElementById('valorTransacao').value,
            categoria: formData.get('categoriaTransacao') || categoriaTransacao.value,
            data: formData.get('dataTransacao') || dataTransacao.value
        };
        
        // Validação básica
        if (!dados.tipo || !dados.descricao || !dados.valor || !dados.categoria || !dados.data) {
            alert('Por favor, preencha todos os campos.');
            return;
        }
        
        if (parseFloat(dados.valor) <= 0) {
            alert('O valor deve ser maior que zero.');
            return;
        }
        
        try {
            await adicionarTransacao(dados);
            alert('Transação adicionada com sucesso!');
        } catch (error) {
            // Erro já foi tratado na função adicionarTransacao
        }
    });
    
    // Event listener para logout
    logoutBtn.addEventListener('click', function() {
        if (confirm('Tem certeza que deseja sair?')) {
            window.FinanceiroFamiliar.logout();
        }
    });
    
    // Event listener para limpar dados
    limparDadosBtn.addEventListener('click', limparTodosOsDados);
});

// Torna a função disponível globalmente para os botões da tabela
window.confirmarRemocao = confirmarRemocao;
