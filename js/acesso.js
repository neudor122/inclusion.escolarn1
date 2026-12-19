/* ==========================================================
   INCLUSÃO ESCOLAR
   acesso.js
   Controle de acesso por código

   IMPORTANTE:
   - Este arquivo NÃO contém senhas administrativas.
   - Este arquivo NÃO contém chaves secretas.
   - A validação definitiva será feita pelo backend.
   - O localStorage é apenas um adaptador temporário para o
     desenvolvimento do frontend.
   ========================================================== */

(function() {
    "use strict";

    const Acesso = {

        /* ======================================================
           CONFIGURAÇÕES
           ====================================================== */

        CONFIG: {
            TAMANHO_MAXIMO_CODIGO: 8,
            TAMANHO_MINIMO_CODIGO: 4,
            DURACAO_SESSAO_HORAS: 12
        },


        /* ======================================================
           SESSÃO
           ====================================================== */

        obterSessao() {

            try {

                if (
                    typeof Storage === "undefined" ||
                    typeof Storage.getSessao !== "function"
                ) {
                    return null;
                }

                const sessao = Storage.getSessao();

                if (!sessao) {
                    return null;
                }

                /*
                 * Verifica expiração da sessão.
                 */
                if (sessao.expiraEm) {

                    const expiracao =
                        new Date(sessao.expiraEm).getTime();

                    if (
                        Number.isFinite(expiracao) &&
                        Date.now() >= expiracao
                    ) {
                        this.sair(false);
                        return null;
                    }
                }

                return sessao;

            } catch (erro) {

                console.error(
                    "Erro ao obter sessão:",
                    erro
                );

                return null;
            }
        },


        estaLogado() {
            return this.obterSessao() !== null;
        },


        ehAdmin() {

            const sessao = this.obterSessao();

            return Boolean(
                sessao &&
                (
                    sessao.perfil === "admin" ||
                    sessao.tipo === "admin"
                )
            );
        },


        ehProfessor() {

            const sessao = this.obterSessao();

            return Boolean(
                sessao &&
                (
                    sessao.perfil === "professor" ||
                    sessao.tipo === "professor"
                )
            );
        },


        /* ======================================================
           ENTRADA COM CÓDIGO
           ====================================================== */

        entrarComCodigo(codigo, callback) {

            codigo = this.normalizarCodigo(codigo);

            if (!this.validarFormatoCodigo(codigo)) {

                this.mostrarErro(
                    "Código de acesso inválido."
                );

                return false;
            }

            try {

                const acesso =
                    Storage.acessos.findByCode(codigo);

                if (!acesso) {

                    this.registrarTentativa(
                        codigo,
                        false
                    );

                    this.mostrarErro(
                        "Código de acesso não encontrado."
                    );

                    return false;
                }

                /*
                 * Código revogado/inativo.
                 */
                if (
                    acesso.ativo === false ||
                    acesso.revogado === true
                ) {

                    this.registrarTentativa(
                        codigo,
                        false
                    );

                    this.mostrarErro(
                        "Este código de acesso está inativo ou foi revogado."
                    );

                    return false;
                }

                /*
                 * Código expirado.
                 */
                if (
                    acesso.expiraEm &&
                    Date.now() >=
                    new Date(acesso.expiraEm).getTime()
                ) {

                    this.registrarTentativa(
                        codigo,
                        false
                    );

                    this.mostrarErro(
                        "Este código de acesso expirou."
                    );

                    return false;
                }

                const agora =
                    new Date();

                const expiraEm =
                    new Date(
                        agora.getTime() +
                        this.CONFIG.DURACAO_SESSAO_HORAS *
                        60 *
                        60 *
                        1000
                    ).toISOString();

                const sessao = {

                    id: this.gerarIdSessao(),

                    codigo: codigo,

                    codigoAcesso: codigo,

                    perfil: acesso.perfil ||
                        acesso.tipo ||
                        "professor",

                    tipo: acesso.tipo ||
                        acesso.perfil ||
                        "professor",

                    nome: acesso.nome ||
                        acesso.professor ||
                        "Usuário",

                    professorId: acesso.professorId ||
                        acesso.usuarioId ||
                        null,

                    acessoId: acesso.id ||
                        null,

                    entradaEm: agora.toISOString(),

                    expiraEm: expiraEm
                };


                Storage.saveSessao(sessao);


                /*
                 * Atualiza último acesso.
                 */
                this.atualizarUltimoAcesso(
                    acesso
                );


                /*
                 * Registra login.
                 */
                this.registrarLogin(
                    sessao
                );


                this.mostrarSucesso(
                    `Acesso autorizado. Bem-vindo(a), ${sessao.nome}.`
                );


                if (typeof callback === "function") {
                    callback(sessao);
                }

                return true;

            } catch (erro) {

                console.error(
                    "Erro durante o acesso:",
                    erro
                );

                this.mostrarErro(
                    "Não foi possível realizar o acesso."
                );

                return false;
            }
        },


        /* ======================================================
           VALIDAR CÓDIGO
           ====================================================== */

        validarCodigo(codigo) {

            codigo =
                this.normalizarCodigo(codigo);

            if (!this.validarFormatoCodigo(codigo)) {
                return false;
            }

            try {

                const acesso =
                    Storage.acessos.findByCode(codigo);

                if (!acesso) {
                    return false;
                }

                if (
                    acesso.ativo === false ||
                    acesso.revogado === true
                ) {
                    return false;
                }

                if (
                    acesso.expiraEm &&
                    Date.now() >=
                    new Date(
                        acesso.expiraEm
                    ).getTime()
                ) {
                    return false;
                }

                return true;

            } catch (erro) {

                console.error(
                    "Erro ao validar código:",
                    erro
                );

                return false;
            }
        },


        /* ======================================================
           FORMATO DO CÓDIGO
           ====================================================== */

        normalizarCodigo(codigo) {

            return String(codigo || "")
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(
                    0,
                    this.CONFIG.TAMANHO_MAXIMO_CODIGO
                );
        },


        validarFormatoCodigo(codigo) {

            if (!codigo) {
                return false;
            }

            if (
                codigo.length <
                this.CONFIG.TAMANHO_MINIMO_CODIGO
            ) {
                return false;
            }

            if (
                codigo.length >
                this.CONFIG.TAMANHO_MAXIMO_CODIGO
            ) {
                return false;
            }

            return /^[A-Z0-9]+$/.test(codigo);
        },


        /* ======================================================
           GERAR CÓDIGO PARA PROFESSOR

           Exemplo:
           Nome: João da Silva
           Possíveis códigos:
           JOAO27
           JOSIL4
           SILVA8
           ====================================================== */

        gerarCodigoProfessor(nome) {

            nome =
                String(nome || "")
                .trim()
                .toUpperCase();

            const letras =
                this.removerAcentos(nome)
                .replace(/[^A-Z]/g, "");

            if (!letras) {
                return this.gerarCodigoAleatorio();
            }

            const partes =
                nome
                .split(/\s+/)
                .map(
                    parte =>
                    this.removerAcentos(
                        parte
                    ).replace(
                        /[^A-Z]/g,
                        ""
                    )
                )
                .filter(Boolean);

            let base = "";


            /*
             * Prioriza primeira e última parte do nome.
             */
            if (partes.length >= 2) {

                base =
                    partes[0].slice(0, 3) +
                    partes[partes.length - 1]
                    .slice(0, 3);

            } else {

                base =
                    partes[0].slice(0, 6);
            }


            base =
                base.slice(
                    0,
                    this.CONFIG.TAMANHO_MAXIMO_CODIGO - 2
                );


            /*
             * Mistura números aleatórios.
             */
            let codigo = "";

            const numero =
                Math.floor(
                    Math.random() * 100
                )
                .toString()
                .padStart(2, "0");

            codigo =
                base + numero;


            /*
             * Garante no máximo 8 caracteres.
             */
            codigo =
                codigo.slice(
                    0,
                    this.CONFIG.TAMANHO_MAXIMO_CODIGO
                );


            /*
             * Evita duplicação.
             */
            let tentativa = 0;

            while (
                this.codigoExiste(codigo) &&
                tentativa < 100
            ) {

                const novoNumero =
                    Math.floor(
                        Math.random() * 100
                    )
                    .toString()
                    .padStart(2, "0");

                codigo =
                    base.slice(
                        0,
                        this.CONFIG.TAMANHO_MAXIMO_CODIGO - 2
                    ) +
                    novoNumero;

                tentativa++;
            }

            return codigo;
        },


        gerarCodigoAleatorio() {

            const caracteres =
                "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

            let codigo = "";

            do {

                codigo = "";

                for (
                    let i = 0; i < this.CONFIG.TAMANHO_MAXIMO_CODIGO; i++
                ) {

                    codigo +=
                        caracteres[
                            Math.floor(
                                Math.random() *
                                caracteres.length
                            )
                        ];
                }

            } while (
                this.codigoExiste(codigo)
            );

            return codigo;
        },


        codigoExiste(codigo) {

            try {

                return Boolean(
                    Storage.acessos.findByCode(
                        codigo
                    )
                );

            } catch (erro) {

                return false;
            }
        },


        /* ======================================================
           CRIAÇÃO DE ACESSO DE PROFESSOR

           Usado pelo painel administrativo.
           ====================================================== */

        criarAcessoProfessor(dados) {

            dados =
                dados || {};

            const nome =
                String(
                    dados.nome ||
                    dados.professor ||
                    ""
                ).trim();

            if (!nome) {
                throw new Error(
                    "Nome do professor é obrigatório."
                );
            }

            let codigo =
                dados.codigo ?
                this.normalizarCodigo(
                    dados.codigo
                ) :
                this.gerarCodigoProfessor(
                    nome
                );


            if (!this.validarFormatoCodigo(
                    codigo
                )) {
                throw new Error(
                    "Código de acesso inválido."
                );
            }


            if (
                this.codigoExiste(codigo)
            ) {
                throw new Error(
                    "Este código de acesso já existe."
                );
            }


            const acesso = {

                id: this.gerarIdSessao(),

                codigo: codigo,

                nome: nome,

                professor: nome,

                professorId: dados.professorId ||
                    null,

                perfil: "professor",

                tipo: "professor",

                ativo: true,

                revogado: false,

                criadoEm: new Date().toISOString(),

                criadoPor: this.obterIdentificacaoAtual()

            };


            /*
             * ATENÇÃO:
             *
             * Esta gravação local é somente para o protótipo.
             *
             * No backend, o código será criado e armazenado
             * no servidor, e a informação sensível não ficará
             * exposta ao JavaScript do navegador.
             */
            const salvo =
                Storage.acessos.add(
                    acesso
                );


            this.registrarModificacao(
                "CRIAR_CODIGO_PROFESSOR",
                salvo.id, {
                    nome: nome,
                    codigo: codigo
                }
            );


            return salvo;
        },


        /* ======================================================
           REVOGAR CÓDIGO
           ====================================================== */

        revogarCodigo(id) {

            if (!id) {
                return false;
            }

            const acesso =
                Storage.acessos.get()
                .find(
                    item =>
                    String(item.id) ===
                    String(id)
                );

            if (!acesso) {
                return false;
            }

            const atualizado =
                Storage.acessos.update(
                    id, {
                        ativo: false,
                        revogado: true,
                        revogadoEm: new Date().toISOString(),
                        revogadoPor: this.obterIdentificacaoAtual()
                    }
                );


            this.registrarModificacao(
                "REVOGAR_CODIGO",
                id, {
                    nome: acesso.nome ||
                        acesso.professor ||
                        "",
                    codigo: acesso.codigo ||
                        ""
                }
            );


            return Boolean(atualizado);
        },


        /* ======================================================
           REATIVAR CÓDIGO
           ====================================================== */

        reativarCodigo(id) {

            if (!id) {
                return false;
            }

            const atualizado =
                Storage.acessos.update(
                    id, {
                        ativo: true,
                        revogado: false,
                        reativadoEm: new Date().toISOString(),
                        reativadoPor: this.obterIdentificacaoAtual()
                    }
                );


            if (atualizado) {

                this.registrarModificacao(
                    "REATIVAR_CODIGO",
                    id
                );
            }


            return Boolean(atualizado);
        },


        /* ======================================================
           EXIGIR CÓDIGO

           Pode ser usado antes de uma edição.
           ====================================================== */

        exigirCodigo(callback) {

            if (this.estaLogado()) {

                if (
                    typeof callback ===
                    "function"
                ) {
                    callback(
                        this.obterSessao()
                    );
                }

                return;
            }


            /*
             * Procura um modal de acesso já existente.
             */
            const modal =
                document.getElementById(
                    "modalAcesso"
                );

            const campo =
                document.getElementById(
                    "codigoAcesso"
                );


            if (modal && campo) {

                modal.classList.add(
                    "aberto"
                );

                campo.value = "";

                campo.focus();


                const formulario =
                    document.getElementById(
                        "formAcesso"
                    );


                if (formulario) {

                    formulario.onsubmit =
                        event => {

                            event.preventDefault();

                            const codigo =
                                campo.value;

                            this.entrarComCodigo(
                                codigo,
                                sessao => {

                                    modal.classList.remove(
                                        "aberto"
                                    );

                                    if (
                                        typeof callback ===
                                        "function"
                                    ) {
                                        callback(
                                            sessao
                                        );
                                    }
                                }
                            );
                        };
                }

                return;
            }


            /*
             * Caso a página ainda não tenha modal,
             * utiliza uma solicitação simples.
             */
            const codigo =
                window.prompt(
                    "Digite seu código de acesso:"
                );


            if (!codigo) {
                return;
            }


            this.entrarComCodigo(
                codigo,
                callback
            );
        },


        /* ======================================================
           SAIR
           ====================================================== */

        sair(registrar = true) {

            const sessao =
                this.obterSessaoSemValidar();

            if (
                registrar &&
                sessao
            ) {

                this.registrarLogout(
                    sessao
                );
            }


            try {

                if (
                    typeof Storage !== "undefined" &&
                    typeof Storage.clearSessao ===
                    "function"
                ) {
                    Storage.clearSessao();
                }

            } catch (erro) {

                console.error(
                    "Erro ao encerrar sessão:",
                    erro
                );
            }
        },


        obterSessaoSemValidar() {

            try {

                if (
                    typeof Storage !== "undefined" &&
                    typeof Storage.getSessao ===
                    "function"
                ) {
                    return Storage.getSessao();
                }

            } catch (erro) {
                return null;
            }

            return null;
        },


        /* ======================================================
           IDENTIFICAÇÃO DO USUÁRIO ATUAL
           ====================================================== */

        obterIdentificacaoAtual() {

            const sessao =
                this.obterSessao();

            if (!sessao) {
                return null;
            }

            return (
                sessao.codigo ||
                sessao.codigoAcesso ||
                sessao.id ||
                null
            );
        },


        /* ======================================================
           ATUALIZA ÚLTIMO ACESSO
           ====================================================== */

        atualizarUltimoAcesso(acesso) {

            if (!acesso ||
                !acesso.id
            ) {
                return;
            }

            try {

                Storage.acessos.update(
                    acesso.id, {
                        ultimoAcessoEm: new Date().toISOString()
                    }
                );

            } catch (erro) {

                console.warn(
                    "Não foi possível atualizar último acesso:",
                    erro
                );
            }
        },


        /* ======================================================
           LOGS
           ====================================================== */

        registrarLogin(sessao) {

            if (
                typeof Logs === "undefined" ||
                typeof Logs.registrar !==
                "function"
            ) {
                return;
            }

            try {

                Logs.registrar({

                    tipo: "LOGIN",

                    acao: "Entrada no sistema",

                    codigoAcesso: sessao.codigo,

                    perfil: sessao.perfil,

                    usuario: sessao.nome,

                    dataHora: sessao.entradaEm
                });

            } catch (erro) {

                console.warn(
                    "Erro ao registrar login:",
                    erro
                );
            }
        },


        registrarTentativa(
            codigo,
            sucesso
        ) {

            if (
                typeof Logs === "undefined" ||
                typeof Logs.registrar !==
                "function"
            ) {
                return;
            }

            try {

                Logs.registrar({

                    tipo: sucesso ?
                        "LOGIN" :
                        "TENTATIVA_ACESSO",

                    acao: sucesso ?
                        "Acesso autorizado" :
                        "Tentativa de acesso inválida",

                    codigoAcesso: codigo || null,

                    sucesso: Boolean(sucesso),

                    dataHora: new Date().toISOString()
                });

            } catch (erro) {

                console.warn(
                    "Erro ao registrar tentativa:",
                    erro
                );
            }
        },


        registrarLogout(sessao) {

            if (
                typeof Logs === "undefined" ||
                typeof Logs.registrar !==
                "function"
            ) {
                return;
            }

            try {

                Logs.registrar({

                    tipo: "LOGOUT",

                    acao: "Saída do sistema",

                    codigoAcesso: sessao.codigo ||
                        sessao.codigoAcesso ||
                        null,

                    perfil: sessao.perfil ||
                        null,

                    usuario: sessao.nome ||
                        null,

                    dataHora: new Date().toISOString()
                });

            } catch (erro) {

                console.warn(
                    "Erro ao registrar saída:",
                    erro
                );
            }
        },


        registrarModificacao(
            acao,
            registroId,
            detalhes = {}
        ) {

            if (
                typeof Logs === "undefined" ||
                typeof Logs.registrar !==
                "function"
            ) {
                return;
            }

            try {

                Logs.registrar({

                    tipo: "MODIFICACAO",

                    acao: acao,

                    registroId: registroId ||
                        null,

                    codigoAcesso: this.obterIdentificacaoAtual(),

                    dataHora: new Date().toISOString(),

                    detalhes: detalhes
                });

            } catch (erro) {

                console.warn(
                    "Erro ao registrar modificação:",
                    erro
                );
            }
        },


        /* ======================================================
           UTILITÁRIOS
           ====================================================== */

        removerAcentos(texto) {

            return String(texto || "")
                .normalize("NFD")
                .replace(
                    /[\u0300-\u036f]/g,
                    ""
                );
        },


        gerarIdSessao() {

            return (
                Date.now().toString(36) +
                Math.random()
                .toString(36)
                .substring(2, 8)
            ).toUpperCase();
        },


        /* ======================================================
           MENSAGENS
           ====================================================== */

        mostrarErro(mensagem) {

            if (
                typeof UI !== "undefined" &&
                typeof UI.erro === "function"
            ) {
                UI.erro(mensagem);
                return;
            }

            window.alert(mensagem);
        },


        mostrarSucesso(mensagem) {

            if (
                typeof UI !== "undefined" &&
                typeof UI.sucesso === "function"
            ) {
                UI.sucesso(mensagem);
            }
        }
    };


    /* ==========================================================
       DISPONIBILIZA GLOBALMENTE
       ========================================================== */

    window.Acesso = Acesso;


    /* ==========================================================
       FORMULÁRIO DE ACESSO
       ========================================================== */

    document.addEventListener(
        "DOMContentLoaded",
        function() {

            const formulario =
                document.getElementById(
                    "formAcesso"
                );

            const campo =
                document.getElementById(
                    "codigoAcesso"
                );


            if (!formulario || !campo) {
                return;
            }


            campo.addEventListener(
                "input",
                function() {

                    this.value =
                        Acesso.normalizarCodigo(
                            this.value
                        );
                }
            );


            formulario.addEventListener(
                "submit",
                function(evento) {

                    evento.preventDefault();

                    Acesso.entrarComCodigo(
                        campo.value
                    );
                }
            );
        }
    );

})();