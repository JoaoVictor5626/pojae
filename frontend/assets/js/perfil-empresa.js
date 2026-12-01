// Lógica de Edição, Máscaras e Exclusão do Perfil da Empresa

let initialSnapshot = {};

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const colors = {
        success: 'bg-emerald-600 text-white',
        info: 'bg-pojae-700 text-white',
        danger: 'bg-red-600 text-white'
    };
    const icons = {
        success: 'fa-check-circle',
        info: 'fa-info-circle',
        danger: 'fa-exclamation-circle'
    };

    toast.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-semibold flex items-center gap-2.5 pointer-events-auto transition-all duration-300`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function captureSnapshot() {
    document.querySelectorAll('.editable-field').forEach(field => {
        initialSnapshot[field.id] = field.value;
    });
}

function restoreSnapshot() {
    document.querySelectorAll('.editable-field').forEach(field => {
        if (initialSnapshot[field.id] !== undefined) {
            field.value = initialSnapshot[field.id];
        }
    });
}

function toggleEditMode(enable) {
    const fields = document.querySelectorAll('.editable-field');
    const banner = document.getElementById('edit-mode-banner');
    const actionsBar = document.getElementById('edit-actions-bar');
    const btnEdit = document.getElementById('btn-enable-edit');
    const passwordSection = document.getElementById('password-edit-section');

    if (enable) {
        captureSnapshot();
        fields.forEach(field => {
            field.disabled = false;
            field.classList.remove('bg-slate-100', 'bg-amber-100/50');
            field.classList.add('bg-white', 'border-slate-300');
        });
        banner.classList.remove('hidden');
        actionsBar.classList.remove('hidden');
        actionsBar.classList.add('flex');
        passwordSection.classList.remove('hidden');
        btnEdit.classList.add('hidden');
        document.getElementById('field-nome-empresa').focus();
    } else {
        restoreSnapshot();
        fields.forEach(field => {
            field.disabled = true;
            field.classList.remove('bg-white', 'border-slate-300');
            if (field.classList.contains('editable-amber')) {
                field.classList.add('bg-amber-100/50');
            } else {
                field.classList.add('bg-slate-100');
            }
        });
        document.getElementById('field-nova-senha').value = '';
        document.getElementById('field-confirmar-nova-senha').value = '';
        banner.classList.add('hidden');
        actionsBar.classList.add('hidden');
        actionsBar.classList.remove('flex');
        passwordSection.classList.add('hidden');
        btnEdit.classList.remove('hidden');
    }
}

function handleProfileSave(event) {
    event.preventDefault();

    const novaSenha = document.getElementById('field-nova-senha').value;
    const confirmarSenha = document.getElementById('field-confirmar-nova-senha').value;

    if (novaSenha || confirmarSenha) {
        if (novaSenha !== confirmarSenha) {
            showToast('As novas senhas digitadas não coincidem.', 'danger');
            return;
        }
    }

    // Atualiza o cabeçalho com o novo nome da empresa
    const nomeAtualizado = document.getElementById('field-nome-empresa').value.trim();
    document.getElementById('header-company-name').textContent = nomeAtualizado;

    // Persiste no localStorage (opcional para integração entre páginas)
    const companyData = {
        nome: nomeAtualizado,
        cnpj: document.getElementById('field-cnpj').value,
        email: document.getElementById('field-email-empresa').value,
        telefone: document.getElementById('field-telefone-empresa').value,
        site: document.getElementById('field-site').value,
        cep: document.getElementById('field-cep-empresa').value,
        endereco: document.getElementById('field-endereco-empresa').value,
        numero: document.getElementById('field-numero-empresa').value,
        bairro: document.getElementById('field-bairro-empresa').value,
        cidade: 'Maceió',
        estado: 'AL',
        representanteNome: document.getElementById('field-nome-representante').value,
        representanteCargo: document.getElementById('field-cargo-representante').value,
        supervisorNome: document.getElementById('field-nome-supervisor').value,
        supervisorCpf: document.getElementById('field-cpf-supervisor').value,
        supervisorCargo: document.getElementById('field-cargo-supervisor').value
    };
    localStorage.setItem('pojae_empresa_perfil', JSON.stringify(companyData));

    captureSnapshot();
    toggleEditMode(false);
    showToast('Dados da empresa atualizados com sucesso!', 'success');
}

// Modal de Exclusão
function openDeleteModal() {
    document.getElementById('delete-confirm-input').value = '';
    document.getElementById('btn-confirm-delete').disabled = true;
    document.getElementById('delete-account-modal').classList.remove('hidden');
}

function closeDeleteModal() {
    document.getElementById('delete-account-modal').classList.add('hidden');
}

function validateDeleteInput() {
    const val = document.getElementById('delete-confirm-input').value.trim().toUpperCase();
    document.getElementById('btn-confirm-delete').disabled = (val !== 'EXCLUIR');
}

function handleAccountDelete() {
    localStorage.removeItem('pojae_empresa_perfil');
    closeDeleteModal();
    showToast('Conta da empresa excluída. Redirecionando...', 'danger');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
}

// Máscaras de Input
function maskPhone(input) {
    let v = input.value.replace(/\D/g, '');
    v = v.replace(/^(\d{2})(\d)/g, '($1) $2');
    v = v.replace(/(\d)(\d{4})$/, '$1-$2');
    input.value = v;
}

function maskCEP(input) {
    let v = input.value.replace(/\D/g, '');
    v = v.replace(/^(\d{5})(\d)/, '$1-$2');
    input.value = v;
}

function maskCPF(input) {
    let v = input.value.replace(/\D/g, '');
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    input.value = v;
}

// Carrega dados salvos caso existam no localStorage
document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('pojae_empresa_perfil');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            if (data.nome) {
                document.getElementById('field-nome-empresa').value = data.nome;
                document.getElementById('header-company-name').textContent = data.nome;
            }
            if (data.cnpj) {
                document.getElementById('field-cnpj').value = data.cnpj;
                document.getElementById('header-company-meta').textContent = `CNPJ: ${data.cnpj} • Maceió - AL`;
            }
            if (data.email) document.getElementById('field-email-empresa').value = data.email;
            if (data.telefone) document.getElementById('field-telefone-empresa').value = data.telefone;
            if (data.site !== undefined) document.getElementById('field-site').value = data.site;
            if (data.cep) document.getElementById('field-cep-empresa').value = data.cep;
            if (data.endereco) document.getElementById('field-endereco-empresa').value = data.endereco;
            if (data.numero) document.getElementById('field-numero-empresa').value = data.numero;
            if (data.bairro) document.getElementById('field-bairro-empresa').value = data.bairro;
            if (data.representanteNome) document.getElementById('field-nome-representante').value = data.representanteNome;
            if (data.representanteCargo) document.getElementById('field-cargo-representante').value = data.representanteCargo;
            if (data.supervisorNome) document.getElementById('field-nome-supervisor').value = data.supervisorNome;
            if (data.supervisorCpf) document.getElementById('field-cpf-supervisor').value = data.supervisorCpf;
            if (data.supervisorCargo) document.getElementById('field-cargo-supervisor').value = data.supervisorCargo;
        } catch (e) {
            console.error('Erro ao carregar perfil salvo:', e);
        }
    }
    captureSnapshot();
});