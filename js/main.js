// Sistema de Controle Financeiro Familiar
// Credenciais dos usuários
const usuarios = {
    'meuUsuario': {
        nome: 'Eliel',
        senha: 'eliel123'
    },
    'esposaUsuario': {
        nome: 'Adna',
        senha: 'adna123'
    }
};

// Elementos do DOM
const loginForm = document.getElementById('loginForm');
const userSelect = document.getElementById('userSelect');
const passwordInput = document.getElementById('passwordInput');
const loginMessage = document.getElementById('loginMessage');

// Função para exibir mensagens
function exibirMensagem(mensagem, tipo = 'success') {
    loginMessage.innerHTML = `<div class="alert alert-${tipo === 'success' ? 'success' : 'danger'}" role="alert">${mensagem}</div>`;
    
    // Remove a mensagem após 3 segundos
    setTimeout(() => {
        loginMessage.innerHTML = '';
    }, 3000);
}

// Função para validar login
function validarLogin(usuario, senha) {
    if (usuarios[usuario] && usuarios[usuario].senha === senha) {
        return {
            sucesso: true,
            nomeUsuario: usuarios[usuario].nome
        };
    }
    return {
        sucesso: false,
        nomeUsuario: null
    };
}

// Função para limpar formulário
function limparFormulario() {
    userSelect.value = '';
    passwordInput.value = '';
}

// Função para redirecionar após login bem-sucedido
function redirecionarParaDashboard(nomeUsuario) {
    // Salva o usuário logado no localStorage
    localStorage.setItem('usuarioLogado', nomeUsuario);
    localStorage.setItem('tipoUsuario', userSelect.value);
    
    // Aqui você pode redirecionar para uma página de dashboard
    // Por enquanto, apenas exibe uma mensagem de sucesso
    exibirMensagem(`Bem-vindo(a), ${nomeUsuario}! Login realizado com sucesso.`, 'success');
    
    // Redireciona para o dashboard após 2 segundos
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 2000);
}

// Event listener para o formulário de login
loginForm.addEventListener('submit', function(event) {
    event.preventDefault(); // Previne o envio padrão do formulário
    
    const usuarioSelecionado = userSelect.value;
    const senhaDigitada = passwordInput.value;
    
    // Validação básica
    if (!usuarioSelecionado) {
        exibirMensagem('Por favor, selecione um usuário.', 'error');
        return;
    }
    
    if (!senhaDigitada) {
        exibirMensagem('Por favor, digite a senha.', 'error');
        return;
    }
    
    // Valida o login
    const resultadoLogin = validarLogin(usuarioSelecionado, senhaDigitada);
    
    if (resultadoLogin.sucesso) {
        redirecionarParaDashboard(resultadoLogin.nomeUsuario);
        limparFormulario();
    } else {
        exibirMensagem('Usuário ou senha incorretos. Tente novamente.', 'error');
        passwordInput.value = ''; // Limpa apenas a senha
        passwordInput.focus(); // Foca no campo de senha
    }
});

// Event listener para limpar mensagens quando o usuário começar a digitar
passwordInput.addEventListener('input', function() {
    if (loginMessage.innerHTML) {
        loginMessage.innerHTML = '';
    }
});

userSelect.addEventListener('change', function() {
    if (loginMessage.innerHTML) {
        loginMessage.innerHTML = '';
    }
    // Foca no campo de senha quando um usuário é selecionado
    passwordInput.focus();
});

// Função para verificar se há usuário logado (útil para outras páginas)
function verificarUsuarioLogado() {
    const usuarioLogado = localStorage.getItem('usuarioLogado');
    const tipoUsuario = localStorage.getItem('tipoUsuario');
    
    if (usuarioLogado && tipoUsuario) {
        return {
            nome: usuarioLogado,
            tipo: tipoUsuario
        };
    }
    return null;
}

// Função para fazer logout
function logout() {
    localStorage.removeItem('usuarioLogado');
    localStorage.removeItem('tipoUsuario');
    window.location.href = 'index.html'; // Redireciona para a página de login
}

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    // Verifica se já há um usuário logado
    const usuarioLogado = verificarUsuarioLogado();
    if (usuarioLogado) {
        exibirMensagem(`Você já está logado como ${usuarioLogado.nome}. Redirecionando...`, 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
    }
    
    // Foca no select de usuário ao carregar a página
    userSelect.focus();
});

// Exporta funções para uso em outras páginas (se necessário)
window.FinanceiroFamiliar = {
    verificarUsuarioLogado,
    logout
};
