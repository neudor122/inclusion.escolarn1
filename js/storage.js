/* ==========================================================
   STORAGE.JS
   Sistema Inclusão Escolar

   ADAPTADOR TEMPORÁRIO DE DADOS

   Atualmente:
   Front-end → localStorage

   Futuramente:
   Front-end → API/Backend → MySQL

   IMPORTANTE:
   - Não armazenar senhas reais aqui.
   - Não armazenar chaves administrativas reais aqui.
   - Este arquivo será substituído/adaptado quando o backend
     estiver pronto.
   ========================================================== */

const Storage = (() => {

    /* ========================================================
       CHAVES
       ======================================================== */

    const KEYS = {
        TURMAS: "IE_TURMAS",
        ALUNOS: "IE_ALUNOS",
        ATENDIMENTOS: "IE_ATENDIMENTOS",
        AVISOS: "IE_AVISOS",
        ATIVIDADES: "IE_ATIVIDADES",
        ACESSOS: "IE_ACESSOS",
        LOGS: "IE_LOGS",
        SESSAO: "IE_SESSAO"
    };


    /* ========================================================
       CONFIGURAÇÃO
       ======================================================== */

    const CONFIG = {
        versao: "1.0.0",

        limiteLogs: 1000,

        limiteAnexosLocal: 5 * 1024 * 1024
    };


    /* ========================================================
       FUNÇÕES BÁSICAS
       ======================================================== */

    function ler(chave, padrao = []) {

        try {

            const valor =
                localStorage.getItem(
                    chave
                );


            if (valor === null) {
                return padrao;
            }


            const convertido =
                JSON.parse(valor);


            return convertido ? convertido : padrao;

        } catch (erro) {

            console.error(
                `Storage: erro ao ler "${chave}":`,
                erro
            );

            return padrao;
        }
    }


    function salvar(chave, valor) {

        try {

            localStorage.setItem(
                chave,
                JSON.stringify(valor)
            );

            return true;

        } catch (erro) {

            console.error(
                `Storage: erro ao salvar "${chave}":`,
                erro
            );

            return false;
        }
    }


    function remover(chave) {

        try {

            localStorage.removeItem(
                chave
            );

            return true;

        } catch (erro) {

            console.error(
                `Storage: erro ao remover "${chave}":`,
                erro
            );

            return false;
        }
    }


    function gerarId(prefixo = "id") {

        return (
            prefixo +
            "-" +
            Date.now().toString(36) +
            "-" +
            Math.random()
            .toString(36)
            .substring(2, 10)
        );
    }


    function agora() {

        return new Date().toISOString();
    }


    function clonar(objeto) {

        if (
            objeto === null ||
            objeto === undefined
        ) {
            return objeto;
        }

        try {

            return JSON.parse(
                JSON.stringify(objeto)
            );

        } catch {

            return objeto;
        }
    }


    function garantirArray(chave) {

        const dados =
            ler(chave, []);


        if (!Array.isArray(dados)) {

            salvar(
                chave, []
            );

            return [];
        }


        return dados;
    }


    function encontrarPorId(lista, id) {

        if (!id) {
            return null;
        }


        return (
            lista.find(
                item =>
                String(item.id) ===
                String(id)
            ) || null
        );
    }


    /* ========================================================
       TURMAS
       ======================================================== */

    const turmas = {

        get() {

            return garantirArray(
                KEYS.TURMAS
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        add(dados) {

            const lista =
                this.get();


            const agoraAtual =
                agora();


            const turma = {

                id: dados.id ||
                    gerarId("turma"),

                nome: String(
                    dados.nome || ""
                ).trim(),

                sala: String(
                    dados.sala || ""
                ).trim(),

                professor: String(
                    dados.professor || ""
                ).trim(),

                turno: String(
                    dados.turno || ""
                ).trim(),

                criadoEm: dados.criadoEm ||
                    agoraAtual,

                atualizadoEm: agoraAtual
            };


            lista.push(
                turma
            );


            salvar(
                KEYS.TURMAS,
                lista
            );


            return clonar(
                turma
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            const atual =
                lista[indice];


            lista[indice] = {

                ...atual,

                ...dados,

                id: atual.id,

                atualizadoEm: agora()
            };


            salvar(
                KEYS.TURMAS,
                lista
            );


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.TURMAS,
                novaLista
            );


            return true;
        },


        countAlunos(id) {

            return alunos
                .get()
                .filter(
                    aluno =>
                    String(
                        aluno.turmaId ||
                        aluno.turma ||
                        ""
                    ) ===
                    String(id)
                )
                .length;
        }
    };


    /* ========================================================
       ALUNOS
       ======================================================== */

    const alunos = {

        get() {

            return garantirArray(
                KEYS.ALUNOS
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        add(dados) {

            const lista =
                this.get();


            const aluno = normalizarAluno({
                ...dados,

                id: dados.id ||
                    gerarId("aluno"),

                criadoEm: dados.criadoEm ||
                    agora()
            });


            lista.push(
                aluno
            );


            salvar(
                KEYS.ALUNOS,
                lista
            );


            return clonar(
                aluno
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            lista[indice] =
                normalizarAluno({
                    ...lista[indice],
                    ...dados,

                    id: lista[indice].id,

                    atualizadoEm: agora()
                });


            salvar(
                KEYS.ALUNOS,
                lista
            );


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.ALUNOS,
                novaLista
            );


            return true;
        },


        getByTurma(idTurma) {

            return this.get()
                .filter(
                    aluno =>
                    String(
                        aluno.turmaId ||
                        aluno.turma ||
                        ""
                    ) ===
                    String(idTurma)
                );
        },


        count() {

            return this.get().length;
        }
    };


    function normalizarAluno(dados) {

        return {

            ...dados,

            id: dados.id ||
                gerarId("aluno"),

            nome: String(
                dados.nome || ""
            ).trim(),

            foto: dados.foto ||
                dados.fotoBase64 ||
                "",

            dataNascimento: dados.dataNascimento ||
                "",

            cpf: String(
                dados.cpf || ""
            ).trim(),

            responsavel: String(
                dados.responsavel || ""
            ).trim(),

            residencia: String(
                dados.residencia || ""
            ).trim(),

            cep: String(
                dados.cep || ""
            ).trim(),

            endereco: String(
                dados.endereco || ""
            ).trim(),

            turma: dados.turma ||
                dados.turmaId ||
                "",

            turmaId: dados.turmaId ||
                dados.turma ||
                "",

            necessidade: dados.necessidade ||
                "",

            necessidadeOutra: String(
                dados.necessidadeOutra || ""
            ).trim(),

            observacao: String(
                dados.observacao ||
                dados.observacoes ||
                ""
            ).trim(),

            atualizadoEm: dados.atualizadoEm ||
                agora()
        };
    }


    /* ========================================================
       ATENDIMENTOS
       ======================================================== */

    const atendimentos = {

        get() {

            return garantirArray(
                KEYS.ATENDIMENTOS
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        add(dados) {

            const lista =
                this.get();


            const atendimento = {

                id: dados.id ||
                    gerarId("atendimento"),

                aluno: dados.aluno ||
                    dados.alunoId ||
                    "",

                alunoId: dados.alunoId ||
                    dados.aluno ||
                    "",

                data: dados.data ||
                    "",

                profissional: String(
                    dados.profissional || ""
                ).trim(),

                horaInicio: dados.horaInicio ||
                    "",

                horaFim: dados.horaFim ||
                    "",

                descricao: String(
                    dados.descricao || ""
                ).trim(),

                anexos: Array.isArray(
                        dados.anexos
                    ) ?
                    dados.anexos : [],

                criadoEm: dados.criadoEm ||
                    agora(),

                atualizadoEm: agora()
            };


            lista.push(
                atendimento
            );


            if (!salvar(
                    KEYS.ATENDIMENTOS,
                    lista
                )) {

                return null;
            }


            return clonar(
                atendimento
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            lista[indice] = {

                ...lista[indice],

                ...dados,

                id: lista[indice].id,

                aluno: dados.aluno ||
                    dados.alunoId ||
                    lista[indice].aluno ||
                    lista[indice].alunoId ||
                    "",

                alunoId: dados.alunoId ||
                    dados.aluno ||
                    lista[indice].alunoId ||
                    lista[indice].aluno ||
                    "",

                atualizadoEm: agora()
            };


            if (!salvar(
                    KEYS.ATENDIMENTOS,
                    lista
                )) {

                return null;
            }


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.ATENDIMENTOS,
                novaLista
            );


            return true;
        },


        getByAluno(idAluno) {

            return this.get()
                .filter(
                    atendimento =>
                    String(
                        atendimento.alunoId ||
                        atendimento.aluno ||
                        ""
                    ) ===
                    String(idAluno)
                )
                .sort(
                    (a, b) =>
                    String(
                        b.data || ""
                    ).localeCompare(
                        String(
                            a.data || ""
                        )
                    )
                );
        },


        count() {

            return this.get().length;
        }
    };


    /* ========================================================
       AVISOS
       ======================================================== */

    const avisos = {

        get() {

            return garantirArray(
                KEYS.AVISOS
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        getAtivo() {

            return (
                this.get().find(
                    aviso =>
                    aviso.status ===
                    "ativo" ||
                    aviso.ativo === true
                ) || null
            );
        },


        add(dados) {

            const lista =
                this.get();


            const aviso = {

                id: dados.id ||
                    gerarId("aviso"),

                titulo: String(
                    dados.titulo || ""
                ).trim(),

                texto: String(
                    dados.texto || ""
                ).trim(),

                status: dados.status ===
                    "inativo" ?
                    "inativo" : "ativo",

                ativo: dados.status !==
                    "inativo",

                criadoEm: dados.criadoEm ||
                    agora(),

                atualizadoEm: agora()
            };


            /*
             * Apenas um aviso fica ativo
             * no painel principal.
             */
            if (
                aviso.status ===
                "ativo"
            ) {

                lista.forEach(
                    item => {

                        item.status =
                            "inativo";

                        item.ativo =
                            false;
                    }
                );
            }


            lista.push(
                aviso
            );


            salvar(
                KEYS.AVISOS,
                lista
            );


            return clonar(
                aviso
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            lista[indice] = {

                ...lista[indice],

                ...dados,

                id: lista[indice].id,

                atualizadoEm: agora()
            };


            if (
                lista[indice].status ===
                "ativo" ||
                lista[indice].ativo === true
            ) {

                lista.forEach(
                    (item, i) => {

                        if (i !== indice) {

                            item.status =
                                "inativo";

                            item.ativo =
                                false;
                        }
                    }
                );
            }


            salvar(
                KEYS.AVISOS,
                lista
            );


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.AVISOS,
                novaLista
            );


            return true;
        }
    };


    /* ========================================================
       ATIVIDADES
       ======================================================== */

    const atividades = {

        get() {

            return garantirArray(
                KEYS.ATIVIDADES
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        add(dados) {

            const lista =
                this.get();


            const atividade = {

                id: dados.id ||
                    gerarId("atividade"),

                aluno: dados.aluno ||
                    dados.alunoId ||
                    "",

                alunoId: dados.alunoId ||
                    dados.aluno ||
                    "",

                titulo: String(
                    dados.titulo || ""
                ).trim(),

                objetivo: String(
                    dados.objetivo || ""
                ).trim(),

                descricao: String(
                    dados.descricao || ""
                ).trim(),

                data: dados.data ||
                    "",

                status: dados.status ||
                    "pendente",

                criadoEm: dados.criadoEm ||
                    agora(),

                atualizadoEm: agora()
            };


            lista.push(
                atividade
            );


            salvar(
                KEYS.ATIVIDADES,
                lista
            );


            return clonar(
                atividade
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            lista[indice] = {

                ...lista[indice],

                ...dados,

                id: lista[indice].id,

                atualizadoEm: agora()
            };


            salvar(
                KEYS.ATIVIDADES,
                lista
            );


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.ATIVIDADES,
                novaLista
            );


            return true;
        },


        getByAluno(idAluno) {

            return this.get()
                .filter(
                    atividade =>
                    String(
                        atividade.alunoId ||
                        atividade.aluno ||
                        ""
                    ) ===
                    String(idAluno)
                );
        }
    };


    /* ========================================================
       ACESSOS / CÓDIGOS DE PROFESSORES
       ======================================================== */

    const acessos = {

        get() {

            return garantirArray(
                KEYS.ACESSOS
            );
        },


        getOne(id) {

            return encontrarPorId(
                this.get(),
                id
            );
        },


        findByCode(codigo) {

            if (!codigo) {
                return null;
            }


            const procurado =
                String(codigo)
                .trim()
                .toUpperCase();


            return (
                this.get().find(
                    acesso =>
                    String(
                        acesso.codigo || ""
                    )
                    .trim()
                    .toUpperCase() ===
                    procurado
                ) || null
            );
        },


        add(dados) {

            const lista =
                this.get();


            const acesso = {

                id: dados.id ||
                    gerarId("acesso"),

                codigo: String(
                        dados.codigo || ""
                    )
                    .trim()
                    .toUpperCase(),

                nome: String(
                    dados.nome || ""
                ).trim(),

                funcao: String(
                    dados.funcao || ""
                ).trim(),

                perfil: dados.perfil ||
                    dados.tipo ||
                    "professor",

                tipo: dados.tipo ||
                    dados.perfil ||
                    "professor",

                professorId: dados.professorId ||
                    null,

                status: dados.status ||
                    "ativo",

                ativo: dados.ativo !== false,

                criadoEm: dados.criadoEm ||
                    agora(),

                ultimoAcesso: dados.ultimoAcesso ||
                    null,

                revogadoEm: dados.revogadoEm ||
                    null
            };


            /*
             * Evita códigos duplicados.
             */
            const existente =
                this.findByCode(
                    acesso.codigo
                );


            if (existente) {

                return null;
            }


            lista.push(
                acesso
            );


            salvar(
                KEYS.ACESSOS,
                lista
            );


            return clonar(
                acesso
            );
        },


        update(id, dados) {

            const lista =
                this.get();


            const indice =
                lista.findIndex(
                    item =>
                    String(item.id) ===
                    String(id)
                );


            if (indice === -1) {
                return null;
            }


            lista[indice] = {

                ...lista[indice],

                ...dados,

                id: lista[indice].id,

                atualizadoEm: agora()
            };


            salvar(
                KEYS.ACESSOS,
                lista
            );


            return clonar(
                lista[indice]
            );
        },


        remove(id) {

            const lista =
                this.get();


            const novaLista =
                lista.filter(
                    item =>
                    String(item.id) !==
                    String(id)
                );


            if (
                novaLista.length ===
                lista.length
            ) {
                return false;
            }


            salvar(
                KEYS.ACESSOS,
                novaLista
            );


            return true;
        },


        contarAtivos() {

            return this.get()
                .filter(
                    acesso =>
                    acesso.status ===
                    "ativo" &&
                    acesso.ativo !== false
                )
                .length;
        }
    };


    /* ========================================================
       SESSÃO
       ======================================================== */

    function getSessao() {

        const sessao =
            ler(
                KEYS.SESSAO,
                null
            );


        if (!sessao) {
            return null;
        }


        /*
         * Verifica expiração.
         */
        if (
            sessao.expiraEm
        ) {

            const expiracao =
                new Date(
                    sessao.expiraEm
                ).getTime();


            if (!Number.isNaN(expiracao) &&
                Date.now() >= expiracao
            ) {

                clearSessao();

                return null;
            }
        }


        return sessao;
    }


    function saveSessao(sessao) {

        if (!sessao) {
            return false;
        }


        return salvar(
            KEYS.SESSAO,
            sessao
        );
    }


    function clearSessao() {

        return remover(
            KEYS.SESSAO
        );
    }


    /* ========================================================
       LOGS
       ======================================================== */

    const logs = {

        get() {

            return garantirArray(
                KEYS.LOGS
            );
        },


        add(dados) {

            const lista =
                this.get();


            const registro = {

                id: dados.id ||
                    gerarId("log"),

                tipo: dados.tipo ||
                    "INFO",

                acao: String(
                    dados.acao || ""
                ).trim(),

                entidade: dados.entidade ||
                    "",

                registroId: dados.registroId ||
                    null,

                codigo: dados.codigo ||
                    null,

                usuario: dados.usuario ||
                    "",

                perfil: dados.perfil ||
                    "",

                pagina: dados.pagina ||
                    "",

                sucesso: dados.sucesso !== false,

                detalhes: dados.detalhes ||
                    null,

                dataHora: dados.dataHora ||
                    agora()
            };


            lista.push(
                registro
            );


            /*
             * Mantém somente os últimos registros.
             */
            const limitada =
                lista.slice(-CONFIG.limiteLogs);


            salvar(
                KEYS.LOGS,
                limitada
            );


            return clonar(
                registro
            );
        },


        getAll() {

            return this.get();
        },


        count() {

            return this.get().length;
        },


        clear() {

            return salvar(
                KEYS.LOGS, []
            );
        }
    };


    /* ========================================================
       RESUMO DO SISTEMA
       ======================================================== */

    function resumo() {

        const listaTurmas =
            turmas.get();

        const listaAlunos =
            alunos.get();

        const listaAtendimentos =
            atendimentos.get();

        const listaAcessos =
            acessos.get();

        const listaLogs =
            logs.get();


        return {

            turmas: listaTurmas.length,

            alunos: listaAlunos.length,

            atendimentos: listaAtendimentos.length,

            acessos: listaAcessos.length,

            acessosAtivos: listaAcessos.filter(
                acesso =>
                acesso.status ===
                "ativo" &&
                acesso.ativo !== false
            ).length,

            logs: listaLogs.length
        };
    }


    /* ========================================================
       INICIALIZAÇÃO
       ======================================================== */

    function inicializar() {

        const chaves = [
            KEYS.TURMAS,
            KEYS.ALUNOS,
            KEYS.ATENDIMENTOS,
            KEYS.AVISOS,
            KEYS.ATIVIDADES,
            KEYS.ACESSOS,
            KEYS.LOGS
        ];


        chaves.forEach(
            chave => {

                if (
                    localStorage.getItem(
                        chave
                    ) === null
                ) {

                    salvar(
                        chave, []
                    );
                }
            }
        );
    }


    /* ========================================================
       LIMPEZA LOCAL
       ======================================================== */

    function limparDadosLocais(
        opcoes = {}
    ) {

        const manterSessao =
            opcoes.manterSessao === true;


        const chaves = [
            KEYS.TURMAS,
            KEYS.ALUNOS,
            KEYS.ATENDIMENTOS,
            KEYS.AVISOS,
            KEYS.ATIVIDADES,
            KEYS.ACESSOS,
            KEYS.LOGS
        ];


        chaves.forEach(
            chave =>
            remover(chave)
        );


        if (!manterSessao) {

            clearSessao();
        }


        inicializar();

        return true;
    }


    /* ========================================================
       EXPORTAÇÃO CONTROLADA
       ======================================================== */

    /*
     * Esta função NÃO é o backup do sistema.
     *
     * Ela existe apenas para facilitar testes durante o
     * desenvolvimento.
     *
     * Não é exposta como botão de Importar/Exportar na
     * interface final.
     */
    function obterDadosParaDiagnostico() {

        return {

            versao: CONFIG.versao,

            turmas: turmas.get(),

            alunos: alunos.get(),

            atendimentos: atendimentos.get(),

            avisos: avisos.get(),

            atividades: atividades.get(),

            acessos: acessos.get(),

            logs: logs.get()
        };
    }


    /* ========================================================
       API PÚBLICA
       ======================================================== */

    return {

        CONFIG,

        KEYS,

        ler,

        salvar,

        remover,

        gerarId,

        agora,

        clonar,

        inicializar,

        limparDadosLocais,

        obterDadosParaDiagnostico,

        turmas,

        alunos,

        atendimentos,

        avisos,

        atividades,

        acessos,

        logs,

        getSessao,

        saveSessao,

        clearSessao,

        resumo
    };

})();


/* ==========================================================
   DISPONIBILIZAR GLOBALMENTE
   ========================================================== */

window.Storage = Storage;


/* ==========================================================
   INICIALIZAR
   ========================================================== */

Storage.inicializar();