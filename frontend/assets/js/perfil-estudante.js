// Perfil do Estudante

const API_HOST = window.location.hostname || 'localhost';
const API_BASE_URL = window.POJAE_API_URL || `http://${API_HOST}:8080`;

const SKILL_TYPE_LABELS = {
    HARD_SKILL: 'Técnica / Hard Skill',
    SOFT_SKILL: 'Comportamental / Soft Skill',
    IDIOM: 'Idioma',
    TOOL: 'Ferramenta / Software'
};

let studentProfile = null;
let institutions = [];
let backupProfileSnapshot = null;
let isEditing = false;
let currentRating = 3;

window.addEventListener('DOMContentLoaded', () => {
    loadStudentProfile();
});

async function loadStudentProfile() {
    try {
        await loadInstitutions();
        const response = await fetch(`${API_BASE_URL}/candidatos/me`, { credentials: 'include' });
        if (response.status === 401) throw new Error('Entre com uma conta de candidato para ver seu perfil.');
        if (!response.ok) throw new Error('Não foi possível carregar seu perfil.');
        studentProfile = normalizeStudentData(await response.json());
        populateForm(studentProfile);
    } catch (error) {
        document.getElementById('profile-header-name').textContent = 'Perfil indisponível';
        document.getElementById('profile-header-subtitle').textContent = error.message;
        document.getElementById('profile-header-actions').classList.add('hidden');
        showToast(error.message, 'info');
    }
}

async function loadInstitutions() {
    const response = await fetch(`${API_BASE_URL}/instituicoesDeEnsino`);
    if (!response.ok) throw new Error('Não foi possível carregar as instituições de ensino.');
    institutions = await response.json();
    const select = document.getElementById('field-instituicao');
    select.innerHTML = '<option value="">Selecione uma instituição...</option>';
    institutions.forEach(institution => {
        const option = document.createElement('option');
        option.value = institution.id;
        option.textContent = institution.name;
        select.appendChild(option);
    });
}

function normalizeStudentData(raw) {
    return {
        id: raw.id,
        nome: raw.name,
        cpf: raw.cpf,
        email: raw.email,
        telefone: raw.phone,
        cep: raw.address.cep,
        endereco: raw.address.street,
        numero: String(raw.address.number),
        bairro: raw.address.neighborhood,
        cidade: raw.address.city,
        estado: raw.address.state,
        instituicaoId: String(raw.educationalInstitutionId),
        instituicaoNome: raw.educationalInstitutionName,
        curso: raw.courseName,
        periodo: raw.gradeOrAcademicTerm,
        turno: raw.studyShift,
        conclusaoPrevista: raw.expectedGraduationDate,
        habilidades: (raw.skills || []).map(skill => ({
            id: skill.id,
            tipo: skill.type,
            nome: skill.description,
            nivel: Number(skill.proficiencyLevel),
            observacoes: skill.notes || ''
        }))
    };
}

function populateForm(data) {
    document.getElementById('field-nome').value = data.nome;
    document.getElementById('field-cpf').value = formatCpf(data.cpf);
    document.getElementById('field-email').value = data.email;
    document.getElementById('field-telefone').value = formatPhone(data.telefone);
    document.getElementById('field-cep').value = formatCep(data.cep);
    document.getElementById('field-endereco').value = data.endereco;
    document.getElementById('field-numero').value = data.numero;
    document.getElementById('field-bairro').value = data.bairro;
    document.getElementById('field-instituicao').value = data.instituicaoId;
    document.getElementById('field-curso').value = data.curso;
    document.getElementById('field-periodo').value = data.periodo;
    document.getElementById('field-turno').value = data.turno;
    document.getElementById('field-conclusao').value = data.conclusaoPrevista;

    updateHeaderSummary(data);
    renderSkillsTable();
}

function updateHeaderSummary(data) {
    const parts = (data.nome || 'Estudante').trim().split(/\s+/);
    const initials = parts.length > 1
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : parts[0].substring(0, 2).toUpperCase();

    const instSelect = document.getElementById('field-instituicao');
    const instName = instSelect.options[instSelect.selectedIndex]?.text || 'Instituição em Maceió';

    document.getElementById('profile-avatar').textContent = initials;
    document.getElementById('profile-header-name').textContent = data.nome;
    document.getElementById('profile-header-subtitle').textContent =
        `${data.curso} (${data.periodo}) • ${instName}`;
}

/* ------------------------------------------------------------------ */
/* CONTROLE DO MODO DE EDIÇÃO                                         */
/* ------------------------------------------------------------------ */
function toggleEditMode(enable) {
    isEditing = enable;

    if (enable) {
        backupProfileSnapshot = structuredClone(readFormToObject());
    }

    document.querySelectorAll('.editable-field').forEach(field => {
        field.disabled = !enable;
        if (enable) {
            field.classList.remove('bg-slate-100');
            field.classList.add('bg-slate-50');
        } else {
            field.classList.remove('bg-slate-50');
            field.classList.add('bg-slate-100');
        }
    });

    document.getElementById('edit-mode-banner').classList.toggle('hidden', !enable);
    document.getElementById('password-edit-fields').classList.toggle('hidden', !enable);
    document.getElementById('skill-editor-box').classList.toggle('hidden', !enable);
    document.getElementById('skills-action-col').classList.toggle('hidden', !enable);

    const submitBar = document.getElementById('edit-submit-bar');
    submitBar.classList.toggle('hidden', !enable);
    if (enable) submitBar.classList.add('flex');

    const btnEdit = document.getElementById('btn-enable-edit');
    btnEdit.classList.toggle('hidden', enable);

    renderSkillsTable();

    if (enable) {
        document.getElementById('field-nome').focus();
        showToast('Edição habilitada. Atualize seus dados e clique em Salvar.', 'info');
    }
}

function cancelEditMode() {
    if (backupProfileSnapshot) {
        studentProfile = structuredClone(backupProfileSnapshot);
        populateForm(studentProfile);
    }
    document.getElementById('field-nova-senha').value = '';
    document.getElementById('field-confirmar-nova-senha').value = '';
    toggleEditMode(false);
    showToast('Alterações descartadas.', 'info');
}

function readFormToObject() {
    return {
        ...studentProfile,
        nome: document.getElementById('field-nome').value.trim(),
        email: document.getElementById('field-email').value.trim(),
        telefone: document.getElementById('field-telefone').value.replace(/\D/g, ''),
        cep: document.getElementById('field-cep').value.trim(),
        endereco: document.getElementById('field-endereco').value.trim(),
        numero: document.getElementById('field-numero').value.trim(),
        bairro: document.getElementById('field-bairro').value.trim(),
        instituicaoId: document.getElementById('field-instituicao').value,
        curso: document.getElementById('field-curso').value.trim(),
        periodo: document.getElementById('field-periodo').value.trim(),
        turno: document.getElementById('field-turno').value,
        conclusaoPrevista: document.getElementById('field-conclusao').value.trim(),
        habilidades: structuredClone(studentProfile.habilidades)
    };
}

async function handleSaveProfile(e) {
    e.preventDefault();

    const novaSenha = document.getElementById('field-nova-senha').value;
    const confirmarNovaSenha = document.getElementById('field-confirmar-nova-senha').value;

    if (novaSenha || confirmarNovaSenha) {
        if (novaSenha.length < 8) {
            showToast('A nova senha deve ter no mínimo 8 caracteres.', 'info');
            return;
        }
        if (novaSenha !== confirmarNovaSenha) {
            showToast('A confirmação da nova senha não confere.', 'info');
            return;
        }
    }

    const updatedData = readFormToObject();
    const requestData = {
        name: updatedData.nome,
        email: updatedData.email,
        phone: updatedData.telefone,
        address: {
            cep: updatedData.cep,
            street: updatedData.endereco,
            number: Number(updatedData.numero),
            neighborhood: updatedData.bairro,
            city: updatedData.cidade,
            state: updatedData.estado
        },
        educationalInstitutionId: updatedData.instituicaoId,
        courseName: updatedData.curso,
        gradeOrAcademicTerm: updatedData.periodo,
        studyShift: updatedData.turno,
        expectedGraduationDate: updatedData.conclusaoPrevista,
        password: novaSenha || null,
        skills: updatedData.habilidades.map(skill => ({
            type: skill.tipo,
            description: skill.nome,
            proficiencyLevel: skill.nivel,
            notes: skill.observacoes || ''
        }))
    };

    const saveBtn = document.getElementById('btn-save-profile');
    saveBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/candidatos/me`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(requestData)
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Erro ao atualizar perfil.');
        }
        studentProfile = normalizeStudentData(await response.json());
    } catch (error) {
        showToast(error.message || 'Não foi possível salvar as alterações.', 'info');
        return;
    } finally {
        saveBtn.disabled = false;
    }

    document.getElementById('field-nova-senha').value = '';
    document.getElementById('field-confirmar-nova-senha').value = '';

    populateForm(studentProfile);
    toggleEditMode(false);
    showToast('Dados do perfil atualizados com sucesso!', 'success');
}

/* ------------------------------------------------------------------ */
/* GERENCIAMENTO DE HABILIDADES                                       */
/* ------------------------------------------------------------------ */
function setRating(rating) {
    currentRating = rating;
    const stars = document.querySelectorAll('#star-container i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.remove('far');
            star.classList.add('fas');
        } else {
            star.classList.remove('fas');
            star.classList.add('far');
        }
    });
    document.getElementById('rating-label').textContent = `${rating} / 5`;
}

function addSkill() {
    const tipo = document.getElementById('hab-tipo').value;
    const nome = document.getElementById('hab-nome').value.trim();
    const observacoes = document.getElementById('hab-obs').value.trim();

    if (!nome) {
        showToast('Informe o nome ou descrição da habilidade.', 'info');
        return;
    }

    studentProfile.habilidades.push({
        tipo,
        nome,
        nivel: currentRating,
        observacoes: observacoes || 'Sem observações adicionais'
    });

    document.getElementById('hab-nome').value = '';
    document.getElementById('hab-obs').value = '';
    setRating(3);
    renderSkillsTable();
    showToast('Habilidade adicionada! Clique em "Salvar Alterações" para confirmar.', 'success');
}

function removeSkill(index) {
    studentProfile.habilidades.splice(index, 1);
    renderSkillsTable();
    showToast('Habilidade removida da lista.', 'info');
}

function renderSkillsTable() {
    const tbody = document.getElementById('skills-table-body');
    tbody.innerHTML = '';

    if (!studentProfile.habilidades || studentProfile.habilidades.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="${isEditing ? 5 : 4}" class="p-6 text-center text-slate-400">
                    Nenhuma habilidade cadastrada no perfil.
                </td>
            </tr>
        `;
        return;
    }

    studentProfile.habilidades.forEach((skill, idx) => {
        const starsHtml = Array.from({ length: 5 }, (_, i) =>
            `<i class="${i < skill.nivel ? 'fas' : 'far'} fa-star text-amber-400"></i>`
        ).join('');

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50/80 transition';
        tr.innerHTML = `
            <td class="p-3 font-semibold text-pojae-700">${SKILL_TYPE_LABELS[skill.tipo] || skill.tipo}</td>
            <td class="p-3 font-bold text-slate-800">${escapeHtml(skill.nome)}</td>
            <td class="p-3 whitespace-nowrap">
                <span class="inline-flex items-center gap-0.5 mr-1.5">${starsHtml}</span>
                <span class="text-[11px] font-bold text-slate-500">(${skill.nivel}/5)</span>
            </td>
            <td class="p-3 text-slate-600">${escapeHtml(skill.observacoes)}</td>
            ${isEditing ? `
                <td class="p-3 text-center">
                    <button type="button" onclick="removeSkill(${idx})"
                        class="text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                        title="Remover habilidade">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            ` : ''}
        `;
        tbody.appendChild(tr);
    });
}

/* ------------------------------------------------------------------ */
/* EXCLUSÃO DE CONTA E LOGOUT                                         */
/* ------------------------------------------------------------------ */
function openDeleteModal() {
    document.getElementById('delete-confirm-input').value = '';
    document.getElementById('btn-confirm-delete').disabled = true;
    document.getElementById('modal-delete-account').classList.remove('hidden');
}

function closeDeleteModal() {
    document.getElementById('modal-delete-account').classList.add('hidden');
}

function validateDeleteInput() {
    const val = document.getElementById('delete-confirm-input').value.trim().toUpperCase();
    document.getElementById('btn-confirm-delete').disabled = val !== 'EXCLUIR';
}

async function handleDeleteAccount() {
    const btn = document.getElementById('btn-confirm-delete');
    btn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/candidatos/me`, {
            method: 'DELETE',
            credentials: 'include'
        });
        if (!response.ok) throw new Error('Não foi possível excluir a conta.');
    } catch (error) {
        btn.disabled = false;
        showToast(error.message, 'info');
        return;
    }

    closeDeleteModal();
    showToast('Sua conta foi excluída com sucesso. Redirecionando...', 'success');

    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
}

async function handleLogout() {
    try {
        await fetch(`${API_BASE_URL}/logout`, {
            method: 'POST',
            credentials: 'include'
        });
    } catch (error) {
        // Ignora erro de rede no logout offline
    }
    window.location.href = 'index.html';
}

/* ------------------------------------------------------------------ */
/* MÁSCARAS E UTILITÁRIOS                                             */
/* ------------------------------------------------------------------ */
function maskPhone(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) {
        v = v.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
    } else if (v.length > 2) {
        v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
    } else if (v.length > 0) {
        v = v.replace(/^(\d*)/, '($1');
    }
    input.value = v;
}

function formatPhone(value) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
    if (digits.length === 11) return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    if (digits.length === 10) return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
    return digits;
}

function formatCpf(value) {
    const digits = String(value || '').replace(/\D/g, '');
    return digits.length === 11 ? digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : value;
}

function formatCep(value) {
    const digits = String(value || '').replace(/\D/g, '');
    return digits.length === 8 ? digits.replace(/^(\d{5})(\d{3})$/, '$1-$2') : value;
}

function maskCEP(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 8);
    if (v.length > 5) {
        v = v.replace(/^(\d{5})(\d{1,3})/, '$1-$2');
    }
    input.value = v;
}

function maskDate(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 6);
    if (v.length > 2) {
        v = v.replace(/^(\d{2})(\d{1,4})/, '$1/$2');
    }
    input.value = v;
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[ch]);
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-emerald-600' : 'bg-pojae-700';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-info-circle';

    toast.className = `${bgColor} text-white px-4 py-3 rounded-2xl shadow-xl flex items-center justify-between text-xs font-semibold pointer-events-auto`;
    toast.innerHTML = `
        <div class="flex items-center gap-2">
            <i class="fas ${icon} text-sm"></i>
            <span>${message}</span>
        </div>
        <button type="button" onclick="this.parentElement.remove()" class="text-white/80 hover:text-white ml-3">
            <i class="fas fa-times"></i>
        </button>
    `;

    container.appendChild(toast);
    setTimeout(() => {
        if (toast.parentElement) toast.remove();
    }, 4000);
}