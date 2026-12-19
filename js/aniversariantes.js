/* ==========================================================
   INCLUSÃO ESCOLAR
   aniversariantes.js
   Lista de aniversariantes do mês
   ========================================================== */

(function() {
    "use strict";

    var Aniversariantes = {

        /* ------------------------------------------------------
           INICIALIZAÇÃO
        ------------------------------------------------------ */

        inicializar: function() {
            this.carregar();
            this.registrarAcesso();
        },


        /* ------------------------------------------------------
           OBTÉM A LISTA DE ALUNOS
        ------------------------------------------------------ */

        obterAlunos: function() {
            var armazenamento = window.Storage;

            if (!armazenamento) {
                console.warn("Storage não está disponível.");
                return [];
            }

            try {
                // API atual do sistema.
                if (
                    armazenamento.alunos &&
                    typeof armazenamento.alunos.get === "function"
                ) {
                    var alunos = armazenamento.alunos.get();
                    return Array.isArray(alunos) ? alunos : [];
                }

                // Compatibilidade com a API antiga.
                if (typeof armazenamento.getAlunos === "function") {
                    var listaAntiga = armazenamento.getAlunos();
                    return Array.isArray(listaAntiga) ?
                        listaAntiga :
                        [];
                }

            } catch (erro) {
                console.error("Erro ao carregar alunos:", erro);
            }

            return [];
        },


        /* ------------------------------------------------------
           CARREGAR ANIVERSARIANTES
        ------------------------------------------------------ */

        carregar: function() {
            var container = document.getElementById("aniversariantes");

            if (!container) {
                return;
            }

            var alunos = this.obterAlunos();
            var hoje = new Date();
            var mesAtual = hoje.getMonth() + 1;
            var aniversariantes = [];
            var self = this;

            alunos.forEach(function(aluno) {
                if (!aluno || typeof aluno !== "object") {
                    return;
                }

                var data = aluno.dataNascimento || aluno.nascimento;
                var partes = self.obterPartesData(data);

                if (!partes) {
                    return;
                }

                var mesNascimento = partes.mes;

                if (mesNascimento === mesAtual) {
                    aniversariantes.push({
                        aluno: aluno,
                        dia: partes.dia,
                        mes: partes.mes
                    });
                }
            });

            // Ordena os aniversariantes pelo dia do mês.
            aniversariantes.sort(function(a, b) {
                if (a.dia !== b.dia) {
                    return a.dia - b.dia;
                }

                var nomeA = String(a.aluno.nome || "");
                var nomeB = String(b.aluno.nome || "");

                return nomeA.localeCompare(nomeB, "pt-BR");
            });

            // Limpa o conteúdo anterior.
            container.textContent = "";

            if (aniversariantes.length === 0) {
                var vazio = document.createElement("p");
                vazio.className = "vazio";
                vazio.textContent =
                    "Nenhum aniversariante neste mês.";

                container.appendChild(vazio);
                return;
            }

            aniversariantes.forEach(function(item) {
                var card = document.createElement("div");
                card.className = "aniversariante-card";

                var nome = document.createElement("strong");
                nome.textContent = "🎂 " +
                    String(item.aluno.nome || "Aluno sem nome");

                var quebra = document.createElement("br");

                var dataElemento = document.createElement("span");
                dataElemento.textContent =
                    self.formatarDiaAniversario(
                        item.dia,
                        item.mes
                    );

                card.appendChild(nome);
                card.appendChild(quebra);
                card.appendChild(dataElemento);

                container.appendChild(card);
            });
        },


        /* ------------------------------------------------------
           INTERPRETA A DATA DE NASCIMENTO
        ------------------------------------------------------ */

        obterPartesData: function(data) {
            if (!data) {
                return null;
            }

            var texto = String(data).trim();
            var correspondencia;

            // Formato YYYY-MM-DD, inclusive quando há horário.
            correspondencia = texto.match(
                /^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/
            );

            if (correspondencia) {
                var ano = Number(correspondencia[1]);
                var mes = Number(correspondencia[2]);
                var dia = Number(correspondencia[3]);

                if (!this.dataValida(ano, mes, dia)) {
                    return null;
                }

                return {
                    ano: ano,
                    mes: mes,
                    dia: dia
                };
            }

            // Compatibilidade com datas no formato DD/MM/YYYY.
            correspondencia = texto.match(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
            );

            if (correspondencia) {
                var diaBR = Number(correspondencia[1]);
                var mesBR = Number(correspondencia[2]);
                var anoBR = Number(correspondencia[3]);

                if (!this.dataValida(anoBR, mesBR, diaBR)) {
                    return null;
                }

                return {
                    ano: anoBR,
                    mes: mesBR,
                    dia: diaBR
                };
            }

            return null;
        },


        /* ------------------------------------------------------
           VALIDA DATA REAL
        ------------------------------------------------------ */

        dataValida: function(ano, mes, dia) {
            if (!Number.isInteger(ano) ||
                !Number.isInteger(mes) ||
                !Number.isInteger(dia) ||
                ano < 1 ||
                mes < 1 ||
                mes > 12 ||
                dia < 1 ||
                dia > 31
            ) {
                return false;
            }

            var data = new Date(ano, mes - 1, dia);

            return (
                data.getFullYear() === ano &&
                data.getMonth() === mes - 1 &&
                data.getDate() === dia
            );
        },


        /* ------------------------------------------------------
           FORMATAR DIA DO ANIVERSÁRIO
        ------------------------------------------------------ */

        formatarDiaAniversario: function(dia, mes) {
            return (
                String(dia).padStart(2, "0") +
                "/" +
                String(mes).padStart(2, "0")
            );
        },


        /* ------------------------------------------------------
           REGISTRAR ACESSO
        ------------------------------------------------------ */

        registrarAcesso: function() {
            var logs = window.Logs;

            if (!logs ||
                typeof logs.registrar !== "function"
            ) {
                return;
            }

            try {
                logs.registrar({
                    tipo: "ACESSO_MODULO",
                    acao: "Carregou aniversariantes do mês",
                    pagina: "index.html"
                });
            } catch (erro) {
                // Falhas de auditoria não devem bloquear a página.
                console.warn(
                    "Não foi possível registrar o acesso aos aniversariantes:",
                    erro
                );
            }
        }
    };


    /* ==========================================================
       COMPATIBILIDADE COM O APP.JS
    ========================================================== */

    window.Aniversariantes = Aniversariantes;

    // Mantém a função antiga disponível para outros arquivos.
    window.carregarAniversariantes = function() {
        Aniversariantes.carregar();
    };


    /* ==========================================================
       INICIALIZAÇÃO AUTOMÁTICA
    ========================================================== */

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            function() {
                Aniversariantes.inicializar();
            }
        );
    } else {
        Aniversariantes.inicializar();
    }

})();