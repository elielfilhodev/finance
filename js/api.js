// API Client para Controle Financeiro Familiar

class FinanceiroAPI {
    constructor() {
        // URL base da API - ajuste conforme necessário
        this.baseURL = window.location.hostname === 'localhost' 
            ? 'http://localhost:8000' 
            : '/api';
    }

    // Método auxiliar para fazer requisições
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const config = { ...defaultOptions, ...options };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    // Autenticação
    async login(usuario, senha) {
        return await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ usuario, senha })
        });
    }

    // Categorias
    async obterCategorias() {
        return await this.request('/categorias');
    }

    // Transações
    async listarTransacoes(filtros = {}) {
        const params = new URLSearchParams();
        
        if (filtros.tipo) params.append('tipo', filtros.tipo);
        if (filtros.usuario) params.append('usuario', filtros.usuario);
        if (filtros.limite) params.append('limite', filtros.limite);

        const queryString = params.toString();
        const endpoint = queryString ? `/transacoes?${queryString}` : '/transacoes';
        
        return await this.request(endpoint);
    }

    async criarTransacao(transacao) {
        return await this.request('/transacoes', {
            method: 'POST',
            body: JSON.stringify(transacao)
        });
    }

    async obterTransacao(id) {
        return await this.request(`/transacoes/${id}`);
    }

    async atualizarTransacao(id, dados) {
        return await this.request(`/transacoes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(dados)
        });
    }

    async deletarTransacao(id) {
        return await this.request(`/transacoes/${id}`, {
            method: 'DELETE'
        });
    }

    async limparTodasTransacoes() {
        return await this.request('/transacoes', {
            method: 'DELETE'
        });
    }

    // Resumo financeiro
    async obterResumo(usuario = null) {
        const params = usuario ? `?usuario=${encodeURIComponent(usuario)}` : '';
        return await this.request(`/resumo${params}`);
    }

    // Health check
    async verificarSaude() {
        return await this.request('/health');
    }

    // Desenvolvimento - popular dados
    async popularDadosExemplo() {
        return await this.request('/dev/popular-dados', {
            method: 'POST'
        });
    }
}

// Instância global da API
const api = new FinanceiroAPI();

// Utilitários para integração
class APIUtils {
    static async exibirErro(error, elemento = null) {
        const mensagem = error.message || 'Erro desconhecido';
        console.error('Erro da API:', error);
        
        if (elemento) {
            elemento.innerHTML = `
                <div class="alert alert-danger" role="alert">
                    <i class="bi bi-exclamation-triangle"></i> ${mensagem}
                </div>
            `;
        } else {
            alert(`Erro: ${mensagem}`);
        }
    }

    static async exibirSucesso(mensagem, elemento = null) {
        if (elemento) {
            elemento.innerHTML = `
                <div class="alert alert-success" role="alert">
                    <i class="bi bi-check-circle"></i> ${mensagem}
                </div>
            `;
            
            // Remove a mensagem após 3 segundos
            setTimeout(() => {
                elemento.innerHTML = '';
            }, 3000);
        } else {
            alert(mensagem);
        }
    }

    static formatarDataParaAPI(data) {
        // Converte data do input (YYYY-MM-DD) para formato da API
        return data;
    }

    static formatarDataDaAPI(data) {
        // Converte data da API para exibição
        return new Date(data + 'T00:00:00').toLocaleDateString('pt-BR');
    }

    static async verificarConexaoAPI() {
        try {
            await api.verificarSaude();
            return true;
        } catch (error) {
            console.warn('API não está disponível, usando modo offline');
            return false;
        }
    }
}

// Modo híbrido - funciona com ou sem API
class ModoHibrido {
    constructor() {
        this.apiDisponivel = false;
        this.verificarAPI();
    }

    async verificarAPI() {
        this.apiDisponivel = await APIUtils.verificarConexaoAPI();
        
        if (this.apiDisponivel) {
            console.log('✅ API conectada - Modo online');
        } else {
            console.log('📱 API indisponível - Modo offline (localStorage)');
        }
    }

    async login(usuario, senha) {
        if (this.apiDisponivel) {
            try {
                return await api.login(usuario, senha);
            } catch (error) {
                console.warn('Falha na API, usando autenticação local');
                this.apiDisponivel = false;
            }
        }

        // Fallback para autenticação local (código original)
        const usuarios = {
            'meuUsuario': { nome: 'Eliel', senha: 'eliel123' },
            'esposaUsuario': { nome: 'Adna', senha: 'adna123' }
        };

        const usuarioInfo = usuarios[usuario];
        if (usuarioInfo && usuarioInfo.senha === senha) {
            return {
                sucesso: true,
                usuario: { nome: usuarioInfo.nome, tipo: usuario },
                mensagem: 'Login realizado com sucesso (modo offline)'
            };
        }

        return {
            sucesso: false,
            mensagem: 'Usuário ou senha incorretos'
        };
    }

    async listarTransacoes(filtros = {}) {
        if (this.apiDisponivel) {
            try {
                return await api.listarTransacoes(filtros);
            } catch (error) {
                console.warn('Falha na API, usando dados locais');
                this.apiDisponivel = false;
            }
        }

        // Fallback para localStorage
        const transacoes = JSON.parse(localStorage.getItem('transacoesFinanceiras') || '[]');
        return transacoes.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    async criarTransacao(transacao) {
        if (this.apiDisponivel) {
            try {
                const resultado = await api.criarTransacao(transacao);
                // Sincroniza com localStorage como backup
                this.sincronizarComLocalStorage();
                return resultado;
            } catch (error) {
                console.warn('Falha na API, salvando localmente');
                this.apiDisponivel = false;
            }
        }

        // Fallback para localStorage
        const transacoes = JSON.parse(localStorage.getItem('transacoesFinanceiras') || '[]');
        const novaTransacao = {
            ...transacao,
            id: Date.now(),
            timestamp: new Date().toISOString()
        };
        
        transacoes.push(novaTransacao);
        localStorage.setItem('transacoesFinanceiras', JSON.stringify(transacoes));
        
        return novaTransacao;
    }

    async deletarTransacao(id) {
        if (this.apiDisponivel) {
            try {
                const resultado = await api.deletarTransacao(id);
                this.sincronizarComLocalStorage();
                return resultado;
            } catch (error) {
                console.warn('Falha na API, removendo localmente');
                this.apiDisponivel = false;
            }
        }

        // Fallback para localStorage
        const transacoes = JSON.parse(localStorage.getItem('transacoesFinanceiras') || '[]');
        const transacoesFiltradas = transacoes.filter(t => t.id !== id);
        localStorage.setItem('transacoesFinanceiras', JSON.stringify(transacoesFiltradas));
        
        return { message: 'Transação removida com sucesso (modo offline)' };
    }

    async obterResumo(usuario = null) {
        if (this.apiDisponivel) {
            try {
                return await api.obterResumo(usuario);
            } catch (error) {
                console.warn('Falha na API, calculando resumo localmente');
                this.apiDisponivel = false;
            }
        }

        // Fallback para cálculo local
        const transacoes = JSON.parse(localStorage.getItem('transacoesFinanceiras') || '[]');
        const transacoesFiltradas = usuario ? 
            transacoes.filter(t => t.usuario === usuario) : 
            transacoes;

        const totalReceitas = transacoesFiltradas
            .filter(t => t.tipo === 'receita')
            .reduce((sum, t) => sum + t.valor, 0);

        const totalDespesas = transacoesFiltradas
            .filter(t => t.tipo === 'despesa')
            .reduce((sum, t) => sum + t.valor, 0);

        return {
            total_receitas: totalReceitas,
            total_despesas: totalDespesas,
            saldo: totalReceitas - totalDespesas,
            total_transacoes: transacoesFiltradas.length
        };
    }

    async sincronizarComLocalStorage() {
        if (this.apiDisponivel) {
            try {
                const transacoes = await api.listarTransacoes();
                localStorage.setItem('transacoesFinanceiras', JSON.stringify(transacoes));
            } catch (error) {
                console.warn('Falha na sincronização com localStorage');
            }
        }
    }
}

// Instância global do modo híbrido
const modoHibrido = new ModoHibrido();

// Exporta para uso global
window.FinanceiroAPI = {
    api,
    APIUtils,
    modoHibrido
};
