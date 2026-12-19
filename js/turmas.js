/* ==========================================================
   ATENDIMENTO.JS
   Sistema Inclusão Escolar
   ========================================================== */

(function() {
        "use strict";

        const CONFIG = {
            pagina: "atendimento.html",
            tamanhoMaximoArquivoLocal: 2 * 1024 * 1024,
            tiposPermitidos: [
                "image/",
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/vnd.ms-excel",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "text/plain"
            ]
        };

        let atendimentoEmEdicao = null;
        let arquivosSelecionados = [];
        let anexosExistentes = [];

        /* ==========================================================
           UTILITÁRIOS
           ========================================================== */

        function escapar(valor) {
            if (
                window.Utils &&
                typeof Utils.escaparHTML === "function"
            ) {
                return Utils.escaparHTML(valor);
            }

            return String(valor || "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        function hoje() {
            if (
                window.Utils &&
                typeof Utils.dataAtual === "function"
            ) {
                return Utils.dataAtual();
            }

            const data = new Date();

            return [
                data.getFullYear(),
                String(data.getMonth() + 1).padStart(2, "0"),
                String(data.getDate()).padStart(2, "0")
            ].join("-");
        }

        function agora() {
            if (
                window.Storage &&
                typeof Storage.agora === "function"
            ) {
                return Storage.agora();
            }

            return new Date().toISOString();
        }

        function gerarIdAnexo() {
            if (
                window.Storage &&
                typeof Storage.gerarId === "function"
            ) {
                return Storage.gerarId("ANEXO");
            }

            return "ANEXO-" + Date.now() + "-" +
                Math.random().toString(36).substring(2, 8);
        }

        function obterSessao() {
            if (
                window.Acesso &&
                typeof Acesso.obterSessao === "function"
            ) {
                return Acesso.obterSessao();
            }

            if (
                window.Storage &&
                typeof Storage.getSessao === "function"
            ) {
                return Storage.getSessao();
            }

            return null;
        }

        function mostrarSucesso(mensagem) {
            if (
                window.UI &&
                typeof UI.sucesso === "function"
            ) {
                UI.sucesso(mensagem);
            } else {
                window.alert(mensagem);
            }
        }

        function mostrarErro(mensagem) {
            if (
                window.UI &&
                typeof UI.erro === "function"
            ) {
                UI.erro(mensagem);
            } else {
                window.alert(mensagem);
            }
        }

        function mostrarAviso(mensagem) {
            if (
                window.UI &&
                typeof UI.aviso === "function"
            ) {
                UI.aviso(mensagem);
            } else {
                window.alert(mensagem);
            }
        }

        function abrirModal(id) {
            if (
                window.UI &&
                typeof UI.abrirModal === "function"
            ) {
                UI.abrirModal(id);
                return;
            }

            const modal = document.getElementById(id);

            if (modal) {
                modal.classList.add("ativo");
                modal.classList.add("show");
            }
        }

        function fecharModal(id) {
            if (
                window.UI &&
                typeof UI.fecharModal === "function"
            ) {
                UI.fecharModal(id);
                return;
            }

            const modal = document.getElementById(id);

            if (modal) {
                modal.classList.remove("ativo");
                modal.classList.remove("show");
            }
        }

        async function confirmar(mensagem) {
            if (
                window.UI &&
                typeof UI.confirmar === "function"
            ) {
                return await UI.confirmar(mensagem);
            }

            return window.confirm(mensagem);
        }

        function obterListaAtendimentos() {
            if (!window.Storage ||
                !Storage.atendimentos ||
                typeof Storage.atendimentos.get !== "function"
            ) {
                throw new Error(
                    "O armazenamento de atendimentos não está disponível."
                );
            }

            const lista = Storage.atendimentos.get();

            return Array.isArray(lista) ? lista : [];
        }

        function obterAtendimento(id) {
            if (
                Storage.atendimentos &&
                typeof Storage.atendimentos.getOne === "function"
            ) {
                return Storage.atendimentos.getOne(id);
            }

            return obterListaAtendimentos().find(function(item) {
                return String(item.id) === String(id);
            }) || null;
        }

        function obterAluno(id) {
            if (!Storage.alunos ||
                typeof Storage.alunos.getOne !== "function"
            ) {
                return null;
            }

            return Storage.alunos.getOne(id);
        }

        /* ==========================================================
           INICIALIZAÇÃO
           ========================================================== */

        function inicializar() {
            const formulario = document.getElementById("formAtendimento");

            if (!formulario) {
                return;
            }

            configurarFormulario();
            configurarFiltros();
            configurarAnexos();

            carregarAlunos();
            carregarFiltrosAlunos();

            definirDataAtual();
            preencherProfissional();

            carregarHistorico();
            registrarAcessoPagina();
        }

        /* ==========================================================
           CONFIGURAR FORMULÁRIO
           ========================================================== */

        function configurarFormulario() {
            const formulario = document.getElementById("formAtendimento");

            if (formulario) {
                formulario.addEventListener("submit", salvar);
            }

            const cancelar = document.getElementById("cancelarAtendimento");

            if (cancelar) {
                cancelar.addEventListener("click", cancelarFormulario);
            }
        }

        function configurarFiltros() {
            const filtroAluno = document.getElementById("filtroAluno");
            const filtroData = document.getElementById("filtroData");
            const limpar = document.getElementById("limparFiltros");

            if (filtroAluno) {
                filtroAluno.addEventListener("change", carregarHistorico);
            }

            if (filtroData) {
                filtroData.addEventListener("change", carregarHistorico);
            }

            if (limpar) {
                limpar.addEventListener("click", limparFiltros);
            }
        }

        function configurarAnexos() {
            const campo = document.getElementById("anexos");

            if (campo) {
                campo.addEventListener("change", selecionarArquivos);
            }
        }

        /* ==========================================================
           CARREGAR ALUNOS
           ========================================================== */

        function carregarAlunos() {
            const select = document.getElementById("aluno");

            if (!select) {
                return;
            }

            const valorAtual = select.value;
            const alunos = Storage.alunos.get() || [];

            select.innerHTML = "";

            const opcaoInicial = document.createElement("option");
            opcaoInicial.value = "";
            opcaoInicial.textContent = "Selecione o aluno";
            select.appendChild(opcaoInicial);

            alunos.slice().sort(function(a, b) {
                return String(a.nome || "").localeCompare(
                    String(b.nome || ""),
                    "pt-BR"
                );
            }).forEach(function(aluno) {
                const option = document.createElement("option");

                option.value = aluno.id;
                option.textContent = aluno.nome || "Aluno sem nome";

                select.appendChild(option);
            });

            select.value = valorAtual;
        }

        function carregarFiltrosAlunos() {
            const select = document.getElementById("filtroAluno");

            if (!select) {
                return;
            }

            const valorAtual = select.value;
            const alunos = Storage.alunos.get() || [];

            select.innerHTML = "";

            const opcaoInicial = document.createElement("option");
            opcaoInicial.value = "";
            opcaoInicial.textContent = "Todos os alunos";
            select.appendChild(opcaoInicial);

            alunos.slice().sort(function(a, b) {
                return String(a.nome || "").localeCompare(
                    String(b.nome || ""),
                    "pt-BR"
                );
            }).forEach(function(aluno) {
                const option = document.createElement("option");

                option.value = aluno.id;
                option.textContent = aluno.nome || "Aluno sem nome";

                select.appendChild(option);
            });

            select.value = valorAtual;
        }

        /* ==========================================================
           DATA E PROFISSIONAL
           ========================================================== */

        function definirDataAtual() {
            const campo = document.getElementById("data");

            if (campo && !campo.value) {
                campo.value = hoje();
            }
        }

        function preencherProfissional() {
            const campo = document.getElementById("profissional");

            if (!campo || campo.value) {
                return;
            }

            const sessao = obterSessao();

            if (sessao && sessao.nome) {
                campo.value = sessao.nome;
            }
        }

        /* ==========================================================
           ANEXOS: SELEÇÃO E VALIDAÇÃO
           ========================================================== */

        function selecionarArquivos(evento) {
            const arquivos = Array.from(
                evento.target.files || []
            );

            if (!arquivos.length) {
                arquivosSelecionados = [];
                renderizarAnexosSelecionados();
                return;
            }

            const validos = [];

            arquivos.forEach(function(arquivo) {
                if (arquivo.size > CONFIG.tamanhoMaximoArquivoLocal) {
                    mostrarAviso(
                        'O arquivo "' + arquivo.name +
                        '" excede o limite provisório de 2 MB.'
                    );
                    return;
                }

                const tipoValido = CONFIG.tiposPermitidos.some(
                    function(tipo) {
                        if (tipo.endsWith("/")) {
                            return String(arquivo.type || "").startsWith(tipo);
                        }

                        return arquivo.type === tipo;
                    }
                );

                const extensaoValida =
                    /\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|xls|xlsx|txt)$/i
                    .test(arquivo.name);

                if (!tipoValido && !extensaoValida) {
                    mostrarAviso(
                        'O arquivo "' + arquivo.name +
                        '" não possui um formato permitido.'
                    );
                    return;
                }

                validos.push(arquivo);
            });

            arquivosSelecionados = validos;
            renderizarAnexosSelecionados();

            /*
             * Se algum arquivo foi recusado, o input continua
             * contendo a seleção original. A aplicação utiliza
             * arquivosSelecionados como fonte dos arquivos válidos.
             */
        }

        function renderizarAnexosSelecionados() {
            const container = document.getElementById("listaAnexos");

            if (!container) {
                return;
            }

            container.innerHTML = "";

            arquivosSelecionados.forEach(function(arquivo, indice) {
                const item = document.createElement("div");
                item.className = "anexo-preview";

                const informacoes = document.createElement("div");
                informacoes.className = "anexo-info";

                const nome = document.createElement("strong");
                nome.textContent = arquivo.name;

                const tamanho = document.createElement("small");
                tamanho.textContent = formatarTamanho(arquivo.size);

                const remover = document.createElement("button");
                remover.type = "button";
                remover.className = "btn btn-sm btn-danger";
                remover.textContent = "×";
                remover.title = "Remover arquivo";

                remover.addEventListener("click", function() {
                    removerAnexo(indice);
                });

                informacoes.appendChild(nome);
                informacoes.appendChild(tamanho);

                item.appendChild(informacoes);
                item.appendChild(remover);

                container.appendChild(item);
            });
        }

        function removerAnexo(indice) {
            if (
                indice < 0 ||
                indice >= arquivosSelecionados.length
            ) {
                return;
            }

            arquivosSelecionados.splice(indice, 1);
            renderizarAnexosSelecionados();

            const campo = document.getElementById("anexos");

            if (campo) {
                campo.value = "";
            }
        }

        function formatarTamanho(bytes) {
            if (
                window.Utils &&
                typeof Utils.formatarTamanhoArquivo === "function"
            ) {
                return Utils.formatarTamanhoArquivo(bytes);
            }

            if (bytes < 1024 * 1024) {
                return (bytes / 1024).toFixed(1) + " KB";
            }

            return (bytes / (1024 * 1024)).toFixed(2) + " MB";
        }

        /* ==========================================================
           CONVERTER ARQUIVOS PARA BASE64
           ========================================================== */

        async function prepararAnexos() {
            const anexos = [];

            for (const arquivo of arquivosSelecionados) {
                const base64 = await converterArquivoBase64(arquivo);

                anexos.push({
                    id: gerarIdAnexo(),
                    nome: arquivo.name,
                    nomeArquivo: arquivo.name,
                    tipo: arquivo.type || "application/octet-stream",
                    tamanho: arquivo.size,
                    data: agora(),
                    base64: base64
                });
            }

            return anexos;
        }

        function converterArquivoBase64(arquivo) {
            return new Promise(function(resolve, reject) {
                const leitor = new FileReader();

                leitor.onload = function() {
                    resolve(leitor.result);
                };

                leitor.onerror = function() {
                    reject(leitor.error || new Error(
                        "Não foi possível ler o arquivo."
                    ));
                };

                leitor.readAsDataURL(arquivo);
            });
        }

        /* ==========================================================
           VALIDAÇÃO
           ========================================================== */

        function validarFormulario() {
            const aluno = document.getElementById("aluno");
            const data = document.getElementById("data");
            const profissional = document.getElementById("profissional");
            const inicio = document.getElementById("horaInicio");
            const fim = document.getElementById("horaFim");
            const descricao = document.getElementById("descricao");

            const alunoId = aluno ? aluno.value : "";
            const dataValor = data ? data.value : "";
            const profissionalValor = profissional ?
                profissional.value.trim() :
                "";
            const inicioValor = inicio ? inicio.value : "";
            const fimValor = fim ? fim.value : "";
            const descricaoValor = descricao ?
                descricao.value.trim() :
                "";

            if (!alunoId) {
                mostrarErro("Selecione o aluno.");
                return false;
            }

            if (!dataValor) {
                mostrarErro("Informe a data do atendimento.");
                return false;
            }

            if (!profissionalValor) {
                mostrarErro("Informe o profissional responsável.");
                return false;
            }

            if (!inicioValor) {
                mostrarErro("Informe o horário de início.");
                return false;
            }

            if (!fimValor) {
                mostrarErro("Informe o horário de término.");
                return false;
            }

            if (fimValor <= inicioValor) {
                mostrarErro(
                    "O horário de término deve ser posterior ao horário de início."
                );
                return false;
            }

            if (!descricaoValor) {
                mostrarErro("Informe a descrição do atendimento.");
                return false;
            }

            return true;
        }

        /* ==========================================================
           AUDITORIA
           ========================================================== */

        function registrarAuditoria(metodo, dados) {
            if (!window.Auditoria ||
                typeof Auditoria[metodo] !== "function"
            ) {
                if (
                    window.Logs &&
                    typeof Logs.registrar === "function"
                ) {
                    Logs.registrar({
                        tipo: metodo.toUpperCase(),
                        entidade: "ATENDIMENTO",
                        acao: dados.acao || metodo,
                        registroId: dados.registroId || "",
                        detalhes: dados.detalhes || {}
                    });
                }

                return;
            }

            try {
                Auditoria[metodo](dados);
            } catch (erro) {
                console.error("Erro ao registrar auditoria:", erro);
            }
        }

        /* ==========================================================
           SALVAR OU ATUALIZAR
           ========================================================== */

        async function salvar(evento) {
            evento.preventDefault();

            if (!validarFormulario()) {
                return;
            }

            const sessao = obterSessao();

            if (!sessao) {
                mostrarErro(
                    "Sua sessão expirou. Faça login novamente."
                );
                abrirModal("modalAcesso");
                return;
            }

            const botao = document.getElementById("salvarAtendimento");

            try {
                if (botao) {
                    botao.disabled = true;
                    botao.textContent = "Salvando...";
                }

                const alunoCampo = document.getElementById("aluno");
                const dataCampo = document.getElementById("data");
                const profissionalCampo =
                    document.getElementById("profissional");
                const inicioCampo = document.getElementById("horaInicio");
                const fimCampo = document.getElementById("horaFim");
                const descricaoCampo = document.getElementById("descricao");

                const dados = {
                    alunoId: alunoCampo ? alunoCampo.value : "",
                    data: dataCampo ? dataCampo.value : "",
                    profissional: profissionalCampo ?
                        profissionalCampo.value.trim() :
                        "",
                    horaInicio: inicioCampo ? inicioCampo.value : "",
                    horaFim: fimCampo ? fimCampo.value : "",
                    descricao: descricaoCampo ?
                        descricaoCampo.value.trim() :
                        "",
                    atualizadoEm: agora()
                };

                /*
                 * Preserva os anexos já salvos e adiciona os novos.
                 */
                const novosAnexos = await prepararAnexos();

                dados.anexos = anexosExistentes.concat(novosAnexos);

                let resultado;
                let registroId;

                if (atendimentoEmEdicao) {
                    registroId = atendimentoEmEdicao;

                    resultado = Storage.atendimentos.update(
                        atendimentoEmEdicao,
                        dados
                    );

                    registrarAuditoria("alterar", {
                        tipo: "ALTERACAO_ATENDIMENTO",
                        entidade: "ATENDIMENTO",
                        registroId: registroId,
                        acao: "Alterou atendimento",
                        detalhes: {
                            alunoId: dados.alunoId,
                            data: dados.data,
                            profissional: dados.profissional,
                            quantidadeAnexos: dados.anexos.length
                        }
                    });

                    mostrarSucesso(
                        "Atendimento alterado com sucesso."
                    );
                } else {
                    dados.criadoEm = agora();

                    resultado = Storage.atendimentos.add(dados);

                    if (resultado && typeof resultado === "object") {
                        registroId = resultado.id || "";
                    } else if (
                        typeof resultado === "string" ||
                        typeof resultado === "number"
                    ) {
                        registroId = resultado;
                    }

                    registrarAuditoria("criar", {
                        tipo: "CRIACAO_ATENDIMENTO",
                        entidade: "ATENDIMENTO",
                        registroId: registroId,
                        acao: "Cadastrou atendimento",
                        detalhes: {
                            alunoId: dados.alunoId,
                            data: dados.data,
                            profissional: dados.profissional,
                            quantidadeAnexos: dados.anexos.length
                        }
                    });

                    mostrarSucesso(
                        "Atendimento cadastrado com sucesso."
                    );
                }

                /*
                 * Registra anexos novos separadamente.
                 */
                novosAnexos.forEach(function(anexo) {
                    registrarAuditoria("anexo", {
                        entidade: "ATENDIMENTO",
                        registroId: registroId,
                        acao: "Anexou arquivo ao atendimento",
                        detalhes: {
                            nomeArquivo: anexo.nome,
                            tamanho: anexo.tamanho,
                            tipo: anexo.tipo
                        }
                    });
                });

                limparFormulario();
                carregarHistorico();
                carregarResumoPagina();

            } catch (erro) {
                console.error("Erro ao salvar atendimento:", erro);

                registrarAuditoria("erro", {
                    entidade: "ATENDIMENTO",
                    acao: "Erro ao salvar atendimento",
                    detalhes: erro.message || String(erro)
                });

                mostrarErro(
                    erro.message ||
                    "Não foi possível salvar o atendimento."
                );

            } finally {
                if (botao) {
                    botao.disabled = false;
                    botao.textContent = atendimentoEmEdicao ?
                        "Atualizar atendimento" :
                        "Salvar atendimento";
                }
            }
        }

        /* ==========================================================
           LIMPAR FORMULÁRIO
           ========================================================== */

        function limparFormulario() {
            const formulario = document.getElementById("formAtendimento");

            if (formulario) {
                formulario.reset();
            }

            atendimentoEmEdicao = null;
            arquivosSelecionados = [];
            anexosExistentes = [];

            const lista = document.getElementById("listaAnexos");

            if (lista) {
                lista.innerHTML = "";
            }

            const campoAnexos = document.getElementById("anexos");

            if (campoAnexos) {
                campoAnexos.value = "";
            }

            definirDataAtual();
            preencherProfissional();

            const botao = document.getElementById("salvarAtendimento");

            if (botao) {
                botao.textContent = "Salvar atendimento";
                botao.disabled = false;
            }
        }

        function cancelarFormulario() {
            limparFormulario();
        }

        /* ==========================================================
           HISTÓRICO
           ========================================================== */

        function carregarHistorico() {
            const container = document.getElementById("listaAtendimentos");

            if (!container) {
                return;
            }

            try {
                const filtroAluno = document.getElementById("filtroAluno");
                const filtroData = document.getElementById("filtroData");

                const alunoId = filtroAluno ? filtroAluno.value : "";
                const dataFiltro = filtroData ? filtroData.value : "";

                let atendimentos = obterListaAtendimentos();

                if (alunoId) {
                    atendimentos = atendimentos.filter(function(item) {
                        return String(item.alunoId) === String(alunoId);
                    });
                }

                if (dataFiltro) {
                    atendimentos = atendimentos.filter(function(item) {
                        return item.data === dataFiltro;
                    });
                }

                atendimentos.sort(function(a, b) {
                    const dataA = String(a.data || "") + " " +
                        String(a.horaInicio || "");

                    const dataB = String(b.data || "") + " " +
                        String(b.horaInicio || "");

                    return dataB.localeCompare(dataA);
                });

                if (!atendimentos.length) {
                    container.innerHTML = `
                    <div class="estado-vazio">
                        <div class="estado-vazio-icone">📋</div>
                        <h3>Nenhum atendimento encontrado</h3>
                        <p>Os atendimentos cadastrados aparecerão aqui.</p>
                    </div>
                `;

                    return;
                }

                container.innerHTML = atendimentos.map(
                    renderizarAtendimento
                ).join("");

            } catch (erro) {
                console.error("Erro ao carregar histórico:", erro);

                container.innerHTML = `
                <div class="estado-vazio">
                    <h3>Não foi possível carregar os atendimentos</h3>
                    <p>Verifique o armazenamento e tente novamente.</p>
                </div>
            `;
            }
        }

        function renderizarAtendimento(atendimento) {
            const aluno = obterAluno(atendimento.alunoId);

            const nomeAluno = aluno && aluno.nome ?
                aluno.nome :
                (atendimento.alunoNome || "Aluno não encontrado");

            const anexos = Array.isArray(atendimento.anexos) ?
                atendimento.anexos :
                [];

            const idSeguro = escapar(atendimento.id);

            return `
            <article class="card atendimento-card"
                data-id="${idSeguro}">

                <div class="atendimento-cabecalho">
                    <div>
                        <h3>${escapar(nomeAluno)}</h3>
                        <span class="badge badge-info">
                            ${escapar(formatarData(atendimento.data))}
                        </span>
                    </div>

                    <div class="acoes-tabela">
                        <button type="button"
                            class="btn btn-sm btn-outline"
                            data-acao="editar"
                            data-id="${idSeguro}">
                            Editar
                        </button>

                        <button type="button"
                            class="btn btn-sm btn-danger"
                            data-acao="excluir"
                            data-id="${idSeguro}">
                            Excluir
                        </button>
                    </div>
                </div>

                <div class="atendimento-info">
                    <div>
                        <strong>Profissional</strong>
                        <span>${escapar(atendimento.profissional || "-")}</span>
                    </div>

                    <div>
                        <strong>Horário</strong>
                        <span>
                            ${escapar(atendimento.horaInicio || "--:--")}
                            às
                            ${escapar(atendimento.horaFim || "--:--")}
                        </span>
                    </div>

                    <div>
                        <strong>Anexos</strong>
                        <span>📎 ${anexos.length}</span>
                    </div>
                </div>

                <div class="atendimento-descricao">
                    <strong>Descrição</strong>
                    <p>${escapar(atendimento.descricao || "Sem descrição.")}</p>
                </div>

                ${renderizarAnexosSalvos(anexos)}
            </article>
        `;
        }

        function renderizarAnexosSalvos(anexos) {
            if (!Array.isArray(anexos) || !anexos.length) {
                return "";
            }

            return `
            <div class="atendimento-anexos">
                <strong>Arquivos anexados</strong>

                <div class="lista-anexos-salvos">
                    ${anexos.map(function (anexo) {
                        const nome = anexo.nome ||
                            anexo.nomeArquivo ||
                            "Arquivo";

                        const imagem = String(anexo.tipo || "")
                            .startsWith("image/");

                        const podeExibirImagem =
                            imagem &&
                            typeof anexo.base64 === "string" &&
                            anexo.base64.indexOf("data:image/") === 0;

                        return `
                            <div class="anexo-salvo">
                                ${
                                    podeExibirImagem
                                        ? `<img src="${anexo.base64}"
                                            alt="${escapar(nome)}">`
                                        : `<span>📎</span>`
                                }

                                <span>${escapar(nome)}</span>
                            </div>
                        `;
                    }).join("")}
                </div>
            </div>
        `;
    }

    function formatarData(data) {
        if (
            window.Utils &&
            typeof Utils.formatarData === "function"
        ) {
            return Utils.formatarData(data);
        }

        if (!data) {
            return "-";
        }

        const valor = new Date(data + "T00:00:00");

        if (Number.isNaN(valor.getTime())) {
            return data;
        }

        return valor.toLocaleDateString("pt-BR");
    }

    /* ==========================================================
       AÇÕES DO HISTÓRICO
       ========================================================== */

    function configurarAcoesHistorico() {
        const container = document.getElementById("listaAtendimentos");

        if (!container || container.dataset.acoesConfiguradas === "true") {
            return;
        }

        container.dataset.acoesConfiguradas = "true";

        container.addEventListener("click", function (evento) {
            const botao = evento.target.closest("button[data-acao]");

            if (!botao) {
                return;
            }

            const id = botao.getAttribute("data-id");
            const acao = botao.getAttribute("data-acao");

            if (acao === "editar") {
                editar(id);
            } else if (acao === "excluir") {
                excluir(id);
            }
        });
    }

    /* ==========================================================
       EDITAR
       ========================================================== */

    function editar(id) {
        const atendimento = obterAtendimento(id);

        if (!atendimento) {
            mostrarErro("Atendimento não encontrado.");
            return;
        }

        atendimentoEmEdicao = id;

        const aluno = document.getElementById("aluno");
        const data = document.getElementById("data");
        const profissional = document.getElementById("profissional");
        const inicio = document.getElementById("horaInicio");
        const fim = document.getElementById("horaFim");
        const descricao = document.getElementById("descricao");

        if (aluno) {
            aluno.value = atendimento.alunoId || "";
        }

        if (data) {
            data.value = atendimento.data || "";
        }

        if (profissional) {
            profissional.value = atendimento.profissional || "";
        }

        if (inicio) {
            inicio.value = atendimento.horaInicio || "";
        }

        if (fim) {
            fim.value = atendimento.horaFim || "";
        }

        if (descricao) {
            descricao.value = atendimento.descricao || "";
        }

        /*
         * Preserva os anexos antigos ao editar.
         * Novos arquivos serão adicionados ao salvar.
         */
        anexosExistentes = Array.isArray(atendimento.anexos)
            ? atendimento.anexos.slice()
            : [];

        arquivosSelecionados = [];

        const lista = document.getElementById("listaAnexos");

        if (lista) {
            lista.innerHTML = renderizarAnexosSalvos(anexosExistentes);
        }

        const botao = document.getElementById("salvarAtendimento");

        if (botao) {
            botao.textContent = "Atualizar atendimento";
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    /* ==========================================================
       EXCLUIR
       ========================================================== */

    async function excluir(id) {
        const atendimento = obterAtendimento(id);

        if (!atendimento) {
            mostrarErro("Atendimento não encontrado.");
            return;
        }

        const confirmou = await confirmar(
            "Deseja realmente excluir este atendimento?"
        );

        if (!confirmou) {
            return;
        }

        try {
            Storage.atendimentos.remove(id);

            registrarAuditoria("excluir", {
                tipo: "EXCLUSAO_ATENDIMENTO",
                entidade: "ATENDIMENTO",
                registroId: id,
                acao: "Excluiu atendimento",
                detalhes: {
                    alunoId: atendimento.alunoId,
                    data: atendimento.data,
                    profissional: atendimento.profissional
                }
            });

            carregarHistorico();
            carregarResumoPagina();

            mostrarSucesso("Atendimento excluído com sucesso.");

        } catch (erro) {
            console.error("Erro ao excluir atendimento:", erro);

            registrarAuditoria("erro", {
                entidade: "ATENDIMENTO",
                registroId: id,
                acao: "Erro ao excluir atendimento",
                detalhes: erro.message || String(erro)
            });

            mostrarErro(
                "Não foi possível excluir o atendimento."
            );
        }
    }

    /* ==========================================================
       FILTROS
       ========================================================== */

    function limparFiltros() {
        const aluno = document.getElementById("filtroAluno");
        const data = document.getElementById("filtroData");

        if (aluno) {
            aluno.value = "";
        }

        if (data) {
            data.value = "";
        }

        carregarHistorico();
    }

    /* ==========================================================
       RESUMO E AUDITORIA DE ACESSO
       ========================================================== */

    function carregarResumoPagina() {
        if (
            window.App &&
            typeof App.atualizarResumo === "function"
        ) {
            App.atualizarResumo();
        }
    }

    function registrarAcessoPagina() {
        configurarAcoesHistorico();

        if (
            window.Logs &&
            typeof Logs.acessoPagina === "function"
        ) {
            Logs.acessoPagina(
                CONFIG.pagina,
                "Acessou a tela de atendimentos"
            );
        }
    }

    /* ==========================================================
       API PÚBLICA
       ========================================================== */

    const Atendimento = {
        CONFIG: CONFIG,
        inicializar: inicializar,
        carregarAlunos: carregarAlunos,
        carregarFiltrosAlunos: carregarFiltrosAlunos,
        carregarHistorico: carregarHistorico,
        selecionarArquivos: selecionarArquivos,
        removerAnexo: removerAnexo,
        editar: editar,
        excluir: excluir,
        salvar: salvar,
        limparFormulario: limparFormulario,
        cancelarFormulario: cancelarFormulario,
        limparFiltros: limparFiltros
    };

    window.Atendimento = Atendimento;

    /* ==========================================================
       INICIALIZAÇÃO AUTOMÁTICA
       ========================================================== */

    function iniciarModulo() {
        if (document.getElementById("formAtendimento")) {
            inicializar();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciarModulo);
    } else {
        iniciarModulo();
    }

})();