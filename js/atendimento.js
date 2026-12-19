(function() {
    "use strict";

    var Atendimento = {};
    var atendimentoEmEdicao = null;
    var arquivosSelecionados = [];
    var anexosExistentes = [];

    var LIMITE_ARQUIVO = 2 * 1024 * 1024;

    function elemento(id) {
        return document.getElementById(id);
    }

    function valor(id) {
        var campo = elemento(id);
        return campo ? campo.value : "";
    }

    function definirValor(id, novoValor) {
        var campo = elemento(id);

        if (campo) {
            campo.value = novoValor == null ? "" : novoValor;
        }
    }

    function escapar(texto) {
        return String(texto == null ? "" : texto)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function dataAtual() {
        var data = new Date();
        var ano = data.getFullYear();
        var mes = String(data.getMonth() + 1).padStart(2, "0");
        var dia = String(data.getDate()).padStart(2, "0");

        return ano + "-" + mes + "-" + dia;
    }

    function dataHoraAtual() {
        return new Date().toISOString();
    }

    function notificar(mensagem, tipo) {
        if (typeof UI !== "undefined") {
            if (tipo === "erro" && typeof UI.erro === "function") {
                UI.erro(mensagem);
                return;
            }

            if (tipo === "aviso" && typeof UI.aviso === "function") {
                UI.aviso(mensagem);
                return;
            }

            if (tipo !== "erro" && typeof UI.sucesso === "function") {
                UI.sucesso(mensagem);
                return;
            }
        }

        window.alert(mensagem);
    }

    function obterListaAlunos() {
        if (
            typeof Storage === "undefined" ||
            !Storage.alunos ||
            typeof Storage.alunos.get !== "function"
        ) {
            throw new Error("O módulo Storage.alunos não está disponível.");
        }

        var alunos = Storage.alunos.get();
        return Array.isArray(alunos) ? alunos : [];
    }

    function obterListaAtendimentos() {
        if (
            typeof Storage === "undefined" ||
            !Storage.atendimentos ||
            typeof Storage.atendimentos.get !== "function"
        ) {
            throw new Error(
                "O módulo Storage.atendimentos não está disponível."
            );
        }

        var atendimentos = Storage.atendimentos.get();
        return Array.isArray(atendimentos) ? atendimentos : [];
    }

    function buscarAtendimento(id) {
        if (
            Storage.atendimentos &&
            typeof Storage.atendimentos.getOne === "function"
        ) {
            return Storage.atendimentos.getOne(id);
        }

        var lista = obterListaAtendimentos();
        var i;

        for (i = 0; i < lista.length; i++) {
            if (String(lista[i].id) === String(id)) {
                return lista[i];
            }
        }

        return null;
    }

    function buscarAluno(id) {
        var alunos = obterListaAlunos();
        var i;

        for (i = 0; i < alunos.length; i++) {
            if (String(alunos[i].id) === String(id)) {
                return alunos[i];
            }
        }

        return null;
    }

    function preencherSelectAlunos(idSelect, textoInicial) {
        var select = elemento(idSelect);

        if (!select) {
            return;
        }

        var valorAnterior = select.value;
        var alunos = obterListaAlunos();

        alunos.sort(function(a, b) {
            return String(a.nome || "").localeCompare(
                String(b.nome || ""),
                "pt-BR"
            );
        });

        select.innerHTML = "";

        var opcaoInicial = document.createElement("option");
        opcaoInicial.value = "";
        opcaoInicial.textContent = textoInicial;
        select.appendChild(opcaoInicial);

        alunos.forEach(function(aluno) {
            var opcao = document.createElement("option");
            opcao.value = aluno.id;
            opcao.textContent = aluno.nome || "Aluno sem nome";
            select.appendChild(opcao);
        });

        select.value = valorAnterior;
    }

    function preencherProfissional() {
        var campo = elemento("profissional");

        if (!campo || campo.value) {
            return;
        }

        var sessao = null;

        if (
            typeof Storage !== "undefined" &&
            typeof Storage.getSessao === "function"
        ) {
            sessao = Storage.getSessao();
        }

        if (sessao && sessao.nome) {
            campo.value = sessao.nome;
        }
    }

    function inicializarData() {
        var campo = elemento("data");

        if (campo && !campo.value) {
            campo.value = dataAtual();
        }
    }

    function converterArquivo(arquivo) {
        return new Promise(function(resolve, reject) {
            var leitor = new FileReader();

            leitor.onload = function() {
                resolve(leitor.result);
            };

            leitor.onerror = function() {
                reject(new Error("Não foi possível ler o arquivo."));
            };

            leitor.readAsDataURL(arquivo);
        });
    }

    function selecionarArquivos(evento) {
        var arquivos = Array.prototype.slice.call(
            evento.target.files || []
        );

        arquivosSelecionados = [];

        arquivos.forEach(function(arquivo) {
            if (arquivo.size > LIMITE_ARQUIVO) {
                notificar(
                    "O arquivo " + arquivo.name +
                    " ultrapassa o limite de 2 MB.",
                    "aviso"
                );
                return;
            }

            arquivosSelecionados.push(arquivo);
        });

        renderizarAnexos();
    }

    function renderizarAnexos() {
        var lista = elemento("listaAnexos");

        if (!lista) {
            return;
        }

        lista.innerHTML = "";

        arquivosSelecionados.forEach(function(arquivo, indice) {
            var item = document.createElement("div");
            item.className = "anexo-preview";

            var nome = document.createElement("span");
            nome.textContent = arquivo.name;

            var tamanho = document.createElement("small");
            tamanho.textContent =
                (arquivo.size / 1024).toFixed(1) + " KB";

            var remover = document.createElement("button");
            remover.type = "button";
            remover.textContent = "Remover";
            remover.className = "btn btn-sm btn-danger";

            remover.addEventListener("click", function() {
                removerAnexo(indice);
            });

            item.appendChild(nome);
            item.appendChild(tamanho);
            item.appendChild(remover);

            lista.appendChild(item);
        });

        anexosExistentes.forEach(function(anexo) {
            var item = document.createElement("div");
            item.className = "anexo-salvo";

            var nome = document.createElement("span");
            nome.textContent =
                anexo.nome || anexo.nomeArquivo || "Arquivo anexado";

            var remover = document.createElement("button");
            remover.type = "button";
            remover.textContent = "Remover anexo salvo";
            remover.className = "btn btn-sm btn-danger";

            remover.addEventListener("click", function() {
                removerAnexoSalvo(anexo.id);
            });

            item.appendChild(nome);
            item.appendChild(remover);
            lista.appendChild(item);
        });
    }

    function removerAnexo(indice) {
        if (indice < 0 || indice >= arquivosSelecionados.length) {
            return;
        }

        arquivosSelecionados.splice(indice, 1);

        var campo = elemento("anexos");
        if (campo) {
            campo.value = "";
        }

        renderizarAnexos();
    }

    function removerAnexoSalvo(id) {
        anexosExistentes = anexosExistentes.filter(function(anexo) {
            return String(anexo.id) !== String(id);
        });

        renderizarAnexos();
    }

    function validar() {
        if (!valor("aluno")) {
            notificar("Selecione um aluno.", "erro");
            return false;
        }

        if (!valor("data")) {
            notificar("Informe a data do atendimento.", "erro");
            return false;
        }

        if (!valor("profissional").trim()) {
            notificar("Informe o profissional responsável.", "erro");
            return false;
        }

        if (!valor("horaInicio") || !valor("horaFim")) {
            notificar("Informe o horário de início e término.", "erro");
            return false;
        }

        if (valor("horaFim") <= valor("horaInicio")) {
            notificar(
                "O horário de término deve ser posterior ao início.",
                "erro"
            );
            return false;
        }

        if (!valor("descricao").trim()) {
            notificar("Informe a descrição do atendimento.", "erro");
            return false;
        }

        return true;
    }

    function registrarAuditoria(acao, id, dados) {
        if (
            typeof Logs !== "undefined" &&
            typeof Logs.adicionar === "function"
        ) {
            Logs.adicionar({
                acao: acao,
                entidade: "ATENDIMENTO",
                registroId: id,
                detalhes: dados,
                data: dataHoraAtual()
            });
        }
    }

    async function salvar(evento) {
        if (evento) {
            evento.preventDefault();
        }

        if (!validar()) {
            return;
        }

        var botao = elemento("salvarAtendimento");

        try {
            if (botao) {
                botao.disabled = true;
                botao.textContent = "Salvando...";
            }

            var anexosNovos = [];

            for (var i = 0; i < arquivosSelecionados.length; i++) {
                var arquivo = arquivosSelecionados[i];
                var base64 = await converterArquivo(arquivo);

                anexosNovos.push({
                    id: "anexo-" + Date.now() + "-" + i,
                    nome: arquivo.name,
                    nomeArquivo: arquivo.name,
                    tipo: arquivo.type || "application/octet-stream",
                    tamanho: arquivo.size,
                    base64: base64,
                    data: dataHoraAtual()
                });
            }

            var dados = {
                alunoId: valor("aluno"),
                data: valor("data"),
                profissional: valor("profissional").trim(),
                horaInicio: valor("horaInicio"),
                horaFim: valor("horaFim"),
                descricao: valor("descricao").trim(),
                anexos: anexosExistentes.concat(anexosNovos),
                atualizadoEm: dataHoraAtual()
            };

            var resultado;

            if (atendimentoEmEdicao !== null) {
                resultado = Storage.atendimentos.update(
                    atendimentoEmEdicao,
                    dados
                );

                if (resultado === false) {
                    throw new Error("O atendimento não foi atualizado.");
                }

                registrarAuditoria(
                    "ATUALIZAR_ATENDIMENTO",
                    atendimentoEmEdicao,
                    dados
                );

                notificar("Atendimento atualizado com sucesso.");
            } else {
                dados.criadoEm = dataHoraAtual();

                resultado = Storage.atendimentos.add(dados);

                if (resultado === false || resultado == null) {
                    throw new Error("Não foi possível cadastrar o atendimento.");
                }

                registrarAuditoria(
                    "CRIAR_ATENDIMENTO",
                    resultado.id || "",
                    dados
                );

                notificar("Atendimento cadastrado com sucesso.");
            }

            limparFormulario();
            carregarHistorico();

        } catch (erro) {
            console.error("Erro ao salvar atendimento:", erro);
            notificar(
                erro.message || "Ocorreu um erro ao salvar.",
                "erro"
            );
        } finally {
            if (botao) {
                botao.disabled = false;
                botao.textContent = atendimentoEmEdicao !== null ?
                    "Atualizar atendimento" :
                    "Salvar atendimento";
            }
        }
    }

    function limparFormulario() {
        var formulario = elemento("formAtendimento");

        if (formulario) {
            formulario.reset();
        }

        atendimentoEmEdicao = null;
        arquivosSelecionados = [];
        anexosExistentes = [];

        var lista = elemento("listaAnexos");
        if (lista) {
            lista.innerHTML = "";
        }

        var campoAnexos = elemento("anexos");
        if (campoAnexos) {
            campoAnexos.value = "";
        }

        inicializarData();
        preencherProfissional();

        var botao = elemento("salvarAtendimento");
        if (botao) {
            botao.textContent = "Salvar atendimento";
        }
    }

    function editar(id) {
        var atendimento = buscarAtendimento(id);

        if (!atendimento) {
            notificar("Atendimento não encontrado.", "erro");
            return;
        }

        atendimentoEmEdicao = atendimento.id;
        arquivosSelecionados = [];

        anexosExistentes = Array.isArray(atendimento.anexos) ?
            atendimento.anexos.slice() :
            [];

        definirValor("aluno", atendimento.alunoId || atendimento.aluno);
        definirValor("data", atendimento.data);
        definirValor("profissional", atendimento.profissional);
        definirValor("horaInicio", atendimento.horaInicio);
        definirValor("horaFim", atendimento.horaFim);
        definirValor("descricao", atendimento.descricao);

        var campoAnexos = elemento("anexos");
        if (campoAnexos) {
            campoAnexos.value = "";
        }

        renderizarAnexos();

        var botao = elemento("salvarAtendimento");
        if (botao) {
            botao.textContent = "Atualizar atendimento";
        }

        window.scrollTo(0, 0);
    }

    function excluir(id) {
        var atendimento = buscarAtendimento(id);

        if (!atendimento) {
            notificar("Atendimento não encontrado.", "erro");
            return;
        }

        if (!window.confirm("Deseja realmente excluir este atendimento?")) {
            return;
        }

        try {
            var resultado = Storage.atendimentos.remove(id);

            if (resultado === false) {
                throw new Error("Não foi possível excluir o atendimento.");
            }

            registrarAuditoria("EXCLUIR_ATENDIMENTO", id, {
                alunoId: atendimento.alunoId,
                data: atendimento.data
            });

            carregarHistorico();
            notificar("Atendimento excluído com sucesso.");

        } catch (erro) {
            console.error("Erro ao excluir:", erro);
            notificar(
                erro.message || "Erro ao excluir atendimento.",
                "erro"
            );
        }
    }

    function formatarData(data) {
        if (!data) {
            return "-";
        }

        var partes = data.split("-");

        if (partes.length !== 3) {
            return data;
        }

        return partes[2] + "/" + partes[1] + "/" + partes[0];
    }

    function carregarHistorico() {
        var container = elemento("listaAtendimentos");

        if (!container) {
            return;
        }

        try {
            var atendimentos = obterListaAtendimentos();
            var filtroAluno = valor("filtroAluno");
            var filtroData = valor("filtroData");

            atendimentos = atendimentos.filter(function(atendimento) {
                var alunoId = atendimento.alunoId || atendimento.aluno;

                if (
                    filtroAluno &&
                    String(alunoId) !== String(filtroAluno)
                ) {
                    return false;
                }

                if (filtroData && atendimento.data !== filtroData) {
                    return false;
                }

                return true;
            });

            atendimentos.sort(function(a, b) {
                var dataA = (a.data || "") + " " + (a.horaInicio || "");
                var dataB = (b.data || "") + " " + (b.horaInicio || "");

                return dataB.localeCompare(dataA);
            });

            if (!atendimentos.length) {
                container.innerHTML =
                    '<p class="estado-vazio">Nenhum atendimento encontrado.</p>';
                return;
            }

            container.innerHTML = "";

            atendimentos.forEach(function(atendimento) {
                var aluno = buscarAluno(
                    atendimento.alunoId || atendimento.aluno
                );

                var card = document.createElement("article");
                card.className = "card atendimento-card";

                var titulo = document.createElement("h3");
                titulo.textContent = aluno ?
                    aluno.nome :
                    (atendimento.alunoNome || "Aluno não encontrado");

                var data = document.createElement("p");
                data.textContent = "Data: " + formatarData(atendimento.data);

                var profissional = document.createElement("p");
                profissional.textContent =
                    "Profissional: " + (atendimento.profissional || "-");

                var horario = document.createElement("p");
                horario.textContent =
                    "Horário: " + (atendimento.horaInicio || "--:--") +
                    " às " + (atendimento.horaFim || "--:--");

                var descricao = document.createElement("p");
                descricao.textContent =
                    atendimento.descricao || "Sem descrição.";

                var botoes = document.createElement("div");
                botoes.className = "acoes-tabela";

                var botaoEditar = document.createElement("button");
                botaoEditar.type = "button";
                botaoEditar.textContent = "Editar";
                botaoEditar.className = "btn btn-sm btn-outline";
                botaoEditar.addEventListener("click", function() {
                    editar(atendimento.id);
                });

                var botaoExcluir = document.createElement("button");
                botaoExcluir.type = "button";
                botaoExcluir.textContent = "Excluir";
                botaoExcluir.className = "btn btn-sm btn-danger";
                botaoExcluir.addEventListener("click", function() {
                    excluir(atendimento.id);
                });

                botoes.appendChild(botaoEditar);
                botoes.appendChild(botaoExcluir);

                card.appendChild(titulo);
                card.appendChild(data);
                card.appendChild(profissional);
                card.appendChild(horario);
                card.appendChild(descricao);
                card.appendChild(botoes);

                container.appendChild(card);
            });

        } catch (erro) {
            console.error("Erro ao carregar histórico:", erro);
            container.textContent =
                "Não foi possível carregar os atendimentos.";
        }
    }

    function limparFiltros() {
        definirValor("filtroAluno", "");
        definirValor("filtroData", "");
        carregarHistorico();
    }

    function configurarEventos() {
        var formulario = elemento("formAtendimento");

        if (formulario) {
            formulario.addEventListener("submit", salvar);
        }

        var cancelar = elemento("cancelarAtendimento");

        if (cancelar) {
            cancelar.addEventListener("click", limparFormulario);
        }

        var campoAnexos = elemento("anexos");

        if (campoAnexos) {
            campoAnexos.addEventListener("change", selecionarArquivos);
        }

        var filtroAluno = elemento("filtroAluno");
        if (filtroAluno) {
            filtroAluno.addEventListener("change", carregarHistorico);
        }

        var filtroData = elemento("filtroData");
        if (filtroData) {
            filtroData.addEventListener("change", carregarHistorico);
        }

        var limpar = elemento("limparFiltros");
        if (limpar) {
            limpar.addEventListener("click", limparFiltros);
        }
    }

    function inicializar() {
        if (!elemento("formAtendimento")) {
            return;
        }

        try {
            preencherSelectAlunos("aluno", "Selecione o aluno");
            preencherSelectAlunos("filtroAluno", "Todos os alunos");
            configurarEventos();
            inicializarData();
            preencherProfissional();
            carregarHistorico();
        } catch (erro) {
            console.error("Erro ao iniciar atendimentos:", erro);
            notificar(
                erro.message || "Erro ao iniciar a tela de atendimentos.",
                "erro"
            );
        }
    }

    Atendimento.inicializar = inicializar;
    Atendimento.salvar = salvar;
    Atendimento.editar = editar;
    Atendimento.excluir = excluir;
    Atendimento.carregarHistorico = carregarHistorico;
    Atendimento.limparFormulario = limparFormulario;
    Atendimento.limparFiltros = limparFiltros;
    Atendimento.removerAnexo = removerAnexo;

    window.Atendimento = Atendimento;

    document.addEventListener("DOMContentLoaded", inicializar);

})();