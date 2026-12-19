/* ==========================================================
   AVISOS.JS
   Sistema Inclusão Escolar

   Responsável por:
   - Exibir avisos no painel inicial
   - Carregar avisos salvos
   - Criar aviso padrão quando necessário
   - Criar e atualizar avisos
   - Ativar e desativar avisos
   - Excluir avisos
   - Registrar alterações na auditoria
   ========================================================== */

(function() {
    "use strict";

    var CONFIG = {
        pagina: "index.html",
        chaveStorage: "IE_AVISOS",

        avisoPadrao: {
            titulo: "Avisos",
            texto: "Nenhum aviso cadastrado no momento.",
            status: "ativo"
        }
    };

    /* ==========================================================
       UTILITÁRIOS
       ========================================================== */

    function escapar(valor) {
        if (
            window.Utils &&
            typeof window.Utils.escaparHTML === "function"
        ) {
            return window.Utils.escaparHTML(
                valor == null ? "" : String(valor)
            );
        }

        return String(valor == null ? "" : valor)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function mostrarSucesso(mensagem) {
        if (
            window.UI &&
            typeof window.UI.sucesso === "function"
        ) {
            window.UI.sucesso(mensagem);
        } else {
            window.alert(mensagem);
        }
    }

    function mostrarErro(mensagem) {
        if (
            window.UI &&
            typeof window.UI.erro === "function"
        ) {
            window.UI.erro(mensagem);
        } else {
            window.alert(mensagem);
        }
    }

    function gerarId() {
        if (
            window.Storage &&
            typeof window.Storage.gerarId === "function"
        ) {
            return window.Storage.gerarId();
        }

        return "aviso-" + Date.now() + "-" +
            Math.floor(Math.random() * 1000000);
    }

    function agora() {
        if (
            window.Storage &&
            typeof window.Storage.agora === "function"
        ) {
            return window.Storage.agora();
        }

        return new Date().toISOString();
    }

    function obterStorageAvisos() {
        if (
            window.Storage &&
            window.Storage.avisos
        ) {
            return window.Storage.avisos;
        }

        return null;
    }

    /* ==========================================================
       OBTER AVISOS
       ========================================================== */

    function obterTodos() {
        var modulo = obterStorageAvisos();

        if (!modulo || typeof modulo.get !== "function") {
            return [];
        }

        var avisos = modulo.get();

        return Array.isArray(avisos) ? avisos : [];
    }

    function obterAtivo() {
        var avisos = obterTodos();

        for (var i = 0; i < avisos.length; i++) {
            if (
                avisos[i] &&
                (
                    avisos[i].status === "ativo" ||
                    avisos[i].ativo === true
                )
            ) {
                return avisos[i];
            }
        }

        return null;
    }

    function encontrarPorId(id) {
        var avisos = obterTodos();

        for (var i = 0; i < avisos.length; i++) {
            if (
                avisos[i] &&
                String(avisos[i].id) === String(id)
            ) {
                return avisos[i];
            }
        }

        return null;
    }

    /* ==========================================================
       PERSISTÊNCIA

       Prioriza os métodos do Storage.
       Usa a chave IE_AVISOS como alternativa para salvar
       a lista completa quando não existe método save().
       ========================================================== */

    function salvarListaCompleta(avisos) {
        var modulo = obterStorageAvisos();

        if (modulo && typeof modulo.save === "function") {
            modulo.save(avisos);
            return true;
        }

        try {
            window.localStorage.setItem(
                CONFIG.chaveStorage,
                JSON.stringify(avisos)
            );

            return true;
        } catch (erro) {
            console.error(
                "Erro ao salvar a lista de avisos:",
                erro
            );

            mostrarErro(
                "Não foi possível salvar os avisos. Verifique o armazenamento disponível."
            );

            return false;
        }
    }

    function atualizarAvisoPersistido(aviso) {
        var modulo = obterStorageAvisos();

        if (modulo && typeof modulo.update === "function") {
            var resultado = modulo.update(aviso.id, aviso);

            if (resultado === false) {
                return false;
            }

            return true;
        }

        var avisos = obterTodos();
        var encontrado = false;

        for (var i = 0; i < avisos.length; i++) {
            if (
                String(avisos[i].id) === String(aviso.id)
            ) {
                avisos[i] = aviso;
                encontrado = true;
                break;
            }
        }

        if (!encontrado) {
            return false;
        }

        return salvarListaCompleta(avisos);
    }

    function atualizarStatusDosOutros(idAtivo, avisos) {
        var modulo = obterStorageAvisos();
        var listaAtualizada = [];
        var momento = agora();

        for (var i = 0; i < avisos.length; i++) {
            var item = Object.assign({}, avisos[i]);

            if (String(item.id) !== String(idAtivo)) {
                item.status = "inativo";
                item.ativo = false;
                item.atualizadoEm = momento;
            } else {
                item.status = "ativo";
                item.ativo = true;
                item.atualizadoEm = momento;
            }

            listaAtualizada.push(item);
        }

        if (
            modulo &&
            typeof modulo.update === "function"
        ) {
            for (var j = 0; j < listaAtualizada.length; j++) {
                var resultado = modulo.update(
                    listaAtualizada[j].id,
                    listaAtualizada[j]
                );

                if (resultado === false) {
                    return salvarListaCompleta(listaAtualizada);
                }
            }

            return true;
        }

        return salvarListaCompleta(listaAtualizada);
    }

    /* ==========================================================
       CRIAR AVISO PADRÃO
       ========================================================== */

    function criarPadrao() {
        var modulo = obterStorageAvisos();

        if (!modulo || typeof modulo.add !== "function") {
            return null;
        }

        var aviso = {
            id: gerarId(),
            titulo: CONFIG.avisoPadrao.titulo,
            texto: CONFIG.avisoPadrao.texto,
            status: CONFIG.avisoPadrao.status,
            ativo: true,
            criadoEm: agora(),
            atualizadoEm: agora()
        };

        try {
            var resultado = modulo.add(aviso);

            return resultado === false ? null : aviso;
        } catch (erro) {
            console.error("Erro ao criar aviso padrão:", erro);
            return null;
        }
    }

    /* ==========================================================
       INICIALIZAR PAINEL
       ========================================================== */

    function inicializar() {
        var elemento = document.getElementById("quadroAvisos");

        if (!elemento) {
            return;
        }

        var avisos = obterTodos();
        var aviso = obterAtivo();

        if (!aviso && avisos.length === 0) {
            aviso = criarPadrao();
            aviso = aviso || obterAtivo();
        }

        if (aviso) {
            renderizar(aviso);
        } else {
            renderizarSemAviso(elemento);
        }

        registrarAcesso();
    }

    /* ==========================================================
       RENDERIZAR AVISO
       ========================================================== */

    function renderizar(aviso) {
        var elemento = document.getElementById("quadroAvisos");

        if (!elemento) {
            return;
        }

        if (!aviso) {
            renderizarSemAviso(elemento);
            return;
        }

        var titulo = escapar(aviso.titulo || "Aviso");
        var texto = escapar(aviso.texto || "")
            .replace(/\r\n|\r|\n/g, "<br>");

        var dataAtualizacao = "";

        if (aviso.atualizadoEm) {
            dataAtualizacao =
                "<small>Atualizado em " +
                escapar(formatarDataHora(aviso.atualizadoEm)) +
                "</small>";
        }

        elemento.innerHTML =
            '<div class="aviso-card">' +
            '<div class="aviso-icone">' +
            "<span>📢</span>" +
            "</div>" +
            '<div class="aviso-conteudo">' +
            "<h3>" + titulo + "</h3>" +
            "<p>" + texto + "</p>" +
            dataAtualizacao +
            "</div>" +
            "</div>";
    }

    /* ==========================================================
       RENDERIZAR QUANDO NÃO HÁ AVISO ATIVO
       ========================================================== */

    function renderizarSemAviso(elemento) {
        if (!elemento) {
            elemento = document.getElementById("quadroAvisos");
        }

        if (!elemento) {
            return;
        }

        elemento.innerHTML =
            '<div class="aviso-card aviso-vazio">' +
            '<div class="aviso-icone">' +
            "<span>📢</span>" +
            "</div>" +
            '<div class="aviso-conteudo">' +
            "<h3>Avisos</h3>" +
            "<p>Nenhum aviso cadastrado no momento.</p>" +
            "</div>" +
            "</div>";
    }

    /* ==========================================================
       FORMATAR DATA
       ========================================================== */

    function formatarDataHora(data) {
        if (!data) {
            return "";
        }

        if (
            window.Utils &&
            typeof window.Utils.formatarDataHora === "function"
        ) {
            return window.Utils.formatarDataHora(data);
        }

        var dataObj = new Date(data);

        if (isNaN(dataObj.getTime())) {
            return "";
        }

        return dataObj.toLocaleString("pt-BR");
    }

    /* ==========================================================
       VALIDAR DADOS
       ========================================================== */

    function validarDados(dados) {
        if (!dados || typeof dados !== "object") {
            mostrarErro("Informe os dados do aviso.");
            return false;
        }

        if (!String(dados.titulo || "").trim()) {
            mostrarErro("Informe o título do aviso.");
            return false;
        }

        if (!String(dados.texto || "").trim()) {
            mostrarErro("Informe o texto do aviso.");
            return false;
        }

        return true;
    }

    /* ==========================================================
       SALVAR OU ATUALIZAR AVISO
       ========================================================== */

    function salvar(dados) {
        if (!validarDados(dados)) {
            return null;
        }

        var modulo = obterStorageAvisos();

        if (!modulo) {
            mostrarErro("O armazenamento de avisos não está disponível.");
            return null;
        }

        var avisos = obterTodos();
        var momento = agora();
        var status = dados.status === "inativo" ?
            "inativo" :
            "ativo";

        /* Atualizar aviso existente. */
        if (dados.id) {
            var anterior = encontrarPorId(dados.id);

            if (!anterior) {
                mostrarErro("Aviso não encontrado.");
                return null;
            }

            var atualizado = Object.assign({}, anterior, {
                titulo: String(dados.titulo).trim(),
                texto: String(dados.texto).trim(),
                status: status,
                ativo: status === "ativo",
                atualizadoEm: momento
            });

            if (status === "ativo") {
                if (!atualizarStatusDosOutros(atualizado.id, avisos)) {
                    return null;
                }
            }

            if (!atualizarAvisoPersistido(atualizado)) {
                mostrarErro("Não foi possível atualizar o aviso.");
                return null;
            }

            registrarAlteracao(
                atualizado,
                anterior,
                "Alterou aviso"
            );

            if (atualizado.status === "ativo") {
                renderizar(atualizado);
            } else if (
                obterAtivo() === null ||
                String(obterAtivo() && obterAtivo().id) ===
                String(atualizado.id)
            ) {
                renderizarSemAviso();
            }

            mostrarSucesso("Aviso atualizado com sucesso.");

            return atualizado;
        }

        /* Criar novo aviso. */
        var novoAviso = {
            id: gerarId(),
            titulo: String(dados.titulo).trim(),
            texto: String(dados.texto).trim(),
            status: status,
            ativo: status === "ativo",
            criadoEm: momento,
            atualizadoEm: momento
        };

        if (status === "ativo") {
            var listaDesativada = [];

            for (var i = 0; i < avisos.length; i++) {
                var item = Object.assign({}, avisos[i]);
                item.status = "inativo";
                item.ativo = false;
                item.atualizadoEm = momento;
                listaDesativada.push(item);
            }

            if (
                listaDesativada.length > 0 &&
                !salvarListaCompleta(listaDesativada)
            ) {
                return null;
            }
        }

        if (typeof modulo.add !== "function") {
            mostrarErro("A função de criação de avisos não está disponível.");
            return null;
        }

        try {
            var resultado = modulo.add(novoAviso);

            if (resultado === false) {
                mostrarErro("Não foi possível criar o aviso.");
                return null;
            }
        } catch (erro) {
            console.error("Erro ao criar aviso:", erro);
            mostrarErro("Ocorreu um erro ao criar o aviso.");
            return null;
        }

        registrarCriacao(novoAviso);

        if (novoAviso.status === "ativo") {
            renderizar(novoAviso);
        }

        mostrarSucesso("Aviso criado com sucesso.");

        return novoAviso;
    }

    /* ==========================================================
       ATIVAR AVISO
       ========================================================== */

    function ativar(id) {
        var avisos = obterTodos();
        var aviso = encontrarPorId(id);

        if (!aviso) {
            mostrarErro("Aviso não encontrado.");
            return false;
        }

        var anterior = Object.assign({}, aviso);

        if (!atualizarStatusDosOutros(id, avisos)) {
            mostrarErro("Não foi possível ativar o aviso.");
            return false;
        }

        var atualizado = Object.assign({}, aviso, {
            status: "ativo",
            ativo: true,
            atualizadoEm: agora()
        });

        if (!atualizarAvisoPersistido(atualizado)) {
            mostrarErro("Não foi possível salvar a ativação do aviso.");
            return false;
        }

        registrarAlteracao(
            atualizado,
            anterior,
            "Ativou o aviso"
        );

        renderizar(atualizado);
        mostrarSucesso("Aviso ativado.");

        return true;
    }

    /* ==========================================================
       DESATIVAR AVISO
       ========================================================== */

    function desativar(id) {
        var aviso = encontrarPorId(id);

        if (!aviso) {
            mostrarErro("Aviso não encontrado.");
            return false;
        }

        var anterior = Object.assign({}, aviso);

        var atualizado = Object.assign({}, aviso, {
            status: "inativo",
            ativo: false,
            atualizadoEm: agora()
        });

        if (!atualizarAvisoPersistido(atualizado)) {
            mostrarErro("Não foi possível desativar o aviso.");
            return false;
        }

        registrarAlteracao(
            atualizado,
            anterior,
            "Desativou o aviso"
        );

        var ativo = obterAtivo();

        if (ativo) {
            renderizar(ativo);
        } else {
            renderizarSemAviso();
        }

        mostrarSucesso("Aviso desativado.");

        return true;
    }

    /* ==========================================================
       EXCLUIR AVISO
       ========================================================== */

    async function excluir(id) {
        var aviso = encontrarPorId(id);

        if (!aviso) {
            mostrarErro("Aviso não encontrado.");
            return false;
        }

        var mensagem =
            'Deseja excluir o aviso "' +
            String(aviso.titulo || "") +
            '"?';

        var confirmado = false;

        if (
            window.UI &&
            typeof window.UI.confirmar === "function"
        ) {
            confirmado = await window.UI.confirmar(mensagem);
        } else {
            confirmado = window.confirm(mensagem);
        }

        if (!confirmado) {
            return false;
        }

        var modulo = obterStorageAvisos();

        if (!modulo || typeof modulo.remove !== "function") {
            mostrarErro("A função de exclusão de avisos não está disponível.");
            return false;
        }

        try {
            var resultado = modulo.remove(id);

            if (resultado === false) {
                mostrarErro("Não foi possível excluir o aviso.");
                return false;
            }
        } catch (erro) {
            console.error("Erro ao excluir aviso:", erro);
            mostrarErro("Ocorreu um erro ao excluir o aviso.");
            return false;
        }

        if (
            window.Auditoria &&
            typeof window.Auditoria.excluir === "function"
        ) {
            window.Auditoria.excluir({
                entidade: "AVISO",
                registroId: id,
                acao: "Excluiu aviso",
                detalhes: {
                    titulo: aviso.titulo,
                    status: aviso.status
                }
            });
        } else {
            registrarEventoAlternativo(
                "EXCLUSAO_AVISO",
                "Excluiu aviso",
                id, { titulo: aviso.titulo }
            );
        }

        var ativo = obterAtivo();

        if (ativo) {
            renderizar(ativo);
        } else {
            renderizarSemAviso();
        }

        mostrarSucesso("Aviso excluído com sucesso.");

        return true;
    }

    /* ==========================================================
       AUDITORIA
       ========================================================== */

    function registrarCriacao(aviso) {
        if (
            window.Auditoria &&
            typeof window.Auditoria.criar === "function"
        ) {
            window.Auditoria.criar({
                entidade: "AVISO",
                registroId: aviso.id,
                acao: "Criou aviso",
                detalhes: {
                    titulo: aviso.titulo,
                    status: aviso.status
                }
            });

            return;
        }

        registrarEventoAlternativo(
            "CRIACAO_AVISO",
            "Criou aviso",
            aviso.id, {
                titulo: aviso.titulo,
                status: aviso.status
            }
        );
    }

    function registrarAlteracao(aviso, anterior, acao) {
        var detalhes = {
            titulo: aviso.titulo,
            statusAnterior: anterior ? anterior.status : null,
            statusAtual: aviso.status
        };

        if (
            window.Auditoria &&
            typeof window.Auditoria.alterar === "function"
        ) {
            window.Auditoria.alterar({
                entidade: "AVISO",
                registroId: aviso.id,
                acao: acao || "Alterou aviso",
                detalhes: detalhes
            });

            return;
        }

        registrarEventoAlternativo(
            "ALTERACAO_AVISO",
            acao || "Alterou aviso",
            aviso.id,
            detalhes
        );
    }

    function registrarAcesso() {
        if (
            window.Auditoria &&
            typeof window.Auditoria.acesso === "function"
        ) {
            window.Auditoria.acesso(
                "Consultou os avisos", { pagina: CONFIG.pagina }
            );

            return;
        }

        if (
            window.Logs &&
            typeof window.Logs.acessoPagina === "function"
        ) {
            window.Logs.acessoPagina(
                CONFIG.pagina,
                "Consultou os avisos"
            );
        }
    }

    function registrarEventoAlternativo(
        tipo,
        acao,
        registroId,
        detalhes
    ) {
        if (
            window.Auditoria &&
            typeof window.Auditoria.registrar === "function"
        ) {
            window.Auditoria.registrar({
                tipo: tipo,
                entidade: "AVISO",
                registroId: registroId || null,
                acao: acao,
                detalhes: detalhes || {}
            });

            return;
        }

        if (
            window.Storage &&
            window.Storage.logs &&
            typeof window.Storage.logs.add === "function"
        ) {
            window.Storage.logs.add({
                id: gerarId(),
                tipo: tipo,
                entidade: "AVISO",
                registroId: registroId || null,
                acao: acao,
                detalhes: detalhes || {},
                dataHora: agora(),
                pagina: CONFIG.pagina
            });
        }
    }

    /* ==========================================================
       API PÚBLICA
       ========================================================== */

    var Avisos = {
        CONFIG: CONFIG,
        inicializar: inicializar,
        obterTodos: obterTodos,
        obterAtivo: obterAtivo,
        criarPadrao: criarPadrao,
        renderizar: renderizar,
        renderizarSemAviso: renderizarSemAviso,
        salvar: salvar,
        ativar: ativar,
        desativar: desativar,
        excluir: excluir
    };

    window.Avisos = Avisos;

    /* ==========================================================
       INICIALIZAÇÃO AUTOMÁTICA
       ========================================================== */

    function iniciarQuandoPronto() {
        if (document.getElementById("quadroAvisos")) {
            Avisos.inicializar();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            iniciarQuandoPronto
        );
    } else {
        iniciarQuandoPronto();
    }
})();