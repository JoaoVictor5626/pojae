/**
 * POJAE - Componente de Select Customizado (Dropdown Estilizado com Portal)
 * Renderiza o menu no <body> para evitar sobreposição por stacking contexts (backdrop-blur, overflow, etc.)
 * mantendo sincronia total com validação HTML5, disabled e opções dinâmicas.
 */
(function () {
    const enhancedSelects = new WeakMap();
    let activeSelect = null;

    function initCustomSelects(root = document) {
        const selects = root.querySelectorAll('select:not([data-no-custom])');
        selects.forEach((select) => {
            if (!enhancedSelects.has(select)) {
                enhanceSelect(select);
            } else {
                refreshCustomSelect(select);
            }
        });
    }

    function enhanceSelect(select) {
        const isHeroCompact = Boolean(select.closest('#search-category')?.parentElement?.classList.contains('sm:w-52'));

        // Oculta visualmente o select nativo mantendo validação e envio de formulário
        select.classList.add('sr-only');
        select.setAttribute('tabindex', '-1');
        select.setAttribute('aria-hidden', 'true');

        // Wrapper principal
        const wrapper = document.createElement('div');
        wrapper.className = 'pojae-custom-select relative w-full';

        // Botão gatilho (Trigger)
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = buildTriggerClasses(select, isHeroCompact, false);
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        const labelSpan = document.createElement('span');
        labelSpan.className = 'truncate text-left block flex-1';

        const iconWrapper = document.createElement('span');
        iconWrapper.className = isHeroCompact
            ? 'ml-2 w-6 h-6 rounded-lg bg-slate-100 group-hover:bg-slate-200/80 flex items-center justify-center shrink-0 transition-colors'
            : 'ml-2.5 w-6 h-6 rounded-lg bg-slate-200/60 group-hover:bg-blue-100/80 text-slate-500 group-hover:text-pojae-600 flex items-center justify-center shrink-0 transition-all duration-200';

        const chevron = document.createElement('i');
        chevron.className = 'fas fa-chevron-down text-[10px] transition-transform duration-200';
        iconWrapper.appendChild(chevron);

        trigger.appendChild(labelSpan);
        trigger.appendChild(iconWrapper);

        // Lista suspensa (Portal anexado ao document.body)
        const dropdown = document.createElement('div');
        dropdown.setAttribute('role', 'listbox');
        dropdown.className = [
            'pojae-select-dropdown hidden fixed z-[9999]',
            'bg-white border border-slate-200/90 rounded-2xl shadow-[0_18px_40px_-10px_rgba(15,23,42,0.22)]',
            'py-1.5 max-h-60 overflow-y-auto overscroll-contain'
        ].join(' ');

        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        wrapper.appendChild(trigger);
        document.body.appendChild(dropdown);

        // Oculta seta nativa duplicada na barra de busca do index.html, se existir
        if (isHeroCompact) {
            const legacyChevron = wrapper.parentElement?.querySelector(':scope > span:last-of-type');
            if (legacyChevron && legacyChevron.querySelector('.fa-chevron-down')) {
                legacyChevron.classList.add('hidden');
            }
        }

        const state = {
            wrapper,
            trigger,
            labelSpan,
            chevron,
            dropdown,
            isHeroCompact,
            isOpen: false
        };
        enhancedSelects.set(select, state);

        renderOptions(select, state);
        syncTriggerState(select, state);

        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (select.disabled) return;
            toggleDropdown(select, state, !state.isOpen);
        });

        trigger.addEventListener('keydown', (e) => {
            if (select.disabled) return;
            if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault();
                if (!state.isOpen) {
                    toggleDropdown(select, state, true);
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    moveSelection(select, e.key === 'ArrowDown' ? 1 : -1);
                }
            } else if (e.key === 'Escape' && state.isOpen) {
                e.preventDefault();
                toggleDropdown(select, state, false);
            }
        });

        select.addEventListener('invalid', (e) => {
            e.preventDefault();
            trigger.classList.add('border-red-400', 'ring-2', 'ring-red-500/20');
            trigger.focus();
        });

        select.addEventListener('change', () => {
            trigger.classList.remove('border-red-400', 'ring-2', 'ring-red-500/20');
            renderOptions(select, state);
            syncTriggerState(select, state);
        });

        const observer = new MutationObserver(() => {
            renderOptions(select, state);
            syncTriggerState(select, state);
        });
        observer.observe(select, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['disabled', 'class']
        });
    }

    function positionDropdown(state) {
        const rect = state.trigger.getBoundingClientRect();
        const dropdownHeight = state.dropdown.offsetHeight || 220;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUpwards = spaceBelow < dropdownHeight + 12 && rect.top > dropdownHeight + 12;

        // No hero compacto, alinha com o bloco inteiro da categoria (ícone + texto)
        const anchorRect = state.isHeroCompact && state.wrapper.parentElement
            ? state.wrapper.parentElement.getBoundingClientRect()
            : rect;

        state.dropdown.style.width = `${Math.max(anchorRect.width, 190)}px`;
        state.dropdown.style.left = `${anchorRect.left}px`;

        if (openUpwards) {
            state.dropdown.style.top = 'auto';
            state.dropdown.style.bottom = `${window.innerHeight - anchorRect.top + 6}px`;
        } else {
            state.dropdown.style.bottom = 'auto';
            state.dropdown.style.top = `${anchorRect.bottom + 6}px`;
        }
    }

    function buildTriggerClasses(select, isHeroCompact, isOpen) {
        if (isHeroCompact) {
            return [
                'group w-full flex items-center justify-between bg-transparent pl-2.5 pr-2.5 py-2.5',
                'text-sm font-medium text-slate-700 focus:outline-none cursor-pointer transition-all'
            ].join(' ');
        }

        const isSmall = select.classList.contains('text-xs');
        const isDisabled = select.disabled;

        return [
            'group w-full flex items-center justify-between border rounded-xl transition-all duration-200',
            isSmall ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm',
            isDisabled
                ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed opacity-90'
                : isOpen
                    ? 'bg-white border-pojae-600 ring-2 ring-pojae-600/15 text-slate-800 cursor-pointer shadow-xs'
                    : 'bg-slate-50 hover:bg-white border-slate-200 hover:border-pojae-400/70 text-slate-800 focus:outline-none focus:bg-white focus:border-pojae-600 focus:ring-2 focus:ring-pojae-600/15 cursor-pointer'
        ].join(' ');
    }

    function renderOptions(select, state) {
        const { dropdown } = state;
        dropdown.innerHTML = '';

        const options = Array.from(select.options);
        if (options.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'px-3.5 py-2.5 text-xs text-slate-400 text-center';
            empty.textContent = 'Nenhuma opção disponível';
            dropdown.appendChild(empty);
            return;
        }

        options.forEach((opt, index) => {
            const isSelected = opt.selected;
            const isPlaceholder = opt.value === '';
            const isOptionDisabled = opt.disabled;

            const item = document.createElement('button');
            item.type = 'button';
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', String(isSelected));
            item.disabled = isOptionDisabled;

            item.className = [
                'w-full flex items-center justify-between gap-2.5 px-3.5 py-2 text-left transition-colors duration-150',
                state.isHeroCompact ? 'text-sm' : (select.classList.contains('text-xs') ? 'text-xs' : 'text-sm'),
                isOptionDisabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : isSelected
                        ? 'bg-blue-50/90 text-pojae-700 font-bold'
                        : isPlaceholder
                            ? 'text-slate-400 hover:bg-slate-50 font-normal'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-pojae-700 font-medium cursor-pointer'
            ].join(' ');

            const textSpan = document.createElement('span');
            textSpan.className = 'truncate';
            textSpan.textContent = opt.textContent;

            item.appendChild(textSpan);

            if (isSelected && !isPlaceholder) {
                const checkIcon = document.createElement('i');
                checkIcon.className = 'fas fa-check text-pojae-600 text-xs shrink-0';
                item.appendChild(checkIcon);
            }

            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isOptionDisabled) return;

                select.selectedIndex = index;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                toggleDropdown(select, state, false);
                state.trigger.focus();
            });

            dropdown.appendChild(item);
        });
    }

    function syncTriggerState(select, state) {
        const selectedOption = select.options[select.selectedIndex];
        const text = selectedOption ? selectedOption.textContent : 'Selecione...';
        const isPlaceholder = !selectedOption || selectedOption.value === '';

        state.labelSpan.textContent = text;
        state.labelSpan.className = isPlaceholder
            ? 'truncate text-left block flex-1 text-slate-400 font-normal'
            : 'truncate text-left block flex-1 text-slate-800 font-semibold';

        state.trigger.disabled = select.disabled;
        state.trigger.className = buildTriggerClasses(select, state.isHeroCompact, state.isOpen);
    }

    function toggleDropdown(select, state, open) {
        if (open && activeSelect && activeSelect !== select && enhancedSelects.has(activeSelect)) {
            const prevState = enhancedSelects.get(activeSelect);
            prevState.isOpen = false;
            prevState.dropdown.classList.add('hidden');
            prevState.chevron.classList.remove('rotate-180', 'text-pojae-600');
            prevState.trigger.setAttribute('aria-expanded', 'false');
            syncTriggerState(activeSelect, prevState);
        }

        state.isOpen = open;
        state.dropdown.classList.toggle('hidden', !open);
        state.trigger.setAttribute('aria-expanded', String(open));

        if (open) {
            activeSelect = select;
            state.chevron.classList.add('rotate-180', 'text-pojae-600');
            positionDropdown(state);
        } else {
            if (activeSelect === select) activeSelect = null;
            state.chevron.classList.remove('rotate-180', 'text-pojae-600');
        }

        syncTriggerState(select, state);
    }

    function moveSelection(select, direction) {
        const total = select.options.length;
        if (total === 0) return;
        let nextIndex = select.selectedIndex + direction;
        while (nextIndex >= 0 && nextIndex < total && select.options[nextIndex].disabled) {
            nextIndex += direction;
        }
        if (nextIndex >= 0 && nextIndex < total) {
            select.selectedIndex = nextIndex;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function refreshCustomSelect(select) {
        const state = enhancedSelects.get(select);
        if (!state) return;
        renderOptions(select, state);
        syncTriggerState(select, state);
    }

    // Reposiciona o menu aberto ao rolar a página ou redimensionar a janela
    const handleViewportUpdate = () => {
        if (activeSelect && enhancedSelects.has(activeSelect)) {
            const state = enhancedSelects.get(activeSelect);
            if (state.isOpen) {
                positionDropdown(state);
            }
        }
    };

    window.addEventListener('scroll', handleViewportUpdate, true);
    window.addEventListener('resize', handleViewportUpdate);

    // Fecha ao clicar fora
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.pojae-custom-select') && !e.target.closest('.pojae-select-dropdown')) {
            if (activeSelect && enhancedSelects.has(activeSelect)) {
                toggleDropdown(activeSelect, enhancedSelects.get(activeSelect), false);
            }
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        initCustomSelects();

        const domObserver = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1 && !node.classList?.contains('pojae-select-dropdown')) {
                        if (node.matches('select')) {
                            initCustomSelects(node.parentElement || document);
                        } else if (node.querySelectorAll) {
                            initCustomSelects(node);
                        }
                    }
                });
            });
        });

        domObserver.observe(document.body, { childList: true, subtree: true });
    });

    window.refreshPojaeSelects = initCustomSelects;
})();