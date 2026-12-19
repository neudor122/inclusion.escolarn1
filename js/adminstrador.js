"use strict";

var Administrador = (function() {
    var CONFIG = {
        pagina: "admin.html"
    };

    var codigoEmEdicao = null;
    var atividadeEmEdicao = null;

    /* =====================================================
       FUNÇÕES AUXILIARES
    ===================================================== */

    function elemento(id) {
        return document.getElementById(id);
    }

    function valor(id) {
        var campo = elemento(id);
        return campo ? String(campo.value || "").trim() : "";
    }

    function definirValor(id, conteudo) {
        var campo = elemento(id);
        if (campo) {
            campo.value = conteudo == null ? "" : conteudo;
        }
    }

    function definirTexto(id, conteudo) {
        var campo = elemento(id);
        if (campo) {
            campo.textContent = conteudo == null ? "" : String(conteudo);
        }
    }

    function escapar(conteudo) {
        if (typeof Utils !== "undefined" &&
            typeof Utils.escaparHTML === "function") {
            return Utils.escaparHTML(String(conteudo == null ? "" : conteudo));
        }

        return String(conteudo == null ? "" : conteudo)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function mostrarSucesso(mensagem) {
        if (typeof UI !== "undefined" &&
            typeof UI.sucesso === "function") {
            UI.sucesso(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function mostrarErro(mensagem) {
        if (typeof UI !== "undefined" &&
            typeof UI.erro === "function") {
            UI.erro(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function abrirModal(id) {
        if (typeof UI !== "undefined" &&
            typeof UI.abrirModal === "function") {
            UI.abrirModal(id);
            return;
        }

        var modal = elemento(id);
        if (modal) {
            modal.classList.add("ativo");
            modal.style.display = "flex";
            modal.setAttribute("aria-hidden", "false");
        }
    }

    function fecharModal(id) {
        if (typeof UI !== "undefined" &&
            typeof UI.fecharModal === "function") {
            UI.fecharModal(id);
            return;
        }

        var modal = elemento(id);
        if (modal) {
            modal.classList.remove("ativo");
            modal.style.display = "none";
            modal.setAttribute("aria-hidden", "true");
        }
    }

    function confirmar(mensagem) {
        if (typeof UI !== "undefined" &&
            typeof UI.confirmar === "function") {
            return UI.confirmar(mensagem);
        }

        return Promise.resolve(window.confirm(mensagem));
    }

    function formatarData(data) {
        if (!data) {
            return "—";
        }

        if (typeof Utils !== "undefined" &&
            typeof Utils.formatarData === "function") {
            return Utils.formatarData(data);
        }

        var dataConvertida = new Date(data);

        if (isNaN(dataConvertida.getTime())) {
            return String(data);
        }

        return dataConvertida.toLocaleDateString("pt-BR");
    }

    function formatarDataHora(data) {
        if (!data) {
            return "—";
        }

        if (typeof Utils !== "undefined" &&
            typeof Utils.formatarDataHora === "function") {
            return Utils.formatarDataHora(data);
        }

        var dataConvertida = new Date(data);

        if (isNaN(dataConvertida.getTime())) {
            return String(data);
        }

        return dataConvertida.toLocaleString("pt-BR");
    }

    function dataAtual() {
        if (typeof Utils !== "undefined" &&
            typeof Utils.dataAtual === "function") {
            return Utils.dataAtual();
        }

        var agora = new Date();
        var ano = agora.getFullYear();
        var mes = String(agora.getMonth() + 1).padStart(2, "0");
        var dia = String(agora.getDate()).padStart(2, "0");

        return ano + "-" + mes + "-" + dia;
    }

    function gerarId() {
        if (typeof Storage !== "undefined" &&
            typeof Storage.gerarId === "function") {
            return Storage.gerarId();
        }

        return "id-" + Date.now() + "-" +
            Math.random().toString(36).substring(2, 9);
    }

    function obterSessao() {
        if (typeof Acesso !== "undefined" &&
            typeof Acesso.obterSessao === "function") {
            return Acesso.obterSessao();
        }

        return null;
    }

    function obterLista(modulo) {
        if (typeof Storage === "undefined" || !Storage[modulo]) {
            return [];
        }

        if (typeof Storage[modulo].get === "function") {
            var resultado = Storage[modulo].get();
            return Array.isArray(resultado) ? resultado : [];
        }

        return [];
    }

    function adicionarRegistro(modulo, registro) {
        if (typeof Storage !== "undefined" &&
            Storage[modulo] &&
            typeof Storage[modulo].add === "function") {
            return Storage[modulo].add(registro);
        }

        throw new Error("O armazenamento '" + modulo + "' não está disponível.");
    }

    function atualizarRegistro(modulo, id, dados) {
        if (typeof Storage !== "undefined" &&
            Storage[modulo] &&
            typeof Storage[modulo].update === "function") {
            return Storage[modulo].update(id, dados);
        }

        throw new Error("Não foi possível atualizar o registro.");
    }

    function registrarAuditoria(metodo, dados) {
        if (typeof Auditoria !== "undefined" &&
            typeof Auditoria[metodo] === "function") {
            try {
                Auditoria[metodo](dados);
            } catch (erro) {
                console.error("Erro ao registrar auditoria:", erro);
            }
        }
    }

    function obterId(registro) {
        if (!registro) {
            return "";
        }

        return registro.id || registro.codigo || "";
    }

    function ativo(registro) {
        if (!registro) {
            return false;
        }

        return registro.ativo !== false &&
            registro.revogado !== true;
    }

    /* =====================================================
       INICIALIZAÇÃO E SESSÃO
    ===================================================== */

    function exigirAdministrador() {
        var sessao = obterSessao();

        if (!sessao) {
            window.location.href = "index.html";
            return false;
        }

        var perfil = String(
            sessao.perfil || sessao.tipo || sessao.funcao || ""
        ).toLowerCase();

        if (perfil && perfil !== "admin" &&
            perfil !== "administrador") {
            mostrarErro("Esta área é exclusiva do administrador.");
            window.location.href = "index.html";
            return false;
        }

        return true;
    }

    function inicializar() {
        var sessao = obterSessao();

        if (!sessao) {
            window.location.href = "index.html";
            return;
        }

        definirTexto(
            "usuarioAdministrador",
            sessao.nome || sessao.usuario || "Administrador"
        );

        configurarEventos();
        carregarResumo();
        carregarCodigos();
        carregarAtividades();
        carregarAviso();
        carregarLogs();

        registrarAuditoria("acesso", {
            pagina: "administrador",
            usuario: sessao.nome || sessao.usuario || "Administrador"
        });
    }

    /* =====================================================
       RESUMO DO PAINEL
    ===================================================== */

    function carregarResumo() {
        var acessos = obterLista("acessos");
        var alunos = obterLista("alunos");
        var atendimentos = obterLista("atendimentos");
        var logs = obterLista("logs");

        var quantidadeCodigos = acessos.filter(function(registro) {
            return ativo(registro) &&
                (registro.perfil === "professor" ||
                    registro.tipo === "professor");
        }).length;

        definirTexto("totalCodigosAtivos", quantidadeCodigos);
        definirTexto("totalAlunosAdmin", alunos.length);
        definirTexto("totalAtendimentosAdmin", atendimentos.length);
        definirTexto("totalLogsAdmin", logs.length);
    }

    /* =====================================================
       EVENTOS
    ===================================================== */

    function configurarEventos() {
        vincularClique("btnNovoCodigo", abrirNovoCodigo);
        vincularClique("gerarNovoCodigo", gerarNovoCodigo);
        vincularClique("cancelarCodigo", function() {
            fecharModal("modalCodigo");
        });

        vincularFormulario("formCodigo", salvarCodigo);

        vincularClique("btnNovaAtividade", abrirNovaAtividade);
        vincularClique("cancelarAtividade", function() {
            fecharModal("modalAtividade");
        });
        vincularFormulario("formAtividade", salvarAtividade);

        vincularClique("btnEditarAviso", abrirEdicaoAviso);
        vincularClique("cancelarAviso", function() {
            fecharModal("modalAviso");
        });
        vincularFormulario("formAviso", salvarAviso);

        vincularClique("atualizarLogs", carregarLogs);
        vincularClique("sairAdministrador", sairAdministrador);

        vincularClique("cancelarAcessoAdmin", function() {
            fecharModal("modalAcessoAdmin");
        });

        vincularClique("fecharModalAcessoAdmin", function() {
            fecharModal("modalAcessoAdmin");
        });

        vincularFormulario("formAcessoAdmin", validarAcessoAdministrador);

        ["filtroLogTipo", "filtroLogUsuario", "filtroLogData"].forEach(
            function(id) {
                var campo = elemento(id);

                if (campo) {
                    campo.addEventListener("change", carregarLogs);
                    campo.addEventListener("input", carregarLogs);
                }
            }
        );

        var alunoAtividade = elemento("alunoAtividade");

        if (alunoAtividade) {
            alunoAtividade.addEventListener("change", function() {
                carregarAlunosAtividade();
            });
        }
    }

    function vincularClique(id, callback) {
        var campo = elemento(id);

        if (campo) {
            campo.addEventListener("click", callback);
        }
    }

    function vincularFormulario(id, callback) {
        var formulario = elemento(id);

        if (formulario) {
            formulario.addEventListener("submit", callback);
        }
    }

    function validarAcessoAdministrador(evento) {
        evento.preventDefault();

        var chave = valor("chaveAdministrador");

        if (!chave) {
            mostrarErro("Informe a chave de administrador.");
            return;
        }

        /*
         * IMPORTANTE:
         * A chave não é validada com segurança neste arquivo.
         * A validação real deve ser feita no backend.
         */
        mostrarErro(
            "A validação segura da chave deve ser configurada no backend."
        );
    }

    /* =====================================================
       CÓDIGOS DE ACESSO DOS PROFESSORES
    ===================================================== */

    function abrirNovoCodigo() {
        codigoEmEdicao = null;

        definirValor("nomeProfessor", "");
        definirValor("funcaoProfessor", "");
        definirValor("codigoGerado", "");

        abrirModal("modalCodigo");
    }

    function gerarCodigoFallback() {
        var caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var codigo = "";

        for (var i = 0; i < 8; i++) {
            codigo += caracteres.charAt(
                Math.floor(Math.random() * caracteres.length)
            );
        }

        return codigo;
    }

    function gerarNovoCodigo() {
        var codigo = "";

        if (typeof Acesso !== "undefined" &&
            typeof Acesso.gerarCodigoProfessor === "function") {
            codigo = Acesso.gerarCodigoProfessor();
        }

        if (!codigo) {
            codigo = gerarCodigoFallback();
        }

        definirValor("codigoGerado", codigo);
        return codigo;
    }

    function salvarCodigo(evento) {
        evento.preventDefault();

        var nome = valor("nomeProfessor");
        var funcao = valor("funcaoProfessor");
        var codigo = valor("codigoGerado");

        if (!nome) {
            mostrarErro("Informe o nome do professor.");
            return;
        }

        if (!funcao) {
            funcao = "Professor";
        }

        if (!codigo) {
            codigo = gerarNovoCodigo();
        }

        try {
            var acesso;

            if (codigoEmEdicao) {
                acesso = atualizarRegistro("acessos", codigoEmEdicao, {
                    nome: nome,
                    funcao: funcao,
                    codigo: codigo
                });

                registrarAuditoria("alterar", {
                    tipo: "codigo_professor",
                    registroId: codigoEmEdicao,
                    detalhes: {
                        nome: nome,
                        funcao: funcao,
                        codigo: codigo
                    }
                });
            } else {
                var dados = {
                    id: gerarId(),
                    codigo: codigo,
                    nome: nome,
                    funcao: funcao,
                    perfil: "professor",
                    tipo: "professor",
                    ativo: true,
                    revogado: false,
                    criadoEm: new Date().toISOString()
                };

                if (typeof Acesso !== "undefined" &&
                    typeof Acesso.criarAcessoProfessor === "function") {
                    acesso = Acesso.criarAcessoProfessor(dados);
                } else {
                    acesso = adicionarRegistro("acessos", dados);
                }

                registrarAuditoria("criarCodigo", {
                    registroId: acesso && acesso.id ?
                        acesso.id : codigo,
                    detalhes: {
                        nome: nome,
                        funcao: funcao,
                        codigo: codigo
                    }
                });
            }

            fecharModal("modalCodigo");

            mostrarSucesso(
                codigoEmEdicao ?
                "Código do professor atualizado com sucesso." :
                "Código do professor: " + codigo
            );

            codigoEmEdicao = null;
            carregarCodigos();
            carregarResumo();
        } catch (erro) {
            console.error("Erro ao salvar código:", erro);
            mostrarErro(
                erro.message || "Não foi possível salvar o código."
            );
        }
    }

    function carregarCodigos() {
        var tabela = elemento("listaCodigos");

        if (!tabela) {
            return;
        }

        var professores = obterLista("acessos").filter(function(acesso) {
            return acesso.perfil === "professor" ||
                acesso.tipo === "professor";
        });

        if (professores.length === 0) {
            tabela.innerHTML =
                '<tr><td colspan="5">Nenhum código cadastrado.</td></tr>';
            return;
        }

        tabela.innerHTML = professores.map(function(acesso) {
            var id = obterId(acesso);
            var estaAtivo = ativo(acesso);

            var status = estaAtivo ?
                '<span class="status ativo">Ativo</span>' :
                '<span class="status inativo">Revogado</span>';

            var botoes = estaAtivo ?
                '<button type="button" onclick="Administrador.editarCodigo(\'' +
                escapar(id) + '\')">Editar</button> ' +
                '<button type="button" onclick="Administrador.revogarCodigo(\'' +
                escapar(id) + '\')">Revogar</button>' :
                '<button type="button" onclick="Administrador.reativarCodigo(\'' +
                escapar(id) + '\')">Reativar</button>';

            return "<tr>" +
                "<td>" + escapar(acesso.nome || "—") + "</td>" +
                "<td>" + escapar(acesso.funcao || "Professor") + "</td>" +
                "<td><code>" + escapar(acesso.codigo || "—") + "</code></td>" +
                "<td>" + status + "</td>" +
                "<td>" + botoes + "</td>" +
                "</tr>";
        }).join("");
    }

    function editarCodigo(id) {
        var acessos = obterLista("acessos");
        var acesso = acessos.find(function(item) {
            return obterId(item) === id;
        });

        if (!acesso) {
            mostrarErro("Código não encontrado.");
            return;
        }

        codigoEmEdicao = id;

        definirValor("nomeProfessor", acesso.nome || "");
        definirValor("funcaoProfessor", acesso.funcao || "Professor");
        definirValor("codigoGerado", acesso.codigo || "");

        abrirModal("modalCodigo");
    }

    function revogarCodigo(id) {
        confirmar("Deseja realmente revogar este código de acesso?")
            .then(function(confirmado) {
                if (!confirmado) {
                    return;
                }

                try {
                    if (typeof Acesso !== "undefined" &&
                        typeof Acesso.revogarCodigo === "function") {
                        Acesso.revogarCodigo(id);
                    } else {
                        atualizarRegistro("acessos", id, {
                            ativo: false,
                            revogado: true,
                            revogadoEm: new Date().toISOString()
                        });
                    }

                    registrarAuditoria("revogarCodigo", {
                        registroId: id
                    });

                    mostrarSucesso("Código revogado com sucesso.");
                    carregarCodigos();
                    carregarResumo();
                } catch (erro) {
                    console.error("Erro ao revogar código:", erro);
                    mostrarErro("Não foi possível revogar o código.");
                }
            });
    }

    function reativarCodigo(id) {
        try {
            if (typeof Acesso !== "undefined" &&
                typeof Acesso.reativarCodigo === "function") {
                Acesso.reativarCodigo(id);
            } else {
                atualizarRegistro("acessos", id, {
                    ativo: true,
                    revogado: false,
                    revogadoEm: null
                });
            }

            registrarAuditoria("alterar", {
                tipo: "reativacao_codigo",
                registroId: id
            });

            mostrarSucesso("Código reativado com sucesso.");
            carregarCodigos();
            carregarResumo();
        } catch (erro) {
            console.error("Erro ao reativar código:", erro);
            mostrarErro("Não foi possível reativar o código.");
        }
    }

    /* =====================================================
       ATIVIDADES
    ===================================================== */

    function abrirNovaAtividade() {
        atividadeEmEdicao = null;

        definirValor("atividadeId", "");
        definirValor("alunoAtividade", "");
        definirValor("tituloAtividade", "");
        definirValor("objetivoAtividade", "");
        definirValor("descricaoAtividade", "");
        definirValor("dataAtividade", dataAtual());
        definirValor("statusAtividade", "pendente");

        carregarAlunosAtividade();
        abrirModal("modalAtividade");
    }

    function carregarAlunosAtividade() {
        var campo = elemento("alunoAtividade");

        if (!campo) {
            return;
        }

        var alunoSelecionado = campo.value;
        var alunos = obterLista("alunos");

        campo.innerHTML = '<option value="">Selecione um aluno</option>';

        alunos.forEach(function(aluno) {
            var opcao = document.createElement("option");
            opcao.value = aluno.id || "";
            opcao.textContent = aluno.nome || "Aluno sem nome";
            campo.appendChild(opcao);
        });

        if (alunoSelecionado) {
            campo.value = alunoSelecionado;
        }
    }

    function salvarAtividade(evento) {
        evento.preventDefault();

        var alunoId = valor("alunoAtividade");
        var titulo = valor("tituloAtividade");
        var objetivo = valor("objetivoAtividade");
        var descricao = valor("descricaoAtividade");
        var data = valor("dataAtividade");
        var status = valor("statusAtividade");

        if (!titulo) {
            mostrarErro("Informe o título da atividade.");
            return;
        }

        if (!descricao) {
            mostrarErro("Informe a descrição da atividade.");
            return;
        }

        var dados = {
            alunoId: alunoId,
            titulo: titulo,
            objetivo: objetivo,
            descricao: descricao,
            data: data,
            status: status || "pendente",
            atualizadoEm: new Date().toISOString()
        };

        try {
            if (atividadeEmEdicao) {
                atualizarRegistro("atividades", atividadeEmEdicao, dados);

                registrarAuditoria("alterarAtividade", {
                    registroId: atividadeEmEdicao,
                    detalhes: dados
                });
            } else {
                dados.id = gerarId();
                dados.criadoEm = new Date().toISOString();

                adicionarRegistro("atividades", dados);

                registrarAuditoria("criarAtividade", {
                    registroId: dados.id,
                    detalhes: dados
                });
            }

            fecharModal("modalAtividade");
            mostrarSucesso("Atividade salva com sucesso.");

            atividadeEmEdicao = null;
            carregarAtividades();
            carregarResumo();
        } catch (erro) {
            console.error("Erro ao salvar atividade:", erro);
            mostrarErro(
                erro.message || "Não foi possível salvar a atividade."
            );
        }
    }

    function carregarAtividades() {
        var lista = elemento("listaAtividadesAdmin");

        if (!lista) {
            return;
        }

        var atividades = obterLista("atividades");
        var alunos = obterLista("alunos");

        if (atividades.length === 0) {
            lista.innerHTML = "<p>Nenhuma atividade cadastrada.</p>";
            return;
        }

        lista.innerHTML = atividades.map(function(atividade) {
            var aluno = alunos.find(function(item) {
                return item.id === atividade.alunoId;
            });

            var nomeAluno = aluno ? aluno.nome : "Não especificado";
            var id = obterId(atividade);

            return '<article class="atividade-admin">' +
                "<h3>" + escapar(atividade.titulo || "Atividade") + "</h3>" +
                "<p><strong>Aluno:</strong> " + escapar(nomeAluno) + "</p>" +
                "<p><strong>Objetivo:</strong> " +
                escapar(atividade.objetivo || "—") + "</p>" +
                "<p>" + escapar(atividade.descricao || "") + "</p>" +
                "<p><strong>Data:</strong> " +
                escapar(formatarData(atividade.data)) + "</p>" +
                "<p><strong>Status:</strong> " +
                escapar(atividade.status || "Pendente") + "</p>" +
                '<button type="button" onclick="Administrador.editarAtividade(\'' +
                escapar(id) + '\')">Editar</button> ' +
                '<button type="button" onclick="Administrador.excluirAtividade(\'' +
                escapar(id) + '\')">Excluir</button>' +
                "</article>";
        }).join("");
    }

    function editarAtividade(id) {
        var atividades = obterLista("atividades");
        var atividade = atividades.find(function(item) {
            return obterId(item) === id;
        });

        if (!atividade) {
            mostrarErro("Atividade não encontrada.");
            return;
        }

        atividadeEmEdicao = id;

        definirValor("atividadeId", id);
        definirValor("alunoAtividade", atividade.alunoId || "");
        definirValor("tituloAtividade", atividade.titulo || "");
        definirValor("objetivoAtividade", atividade.objetivo || "");
        definirValor("descricaoAtividade", atividade.descricao || "");
        definirValor("dataAtividade", atividade.data || dataAtual());
        definirValor("statusAtividade", atividade.status || "pendente");

        carregarAlunosAtividade();
        definirValor("alunoAtividade", atividade.alunoId || "");

        abrirModal("modalAtividade");
    }

    function excluirAtividade(id) {
        confirmar("Deseja realmente excluir esta atividade?")
            .then(function(confirmado) {
                if (!confirmado) {
                    return;
                }

                try {
                    if (typeof Storage !== "undefined" &&
                        Storage.atividades &&
                        typeof Storage.atividades.remove === "function") {
                        Storage.atividades.remove(id);
                    } else {
                        throw new Error(
                            "A função de exclusão não está disponível no Storage."
                        );
                    }

                    registrarAuditoria("excluirAtividade", {
                        registroId: id
                    });

                    mostrarSucesso("Atividade excluída com sucesso.");
                    carregarAtividades();
                    carregarResumo();
                } catch (erro) {
                    console.error("Erro ao excluir atividade:", erro);
                    mostrarErro(
                        erro.message || "Não foi possível excluir a atividade."
                    );
                }
            });
    }

    /* =====================================================
       AVISOS
    ===================================================== */

    function carregarAviso() {
        var avisos = obterLista("avisos");
        var aviso = avisos.length > 0 ? avisos[0] : null;
        var visualizacao = elemento("visualizacaoAviso");

        if (visualizacao) {
            if (aviso) {
                visualizacao.innerHTML =
                    "<h3>" + escapar(aviso.titulo || "Aviso") + "</h3>" +
                    "<p>" + escapar(aviso.texto || "") + "</p>" +
                    "<p><strong>Status:</strong> " +
                    escapar(aviso.status || "ativo") + "</p>";
            } else {
                visualizacao.textContent = "Nenhum aviso cadastrado.";
            }
        }

        definirValor("tituloAvisoAdmin", aviso ? aviso.titulo : "");
        definirValor("textoAvisoAdmin", aviso ? aviso.texto : "");
    }

    function abrirEdicaoAviso() {
        var avisos = obterLista("avisos");
        var aviso = avisos.length > 0 ? avisos[0] : null;

        definirValor("tituloAviso", aviso ? aviso.titulo : "");
        definirValor("textoAviso", aviso ? aviso.texto : "");
        definirValor("statusAviso", aviso ? aviso.status : "ativo");

        abrirModal("modalAviso");
    }

    function salvarAviso(evento) {
        evento.preventDefault();

        var titulo = valor("tituloAviso");
        var texto = valor("textoAviso");
        var status = valor("statusAviso") || "ativo";

        if (!titulo || !texto) {
            mostrarErro("Preencha o título e o texto do aviso.");
            return;
        }

        var avisos = obterLista("avisos");

        try {
            var dados = {
                titulo: titulo,
                texto: texto,
                status: status,
                atualizadoEm: new Date().toISOString()
            };

            if (avisos.length > 0) {
                atualizarRegistro("avisos", obterId(avisos[0]), dados);
            } else {
                dados.id = gerarId();
                dados.criadoEm = new Date().toISOString();
                adicionarRegistro("avisos", dados);
            }

            registrarAuditoria("alterar", {
                tipo: "aviso",
                detalhes: dados
            });

            fecharModal("modalAviso");
            carregarAviso();
            mostrarSucesso("Aviso salvo com sucesso.");
        } catch (erro) {
            console.error("Erro ao salvar aviso:", erro);
            mostrarErro("Não foi possível salvar o aviso.");
        }
    }

    /* =====================================================
       LOGS E AUDITORIA
    ===================================================== */

    function configurarFiltrosLogs() {
        carregarLogs();
    }

    function carregarLogs() {
        var lista = elemento("listaLogs");

        if (!lista) {
            return;
        }

        var logs = obterLista("logs");
        var tipo = valor("filtroLogTipo").toLowerCase();
        var usuario = valor("filtroLogUsuario").toLowerCase();
        var data = valor("filtroLogData");

        logs = logs.filter(function(log) {
            var tipoLog = String(log.tipo || log.acao || "").toLowerCase();
            var usuarioLog = String(
                log.usuario || log.nomeUsuario || ""
            ).toLowerCase();

            var dataLog = String(
                log.data || log.criadoEm || log.timestamp || ""
            ).substring(0, 10);

            if (tipo && tipoLog.indexOf(tipo) === -1) {
                return false;
            }

            if (usuario && usuarioLog.indexOf(usuario) === -1) {
                return false;
            }

            if (data && dataLog !== data) {
                return false;
            }

            return true;
        });

        logs.sort(function(a, b) {
            var dataA = new Date(a.data || a.criadoEm || a.timestamp || 0);
            var dataB = new Date(b.data || b.criadoEm || b.timestamp || 0);

            return dataB - dataA;
        });

        if (logs.length === 0) {
            lista.innerHTML = "<p>Nenhum registro de auditoria encontrado.</p>";
            return;
        }

        lista.innerHTML = logs.map(function(log) {
            var tipoLog = log.tipo || log.acao || "Evento";
            var usuarioLog = log.usuario || log.nomeUsuario || "Sistema";
            var dataLog = log.data || log.criadoEm || log.timestamp;
            var detalhes = log.detalhes;

            if (detalhes && typeof detalhes === "object") {
                detalhes = JSON.stringify(detalhes);
            }

            return '<article class="registro-log">' +
                "<p><strong>Tipo:</strong> " + escapar(tipoLog) + "</p>" +
                "<p><strong>Usuário:</strong> " +
                escapar(usuarioLog) + "</p>" +
                "<p><strong>Data:</strong> " +
                escapar(formatarDataHora(dataLog)) + "</p>" +
                "<p><strong>Detalhes:</strong> " +
                escapar(detalhes || log.descricao || "—") + "</p>" +
                "</article>";
        }).join("");
    }

    /* =====================================================
       ENCERRAR SESSÃO
    ===================================================== */

    function sairAdministrador() {
        confirmar("Deseja sair da área administrativa?")
            .then(function(confirmado) {
                if (!confirmado) {
                    return;
                }

                if (typeof Acesso !== "undefined" &&
                    typeof Acesso.sair === "function") {
                    Acesso.sair();
                }

                window.location.href = "index.html";
            });
    }

    /* =====================================================
       API PÚBLICA
    ===================================================== */

    return {
        CONFIG: CONFIG,
        inicializar: inicializar,
        carregarResumo: carregarResumo,
        carregarCodigos: carregarCodigos,
        abrirNovoCodigo: abrirNovoCodigo,
        gerarNovoCodigo: gerarNovoCodigo,
        salvarCodigo: salvarCodigo,
        editarCodigo: editarCodigo,
        revogarCodigo: revogarCodigo,
        reativarCodigo: reativarCodigo,
        carregarAtividades: carregarAtividades,
        abrirNovaAtividade: abrirNovaAtividade,
        salvarAtividade: salvarAtividade,
        editarAtividade: editarAtividade,
        excluirAtividade: excluirAtividade,
        carregarAviso: carregarAviso,
        abrirEdicaoAviso: abrirEdicaoAviso,
        salvarAviso: salvarAviso,
        carregarLogs: carregarLogs,
        configurarFiltrosLogs: configurarFiltrosLogs,
        sairAdministrador: sairAdministrador
    };
})();

window.Administrador = Administrador;

document.addEventListener("DOMContentLoaded", function() {
    if (elementoExiste("listaCodigos") ||
        elementoExiste("listaLogs") ||
        elementoExiste("totalCodigosAtivos")) {
        Administrador.inicializar();
    }
});

function elementoExiste(id) {
    return document.getElementById(id) !== null;
}