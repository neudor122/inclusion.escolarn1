/* ==========================================================
   INCLUSÃO ESCOLAR
   ficha-aluno.js
   Exibição da ficha completa do aluno
   ========================================================== */

(function() {
        "use strict";

        const FichaAluno = {

                aluno: null,

                /* ------------------------------------------------------
                   INICIALIZAÇÃO
                ------------------------------------------------------ */

                iniciar() {
                    const id = this.obterIdAluno();

                    if (!id) {
                        this.mostrarErro("Aluno não informado.");
                        return;
                    }

                    this.carregarAluno(id);
                },


                /* ------------------------------------------------------
                   OBTÉM O ID PELA URL
                   Exemplo: ficha-aluno.html?id=123
                ------------------------------------------------------ */

                obterIdAluno() {
                    const parametros = new URLSearchParams(
                        window.location.search
                    );

                    return (
                        parametros.get("id") ||
                        parametros.get("aluno") ||
                        parametros.get("alunoId")
                    );
                },


                /* ------------------------------------------------------
                   CARREGA O ALUNO
                ------------------------------------------------------ */

                carregarAluno(id) {

                    try {

                        const aluno = Storage.alunos.getOne(id);

                        if (!aluno) {
                            this.mostrarErro("Aluno não encontrado.");
                            return;
                        }

                        this.aluno = aluno;

                        this.preencherDados();
                        this.carregarAtendimentos();

                    } catch (erro) {

                        console.error(
                            "Erro ao carregar ficha do aluno:",
                            erro
                        );

                        this.mostrarErro(
                            "Não foi possível carregar a ficha do aluno."
                        );
                    }
                },


                /* ------------------------------------------------------
                   PREENCHIMENTO DOS DADOS
                ------------------------------------------------------ */

                preencherDados() {

                    const aluno = this.aluno;

                    this.definirTexto(
                        "nomeAluno",
                        aluno.nome || "Não informado"
                    );

                    this.definirTexto(
                        "turmaAluno",
                        this.obterNomeTurma(aluno.turma)
                    );

                    this.definirTexto(
                        "necessidadeAluno",
                        this.obterNecessidade(aluno)
                    );

                    this.definirTexto(
                        "dataNascimento",
                        aluno.dataNascimento ?
                        this.formatarData(aluno.dataNascimento) :
                        "Não informado"
                    );

                    this.definirTexto(
                        "idadeAluno",
                        aluno.dataNascimento ?
                        this.calcularIdade(aluno.dataNascimento) + " anos" :
                        "Não informado"
                    );

                    this.definirTexto(
                        "cpfAluno",
                        aluno.cpf ?
                        Utils.formatarCPF(aluno.cpf) :
                        "Não informado"
                    );

                    this.definirTexto(
                        "responsavelAluno",
                        aluno.responsavel || "Não informado"
                    );

                    this.definirTexto(
                        "residenciaAluno",
                        aluno.residencia || "Não informado"
                    );

                    this.definirTexto(
                        "cepAluno",
                        aluno.cep ?
                        Utils.formatarCEP(aluno.cep) :
                        "Não informado"
                    );

                    this.definirTexto(
                        "enderecoAluno",
                        aluno.endereco || "Não informado"
                    );

                    this.definirTexto(
                        "observacaoAluno",
                        aluno.observacao || "Nenhuma observação registrada."
                    );

                    this.definirFoto(aluno);
                },


                /* ------------------------------------------------------
                   FOTO
                ------------------------------------------------------ */

                definirFoto(aluno) {

                    const imagem = document.getElementById("fotoAluno");

                    if (!imagem) {
                        return;
                    }

                    if (aluno.foto) {
                        imagem.src = aluno.foto;
                        imagem.alt = `Foto de ${aluno.nome || "aluno"}`;
                    } else {
                        imagem.removeAttribute("src");
                        imagem.alt = "Aluno sem foto";
                    }
                },


                /* ------------------------------------------------------
                   NECESSIDADE ESPECÍFICA
                ------------------------------------------------------ */

                obterNecessidade(aluno) {

                    if (!aluno.necessidade) {
                        return "Não informado";
                    }

                    if (
                        aluno.necessidade === "Outro" &&
                        aluno.necessidadeOutra
                    ) {
                        return `Outro: ${aluno.necessidadeOutra}`;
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

                    return aluno.necessidade;
                },


                /* ------------------------------------------------------
                   TURMA
                ------------------------------------------------------ */

                obterNomeTurma(turmaId) {

                    if (!turmaId) {
                        return "Sem turma";
                    }

                    try {

                        const turma = Storage.turmas.getOne(turmaId);

                        if (turma) {
                            return turma.nome || "Turma não informada";
                        }

                    } catch (erro) {
                        console.warn(
                            "Não foi possível localizar a turma:",
                            erro
                        );
                    }

                    /*
                     * Caso o registro antigo tenha guardado diretamente
                     * o nome da turma.
                     */
                    return turmaId;
                },


                /* ------------------------------------------------------
                   HISTÓRICO DE ATENDIMENTOS
                ------------------------------------------------------ */

                carregarAtendimentos() {

                    const container =
                        document.getElementById("historicoAtendimentos");

                    if (!container) {
                        return;
                    }

                    try {

                        const atendimentos =
                            Storage.atendimentos.getByAluno(
                                this.aluno.id
                            );

                        if (!Array.isArray(atendimentos) ||
                            atendimentos.length === 0
                        ) {
                            container.innerHTML = `
                        <div class="empty-state">
                            <strong>Nenhum atendimento registrado.</strong>
                            <p>Este aluno ainda não possui atendimentos cadastrados.</p>
                        </div>
                    `;
                            return;
                        }

                        const ordenados = [...atendimentos].sort(
                            (a, b) => {

                                const dataA = new Date(
                                    `${a.data || ""}T${a.horaInicio || "00:00"}`
                                );

                                const dataB = new Date(
                                    `${b.data || ""}T${b.horaInicio || "00:00"}`
                                );

                                return dataB - dataA;
                            }
                        );

                        container.innerHTML = ordenados
                            .map(
                                atendimento =>
                                this.criarAtendimentoHTML(
                                    atendimento
                                )
                            )
                            .join("");

                    } catch (erro) {

                        console.error(
                            "Erro ao carregar histórico:",
                            erro
                        );

                        container.innerHTML = `
                    <div class="empty-state error">
                        Não foi possível carregar o histórico de atendimentos.
                    </div>
                `;
                    }
                },


                /* ------------------------------------------------------
                   CARD DE ATENDIMENTO
                ------------------------------------------------------ */

                criarAtendimentoHTML(atendimento) {

                    const data =
                        atendimento.data ?
                        this.formatarData(atendimento.data) :
                        "Data não informada";

                    const profissional =
                        atendimento.profissional ||
                        "Profissional não informado";

                    const descricao =
                        atendimento.descricao ||
                        "Sem descrição.";

                    const inicio =
                        atendimento.horaInicio || "";

                    const fim =
                        atendimento.horaFim || "";

                    let horario = "";

                    if (inicio && fim) {
                        horario = `${inicio} às ${fim}`;
                    } else if (inicio) {
                        horario = inicio;
                    }

                    const anexos =
                        Array.isArray(atendimento.anexos) ?
                        atendimento.anexos :
                        [];

                    const listaAnexos =
                        anexos.length > 0 ?
                        `
                        <div class="atendimento-anexos">
                            <strong>Anexos:</strong>
                            <ul>
                                ${anexos
                                    .map(
                                        anexo => `
                                            <li>
                                                <span>
                                                    ${this.escapar(
                                                        anexo.nome ||
                                                        "Arquivo"
                                                    )}
                                                </span>
                                            </li>
                                        `
                                    )
                                    .join("")}
                            </ul>
                        </div>
                    `
                    : "";

            return `
                <article class="atendimento-card">

                    <div class="atendimento-card-header">

                        <div>
                            <strong>
                                ${this.escapar(data)}
                            </strong>

                            ${
                                horario
                                    ? `
                                        <span>
                                            ${this.escapar(horario)}
                                        </span>
                                      `
                                    : ""
                            }
                        </div>

                        <span class="atendimento-profissional">
                            ${this.escapar(profissional)}
                        </span>

                    </div>

                    <div class="atendimento-card-body">

                        <p>
                            ${this.escapar(descricao)}
                        </p>

                        ${listaAnexos}

                    </div>

                </article>
            `;
        },


        /* ------------------------------------------------------
           EDITAR ALUNO
        ------------------------------------------------------ */

        editarAluno() {

            if (!this.aluno || !this.aluno.id) {
                return;
            }

            /*
             * A autorização definitiva será validada pelo backend.
             * Nesta etapa do frontend, verificamos se existe uma
             * sessão de acesso válida.
             */

            if (
                typeof Acesso !== "undefined" &&
                typeof Acesso.estaLogado === "function"
            ) {

                if (!Acesso.estaLogado()) {

                    if (
                        typeof Acesso.exigirCodigo === "function"
                    ) {
                        Acesso.exigirCodigo(
                            () => {
                                this.redirecionarEdicao();
                            }
                        );

                        return;
                    }

                    if (
                        typeof UI !== "undefined" &&
                        typeof UI.aviso === "function"
                    ) {
                        UI.aviso(
                            "Informe um código de acesso para editar o aluno."
                        );
                    }

                    return;
                }
            }

            this.redirecionarEdicao();
        },


        redirecionarEdicao() {

            window.location.href =
                `aluno.html?id=${encodeURIComponent(this.aluno.id)}`;
        },


        /* ------------------------------------------------------
           VOLTAR
        ------------------------------------------------------ */

        voltar() {

            if (document.referrer) {
                window.history.back();
                return;
            }

            window.location.href = "alunos.html";
        },


        /* ------------------------------------------------------
           DATA
        ------------------------------------------------------ */

        formatarData(data) {

            if (
                typeof Utils !== "undefined" &&
                typeof Utils.formatarData === "function"
            ) {
                return Utils.formatarData(data);
            }

            if (!data) {
                return "Não informado";
            }

            const partes = String(data).split("-");

            if (partes.length === 3) {
                return `${partes[2]}/${partes[1]}/${partes[0]}`;
            }

            return data;
        },


        /* ------------------------------------------------------
           IDADE
        ------------------------------------------------------ */

        calcularIdade(dataNascimento) {

            if (
                typeof Utils !== "undefined" &&
                typeof Utils.calcularIdade === "function"
            ) {
                return Utils.calcularIdade(dataNascimento);
            }

            const nascimento =
                new Date(`${dataNascimento}T00:00:00`);

            if (Number.isNaN(nascimento.getTime())) {
                return 0;
            }

            const hoje = new Date();

            let idade =
                hoje.getFullYear() -
                nascimento.getFullYear();

            const mes =
                hoje.getMonth() -
                nascimento.getMonth();

            if (
                mes < 0 ||
                (
                    mes === 0 &&
                    hoje.getDate() < nascimento.getDate()
                )
            ) {
                idade--;
            }

            return idade;
        },


        /* ------------------------------------------------------
           TEXTO SEGURO
        ------------------------------------------------------ */

        escapar(valor) {

            if (
                typeof Utils !== "undefined" &&
                typeof Utils.escaparHTML === "function"
            ) {
                return Utils.escaparHTML(
                    String(valor ?? "")
                );
            }

            const div = document.createElement("div");

            div.textContent = String(valor ?? "");

            return div.innerHTML;
        },


        /* ------------------------------------------------------
           TEXTO
        ------------------------------------------------------ */

        definirTexto(id, valor) {

            const elemento =
                document.getElementById(id);

            if (!elemento) {
                return;
            }

            elemento.textContent =
                String(valor ?? "");
        },


        /* ------------------------------------------------------
           ERRO
        ------------------------------------------------------ */

        mostrarErro(mensagem) {

            const principal =
                document.querySelector("main");

            if (!principal) {
                return;
            }

            principal.innerHTML = `
                <div class="empty-state error">
                    <h2>Não foi possível carregar a ficha</h2>
                    <p>
                        ${this.escapar(mensagem)}
                    </p>

                    <button
                        type="button"
                        onclick="FichaAluno.voltar()"
                        class="btn btn-primary"
                    >
                        Voltar
                    </button>
                </div>
            `;
        }
    };


    /* ==========================================================
       DISPONIBILIZA GLOBALMENTE
       ========================================================== */

    window.FichaAluno = FichaAluno;


    /* ==========================================================
       INICIALIZAÇÃO
       ========================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            () => FichaAluno.iniciar(),
            { once: true }
        );

    } else {

        FichaAluno.iniciar();
    }

})();