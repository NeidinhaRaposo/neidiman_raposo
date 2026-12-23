/* ==========================================================================
   Hope Agenda — Lógica de interface (JavaScript puro)
   Versão de demonstração: não há back-end; nada é enviado nem armazenado.
   Os estilos que antes eram injetados por este arquivo agora ficam em styles.css.
   ========================================================================== */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    // Preferência do usuário por menos movimento (usada nas animações)
    const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ===== AVISOS (TOASTS) =====
    const regiaoAvisos = document.getElementById('toast-region');

    /** Exibe um aviso temporário. Usa textContent, evitando injeção de HTML. */
    function showNotification(message, type = 'info') {
        const aviso = document.createElement('div');
        aviso.className = 'notification notification-' + type;

        const conteudo = document.createElement('div');
        conteudo.className = 'notification-content';

        const texto = document.createElement('span');
        texto.className = 'notification-message';
        texto.textContent = message;

        const fechar = document.createElement('button');
        fechar.type = 'button';
        fechar.className = 'notification-close';
        fechar.setAttribute('aria-label', 'Fechar aviso');
        fechar.textContent = '\u00D7';

        conteudo.append(texto, fechar);
        aviso.appendChild(conteudo);
        regiaoAvisos.appendChild(aviso);

        function remover() {
            aviso.classList.remove('show');
            setTimeout(() => aviso.remove(), 300);
        }

        fechar.addEventListener('click', remover);
        requestAnimationFrame(() => aviso.classList.add('show'));
        setTimeout(remover, 5000);
    }

    // ===== MENU MOBILE =====
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');

    function setMenu(aberto) {
        navMenu.classList.toggle('open', aberto);
        navToggle.setAttribute('aria-expanded', String(aberto));
        navToggle.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    }

    navToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));

    // Fecha o menu com Esc, ao clicar fora ou ao ampliar a tela
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('open')) {
            setMenu(false);
            navToggle.focus();
        }
    });
    document.addEventListener('click', (e) => {
        if (navMenu.classList.contains('open') && !navMenu.contains(e.target) && !navToggle.contains(e.target)) {
            setMenu(false);
        }
    });
    window.matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

    // ===== ROLAGEM SUAVE ENTRE SEÇÕES =====
    document.querySelectorAll('.nav-link, .nav-logo').forEach((link) => {
        link.addEventListener('click', (e) => {
            const alvo = document.querySelector(link.getAttribute('href'));
            if (!alvo) return;
            e.preventDefault();
            alvo.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
            setMenu(false);
        });
    });

    // ===== CABEÇALHO E BOTÃO "VOLTAR AO TOPO" =====
    const header = document.getElementById('header');
    const voltarTopo = document.getElementById('back-to-top');

    function aoRolar() {
        header.classList.toggle('scrolled', window.scrollY > 20);
        voltarTopo.classList.toggle('show', window.scrollY > 300);
    }
    window.addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();

    voltarTopo.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: reduzMovimento ? 'auto' : 'smooth' });
    });

    // ===== BUSCA E FILTRO (sobre os estabelecimentos demonstrativos) =====
    const formBusca = document.getElementById('search-form');
    const campoBusca = document.getElementById('search-input');
    const cartoesCategoria = document.querySelectorAll('.category-card');
    const cartoesEmpresa = document.querySelectorAll('.business-card');
    const statusResultados = document.getElementById('results-status');
    let categoriaAtiva = '';

    /** Remove acentos e caixa para comparar textos em português. */
    function normalizar(texto) {
        return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    /** Aplica busca por texto e categoria sobre os cards da página. */
    function aplicarFiltros() {
        const termo = normalizar(campoBusca.value.trim());
        let visiveis = 0;

        cartoesEmpresa.forEach((card) => {
            const textoCard = normalizar(
                card.querySelector('h3').textContent + ' ' +
                card.dataset.location + ' ' +
                card.dataset.services.replace(/\|/g, ' ') + ' ' +
                card.dataset.category
            );
            const passaTexto = !termo || textoCard.includes(termo);
            const passaCategoria = !categoriaAtiva || card.dataset.category === categoriaAtiva;
            const mostrar = passaTexto && passaCategoria;
            card.hidden = !mostrar;
            if (mostrar) visiveis++;
        });

        statusResultados.textContent = visiveis === 0
            ? 'Nenhum estabelecimento demonstrativo encontrado para este filtro.'
            : visiveis + (visiveis === 1 ? ' estabelecimento demonstrativo exibido.' : ' estabelecimentos demonstrativos exibidos.');
        return visiveis;
    }

    formBusca.addEventListener('submit', (e) => {
        e.preventDefault();
        const total = aplicarFiltros();
        document.getElementById('estabelecimentos').scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth' });
        if (total === 0) showNotification('Nenhum resultado encontrado.', 'info');
    });

    cartoesCategoria.forEach((card) => {
        card.addEventListener('click', () => {
            const categoria = card.dataset.category;
            // Clicar novamente na categoria ativa limpa o filtro
            categoriaAtiva = categoriaAtiva === categoria ? '' : categoria;
            cartoesCategoria.forEach((c) => {
                const ativo = c.dataset.category === categoriaAtiva;
                c.classList.toggle('selected', ativo);
                c.setAttribute('aria-pressed', String(ativo));
            });
            aplicarFiltros();
        });
    });

    // ===== VALIDAÇÃO DE FORMULÁRIOS =====
    /** Valida os campos obrigatórios e exibe a mensagem junto de cada campo. */
    function validateForm(form) {
        let valido = true;
        let primeiroInvalido = null;

        form.querySelectorAll('input[required], select[required]').forEach((campo) => {
            limparErro(campo);
            let mensagem = '';

            if (campo.type === 'checkbox') {
                if (!campo.checked) mensagem = 'Este campo é obrigatório.';
            } else if (!campo.value.trim()) {
                mensagem = 'Preencha este campo.';
            } else if (!campo.checkValidity()) {
                mensagem = campo.validationMessage || 'Valor inválido.';
            } else if (campo.type === 'tel' && campo.value.replace(/\D/g, '').length < 10) {
                mensagem = 'Informe um telefone com DDD.';
            }

            if (mensagem) {
                mostrarErro(campo, mensagem);
                valido = false;
                if (!primeiroInvalido) primeiroInvalido = campo;
            }
        });

        if (primeiroInvalido) primeiroInvalido.focus();
        return valido;
    }

    function mostrarErro(campo, mensagem) {
        campo.classList.add('error');
        campo.setAttribute('aria-invalid', 'true');
        const aviso = document.createElement('span');
        aviso.className = 'field-error';
        aviso.id = campo.id + '-erro';
        aviso.textContent = mensagem;
        campo.setAttribute('aria-describedby', aviso.id);
        campo.parentElement.appendChild(aviso);
    }

    function limparErro(campo) {
        campo.classList.remove('error');
        campo.removeAttribute('aria-invalid');
        campo.removeAttribute('aria-describedby');
        const antigo = campo.parentElement.querySelector('.field-error');
        if (antigo) antigo.remove();
    }

    // ===== MÁSCARA DE TELEFONE =====
    function applyPhoneMask(input) {
        input.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, '').slice(0, 11);
            v = v.replace(/^(\d{2})(\d)/, '($1) $2');
            v = v.replace(/(\d{5})(\d{1,4})$/, '$1-$2');
            e.target.value = v;
        });
    }

    // ===== MODAIS (baseados em <dialog>: foco preso, Esc e fundo inertes nativos) =====
    let contadorModal = 0;

    /**
     * Cria um modal acessível.
     * @param {string} titulo   Título do modal.
     * @param {Node}   conteudo Corpo (formulário) já montado.
     * @param {Element} origem  Elemento que abriu o modal (recebe o foco ao fechar).
     */
    function abrirModal(titulo, conteudo, origem) {
        const dialogo = document.createElement('dialog');
        dialogo.className = 'modal';
        const idTitulo = 'modal-titulo-' + (++contadorModal);
        dialogo.setAttribute('aria-labelledby', idTitulo);

        const cabecalho = document.createElement('div');
        cabecalho.className = 'modal-header';
        const h2 = document.createElement('h2');
        h2.id = idTitulo;
        h2.textContent = titulo;
        const fechar = document.createElement('button');
        fechar.type = 'button';
        fechar.className = 'modal-close';
        fechar.setAttribute('aria-label', 'Fechar');
        fechar.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>';
        cabecalho.append(h2, fechar);

        const corpo = document.createElement('div');
        corpo.className = 'modal-body';
        corpo.appendChild(conteudo);

        dialogo.append(cabecalho, corpo);
        document.body.appendChild(dialogo);

        const fecharModal = () => dialogo.close();
        fechar.addEventListener('click', fecharModal);
        dialogo.querySelectorAll('.modal-cancel').forEach((b) => b.addEventListener('click', fecharModal));
        // Clique no fundo (fora da caixa) fecha o modal
        dialogo.addEventListener('click', (e) => { if (e.target === dialogo) fecharModal(); });
        dialogo.addEventListener('close', () => {
            dialogo.remove();
            if (origem && document.contains(origem)) origem.focus();
        });

        dialogo.showModal();
        return { dialogo, fecharModal };
    }

    /** Monta um campo de formulário com label associado. */
    function criarCampo(rotulo, atributos) {
        const grupo = document.createElement('div');
        grupo.className = 'form-group';
        const id = 'campo-' + (++contadorModal);
        const label = document.createElement('label');
        label.htmlFor = id;
        label.textContent = rotulo;
        const input = document.createElement('input');
        input.id = id;
        Object.entries(atributos).forEach(([k, v]) => input.setAttribute(k, v));
        grupo.append(label, input);
        return { grupo, input };
    }

    function criarSelect(rotulo, opcoes, placeholder) {
        const grupo = document.createElement('div');
        grupo.className = 'form-group';
        const id = 'campo-' + (++contadorModal);
        const label = document.createElement('label');
        label.htmlFor = id;
        label.textContent = rotulo;
        const select = document.createElement('select');
        select.id = id;
        select.required = true;
        const vazio = document.createElement('option');
        vazio.value = '';
        vazio.textContent = placeholder;
        select.appendChild(vazio);
        opcoes.forEach((o) => {
            const opt = document.createElement('option');
            opt.value = o;
            opt.textContent = o;
            select.appendChild(opt);
        });
        grupo.append(label, select);
        return { grupo, select };
    }

    function criarNota(texto) {
        const p = document.createElement('p');
        p.className = 'modal-note';
        p.textContent = texto;
        return p;
    }

    function criarAcoes(textoConfirmar) {
        const div = document.createElement('div');
        div.className = 'form-actions';
        div.innerHTML =
            '<button type="button" class="btn btn-outline modal-cancel">Cancelar</button>' +
            '<button type="submit" class="btn btn-primary"></button>';
        div.querySelector('[type="submit"]').textContent = textoConfirmar;
        return div;
    }

    function criarForm() {
        const form = document.createElement('form');
        form.className = 'booking-form';
        form.noValidate = true; // a validação é feita por validateForm, com mensagens próprias
        return form;
    }

    // ----- Login -----
    function openLoginModal(origem) {
        const form = criarForm();
        const email = criarCampo('E-mail', { type: 'email', required: '', placeholder: 'seu@email.com', autocomplete: 'email' });
        const senha = criarCampo('Senha', { type: 'password', required: '', autocomplete: 'current-password' });

        const troca = document.createElement('p');
        troca.className = 'form-switch';
        troca.append('Não tem uma conta? ');
        const botaoTroca = document.createElement('button');
        botaoTroca.type = 'button';
        botaoTroca.className = 'link-button';
        botaoTroca.textContent = 'Cadastre-se';
        troca.appendChild(botaoTroca);

        form.append(
            criarNota('Demonstração: o login ainda não é real. A autenticação será implementada com Django.'),
            email.grupo, senha.grupo, criarAcoes('Entrar'), troca
        );

        const { fecharModal } = abrirModal('Entrar na sua conta', form, origem);

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!validateForm(form)) return;
            fecharModal();
            showNotification('Login simulado. Nenhuma sessão foi criada (demonstração).', 'success');
        });
        botaoTroca.addEventListener('click', () => { fecharModal(); openRegisterModal(origem); });
    }

    // ----- Cadastro -----
    function openRegisterModal(origem) {
        const form = criarForm();
        const nome = criarCampo('Nome completo', { type: 'text', required: '', autocomplete: 'name' });
        const email = criarCampo('E-mail', { type: 'email', required: '', placeholder: 'seu@email.com', autocomplete: 'email' });
        const tel = criarCampo('Telefone', { type: 'tel', required: '', placeholder: '(00) 00000-0000', autocomplete: 'tel' });
        const senha = criarCampo('Senha', { type: 'password', required: '', minlength: '8', placeholder: 'Mínimo de 8 caracteres', autocomplete: 'new-password' });
        const confirma = criarCampo('Confirmar senha', { type: 'password', required: '', autocomplete: 'new-password' });
        applyPhoneMask(tel.input);

        // Aceite dos termos (as páginas de termos ainda não existem)
        const aceite = document.createElement('div');
        aceite.className = 'form-group form-inline';
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.id = 'campo-' + (++contadorModal);
        chk.required = true;
        const lbl = document.createElement('label');
        lbl.htmlFor = chk.id;
        lbl.textContent = 'Entendo que este cadastro é apenas uma demonstração.';
        aceite.append(chk, lbl);

        const troca = document.createElement('p');
        troca.className = 'form-switch';
        troca.append('Já tem uma conta? ');
        const botaoTroca = document.createElement('button');
        botaoTroca.type = 'button';
        botaoTroca.className = 'link-button';
        botaoTroca.textContent = 'Entrar';
        troca.appendChild(botaoTroca);

        form.append(
            criarNota('Demonstração: os dados informados não são enviados nem armazenados.'),
            nome.grupo, email.grupo, tel.grupo, senha.grupo, confirma.grupo, aceite,
            criarAcoes('Cadastrar'), troca
        );

        const { fecharModal } = abrirModal('Criar uma conta', form, origem);

        // Confere a confirmação de senha ao sair do campo
        confirma.input.addEventListener('blur', () => {
            limparErro(confirma.input);
            if (confirma.input.value && confirma.input.value !== senha.input.value) {
                mostrarErro(confirma.input, 'As senhas não coincidem.');
            }
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const okCampos = validateForm(form);
            if (okCampos && senha.input.value !== confirma.input.value) {
                limparErro(confirma.input);
                mostrarErro(confirma.input, 'As senhas não coincidem.');
                confirma.input.focus();
                return;
            }
            if (!okCampos) return;
            fecharModal();
            showNotification('Cadastro simulado. Nenhuma conta foi criada (demonstração).', 'success');
        });
        botaoTroca.addEventListener('click', () => { fecharModal(); openLoginModal(origem); });
    }

    // ----- Agendamento -----
    function openBookingModal(card, origem) {
        const nomeEstab = card.querySelector('h3').textContent;
        const servicos = card.dataset.services.split('|');
        const hoje = new Date();
        // Data mínima = hoje, no fuso local (formato AAAA-MM-DD)
        const minData = hoje.getFullYear() + '-' +
            String(hoje.getMonth() + 1).padStart(2, '0') + '-' +
            String(hoje.getDate()).padStart(2, '0');

        const form = criarForm();
        const servico = criarSelect('Serviço', servicos, 'Selecione um serviço');
        const data = criarCampo('Data', { type: 'date', required: '', min: minData });
        const horario = criarSelect('Horário', ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'], 'Selecione um horário');
        const nome = criarCampo('Nome completo', { type: 'text', required: '', autocomplete: 'name' });
        const tel = criarCampo('Telefone', { type: 'tel', required: '', placeholder: '(00) 00000-0000', autocomplete: 'tel' });
        const email = criarCampo('E-mail', { type: 'email', required: '', autocomplete: 'email' });
        applyPhoneMask(tel.input);

        form.append(
            criarNota('Demonstração: a disponibilidade é fictícia e o agendamento não é salvo.'),
            servico.grupo, data.grupo, horario.grupo, nome.grupo, tel.grupo, email.grupo,
            criarAcoes('Confirmar agendamento')
        );

        const { fecharModal } = abrirModal('Agendar — ' + nomeEstab, form, origem);

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!validateForm(form)) return;
            fecharModal();
            showNotification('Solicitação simulada para ' + nomeEstab + '. Nada foi salvo (demonstração).', 'success');
        });
    }

    // ===== BOTÕES QUE ABREM OS MODAIS (identificados por data-action) =====
    document.addEventListener('click', (e) => {
        const botao = e.target.closest('[data-action]');
        if (!botao) return;
        const acao = botao.dataset.action;

        if (acao === 'login' || acao === 'register') setMenu(false);
        if (acao === 'login') openLoginModal(botao);
        else if (acao === 'register') openRegisterModal(botao);
        else if (acao === 'book') openBookingModal(botao.closest('.business-card'), botao);
    });

    // ===== ANIMAÇÃO DE ENTRADA AO ROLAR (desativada com movimento reduzido) =====
    const elementosAnimados = document.querySelectorAll('.category-card, .business-card, .step-card, .roadmap-card');
    if (!reduzMovimento && 'IntersectionObserver' in window) {
        const observador = new IntersectionObserver((entradas) => {
            entradas.forEach((entrada) => {
                if (entrada.isIntersecting) {
                    entrada.target.classList.add('animate-in');
                    observador.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
        elementosAnimados.forEach((el) => { el.classList.add('reveal'); observador.observe(el); });
    }

    aplicarFiltros();
});
