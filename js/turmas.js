```javascript
/* ==========================================================
   TURMAS.JS
   Sistema Inclusão Escolar
   Gerenciamento de turmas
   ========================================================== */

(function () {
    "use strict";

    const CONFIG = {
        pagina: "turmas.html"
    };

    let turmaEmEdicao = null;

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

        return String(valor ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function mostrarSucesso(mensagem) {
        if (window.UI && typeof UI.sucesso === "function") {
            UI.sucesso(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function mostrarErro(mensagem) {
        if (window.UI && typeof UI.erro === "function") {
            UI.erro(mensagem);
        } else {
            alert(mensagem);
        }
    }

    function mostrarAviso(mensagem) {
        if (window.UI && typeof UI.aviso === "function") {
            UI.aviso(mensagem);
        } else {
            alert(mensagem);
        }
    }

    async function confirmar(mensagem) {
        if (window.UI && typeof UI.confirmar === "function") {
            return await UI.confirmar(mensagem);
        }

        return window.confirm(mensagem);
    }

    function abrirModal() {
        const modal = document.getElementById("modalTurma");

        if (!modal) return;

        if (window.UI && typeof UI.abrirModal === "function") {
            UI.abrirModal("modalTurma");
        } else {
            modal.classList.add("ativo");
            modal.classList.add("show");
            modal.setAttribute("aria-hidden", "false");
        }

        modal.setAttribute("aria-hidden", "false");

        setTimeout(function () {
            const campo = document.getElementById("nomeTurma");

            if (campo) campo.focus();
        }, 100);
    }

    function fecharModal() {
        const modal = document.getElementById("modalTurma");

        if (!modal) return;

        if (window.UI && typeof UI.fecharModal === "function") {
            UI.fecharModal("modalTurma");
        } else {
            modal.classList.remove("ativo");
            modal.classList.remove("show");
            modal.setAttribute("aria-hidden", "true");
        }

        modal.setAttribute("aria-hidden", "true");
        limparFormulario();
    }

    function obterTurmas() {
        if (
            !window.Storage ||
            !Storage.turmas ||
            typeof Storage.turmas.get !== "function"
        ) {
            throw new Error("O armazenamento de turmas não está disponível.");
        }

        const turmas = Storage.turmas.get();

        return Array.isArray(turmas) ? turmas : [];
    }

    function obterTurma(id) {
        if (
            Storage.turmas &&
            typeof Storage.turmas.getOne === "function"
        ) {
            return Storage.turmas.getOne(id);
        }

        return obterTurmas().find(function (turma) {
            return String(turma.id) === String(id);
        }) || null;
    }

    function obterQuantidadeAlunos(id) {
        if (
            Storage.turmas &&
            typeof Storage.turmas.countAlunos === "function"
        ) {
            return Storage.turmas.countAlunos(id);
        }

        if (Storage.alunos && typeof Storage.alunos.getByTurma === "function") {
            return Storage.alunos.getByTurma(id).length;
        }

        return 0;
    }

    function registrarLog(acao, turma) {
        if (window.Logs && typeof Logs.registrar === "function") {
            try {
                Logs.registrar({
                    tipo: acao,
                    entidade: "TURMA",
                    registroId: turma ? turma.id : "",
                    acao: acao,
                    detalhes: turma ? {
                        nome: turma.nome,
                        sala: turma.sala,
                        professor: turma.professor,
                        turno: turma.turno
                    } : {}
                });
            } catch (erro) {
                console.error("Erro ao registrar log:", erro);
            }
        }
    }

    /* ==========================================================
       INICIALIZAÇÃO
       ========================================================== */

    function inicializar() {
        if (!document.getElementById("listaTurmas")) {
            return;
        }

        configurarEventos();
        carregarTurmas();
        registrarAcessoPagina();
    }

    /* ==========================================================
       EVENTOS
       ========================================================== */

    function configurarEventos() {
        const botaoNova = document.getElementById("btnNovaTurma");
        const botaoFechar = document.getElementById("fecharModalTurma");
        const botaoCancelar = document.getElementById("cancelarTurma");
        const formulario = document.getElementById("formTurma");
        const pesquisa = document.getElementById("pesquisa");
        const modal = document.getElementById("modalTurma");

        if (botaoNova) {
            botaoNova.addEventListener("click", novaTurma);
        }

        if (botaoFechar) {
            botaoFechar.addEventListener("click", fecharModal);
        }

        if (botaoCancelar) {
            botaoCancelar.addEventListener("click", fecharModal);
        }

        if (formulario) {
            formulario.addEventListener("submit", salvarTurma);
        }

        if (pesquisa) {
            pesquisa.addEventListener("input", carregarTurmas);
        }

        if (modal) {
            modal.addEventListener("click", function (evento) {
                if (evento.target === modal) {
                    fecharModal();
                }
            });
        }

        document.addEventListener("keydown", function (evento) {
            if (evento.key === "Escape" && modal && modal.classList.contains("ativo")) {
                fecharModal();
            }
        });

        configurarAcoesLista();
    }

    function configurarAcoesLista() {
        const lista = document.getElementById("listaTurmas");

        if (!lista || lista.dataset.eventosConfigurados === "true") {
            return;
        }

        lista.dataset.eventosConfigurados = "true";

        lista.addEventListener("click", function (evento) {
            const botao = evento.target.closest("button[data-acao]");

            if (!botao) return;

            const id = botao.dataset.id;
            const acao = botao.dataset.acao;

            if (acao === "editar") {
                editarTurma(id);
            }

            if (acao === "excluir") {
                excluirTurma(id);
            }
        });
    }

    /* ==========================================================
       NOVA TURMA
       ========================================================== */

    function novaTurma() {
        turmaEmEdicao = null;
        limparFormulario();

        const titulo = document.getElementById("tituloModalTurma");
        const botaoSalvar = document.getElementById("salvarTurma");

        if (titulo) {
            titulo.textContent = "Nova Turma";
        }

        if (botaoSalvar) {
            botaoSalvar.textContent = "💾 Salvar Turma";
        }

        abrirModal();
    }

    /* ==========================================================
       SALVAR TURMA
       ========================================================== */

    function salvarTurma(evento) {
        evento.preventDefault();

        const nome = document.getElementById("nomeTurma");
        const sala = document.getElementById("salaTurma");
        const professor = document.getElementById("professorTurma");
        const turno = document.getElementById("turnoTurma");
        const botaoSalvar = document.getElementById("salvarTurma");

        if (!nome || !turno) {
            mostrarErro("Não foi possível localizar os campos do formulário.");
            return;
        }

        const dados = {
            nome: nome.value.trim(),
            sala: sala ? sala.value.trim() : "",
            professor: professor ? professor.value.trim() : "",
            turno: turno.value.trim()
        };

        if (!dados.nome) {
            mostrarErro("Informe o nome da turma.");
            nome.focus();
            return;
        }

        if (!dados.turno) {
            mostrarErro("Selecione o turno da turma.");
            turno.focus();
            return;
        }

        const nomeDuplicado = obterTurmas().some(function (turma) {
            return (
                String(turma.nome || "").trim().toLocaleLowerCase("pt-BR") ===
                dados.nome.toLocaleLowerCase("pt-BR") &&
                String(turma.id) !== String(turmaEmEdicao)
            );
        });

        if (nomeDuplicado) {
            mostrarAviso("Já existe uma turma cadastrada com esse nome.");
            nome.focus();
            return;
        }

        try {
            if (botaoSalvar) {
                botaoSalvar.disabled = true;
                botaoSalvar.textContent = "Salvando...";
            }

            let resultado;

            if (turmaEmEdicao) {
                resultado = Storage.turmas.update(turmaEmEdicao, dados);

                if (!resultado) {
                    throw new Error("Não foi possível atualizar a turma.");
                }

                registrarLog("Alterou turma", resultado);
                mostrarSucesso("Turma atualizada com sucesso.");
            } else {
                resultado = Storage.turmas.add(dados);

                if (!resultado || !resultado.id) {
                    throw new Error("Não foi possível cadastrar a turma.");
                }

                registrarLog("Cadastrou turma", resultado);
                mostrarSucesso("Turma cadastrada com sucesso.");
            }

            fecharModal();
            carregarTurmas();

        } catch (erro) {
            console.error("Erro ao salvar turma:", erro);

            mostrarErro(
                erro.message || "Não foi possível salvar a turma."
            );

        } finally {
            if (botaoSalvar) {
                botaoSalvar.disabled = false;
                botaoSalvar.textContent = turmaEmEdicao
                    ? "Atualizar Turma"
                    : "💾 Salvar Turma";
            }
        }
    }

    /* ==========================================================
       EDITAR TURMA
       ========================================================== */

    function editarTurma(id) {
        const turma = obterTurma(id);

        if (!turma) {
            mostrarErro("Turma não encontrada.");
            return;
        }

        turmaEmEdicao = id;

        document.getElementById("nomeTurma").value = turma.nome || "";
        document.getElementById("salaTurma").value = turma.sala || "";
        document.getElementById("professorTurma").value = turma.professor || "";
        document.getElementById("turnoTurma").value = turma.turno || "";

        const titulo = document.getElementById("tituloModalTurma");
        const botaoSalvar = document.getElementById("salvarTurma");

        if (titulo) {
            titulo.textContent = "Editar Turma";
        }

        if (botaoSalvar) {
            botaoSalvar.textContent = "Atualizar Turma";
        }

        abrirModal();
    }

    /* ==========================================================
       EXCLUIR TURMA
       ========================================================== */

    async function excluirTurma(id) {
        const turma = obterTurma(id);

        if (!turma) {
            mostrarErro("Turma não encontrada.");
            return;
        }

        const quantidadeAlunos = obterQuantidadeAlunos(id);

        if (quantidadeAlunos > 0) {
            mostrarAviso(
                "Esta turma possui " + quantidadeAlunos +
                " aluno(s) vinculado(s). Transfira os alunos para outra turma antes de excluí-la."
            );
            return;
        }

        const confirmou = await confirmar(
            'Deseja realmente excluir a turma "' + turma.nome + '"?'
        );

        if (!confirmou) return;

        try {
            const resultado = Storage.turmas.remove(id);

            if (!resultado) {
                throw new Error("Não foi possível excluir a turma.");
            }

            registrarLog("Excluiu turma", turma);

            carregarTurmas();

            mostrarSucesso("Turma excluída com sucesso.");

        } catch (erro) {
            console.error("Erro ao excluir turma:", erro);

            mostrarErro(
                erro.message || "Não foi possível excluir a turma."
            );
        }
    }

    /* ==========================================================
       LIMPAR FORMULÁRIO
       ========================================================== */

    function limparFormulario() {
        const formulario = document.getElementById("formTurma");

        if (formulario) {
            formulario.reset();
        }

        turmaEmEdicao = null;
    }

    /* ==========================================================
       CARREGAR TURMAS
       ========================================================== */

    function carregarTurmas() {
        const container = document.getElementById("listaTurmas");

        if (!container) return;

        try {
            const pesquisa = document.getElementById("pesquisa");
            const termo = pesquisa
                ? pesquisa.value.trim().toLocaleLowerCase("pt-BR")
                : "";

            let turmas = obterTurmas();

            if (termo) {
                turmas = turmas.filter(function (turma) {
                    return [
                        turma.nome,
                        turma.sala,
                        turma.professor,
                        turma.turno
                    ].some(function (valor) {
                        return String(valor || "")
                            .toLocaleLowerCase("pt-BR")
                            .includes(termo);
                    });
                });
            }

            turmas.sort(function (a, b) {
                return String(a.nome || "").localeCompare(
                    String(b.nome || ""),
                    "pt-BR"
                );
            });

            if (!turmas.length) {
                container.innerHTML = termo
                    ? `
                        <div class="vazio">
                            <p>Nenhuma turma encontrada para essa pesquisa.</p>
                        </div>
                    `
                    : `
                        <div class="vazio">
                            <p>📚 Nenhuma turma cadastrada.</p>
                            <p>Clique em "Nova Turma" para começar.</p>
                        </div>
                    `;

                return;
            }

            container.innerHTML = turmas.map(renderizarTurma).join("");

        } catch (erro) {
            console.error("Erro ao carregar turmas:", erro);

            container.innerHTML = `
                <div class="vazio">
                    <p>Não foi possível carregar as turmas.</p>
                    <p>Verifique o armazenamento e tente novamente.</p>
                </div>
            `;
        }
    }

    /* ==========================================================
       RENDERIZAR TURMA
       ========================================================== */

    function renderizarTurma(turma) {
        const quantidadeAlunos = obterQuantidadeAlunos(turma.id);
        const idSeguro = escapar(turma.id);

        return `
            <article class="card turma-card" data-id="${idSeguro}">

                <div class="turma-cabecalho">

                    <div>
                        <h3>📚 ${escapar(turma.nome)}</h3>

                        <span class="badge badge-info">
                            ${escapar(turma.turno || "Turno não informado")}
                        </span>
                    </div>

                    <div class="acoes-tabela">

                        <button
                            type="button"
                            class="btn btn-sm btn-outline"
                            data-acao="editar"
                            data-id="${idSeguro}">
                            ✏️ Editar
                        </button>

                        <button
                            type="button"
                            class="btn btn-sm btn-danger"
                            data-acao="excluir"
                            data-id="${idSeguro}">
                            🗑️ Excluir
                        </button>

                    </div>

                </div>

                <div class="turma-info">

                    <div>
                        <strong>Sala</strong>
                        <span>${escapar(turma.sala || "Não informada")}</span>
                    </div>

                    <div>
                        <strong>Professor(a)</strong>
                        <span>${escapar(turma.professor || "Não informado")}</span>
                    </div>

                    <div>
                        <strong>Alunos</strong>
                        <span>👨‍🎓 ${quantidadeAlunos}</span>
                    </div>

                </div>

            </article>
        `;
    }

    /* ==========================================================
       AUDITORIA DE ACESSO
       ========================================================== */

    function registrarAcessoPagina() {
        if (
            window.Logs &&
            typeof Logs.acessoPagina === "function"
        ) {
            try {
                Logs.acessoPagina(
                    CONFIG.pagina,
                    "Acessou a tela de turmas"
                );
            } catch (erro) {
                console.error("Erro ao registrar acesso:", erro);
            }
        }
    }

    /* ==========================================================
       API PÚBLICA
       ========================================================== */

    const Turmas = {
        inicializar: inicializar,
        carregarTurmas: carregarTurmas,
        novaTurma: novaTurma,
        salvarTurma: salvarTurma,
        editarTurma: editarTurma,
        excluirTurma: excluirTurma,
        limparFormulario: limparFormulario
    };

    window.Turmas = Turmas;

    /* ==========================================================
       INICIALIZAÇÃO AUTOMÁTICA
       ========================================================== */

    function iniciarModulo() {
        if (document.getElementById("listaTurmas")) {
            inicializar();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciarModulo);
    } else {
        iniciarModulo();
    }

})();
```
