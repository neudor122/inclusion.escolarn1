(function() {
    "use strict";

    window.Auditoria = {
        /**
         * Recupera a sessão atual.
         */
        obterSessao: function() {
            try {
                if (
                    window.Acesso &&
                    typeof window.Acesso.obterSessao === "function"
                ) {
                    return window.Acesso.obterSessao() || {};
                }

                if (
                    window.Storage &&
                    typeof window.Storage.getSessao === "function"
                ) {
                    return window.Storage.getSessao() || {};
                }
            } catch (erro) {
                console.error("Erro ao recuperar sessão:", erro);
            }

            return {};
        },

        /**
         * Gera um identificador para o registro de auditoria.
         */
        gerarId: function() {
            try {
                if (
                    window.Storage &&
                    typeof window.Storage.gerarId === "function"
                ) {
                    return window.Storage.gerarId();
                }
            } catch (erro) {
                console.warn("Não foi possível gerar ID pelo Storage.");
            }

            return "AUD-" + Date.now() + "-" +
                Math.floor(Math.random() * 1000000);
        },

        /**
         * Identifica a página atual.
         */
        obterPagina: function() {
            try {
                if (window.location && window.location.pathname) {
                    return window.location.pathname;
                }
            } catch (erro) {
                console.warn("Não foi possível identificar a página.");
            }

            return "desconhecida";
        },

        /**
         * Registra um evento de auditoria.
         * Aceita os dados do evento em um objeto.
         */
        registrar: function(dados) {
            dados = dados || {};

            var sessao = this.obterSessao() || {};
            var detalhes = dados.detalhes;

            if (
                detalhes === undefined ||
                detalhes === null
            ) {
                detalhes = {};
            }

            var registro = {
                id: this.gerarId(),
                tipo: dados.tipo || dados.acao || "EVENTO",
                entidade: dados.entidade || null,
                registroId: dados.registroId || null,
                codigoAcesso: dados.codigoAcesso ||
                    sessao.codigo ||
                    sessao.codigoAcesso ||
                    null,
                usuario: dados.usuario ||
                    sessao.nome ||
                    sessao.usuario ||
                    null,
                perfil: dados.perfil || sessao.perfil || null,
                acao: dados.acao || dados.tipo || "Evento registrado",
                detalhes: detalhes,
                pagina: dados.pagina || this.obterPagina(),
                dataHora: new Date().toISOString()
            };

            try {
                if (
                    window.Logs &&
                    typeof window.Logs.registrar === "function"
                ) {
                    window.Logs.registrar(registro);
                    return registro;
                }

                if (
                    window.Logs &&
                    typeof window.Logs.adicionar === "function"
                ) {
                    window.Logs.adicionar(registro);
                    return registro;
                }

                if (
                    window.Storage &&
                    window.Storage.logs &&
                    typeof window.Storage.logs.add === "function"
                ) {
                    window.Storage.logs.add(registro);
                    return registro;
                }

                console.warn(
                    "Auditoria: nenhum método de armazenamento de logs foi encontrado.",
                    registro
                );
            } catch (erro) {
                console.error("Erro ao salvar auditoria:", erro);
            }

            return registro;
        },

        /**
         * Registra eventos de acesso.
         */
        acesso: function(tipo, detalhes) {
            if (tipo && typeof tipo === "object") {
                return this.registrar(tipo);
            }

            return this.registrar({
                tipo: "ACESSO",
                acao: tipo || "Acesso registrado",
                detalhes: detalhes || {}
            });
        },

        /**
         * Registra login.
         */
        login: function(usuario, detalhes) {
            return this.registrar({
                tipo: "LOGIN",
                acao: "Login realizado",
                usuario: usuario || null,
                detalhes: detalhes || {}
            });
        },

        /**
         * Registra logout.
         */
        logout: function(usuario, detalhes) {
            return this.registrar({
                tipo: "LOGOUT",
                acao: "Logout realizado",
                usuario: usuario || null,
                detalhes: detalhes || {}
            });
        },

        /**
         * Registra uma tentativa de acesso.
         */
        tentativaAcesso: function(detalhes) {
            return this.registrar({
                tipo: "TENTATIVA_ACESSO",
                acao: "Tentativa de acesso",
                detalhes: detalhes || {}
            });
        },

        /**
         * Criação genérica.
         * Aceita (entidade, registroId, detalhes)
         * ou um objeto com os dados do evento.
         */
        criar: function(entidade, registroId, detalhes) {
            if (entidade && typeof entidade === "object") {
                var dados = entidade;

                return this.registrar({
                    tipo: dados.tipo || "CRIACAO",
                    entidade: dados.entidade || null,
                    registroId: dados.registroId || null,
                    acao: dados.acao || "Registro criado",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "CRIACAO",
                entidade: entidade || null,
                registroId: registroId || null,
                acao: "Registro criado",
                detalhes: detalhes || {}
            });
        },

        /**
         * Alteração genérica.
         */
        alterar: function(entidade, registroId, detalhes) {
            if (entidade && typeof entidade === "object") {
                var dados = entidade;

                return this.registrar({
                    tipo: dados.tipo || "ALTERACAO",
                    entidade: dados.entidade || null,
                    registroId: dados.registroId || null,
                    acao: dados.acao || "Registro alterado",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "ALTERACAO",
                entidade: entidade || null,
                registroId: registroId || null,
                acao: "Registro alterado",
                detalhes: detalhes || {}
            });
        },

        /**
         * Exclusão genérica.
         */
        excluir: function(entidade, registroId, detalhes) {
            if (entidade && typeof entidade === "object") {
                var dados = entidade;

                return this.registrar({
                    tipo: dados.tipo || "EXCLUSAO",
                    entidade: dados.entidade || null,
                    registroId: dados.registroId || null,
                    acao: dados.acao || "Registro excluído",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "EXCLUSAO",
                entidade: entidade || null,
                registroId: registroId || null,
                acao: "Registro excluído",
                detalhes: detalhes || {}
            });
        },

        /**
         * Revogação genérica.
         */
        revogar: function(entidade, registroId, detalhes) {
            if (entidade && typeof entidade === "object") {
                var dados = entidade;

                return this.registrar({
                    tipo: "REVOGACAO",
                    entidade: dados.entidade || null,
                    registroId: dados.registroId || null,
                    acao: dados.acao || "Acesso ou registro revogado",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "REVOGACAO",
                entidade: entidade || null,
                registroId: registroId || null,
                acao: "Acesso ou registro revogado",
                detalhes: detalhes || {}
            });
        },

        /**
         * Consulta os registros de auditoria.
         */
        consultar: function(filtros) {
            filtros = filtros || {};

            var registros = [];

            try {
                if (
                    window.Logs &&
                    typeof window.Logs.getAll === "function"
                ) {
                    registros = window.Logs.getAll() || [];
                } else if (
                    window.Logs &&
                    typeof window.Logs.get === "function"
                ) {
                    registros = window.Logs.get() || [];
                } else if (
                    window.Storage &&
                    window.Storage.logs &&
                    typeof window.Storage.logs.getAll === "function"
                ) {
                    registros = window.Storage.logs.getAll() || [];
                } else if (
                    window.Storage &&
                    window.Storage.logs &&
                    typeof window.Storage.logs.get === "function"
                ) {
                    registros = window.Storage.logs.get() || [];
                }
            } catch (erro) {
                console.error("Erro ao consultar auditoria:", erro);
                return [];
            }

            if (!Array.isArray(registros)) {
                return [];
            }

            return registros.filter(function(registro) {
                if (
                    filtros.tipo &&
                    registro.tipo !== filtros.tipo
                ) {
                    return false;
                }

                if (
                    filtros.entidade &&
                    registro.entidade !== filtros.entidade
                ) {
                    return false;
                }

                if (
                    filtros.registroId &&
                    registro.registroId !== filtros.registroId
                ) {
                    return false;
                }

                if (
                    filtros.usuario &&
                    registro.usuario !== filtros.usuario
                ) {
                    return false;
                }

                return true;
            });
        },

        /**
         * Gera um relatório resumido.
         */
        relatorio: function(filtros) {
            var registros = this.consultar(filtros || {});
            var resumo = {};

            registros.forEach(function(registro) {
                var tipo = registro.tipo || "OUTROS";

                if (!resumo[tipo]) {
                    resumo[tipo] = 0;
                }

                resumo[tipo] += 1;
            });

            return {
                total: registros.length,
                porTipo: resumo,
                registros: registros
            };
        },

        /**
         * Registra operações envolvendo anexos.
         */
        anexo: function(acao, detalhes) {
            return this.registrar({
                tipo: "ANEXO",
                entidade: "ANEXO",
                acao: acao || "Operação com anexo",
                detalhes: detalhes || {}
            });
        },

        /**
         * Registra erros da aplicação.
         * Aceita um objeto ou (acao, detalhes).
         */
        erro: function(acao, detalhes) {
            if (acao && typeof acao === "object") {
                var dados = acao;

                return this.registrar({
                    tipo: "ERRO",
                    entidade: dados.entidade || null,
                    registroId: dados.registroId || null,
                    acao: dados.acao || "Erro na aplicação",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "ERRO",
                acao: acao || "Erro na aplicação",
                detalhes: detalhes || {}
            });
        },

        /**
         * Operações específicas de alunos.
         */
        alterarAluno: function(alunoId, detalhes) {
            return this.registrar({
                tipo: "ALTERACAO_ALUNO",
                entidade: "ALUNO",
                registroId: alunoId || null,
                acao: "Alterou aluno",
                detalhes: detalhes || {}
            });
        },

        criarAluno: function(alunoId, detalhes) {
            return this.registrar({
                tipo: "CRIACAO_ALUNO",
                entidade: "ALUNO",
                registroId: alunoId || null,
                acao: "Criou aluno",
                detalhes: detalhes || {}
            });
        },

        excluirAluno: function(alunoId, detalhes) {
            return this.registrar({
                tipo: "EXCLUSAO_ALUNO",
                entidade: "ALUNO",
                registroId: alunoId || null,
                acao: "Excluiu aluno",
                detalhes: detalhes || {}
            });
        },

        /**
         * Operações específicas de atendimentos.
         * Aceitam tanto um objeto quanto os argumentos posicionais.
         */
        criarAtendimento: function(atendimentoId, alunoId, detalhes) {
            if (
                atendimentoId &&
                typeof atendimentoId === "object"
            ) {
                var dados = atendimentoId;

                return this.registrar({
                    tipo: "CRIACAO_ATENDIMENTO",
                    entidade: "ATENDIMENTO",
                    registroId: dados.registroId || null,
                    acao: "Criou atendimento",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "CRIACAO_ATENDIMENTO",
                entidade: "ATENDIMENTO",
                registroId: atendimentoId || null,
                acao: "Criou atendimento",
                detalhes: {
                    alunoId: alunoId || null,
                    informacoes: detalhes || {}
                }
            });
        },

        alterarAtendimento: function(atendimentoId, alunoId, detalhes) {
            if (
                atendimentoId &&
                typeof atendimentoId === "object"
            ) {
                var dados = atendimentoId;

                return this.registrar({
                    tipo: "ALTERACAO_ATENDIMENTO",
                    entidade: "ATENDIMENTO",
                    registroId: dados.registroId || null,
                    acao: "Alterou atendimento",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "ALTERACAO_ATENDIMENTO",
                entidade: "ATENDIMENTO",
                registroId: atendimentoId || null,
                acao: "Alterou atendimento",
                detalhes: {
                    alunoId: alunoId || null,
                    informacoes: detalhes || {}
                }
            });
        },

        excluirAtendimento: function(atendimentoId, alunoId, detalhes) {
            if (
                atendimentoId &&
                typeof atendimentoId === "object"
            ) {
                var dados = atendimentoId;

                return this.registrar({
                    tipo: "EXCLUSAO_ATENDIMENTO",
                    entidade: "ATENDIMENTO",
                    registroId: dados.registroId || null,
                    acao: "Excluiu atendimento",
                    detalhes: dados.detalhes || {}
                });
            }

            return this.registrar({
                tipo: "EXCLUSAO_ATENDIMENTO",
                entidade: "ATENDIMENTO",
                registroId: atendimentoId || null,
                acao: "Excluiu atendimento",
                detalhes: {
                    alunoId: alunoId || null,
                    informacoes: detalhes || {}
                }
            });
        },

        /**
         * Operações específicas de turmas.
         */
        criarTurma: function(turmaId, detalhes) {
            return this.registrar({
                tipo: "CRIACAO_TURMA",
                entidade: "TURMA",
                registroId: turmaId || null,
                acao: "Criou turma",
                detalhes: detalhes || {}
            });
        },

        alterarTurma: function(turmaId, detalhes) {
            return this.registrar({
                tipo: "ALTERACAO_TURMA",
                entidade: "TURMA",
                registroId: turmaId || null,
                acao: "Alterou turma",
                detalhes: detalhes || {}
            });
        },

        excluirTurma: function(turmaId, detalhes) {
            return this.registrar({
                tipo: "EXCLUSAO_TURMA",
                entidade: "TURMA",
                registroId: turmaId || null,
                acao: "Excluiu turma",
                detalhes: detalhes || {}
            });
        },

        /**
         * Operações específicas de códigos de acesso.
         */
        criarCodigo: function(codigoId, detalhes) {
            return this.registrar({
                tipo: "CRIACAO_CODIGO",
                entidade: "CODIGO_ACESSO",
                registroId: codigoId || null,
                acao: "Criou código de acesso",
                detalhes: detalhes || {}
            });
        },

        revogarCodigo: function(codigoId, detalhes) {
            return this.registrar({
                tipo: "REVOGACAO_CODIGO",
                entidade: "CODIGO_ACESSO",
                registroId: codigoId || null,
                acao: "Revogou código de acesso",
                detalhes: detalhes || {}
            });
        },

        /**
         * Operações específicas de atividades.
         */
        criarAtividade: function(atividadeId, detalhes) {
            return this.registrar({
                tipo: "CRIACAO_ATIVIDADE",
                entidade: "ATIVIDADE",
                registroId: atividadeId || null,
                acao: "Criou atividade",
                detalhes: detalhes || {}
            });
        },

        alterarAtividade: function(atividadeId, detalhes) {
            return this.registrar({
                tipo: "ALTERACAO_ATIVIDADE",
                entidade: "ATIVIDADE",
                registroId: atividadeId || null,
                acao: "Alterou atividade",
                detalhes: detalhes || {}
            });
        },

        excluirAtividade: function(atividadeId, detalhes) {
            return this.registrar({
                tipo: "EXCLUSAO_ATIVIDADE",
                entidade: "ATIVIDADE",
                registroId: atividadeId || null,
                acao: "Excluiu atividade",
                detalhes: detalhes || {}
            });
        },

        /**
         * Verifica se existe uma sessão.
         * Isso não substitui a autorização no servidor.
         */
        autorizado: function() {
            try {
                if (
                    window.Acesso &&
                    typeof window.Acesso.estaLogado === "function"
                ) {
                    return Boolean(window.Acesso.estaLogado());
                }

                var sessao = this.obterSessao();

                return Boolean(
                    sessao &&
                    (
                        sessao.codigo ||
                        sessao.codigoAcesso ||
                        sessao.nome ||
                        sessao.usuario
                    )
                );
            } catch (erro) {
                console.error("Erro ao verificar autorização:", erro);
                return false;
            }
        },

        /**
         * Solicita autorização para continuar.
         */
        exigirAutorizacao: function(mensagem) {
            if (this.autorizado()) {
                return true;
            }

            if (
                window.Acesso &&
                typeof window.Acesso.exigirCodigo === "function"
            ) {
                window.Acesso.exigirCodigo();
                return false;
            }

            if (typeof window.alert === "function") {
                window.alert(
                    mensagem ||
                    "Você precisa estar autorizado para realizar esta ação."
                );
            }

            return false;
        }
    };
})();