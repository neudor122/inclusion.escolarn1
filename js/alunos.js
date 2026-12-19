/* ==========================================================
   ALUNOS.JS
   Sistema Inclusão Escolar

   Responsável por:
   - Listagem de alunos
   - Pesquisa
   - Filtro por turma
   - Exibição de foto
   - Acesso à ficha do aluno
   - Edição
   - Exclusão
   - Auditoria
   ========================================================== */

var Alunos = (function() {
    "use strict";

    var CONFIG = {
        pagina: "alunos.html"
    };

    /* ========================================================
       UTILITÁRIOS
       ======================================================== */

    function elemento(id) {
        return document.getElementById(id);
    }

    function escapar(valor) {
        if (
            typeof Utils !== "undefined" &&
            typeof Utils.escaparHTML === "function"
        ) {
            return Utils.escaparHTML(
                String(valor == null ? "" : valor)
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
            typeof UI !== "undefined" &&
            typeof UI.sucesso === "function"
        ) {
            UI.sucesso(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function mostrarErro(mensagem) {
        if (
            typeof UI !== "undefined" &&
            typeof UI.erro === "function"
        ) {
            UI.erro(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function confirmar(mensagem) {
        if (
            typeof UI !== "undefined" &&
            typeof UI.confirmar === "function"
        ) {
            return Promise.resolve(
                UI.confirmar(mensagem)
            );
        }

        return Promise.resolve(
            window.confirm(mensagem)
        );
    }

    function obterLista(modulo) {
        if (
            typeof Storage === "undefined" ||
            !Storage[modulo]
        ) {
            return [];
        }

        if (typeof Storage[modulo].get === "function") {
            var resultado = Storage[modulo].get();

            return Array.isArray(resultado) ?
                resultado :
                [];
        }

        return [];
    }

    function obterAlunoPorId(id) {
        if (
            typeof Storage !== "undefined" &&
            Storage.alunos &&
            typeof Storage.alunos.getOne === "function"
        ) {
            return Storage.alunos.getOne(id);
        }

        return obterLista("alunos").find(function(aluno) {
            return String(aluno.id) === String(id);
        }) || null;
    }

    function obterIdAluno(aluno) {
        return aluno && aluno.id != null ?
            String(aluno.id) :
            "";
    }

    function registrarAuditoria(metodo, dados) {
        if (
            typeof Auditoria !== "undefined" &&
            typeof Auditoria[metodo] === "function"
        ) {
            try {
                Auditoria[metodo](dados);
            } catch (erro) {
                console.error(
                    "Erro ao registrar auditoria:",
                    erro
                );
            }
        }
    }

    /* ========================================================
       INICIALIZAÇÃO
       ======================================================== */

    function inicializar() {
        if (!elemento("listaAlunos")) {
            return;
        }

        configurarEventos();
        carregarTurmas();
        carregar();
        registrarAcesso();
    }

    /* ========================================================
       EVENTOS
       ======================================================== */

    function configurarEventos() {
        var pesquisa = elemento("pesquisaAluno");

        if (pesquisa) {
            pesquisa.addEventListener("input", carregar);
        }

        var filtro = elemento("filtroTurma");

        if (filtro) {
            filtro.addEventListener("change", carregar);
        }

        /*
         * Permite abrir:
         * alunos.html?turma=ID
         */
        var params = new URLSearchParams(
            window.location.search
        );

        var turmaURL = params.get("turma");

        if (turmaURL && filtro) {
            filtro.value = turmaURL;
        }
    }

    /* ========================================================
       TURMAS
       ======================================================== */

    function carregarTurmas() {
        var select = elemento("filtroTurma");

        if (!select) {
            return;
        }

        var valorAtual = select.value;
        var params = new URLSearchParams(
            window.location.search
        );
        var turmaURL = params.get("turma");

        var turmas = obterLista("turmas");

        select.innerHTML =
            '<option value="">Todas as turmas</option>';

        turmas.sort(function(a, b) {
            return String(a.nome || "").localeCompare(
                String(b.nome || ""),
                "pt-BR"
            );
        });

        turmas.forEach(function(turma) {
            var option = document.createElement("option");

            option.value = turma.id == null ?
                "" :
                String(turma.id);

            option.textContent = turma.nome || "Turma sem nome";

            select.appendChild(option);
        });

        if (valorAtual) {
            select.value = valorAtual;
        } else if (turmaURL) {
            select.value = turmaURL;
        }
    }

    /* ========================================================
       CARREGAR ALUNOS
       ======================================================== */

    function carregar() {
        var tbody = elemento("listaAlunos");

        if (!tbody) {
            return;
        }

        var alunos = obterLista("alunos").slice();

        var campoPesquisa = elemento("pesquisaAluno");
        var pesquisa = campoPesquisa ?
            String(campoPesquisa.value || "")
            .trim()
            .toLowerCase() :
            "";

        var campoTurma = elemento("filtroTurma");
        var turmaSelecionada = campoTurma ?
            String(campoTurma.value || "") :
            "";

        if (pesquisa) {
            alunos = alunos.filter(function(aluno) {
                var texto = [
                        aluno.nome,
                        aluno.cpf,
                        aluno.responsavel,
                        aluno.necessidade,
                        aluno.necessidadeOutra,
                        aluno.residencia,
                        aluno.endereco
                    ]
                    .filter(function(item) {
                        return item != null && item !== "";
                    })
                    .join(" ")
                    .toLowerCase();

                return texto.includes(pesquisa);
            });
        }

        if (turmaSelecionada) {
            alunos = alunos.filter(function(aluno) {
                var turmaId = aluno.turmaId != null ?
                    String(aluno.turmaId) :
                    "";

                var turma = aluno.turma != null ?
                    String(aluno.turma) :
                    "";

                return turmaId === turmaSelecionada ||
                    turma === turmaSelecionada;
            });
        }

        alunos.sort(function(a, b) {
            return String(a.nome || "").localeCompare(
                String(b.nome || ""),
                "pt-BR"
            );
        });

        if (alunos.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="5" class="estado-vazio">' +
                "Nenhum aluno encontrado." +
                "</td></tr>";

            return;
        }

        tbody.innerHTML = alunos.map(function(aluno) {
            return renderizarLinha(aluno);
        }).join("");
    }

    /* ========================================================
       LINHA DA TABELA
       ======================================================== */

    function renderizarLinha(aluno) {
        var turma = obterTurma(aluno);
        var necessidade = obterNecessidade(aluno);
        var id = obterIdAluno(aluno);

        var foto = aluno.foto ||
            aluno.fotoBase64 ||
            "assets/img/aluno-padrao.png";

        var nome = aluno.nome || "Sem nome";

        return `
            <tr>
                <td>
                    <div class="foto-tabela">
                        <img
                            src="${escapar(foto)}"
                            alt="Foto de ${escapar(nome)}"
                            onerror="this.onerror=null;this.src='assets/img/aluno-padrao.png';"
                        >
                    </div>
                </td>

                <td>
                    <div class="aluno-nome-tabela">
                        <strong>${escapar(nome)}</strong>
                    </div>
                </td>

                <td>
                    ${escapar(
                        turma && turma.nome
                            ? turma.nome
                            : aluno.turmaNome || "Sem turma"
                    )}
                </td>

                <td>
                    <span class="badge badge-info">
                        ${escapar(necessidade)}
                    </span>
                </td>

                <td>
                    <div class="acoes-tabela">
                        <a
                            href="ficha-aluno.html?id=${encodeURIComponent(id)}"
                            class="btn btn-sm btn-primary"
                        >
                            Ficha
                        </a>

                        <a
                            href="aluno.html?id=${encodeURIComponent(id)}"
                            class="btn btn-sm btn-outline"
                        >
                            Editar
                        </a>

                        <button
                            type="button"
                            class="btn btn-sm btn-danger"
                            onclick="Alunos.excluir('${escapar(id)}')"
                        >
                            Excluir
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    /* ========================================================
       TURMA DO ALUNO
       ======================================================== */

    function obterTurma(aluno) {
        if (!aluno) {
            return null;
        }

        var turmaId = aluno.turmaId || aluno.turma;

        if (!turmaId) {
            return null;
        }

        if (
            typeof Storage !== "undefined" &&
            Storage.turmas &&
            typeof Storage.turmas.getOne === "function"
        ) {
            var turmaEncontrada =
                Storage.turmas.getOne(turmaId);

            if (turmaEncontrada) {
                return turmaEncontrada;
            }
        }

        var turmas = obterLista("turmas");

        return turmas.find(function(turma) {
            return String(turma.id) === String(turmaId);
        }) || null;
    }

    /* ========================================================
       NECESSIDADE ESPECÍFICA
       ======================================================== */

    function obterNecessidade(aluno) {
        if (!aluno) {
            return "Não informada";
        }

        if (aluno.necessidade === "Outro") {
            return aluno.necessidadeOutra ||
                "Outra necessidade";
        }

        if (
            typeof Utils !== "undefined" &&
            typeof Utils.obterNomeNecessidade === "function"
        ) {
            return Utils.obterNomeNecessidade(
                aluno.necessidade,
                aluno.necessidadeOutra
            );
        }

        return aluno.necessidade || "Não informada";
    }

    /* ========================================================
       EXCLUIR ALUNO
       ======================================================== */

    async function excluir(id) {
        var aluno = obterAlunoPorId(id);

        if (!aluno) {
            mostrarErro("Aluno não encontrado.");
            return;
        }

        var confirmou = await confirmar(
            'Deseja realmente excluir o aluno "' +
            (aluno.nome || "Sem nome") +
            '"?'
        );

        if (!confirmou) {
            return;
        }

        try {
            /*
             * Não exclui automaticamente os atendimentos.
             * Primeiro avisa que o aluno possui histórico.
             */
            var atendimentos = [];

            if (
                typeof Storage !== "undefined" &&
                Storage.atendimentos &&
                typeof Storage.atendimentos.getByAluno ===
                "function"
            ) {
                atendimentos =
                    Storage.atendimentos.getByAluno(id) || [];
            } else {
                atendimentos = obterLista("atendimentos").filter(
                    function(atendimento) {
                        return String(
                            atendimento.alunoId ||
                            atendimento.idAluno ||
                            ""
                        ) === String(id);
                    }
                );
            }

            if (atendimentos.length > 0) {
                var excluirMesmoAssim = await confirmar(
                    "Este aluno possui " +
                    atendimentos.length +
                    " atendimento(s) registrado(s).\n\n" +
                    "O histórico de atendimentos não será apagado " +
                    "automaticamente e poderá ficar sem acesso " +
                    "normal ao cadastro do aluno.\n\n" +
                    "Deseja continuar?"
                );

                if (!excluirMesmoAssim) {
                    return;
                }
            }

            if (
                typeof Storage === "undefined" ||
                !Storage.alunos ||
                typeof Storage.alunos.remove !== "function"
            ) {
                throw new Error(
                    "A função Storage.alunos.remove não está disponível."
                );
            }

            Storage.alunos.remove(id);

            registrarAuditoria("excluirAluno", {
                registroId: id,
                detalhes: {
                    nome: aluno.nome || "",
                    turmaId: aluno.turmaId || aluno.turma || "",
                    cpf: aluno.cpf ?
                        "informado" :
                        "não informado"
                }
            });

            carregar();

            mostrarSucesso("Aluno excluído com sucesso.");
        } catch (erro) {
            console.error("Erro ao excluir aluno:", erro);

            registrarAuditoria("erro", {
                entidade: "ALUNO",
                registroId: id,
                acao: "Erro ao excluir aluno",
                detalhes: erro.message || String(erro)
            });

            mostrarErro(
                erro.message ||
                "Não foi possível excluir o aluno."
            );
        }
    }

    /* ========================================================
       REGISTRAR ACESSO À PÁGINA
       ======================================================== */

    function registrarAcesso() {
        if (
            typeof Logs !== "undefined" &&
            typeof Logs.acessoPagina === "function"
        ) {
            Logs.acessoPagina(
                CONFIG.pagina,
                "Acessou a lista de alunos"
            );
        }
    }

    /* ========================================================
       API PÚBLICA
       ======================================================== */

    return {
        CONFIG: CONFIG,
        inicializar: inicializar,
        carregar: carregar,
        carregarTurmas: carregarTurmas,
        obterTurma: obterTurma,
        obterNecessidade: obterNecessidade,
        excluir: excluir
    };
})();

/* ==========================================================
   DISPONIBILIZAR GLOBALMENTE
   ========================================================== */

window.Alunos = Alunos;

/* ==========================================================
   INICIALIZAÇÃO DA PÁGINA
   ========================================================== */

document.addEventListener("DOMContentLoaded", function() {
    if (document.getElementById("listaAlunos")) {
        Alunos.inicializar();
    }
});