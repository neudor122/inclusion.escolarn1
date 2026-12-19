/* ==========================================================
   INCLUSÃO ESCOLAR
   app.js
   Inicialização da página inicial / dashboard
   ========================================================== */

(function() {
    "use strict";

    var App = {

        /* ------------------------------------------------------
           INICIALIZAÇÃO
        ------------------------------------------------------ */

        iniciar: function() {
            this.configurarNavegacao();
            this.carregarResumo();
            this.inicializarModulos();
            this.registrarAcessoPagina();
        },


        /* ------------------------------------------------------
           NAVEGAÇÃO
           Compatível com a classe "ativo" do index.html
        ------------------------------------------------------ */

        configurarNavegacao: function() {
            var links = document.querySelectorAll(
                ".sidebar nav a"
            );

            var paginaAtual = window.location.pathname
                .split("/")
                .pop();

            if (!paginaAtual) {
                paginaAtual = "index.html";
            }

            Array.prototype.forEach.call(
                links,
                function(link) {
                    var destino = link.getAttribute("href");

                    if (!destino) {
                        return;
                    }

                    var paginaDestino = destino
                        .split("/")
                        .pop()
                        .split("?")[0]
                        .split("#")[0];

                    /*
                     * Mantém o item correto destacado ao carregar
                     * uma página, utilizando a classe "ativo".
                     */
                    if (paginaDestino === paginaAtual) {
                        link.classList.add("ativo");
                    } else {
                        link.classList.remove("ativo");
                    }

                    /*
                     * Não altera a navegação padrão dos links.
                     * O navegador continua abrindo a página normalmente.
                     */
                }
            );
        },


        /* ------------------------------------------------------
           RESUMO DO DASHBOARD
        ------------------------------------------------------ */

        carregarResumo: function() {
            try {
                var armazenamento = window.Storage;
                var resumo = {};

                if (
                    armazenamento &&
                    typeof armazenamento.resumo === "function"
                ) {
                    resumo = armazenamento.resumo() || {};
                }

                /*
                 * Compatibilidade com a estrutura de resumo.
                 */
                this.definirTexto(
                    "totalTurmas",
                    resumo.turmas != null ? resumo.turmas : 0
                );

                this.definirTexto(
                    "totalAlunos",
                    resumo.alunos != null ? resumo.alunos : 0
                );

                this.definirTexto(
                    "totalAtendimentos",
                    resumo.atendimentos != null ?
                    resumo.atendimentos :
                    0
                );

            } catch (erro) {
                console.error(
                    "Erro ao carregar resumo do sistema:",
                    erro
                );

                this.definirTexto("totalTurmas", 0);
                this.definirTexto("totalAlunos", 0);
                this.definirTexto("totalAtendimentos", 0);
            }
        },


        /* ------------------------------------------------------
           INICIALIZAÇÃO DOS MÓDULOS DA HOME
        ------------------------------------------------------ */

        inicializarModulos: function() {
            /*
             * Cada módulo é inicializado independentemente.
             * A falha em um módulo não bloqueia os demais.
             */

            var avisos = window.Avisos;

            if (
                avisos &&
                typeof avisos.inicializar === "function"
            ) {
                try {
                    avisos.inicializar();
                } catch (erro) {
                    console.error(
                        "Erro ao inicializar avisos:",
                        erro
                    );
                }
            }

            var aniversariantes = window.Aniversariantes;

            if (
                aniversariantes &&
                typeof aniversariantes.inicializar === "function"
            ) {
                try {
                    aniversariantes.inicializar();
                } catch (erro) {
                    console.error(
                        "Erro ao inicializar aniversariantes:",
                        erro
                    );
                }
            }
        },


        /* ------------------------------------------------------
           REGISTRO DE ACESSO
        ------------------------------------------------------ */

        registrarAcessoPagina: function() {
            var logs = window.Logs;

            if (!logs ||
                typeof logs.registrar !== "function"
            ) {
                return;
            }

            try {
                var sessao = null;
                var armazenamento = window.Storage;

                /*
                 * Tenta recuperar a sessão pelo Storage.
                 */
                if (
                    armazenamento &&
                    typeof armazenamento.getSessao === "function"
                ) {
                    sessao = armazenamento.getSessao();
                }

                /*
                 * Compatibilidade com o módulo Acesso.
                 */
                if (!sessao && window.Acesso) {
                    if (
                        typeof window.Acesso.obterSessao ===
                        "function"
                    ) {
                        sessao = window.Acesso.obterSessao();
                    }
                }

                if (!sessao) {
                    sessao = {};
                }

                var codigoAcesso =
                    sessao.codigo != null ?
                    sessao.codigo :
                    (
                        sessao.codigoAcesso != null ?
                        sessao.codigoAcesso :
                        null
                    );

                logs.registrar({
                    tipo: "ACESSO_PAGINA",
                    acao: "Acessou o painel inicial",
                    pagina: "index.html",
                    codigoAcesso: codigoAcesso,
                    perfil: sessao.perfil != null ?
                        sessao.perfil :
                        null
                });

            } catch (erro) {
                /*
                 * O registro de acesso não deve impedir
                 * o funcionamento da interface.
                 */
                console.warn(
                    "Não foi possível registrar o acesso:",
                    erro
                );
            }
        },


        /* ------------------------------------------------------
           ATUALIZAÇÃO DO DASHBOARD
        ------------------------------------------------------ */

        atualizar: function() {
            this.carregarResumo();
            this.inicializarModulos();
        },


        /* ------------------------------------------------------
           ATUALIZA TEXTO DE UM ELEMENTO
        ------------------------------------------------------ */

        definirTexto: function(id, valor) {
            var elemento = document.getElementById(id);

            if (!elemento) {
                return;
            }

            elemento.textContent =
                valor != null ? String(valor) : "0";
        },


        /* ------------------------------------------------------
           REDIRECIONAMENTO
        ------------------------------------------------------ */

        irPara: function(url) {
            if (!url) {
                return;
            }

            window.location.href = url;
        }
    };


    /* ==========================================================
       DISPONIBILIZA O MÓDULO GLOBALMENTE
    ========================================================== */

    window.App = App;


    /* ==========================================================
       INICIALIZAÇÃO AUTOMÁTICA
    ========================================================== */

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            function() {
                App.iniciar();
            }
        );
    } else {
        App.iniciar();
    }

})();