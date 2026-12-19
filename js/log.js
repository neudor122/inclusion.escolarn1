/* ==========================================================
   LOGS.JS
   Sistema Inclusão Escolar

   Responsável por:
   - Registrar acessos e ações do sistema
   - Registrar login, logout e tentativas de acesso
   - Registrar criação, alteração, exclusão e revogação
   - Registrar anexos e erros
   - Consultar e filtrar logs
   - Gerar resumos e relatórios
   - Limpar logs locais quando permitido

   OBSERVAÇÃO:
   - Esta versão utiliza Storage/localStorage no front-end.
   - Em produção, os logs devem ser gravados no backend.
   - Não registrar senhas, tokens ou chaves administrativas.
   ========================================================== */

(function() {
    "use strict";

    /* ==========================================================
       CONFIGURAÇÃO
       ========================================================== */

    var CONFIG = {
        maxRegistrosLocais: 1000
    };

    /* ==========================================================
       UTILITÁRIOS
       ========================================================== */

    function gerarId() {
        try {
            if (
                window.Storage &&
                typeof window.Storage.gerarId === "function"
            ) {
                return window.Storage.gerarId("LOG");
            }
        } catch (erro) {
            console.warn("Erro ao gerar ID do log:", erro);
        }

        return "LOG-" + Date.now() + "-" +
            Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    function agora() {
        try {
            if (
                window.Storage &&
                typeof window.Storage.agora === "function"
            ) {
                return window.Storage.agora();
            }
        } catch (erro) {
            console.warn("Erro ao obter data e hora:", erro);
        }

        return new Date().toISOString();
    }

    function obterModuloStorage() {
        if (
            window.Storage &&
            window.Storage.logs
        ) {
            return window.Storage.logs;
        }

        return null;
    }

    function obterSessao() {
        try {
            if (
                window.Storage &&
                typeof window.Storage.getSessao === "function"
            ) {
                return window.Storage.getSessao() || {};
            }
        } catch (erro) {
            console.warn("Não foi possível obter a sessão:", erro);
        }

        return {};
    }

    function obterPagina() {
        try {
            return window.location.pathname.split("/").pop() || "index.html";
        } catch (erro) {
            return "desconhecida";
        }
    }

    function limparTexto(valor, limite) {
        if (valor === null || valor === undefined) {
            return "";
        }

        if (limite === undefined) {
            limite = 500;
        }

        return String(valor).trim().substring(0, limite);
    }

    function clonarDetalhes(detalhes) {
        if (
            detalhes === null ||
            detalhes === undefined
        ) {
            return {};
        }

        if (typeof detalhes === "object") {
            try {
                return JSON.parse(JSON.stringify(detalhes));
            } catch (erro) {
                return String(detalhes);
            }
        }

        return limparTexto(detalhes, 1000);
    }

    function obterCampo(objeto, nomes, valorPadrao) {
        for (var i = 0; i < nomes.length; i++) {
            var valor = objeto[nomes[i]];

            if (
                valor !== undefined &&
                valor !== null &&
                valor !== ""
            ) {
                return valor;
            }
        }

        return valorPadrao;
    }

    /* ==========================================================
       NORMALIZAR DADOS
       ========================================================== */

    function normalizarDados(dados) {
        dados = dados || {};

        var sessao = obterSessao();

        var codigo = obterCampo(
            dados, ["codigo", "codigoAcesso"],
            obterCampo(sessao, ["codigo", "codigoAcesso"], "")
        );

        var usuario = obterCampo(
            dados, ["usuario", "nome"],
            obterCampo(
                sessao, ["nome", "usuario"],
                "Usuário não identificado"
            )
        );

        var perfil = obterCampo(
            dados, ["perfil", "tipoPerfil"],
            obterCampo(sessao, ["perfil"], "")
        );

        var tipo = obterCampo(
            dados, ["tipo", "evento"],
            "SISTEMA"
        );

        var acao = obterCampo(
            dados, ["acao", "descricao"],
            "Ação realizada"
        );

        var entidade = obterCampo(
            dados, ["entidade", "entity"],
            ""
        );

        var registroId = obterCampo(
            dados, ["registroId", "recordId", "idRegistro"],
            ""
        );

        var pagina = obterCampo(
            dados, ["pagina", "page"],
            obterPagina()
        );

        var sucesso = dados.sucesso !== undefined ?
            Boolean(dados.sucesso) :
            true;

        var detalhes = dados.detalhes;

        if (
            detalhes === undefined ||
            detalhes === null
        ) {
            detalhes = obterCampo(
                dados, ["details", "mensagem", "motivo"],
                ""
            );
        }

        var dataHora = obterCampo(
            dados, ["dataHora", "dataHoraRegistro"],
            agora()
        );

        return {
            id: dados.id || gerarId(),

            tipo: limparTexto(tipo, 80),

            acao: limparTexto(acao, 500),

            entidade: limparTexto(entidade, 100),

            registroId: limparTexto(registroId, 100),

            codigo: limparTexto(codigo, 100),

            codigoAcesso: limparTexto(codigo, 100),

            usuario: limparTexto(usuario, 150),

            perfil: limparTexto(perfil, 50),

            pagina: limparTexto(pagina, 150),

            sucesso: sucesso,

            detalhes: clonarDetalhes(detalhes),

            dataHora: dataHora
        };
    }

    /* ==========================================================
       OBTER TODOS OS LOGS
       ========================================================== */

    function obterTodos() {
        var modulo = obterModuloStorage();

        try {
            if (modulo) {
                if (typeof modulo.getAll === "function") {
                    var todos = modulo.getAll();

                    return Array.isArray(todos) ? todos : [];
                }

                if (typeof modulo.get === "function") {
                    var registros = modulo.get();

                    return Array.isArray(registros) ?
                        registros :
                        [];
                }
            }
        } catch (erro) {
            console.error("Erro ao obter logs:", erro);
        }

        return [];
    }

    /* ==========================================================
       REGISTRAR LOG
       ========================================================== */

    function registrar(dados) {
        var registro = normalizarDados(dados || {});
        var modulo = obterModuloStorage();

        try {
            if (
                modulo &&
                typeof modulo.add === "function"
            ) {
                var resultado = modulo.add(registro);

                if (resultado === false) {
                    console.error(
                        "O armazenamento recusou o registro do log.",
                        registro
                    );
                }

                return registro;
            }

            console.warn(
                "Storage.logs.add não está disponível. O log não foi persistido.",
                registro
            );

            return registro;
        } catch (erro) {
            console.error("Erro ao registrar log:", erro);

            return registro;
        }
    }

    /* ==========================================================
       ALIASES DE COMPATIBILIDADE
       ========================================================== */

    function adicionar(dados) {
        return registrar(dados);
    }

    function get() {
        return obterTodos();
    }

    function getAll() {
        return obterTodos();
    }

    /* ==========================================================
       ACESSO À PÁGINA
       ========================================================== */

    function acessoPagina(pagina, detalhes) {
        pagina = pagina || obterPagina();

        return registrar({
            tipo: "ACESSO_PAGINA",
            acao: "Acessou a página " + pagina,
            pagina: pagina,
            detalhes: detalhes || ""
        });
    }

    function acesso(dados, detalhes) {
        if (dados && typeof dados === "object") {
            return registrar(dados);
        }

        return registrar({
            tipo: "ACESSO",
            acao: dados || "Acesso registrado",
            detalhes: detalhes || {}
        });
    }

    /* ==========================================================
       LOGIN
       ========================================================== */

    function login(dados) {
        dados = dados || {};

        return registrar({
            tipo: "LOGIN",
            acao: dados.acao || "Login realizado com sucesso",
            codigo: dados.codigo || dados.codigoAcesso,
            usuario: dados.usuario || dados.nome,
            perfil: dados.perfil || dados.tipo,
            sucesso: true,
            detalhes: dados.detalhes || ""
        });
    }

    /* ==========================================================
       TENTATIVA DE LOGIN
       ========================================================== */

    function tentativaLogin(dados) {
        dados = dados || {};

        return registrar({
            tipo: "TENTATIVA_LOGIN",
            acao: dados.acao || "Tentativa de acesso realizada",
            codigo: dados.codigo || dados.codigoAcesso,
            usuario: dados.usuario || dados.nome || "Não identificado",
            perfil: dados.perfil || dados.tipo || "",
            sucesso: dados.sucesso !== undefined ?
                dados.sucesso :
                false,
            detalhes: dados.detalhes || dados.motivo || ""
        });
    }

    function tentativaAcesso(dados) {
        return tentativaLogin(dados || {});
    }

    /* ==========================================================
       LOGOUT
       ========================================================== */

    function logout(dados) {
        dados = dados || {};

        return registrar({
            tipo: "LOGOUT",
            acao: dados.acao || "Sessão encerrada",
            codigo: dados.codigo || dados.codigoAcesso,
            usuario: dados.usuario || dados.nome,
            perfil: dados.perfil || dados.tipo,
            sucesso: true,
            detalhes: dados.detalhes || ""
        });
    }

    /* ==========================================================
       CRIAÇÃO
       ========================================================== */

    function criar(dados) {
        dados = dados || {};

        return registrar({
            tipo: dados.tipo || "CRIACAO",
            acao: dados.acao || "Registro criado",
            entidade: dados.entidade || dados.entity,
            registroId: dados.registroId || dados.recordId,
            detalhes: dados.detalhes || dados.details || "",
            sucesso: dados.sucesso !== undefined ?
                dados.sucesso :
                true
        });
    }

    /* ==========================================================
       ALTERAÇÃO
       ========================================================== */

    function alterar(dados) {
        dados = dados || {};

        return registrar({
            tipo: dados.tipo || "ALTERACAO",
            acao: dados.acao || "Registro alterado",
            entidade: dados.entidade || dados.entity,
            registroId: dados.registroId || dados.recordId,
            detalhes: dados.detalhes || dados.details || "",
            sucesso: dados.sucesso !== undefined ?
                dados.sucesso :
                true
        });
    }

    /* ==========================================================
       EXCLUSÃO
       ========================================================== */

    function excluir(dados) {
        dados = dados || {};

        return registrar({
            tipo: dados.tipo || "EXCLUSAO",
            acao: dados.acao || "Registro excluído",
            entidade: dados.entidade || dados.entity,
            registroId: dados.registroId || dados.recordId,
            detalhes: dados.detalhes || dados.details || "",
            sucesso: dados.sucesso !== undefined ?
                dados.sucesso :
                true
        });
    }

    /* ==========================================================
       REVOGAÇÃO
       ========================================================== */

    function revogar(dados) {
        dados = dados || {};

        return registrar({
            tipo: "REVOGACAO",
            acao: dados.acao || "Acesso revogado",
            entidade: dados.entidade || "ACESSO",
            registroId: dados.registroId || dados.recordId,
            codigo: dados.codigo || dados.codigoAcesso,
            detalhes: dados.detalhes || "",
            sucesso: dados.sucesso !== undefined ?
                dados.sucesso :
                true
        });
    }

    /* ==========================================================
       CONSULTA
       ========================================================== */

    function consulta(dados) {
        dados = dados || {};

        return registrar({
            tipo: dados.tipo || "CONSULTA",
            acao: dados.acao || "Registro consultado",
            entidade: dados.entidade || dados.entity,
            registroId: dados.registroId || dados.recordId,
            detalhes: dados.detalhes || ""
        });
    }

    /* ==========================================================
       ANEXO
       ========================================================== */

    function anexo(dados) {
        dados = dados || {};

        return registrar({
            tipo: "ANEXO",
            acao: dados.acao || "Arquivo anexado",
            entidade: dados.entidade || dados.entity || "ATENDIMENTO",
            registroId: dados.registroId || dados.recordId,
            detalhes: dados.detalhes || dados.nomeArquivo || ""
        });
    }

    /* ==========================================================
       ERRO
       ========================================================== */

    function erro(dados, detalhes) {
        if (typeof dados === "string") {
            dados = {
                acao: dados,
                detalhes: detalhes || ""
            };
        }

        dados = dados || {};

        return registrar({
            tipo: "ERRO",
            acao: dados.acao || "Erro durante operação",
            entidade: dados.entidade || dados.entity || "",
            registroId: dados.registroId || dados.recordId || "",
            sucesso: false,
            detalhes: dados.detalhes || dados.mensagem || ""
        });
    }

    /* ==========================================================
       BUSCAR LOGS
       ========================================================== */

    function buscar(filtros) {
        filtros = filtros || {};

        var registros = obterTodos();

        var tipo = limparTexto(
            filtros.tipo || filtros.evento || "",
            80
        ).toUpperCase();

        var usuario = limparTexto(
            filtros.usuario || filtros.nome || "",
            150
        ).toLowerCase();

        var codigo = limparTexto(
            filtros.codigo || filtros.codigoAcesso || "",
            100
        ).toUpperCase();

        var data = limparTexto(filtros.data || "", 20);

        var entidade = limparTexto(
            filtros.entidade || "",
            100
        ).toUpperCase();

        var registroId = limparTexto(
            filtros.registroId || "",
            100
        );

        if (tipo) {
            registros = registros.filter(function(log) {
                return String(log.tipo || "")
                    .toUpperCase()
                    .indexOf(tipo) !== -1;
            });
        }

        if (usuario) {
            registros = registros.filter(function(log) {
                return String(log.usuario || "")
                    .toLowerCase()
                    .indexOf(usuario) !== -1;
            });
        }

        if (codigo) {
            registros = registros.filter(function(log) {
                return String(log.codigo || log.codigoAcesso || "")
                    .toUpperCase()
                    .indexOf(codigo) !== -1;
            });
        }

        if (data) {
            registros = registros.filter(function(log) {
                var dataLog = String(log.dataHora || "").substring(0, 10);

                return dataLog === data;
            });
        }

        if (entidade) {
            registros = registros.filter(function(log) {
                return String(log.entidade || "")
                    .toUpperCase() === entidade;
            });
        }

        if (registroId) {
            registros = registros.filter(function(log) {
                return String(log.registroId || "") === registroId;
            });
        }

        return registros.sort(function(a, b) {
            var dataA = new Date(a.dataHora || 0).getTime();
            var dataB = new Date(b.dataHora || 0).getTime();

            return dataB - dataA;
        });
    }

    /* ==========================================================
       ÚLTIMOS LOGS
       ========================================================== */

    function ultimos(limite) {
        limite = Number(limite);

        if (!limite || limite < 1) {
            limite = 50;
        }

        return buscar({}).slice(0, limite);
    }

    /* ==========================================================
       CONTAGEM
       ========================================================== */

    function contar(filtros) {
        return buscar(filtros || {}).length;
    }

    function contarPorTipo() {
        var registros = obterTodos();
        var resultado = {};

        registros.forEach(function(log) {
            var tipo = log.tipo || "OUTROS";

            if (!resultado[tipo]) {
                resultado[tipo] = 0;
            }

            resultado[tipo]++;
        });

        return resultado;
    }

    /* ==========================================================
       RESUMO PARA RELATÓRIOS
       ========================================================== */

    function resumo() {
        var registros = obterTodos();
        var tipos = contarPorTipo();

        var resultado = {
            total: registros.length,
            acessos: 0,
            logins: 0,
            tentativas: 0,
            alteracoes: 0,
            criacoes: 0,
            exclusoes: 0,
            porTipo: tipos
        };

        registros.forEach(function(log) {
            var tipo = String(log.tipo || "").toUpperCase();

            if (tipo === "ACESSO_PAGINA") {
                resultado.acessos++;
            }

            if (tipo === "LOGIN") {
                resultado.logins++;
            }

            if (
                tipo === "TENTATIVA_LOGIN" ||
                tipo === "TENTATIVA_ACESSO"
            ) {
                resultado.tentativas++;
            }

            if (
                tipo === "ALTERACAO" ||
                tipo === "ALTERAÇÃO" ||
                tipo.indexOf("ALTERACAO_") === 0 ||
                tipo.indexOf("ALTERAÇÃO_") === 0
            ) {
                resultado.alteracoes++;
            }

            if (
                tipo === "CRIACAO" ||
                tipo === "CRIAÇÃO" ||
                tipo.indexOf("CRIACAO_") === 0 ||
                tipo.indexOf("CRIAÇÃO_") === 0
            ) {
                resultado.criacoes++;
            }

            if (
                tipo === "EXCLUSAO" ||
                tipo === "EXCLUSÃO" ||
                tipo.indexOf("EXCLUSAO_") === 0 ||
                tipo.indexOf("EXCLUSÃO_") === 0
            ) {
                resultado.exclusoes++;
            }
        });

        return resultado;
    }

    /* ==========================================================
       FORMATAÇÃO PARA EXIBIÇÃO
       ========================================================== */

    function formatarTipo(tipo) {
        var mapa = {
            ACESSO_PAGINA: "Acesso à página",
            ACESSO: "Acesso",
            LOGIN: "Login",
            TENTATIVA_LOGIN: "Tentativa de login",
            TENTATIVA_ACESSO: "Tentativa de acesso",
            LOGOUT: "Logout",
            CRIACAO: "Criação",
            CRIAÇÃO: "Criação",
            ALTERACAO: "Alteração",
            ALTERAÇÃO: "Alteração",
            EXCLUSAO: "Exclusão",
            EXCLUSÃO: "Exclusão",
            REVOGACAO: "Revogação",
            REVOGAÇÃO: "Revogação",
            CONSULTA: "Consulta",
            ANEXO: "Anexo",
            ERRO: "Erro",
            SISTEMA: "Sistema"
        };

        if (mapa[tipo]) {
            return mapa[tipo];
        }

        return String(tipo || "Sistema")
            .replace(/_/g, " ");
    }

    function classeTipo(tipo) {
        var valor = String(tipo || "").toUpperCase();

        if (
            valor === "LOGIN" ||
            valor.indexOf("CRIACAO") === 0 ||
            valor.indexOf("CRIAÇÃO") === 0
        ) {
            return "sucesso";
        }

        if (
            valor.indexOf("EXCLUSAO") === 0 ||
            valor.indexOf("EXCLUSÃO") === 0 ||
            valor === "ERRO"
        ) {
            return "erro";
        }

        if (
            valor.indexOf("REVOGACAO") === 0 ||
            valor.indexOf("REVOGAÇÃO") === 0 ||
            valor.indexOf("TENTATIVA") === 0
        ) {
            return "aviso";
        }

        return "info";
    }

    /* ==========================================================
       LIMPAR LOGS LOCAIS

       Usa Storage.logs.clear() quando disponível.
       Não apaga os logs caso o método não exista.
       ========================================================== */

    function limparLocal() {
        var modulo = obterModuloStorage();

        if (!modulo || typeof modulo.clear !== "function") {
            console.warn(
                "A limpeza não foi executada: Storage.logs.clear() não está disponível."
            );

            return false;
        }

        try {
            modulo.clear();

            console.warn("Os logs locais foram limpos.");

            return true;
        } catch (erro) {
            console.error("Erro ao limpar logs locais:", erro);

            return false;
        }
    }

    /* ==========================================================
       API PÚBLICA
       ========================================================== */

    var Logs = {
        CONFIG: CONFIG,

        registrar: registrar,
        adicionar: adicionar,

        acesso: acesso,
        acessoPagina: acessoPagina,

        login: login,
        tentativaLogin: tentativaLogin,
        tentativaAcesso: tentativaAcesso,
        logout: logout,

        criar: criar,
        alterar: alterar,
        excluir: excluir,
        revogar: revogar,
        consulta: consulta,
        anexo: anexo,
        erro: erro,

        obterTodos: obterTodos,
        get: get,
        getAll: getAll,

        buscar: buscar,
        ultimos: ultimos,
        contar: contar,
        contarPorTipo: contarPorTipo,
        resumo: resumo,

        formatarTipo: formatarTipo,
        classeTipo: classeTipo,

        limparLocal: limparLocal
    };

    window.Logs = Logs;

    /* ==========================================================
       INICIALIZAÇÃO
       ========================================================== */

    function inicializar() {
        console.log("Logs.js carregado.");
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            inicializar
        );
    } else {
        inicializar();
    }
})();