// Integração do acompanhamento das candidaturas

const API_HOST = window.location.hostname || 'localhost';
const API_BASE_URL = window.POJAE_API_URL || `http://${API_HOST}:8080`;

const STATUS_STYLES = {
    inscrito: { label: 'Enviada', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'fa-clock', step: 1 },
    em_analise: { label: 'Em Análise', badgeClass: 'bg-blue-50 text-pojae-700 border-blue-200', icon: 'fa-search', step: 2 },
    entrevista: { label: 'Entrevista Agendada', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200', icon: 'fa-calendar-check', step: 3 },
    aprovado: { label: 'Aprovado', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'fa-check-circle', step: 4 },
    reprovado: { label: 'Não Selecionado', badgeClass: 'bg-red-50 text-red-700 border-red-200', icon: 'fa-times-circle', step: 4 },
    cancelado: { label: 'Cancelada', badgeClass: 'bg-slate-100 text-slate-600 border-slate-300', icon: 'fa-ban', step: 4 }
};
const STATUS_KEYS = {
    ENVIADA: 'inscrito',
    EM_ANALISE: 'em_analise',
    APROVADA: 'aprovado',
    REJEITADA: 'reprovado',
    CANCELADA: 'cancelado'
};
const MODALITY_LABELS = { PRESENCIAL: 'Presencial', HIBRIDO: 'Híbrido', REMOTO: 'Remoto' };
const JOB_TYPE_LABELS = { ESTAGIARIO: 'Estágio', JOVEM_APRENDIZ: 'Jovem Aprendiz' };

let applicationsData = [];
let candidateProfile = null;
let currentStatusFilter = 'all';

document.addEventListener('DOMContentLoaded', loadApplications);

async function loadApplications() {
    const listEl = document.getElementById('applications-list');
    listEl.textContent = 'Carregando suas candidaturas...';

    try {
        const [applicationsResponse, profileResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/candidaturas/minhas`, { credentials: 'include' }),
            fetch(`${API_BASE_URL}/candidaturas/perfil`, { credentials: 'include' })
        ]);

        if (applicationsResponse.status === 401 || applicationsResponse.status === 403
            || profileResponse.status === 401 || profileResponse.status === 403) {
            showDashboardMessage('Entre com uma conta de candidato para acompanhar suas candidaturas.', true);
            return;
        }
        if (!applicationsResponse.ok || !profileResponse.ok) {
            throw new Error('Não foi possível carregar os dados do dashboard.');
        }

        const [applications, profile] = await Promise.all([
            applicationsResponse.json(),
            profileResponse.json()
        ]);
        applicationsData = applications.map(mapApplication);
        candidateProfile = profile;
        updateSummary();
        renderApplications();
    } catch (error) {
        showDashboardMessage('Não foi possível carregar suas candidaturas. Tente novamente mais tarde.');
    }
}

function mapApplication(application) {
    const type = JOB_TYPE_LABELS[application.jobType] || 'Vaga';
    const modality = MODALITY_LABELS[application.workModality] || '';
    const company = [application.companyName, application.location].filter(Boolean).join(' • ');
    const stipend = application.scholarshipAmount == null
        ? 'Bolsa não informada'
        : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(application.scholarshipAmount);

    return {
        ...application,
        status: STATUS_KEYS[application.status] || 'inscrito',
        company,
        stipend,
        modality: [type, modality].filter(Boolean).join(' • '),
        appliedAt: formatDateTime(application.submittedAt)
    };
}

function formatDateTime(value) {
    if (!value) return 'Data não informada';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

function updateSummary() {
    document.getElementById('stat-total').textContent = applicationsData.length;
    document.getElementById('stat-analysis').textContent = applicationsData
        .filter(app => app.status === 'em_analise' || app.status === 'entrevista').length;
    document.getElementById('stat-approved').textContent = applicationsData
        .filter(app => app.status === 'aprovado').length;
    document.getElementById('filter-all').textContent = `Todas (${applicationsData.length})`;
}

function filterApplications(status, btn) {
    currentStatusFilter = status;
    document.querySelectorAll('.filter-pill').forEach(element => {
        element.className = 'filter-pill px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-600 border border-slate-200 hover:border-pojae-400 transition cursor-pointer';
        element.setAttribute('aria-pressed', 'false');
    });
    btn.className = 'filter-pill px-4 py-2 rounded-xl text-xs font-bold bg-pojae-600 text-white shadow-xs transition cursor-pointer';
    btn.setAttribute('aria-pressed', 'true');
    renderApplications();
}

function renderStepper(step, isRejected, isCancelled) {
    const steps = ['Enviada', 'Em Análise', 'Entrevista', isCancelled ? 'Cancelada' : isRejected ? 'Encerrada' : 'Aprovada'];
    return `
        <div class="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100">
            ${steps.map((label, index) => {
                const stepNumber = index + 1;
                const active = stepNumber <= step;
                const isFinalState = stepNumber === 4 && (isRejected || isCancelled);
                const barColor = active ? (isRejected ? 'bg-red-500' : isCancelled ? 'bg-slate-400' : 'bg-pojae-600') : 'bg-slate-200';
                const textColor = active ? (isFinalState ? 'text-slate-600 font-bold' : 'text-pojae-700 font-bold') : 'text-slate-400 font-medium';
                return `
                    <div class="space-y-1.5">
                        <div class="h-1.5 rounded-full ${barColor} transition-all"></div>
                        <span class="block text-[10px] sm:text-[11px] ${textColor} truncate">${label}</span>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderApplications() {
    const listEl = document.getElementById('applications-list');
    const query = (document.getElementById('search-application').value || '').toLowerCase().trim();
    const filtered = applicationsData.filter(app => {
        const matchesStatus = currentStatusFilter === 'all' || app.status === currentStatusFilter;
        const matchesQuery = !query || app.jobTitle.toLowerCase().includes(query) || app.company.toLowerCase().includes(query);
        return matchesStatus && matchesQuery;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = `
            <div class="bg-white rounded-3xl p-10 border border-slate-200/80 text-center space-y-3">
                <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl mx-auto">
                    <i class="fas fa-folder-open" aria-hidden="true"></i>
                </div>
                <h2 class="text-base font-bold text-slate-900">Nenhuma candidatura encontrada</h2>
                <p class="text-xs text-slate-500 max-w-md mx-auto">Não encontramos candidaturas com os filtros selecionados. Explore as vagas abertas em Maceió - AL para se candidatar.</p>
                <a href="index.html#vagas" class="inline-flex items-center gap-2 bg-pojae-600 hover:bg-pojae-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition">
                    <i class="fas fa-search" aria-hidden="true"></i> Ver Vagas Disponíveis
                </a>
            </div>
        `;
        return;
    }

    listEl.innerHTML = filtered.map(app => {
        const status = STATUS_STYLES[app.status] || STATUS_STYLES.inscrito;
        const safeId = escapeHtml(app.id);
        const documentNames = `Currículo: ${app.resumeFileName} • Histórico: ${app.academicHistoryFileName}`;
        return `
            <article class="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:border-pojae-300 transition space-y-4">
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-mono text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-lg">Candidatura #${safeId}</span>
                            <span class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${status.badgeClass}">
                                <i class="fas ${status.icon} text-[11px]" aria-hidden="true"></i> ${status.label}
                            </span>
                            <span class="text-xs text-slate-400">• Enviada em ${escapeHtml(app.appliedAt)}</span>
                        </div>
                        <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">${escapeHtml(app.jobTitle)}</h2>
                        <p class="text-xs sm:text-sm text-slate-600 font-medium">${escapeHtml(app.company)}</p>
                        <div class="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                            <span><i class="fas fa-wallet text-emerald-600 mr-1" aria-hidden="true"></i> ${escapeHtml(app.stipend)}</span>
                            <span><i class="fas fa-briefcase text-pojae-600 mr-1" aria-hidden="true"></i> ${escapeHtml(app.modality)}</span>
                            <span><i class="fas fa-file-pdf text-red-500 mr-1" aria-hidden="true"></i> ${escapeHtml(documentNames)}</span>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button type="button" onclick="openDetailsModal('${safeId}')" class="px-4 py-2.5 bg-pojae-600 hover:bg-pojae-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer">
                            <i class="fas fa-eye" aria-hidden="true"></i><span>Ver Candidatura Enviada</span>
                        </button>
                    </div>
                </div>
                ${renderStepper(status.step, app.status === 'reprovado', app.status === 'cancelado')}
            </article>
        `;
    }).join('');
}

function openDetailsModal(applicationId) {
    const application = applicationsData.find(item => item.id === applicationId);
    if (!application || !candidateProfile) return;
    const status = STATUS_STYLES[application.status] || STATUS_STYLES.inscrito;

    document.getElementById('detail-job-title').textContent = application.jobTitle;
    document.getElementById('detail-job-company').textContent = application.company;
    document.getElementById('detail-date').textContent = `Enviada em ${application.appliedAt}`;
    const badge = document.getElementById('detail-status-badge');
    badge.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${status.badgeClass}`;
    badge.innerHTML = `<i class="fas ${status.icon} text-[11px]" aria-hidden="true"></i> ${status.label}`;

    document.getElementById('detail-candidate-name').value = candidateProfile.name;
    document.getElementById('detail-candidate-email').value = candidateProfile.email;
    document.getElementById('detail-candidate-institution').value = candidateProfile.institution;
    document.getElementById('detail-cv-meta').textContent = application.resumeFileName;
    document.getElementById('detail-historico-meta').textContent = application.academicHistoryFileName;
    document.getElementById('detail-cv-link').href = `${API_BASE_URL}/candidaturas/${encodeURIComponent(application.id)}/documentos/curriculo`;
    document.getElementById('detail-history-link').href = `${API_BASE_URL}/candidaturas/${encodeURIComponent(application.id)}/documentos/historico`;
    document.getElementById('detail-apply-message').value = application.presentationMessage;
    document.getElementById('detail-company-feedback').textContent = 'A empresa ainda não registrou um retorno.';
    document.getElementById('modal-application-details').classList.remove('hidden');
}

function closeDetailsModal() {
    document.getElementById('modal-application-details').classList.add('hidden');
}

function showDashboardMessage(message, needsLogin = false) {
    const listEl = document.getElementById('applications-list');
    const link = needsLogin
        ? '<a href="login.html" class="inline-flex items-center gap-2 bg-pojae-600 hover:bg-pojae-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition">Entrar como candidato</a>'
        : '';
    listEl.innerHTML = `
        <div class="bg-white rounded-3xl p-10 border border-slate-200/80 text-center space-y-3">
            <h2 class="text-base font-bold text-slate-900">${needsLogin ? 'Acesso de candidato necessário' : 'Não foi possível carregar os dados'}</h2>
            <p class="text-xs text-slate-500">${escapeHtml(message)}</p>${link}
        </div>
    `;
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-emerald-600' : 'bg-pojae-700';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-info-circle';
    const iconElement = document.createElement('i');
    const messageElement = document.createElement('span');
    toast.className = `${bgColor} text-white px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-semibold flex items-center gap-2.5 pointer-events-auto transition-all duration-300`;
    iconElement.className = `fas ${icon}`;
    iconElement.setAttribute('aria-hidden', 'true');
    messageElement.textContent = message;
    toast.append(iconElement, messageElement);
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}