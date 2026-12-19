/*==================================================
    ALUNO.JS - INCLUSÃO ESCOLAR
    Cadastro e edição de alunos
==================================================*/

var fotoBase64 = "";
var alunoIdEditando = null;

document.addEventListener("DOMContentLoaded", function() {
    carregarTurmas();
    configurarFormulario();
    configurarFoto();
    configurarNecessidadeOutra();
    verificarEdicao();
});

/*==================================================
    UTILITÁRIOS
==================================================*/

function obterCampo(id) {
    return document.getElementById(id);
}

function obterValor(id) {
    var campo = obterCampo(id);
    return campo ? campo.value.trim() : "";
}

function mostrarMensagem(texto) {
    if (window.Utils && typeof Utils.mensagem === "function") {
        Utils.mensagem(texto);
    } else {
        alert(texto);
    }
}

function escaparTexto(texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
}

function obterIdEdicao() {
    var parametros = new URLSearchParams(window.location.search);
    var idURL = parametros.get("id");

    if (idURL) {
        return idURL;
    }

    return localStorage.getItem("alunoEditando");
}

function idsIguais(a, b) {
    return String(a) === String(b);
}

/*==================================================
    CONFIGURAR FORMULÁRIO
==================================================*/

function configurarFormulario() {
    var formulario = obterCampo("formAluno");

    if (formulario) {
        formulario.addEventListener("submit", salvarAluno);
    }
}

/*==================================================
    CARREGAR TURMAS
==================================================*/

function carregarTurmas() {
    var select = obterCampo("turma");

    if (!select) {
        return;
    }

    if (!window.Storage || !Storage.turmas ||
        typeof Storage.turmas.get !== "function") {
        select.innerHTML = '<option value="">Erro ao carregar turmas</option>';
        console.error("Storage.turmas.get não foi encontrado.");
        return;
    }

    try {
        var turmas = Storage.turmas.get();

        if (turmas && typeof turmas.then === "function") {
            turmas.then(function(lista) {
                preencherTurmas(select, lista);
            }).catch(function(erro) {
                console.error("Erro ao carregar turmas:", erro);
                select.innerHTML = '<option value="">Erro ao carregar turmas</option>';
            });

            return;
        }

        preencherTurmas(select, turmas);
    } catch (erro) {
        console.error("Erro ao carregar turmas:", erro);
        select.innerHTML = '<option value="">Erro ao carregar turmas</option>';
    }
}

function preencherTurmas(select, turmas) {
    if (!Array.isArray(turmas)) {
        turmas = [];
    }

    if (turmas.length === 0) {
        select.innerHTML = '<option value="">Nenhuma turma cadastrada</option>';
        select.disabled = true;
        return;
    }

    select.disabled = false;
    select.innerHTML = '<option value="">Selecione a turma</option>';

    turmas.sort(function(a, b) {
        return String(a.nome || "").localeCompare(
            String(b.nome || ""),
            "pt-BR"
        );
    });

    turmas.forEach(function(turma) {
        var opcao = document.createElement("option");
        opcao.value = turma.id;
        opcao.textContent = turma.nome || "Turma sem nome";
        select.appendChild(opcao);
    });
}

/*==================================================
    NECESSIDADE ESPECÍFICA: OUTRO
==================================================*/

function configurarNecessidadeOutra() {
    var select = obterCampo("necessidade");
    var campo = obterCampo("campoNecessidadeOutra");
    var input = obterCampo("necessidadeOutra");

    if (!select || !campo) {
        return;
    }

    function atualizarCampo() {
        var mostrar = select.value === "Outro";

        campo.style.display = mostrar ? "" : "none";

        if (input) {
            input.required = mostrar;

            if (!mostrar) {
                input.value = "";
            }
        }
    }

    select.addEventListener("change", atualizarCampo);
    atualizarCampo();
}

/*==================================================
    BUSCAR ALUNO
==================================================*/

function obterAlunoPorId(id, callback) {
    if (!window.Storage || !Storage.alunos) {
        callback(null);
        return;
    }

    if (typeof Storage.alunos.getOne === "function") {
        try {
            var resultado = Storage.alunos.getOne(id);

            if (resultado && typeof resultado.then === "function") {
                resultado.then(callback).catch(function(erro) {
                    console.error(erro);
                    callback(null);
                });
            } else {
                callback(resultado || null);
            }

            return;
        } catch (erro) {
            console.error("Erro ao buscar aluno:", erro);
        }
    }

    if (typeof Storage.alunos.get === "function") {
        try {
            var alunos = Storage.alunos.get();

            if (alunos && typeof alunos.then === "function") {
                alunos.then(function(lista) {
                    callback(buscarNaLista(lista, id));
                }).catch(function(erro) {
                    console.error(erro);
                    callback(null);
                });
            } else {
                callback(buscarNaLista(alunos, id));
            }

            return;
        } catch (erro) {
            console.error("Erro ao listar alunos:", erro);
        }
    }

    callback(null);
}

function buscarNaLista(lista, id) {
    if (!Array.isArray(lista)) {
        return null;
    }

    for (var i = 0; i < lista.length; i++) {
        if (idsIguais(lista[i].id, id)) {
            return lista[i];
        }
    }

    return null;
}

/*==================================================
    EDITAR ALUNO
==================================================*/

function verificarEdicao() {
    alunoIdEditando = obterIdEdicao();

    if (!alunoIdEditando) {
        return;
    }

    obterAlunoPorId(alunoIdEditando, function(aluno) {
        if (!aluno) {
            mostrarMensagem("Aluno não encontrado.");
            return;
        }

        definirCampo("tituloFormulario", "Editar Aluno", true);
        definirCampo("descricaoFormulario", "Atualize os dados do aluno.", true);

        definirCampo("nome", aluno.nome);
        definirCampo("dataNascimento", aluno.dataNascimento);
        definirCampo("cpf", aluno.cpf);
        definirCampo("responsavel", aluno.responsavel);
        definirCampo("residencia", aluno.residencia);
        definirCampo("cep", aluno.cep);
        definirCampo("endereco", aluno.endereco);
        definirCampo("turma", aluno.turmaId || aluno.turma);
        definirCampo("necessidade", aluno.necessidade);
        definirCampo("necessidadeOutra", aluno.necessidadeOutra);
        definirCampo("observacao", aluno.observacao || aluno.observacoes);

        fotoBase64 = aluno.foto || aluno.fotoBase64 || "";

        var preview = obterCampo("previewFoto");

        if (preview && fotoBase64) {
            preview.src = fotoBase64;
        }

        var botao = obterCampo("botaoSalvar");

        if (botao) {
            botao.textContent = "💾 Atualizar aluno";
        }

        var selectNecessidade = obterCampo("necessidade");

        if (selectNecessidade) {
            selectNecessidade.dispatchEvent(new Event("change"));
        }
    });
}

function definirCampo(id, valor, texto) {
    var campo = obterCampo(id);

    if (!campo) {
        return;
    }

    if (texto) {
        campo.textContent = valor || "";
    } else {
        campo.value = valor == null ? "" : valor;
    }
}

/*==================================================
    FOTO DO ALUNO
==================================================*/

function configurarFoto() {
    var input = obterCampo("fotoAluno");
    var preview = obterCampo("previewFoto");

    if (!input) {
        return;
    }

    input.addEventListener("change", function() {
        var arquivo = input.files && input.files[0];

        if (!arquivo) {
            return;
        }

        var tipos = ["image/jpeg", "image/png", "image/webp"];

        if (tipos.indexOf(arquivo.type) === -1) {
            mostrarMensagem("Selecione uma imagem JPG, PNG ou WEBP.");
            input.value = "";
            return;
        }

        if (arquivo.size > 5 * 1024 * 1024) {
            mostrarMensagem("A foto deve ter no máximo 5 MB.");
            input.value = "";
            return;
        }

        if (!window.Utils || typeof Utils.imagemBase64 !== "function") {
            mostrarMensagem("A função de carregar imagens não está disponível.");
            return;
        }

        Utils.imagemBase64(arquivo, function(imagem) {
            if (!imagem) {
                mostrarMensagem("Não foi possível carregar a foto.");
                return;
            }

            fotoBase64 = imagem;

            if (preview) {
                preview.src = imagem;
            }
        });
    });
}

/*==================================================
    SALVAR ALUNO
==================================================*/

function salvarAluno(event) {
    event.preventDefault();

    var formulario = obterCampo("formAluno");

    if (formulario && !formulario.checkValidity()) {
        formulario.reportValidity();
        return;
    }

    var nome = obterValor("nome");
    var turmaId = obterValor("turma");
    var necessidade = obterValor("necessidade");
    var necessidadeOutra = obterValor("necessidadeOutra");

    if (!nome) {
        mostrarMensagem("Informe o nome do aluno.");
        return;
    }

    if (!turmaId) {
        mostrarMensagem("Selecione uma turma.");
        return;
    }

    if (necessidade === "Outro" && !necessidadeOutra) {
        mostrarMensagem("Informe a necessidade específica.");
        return;
    }

    if (!window.Storage || !Storage.alunos) {
        mostrarMensagem("O armazenamento não está disponível.");
        return;
    }

    var id = alunoIdEditando || obterIdEdicao();
    var botao = obterCampo("botaoSalvar");

    if (botao) {
        botao.disabled = true;
    }

    obterAlunoExistenteEGravar(id, function(erro, alunoExistente) {
        if (erro) {
            finalizarSalvamento(botao);
            mostrarMensagem("Erro ao consultar o aluno. Confira o Console.");
            console.error(erro);
            return;
        }

        var agora = new Date().toISOString();

        var aluno = {
            id: id || undefined,
            nome: nome,
            dataNascimento: obterValor("dataNascimento"),
            cpf: obterValor("cpf"),
            responsavel: obterValor("responsavel"),
            residencia: obterValor("residencia"),
            cep: obterValor("cep"),
            endereco: obterValor("endereco"),
            turmaId: turmaId,
            turma: turmaId,
            necessidade: necessidade,
            necessidadeOutra: necessidade === "Outro" ? necessidadeOutra : "",
            observacao: obterValor("observacao"),
            foto: fotoBase64,
            dataCadastro: alunoExistente && alunoExistente.dataCadastro ?
                alunoExistente.dataCadastro :
                agora,
            atualizadoEm: agora
        };

        if (alunoExistente) {
            aluno.id = alunoExistente.id;
        }

        try {
            var resultado;

            if (id) {
                if (typeof Storage.alunos.update !== "function") {
                    throw new Error("Storage.alunos.update não existe.");
                }

                resultado = Storage.alunos.update(id, aluno);
            } else {
                if (typeof Storage.alunos.add !== "function") {
                    throw new Error("Storage.alunos.add não existe.");
                }

                delete aluno.id;
                resultado = Storage.alunos.add(aluno);
            }

            concluirGravacao(resultado, function(sucesso) {
                finalizarSalvamento(botao);

                if (!sucesso) {
                    mostrarMensagem("Não foi possível confirmar o salvamento.");
                    return;
                }

                localStorage.removeItem("alunoEditando");

                mostrarMensagem(
                    id ?
                    "Aluno atualizado com sucesso!" :
                    "Aluno cadastrado com sucesso!"
                );

                window.location.href = "alunos.html";
            });
        } catch (erro) {
            finalizarSalvamento(botao);
            console.error("Erro ao salvar aluno:", erro);
            mostrarMensagem("Erro ao salvar aluno. Confira o Console.");
        }
    });
}

function obterAlunoExistenteEGravar(id, callback) {
    if (!id) {
        callback(null, null);
        return;
    }

    obterAlunoPorId(id, function(aluno) {
        if (!aluno) {
            callback(new Error("Aluno não encontrado."), null);
            return;
        }

        callback(null, aluno);
    });
}

function concluirGravacao(resultado, callback) {
    if (resultado && typeof resultado.then === "function") {
        resultado.then(function(valor) {
            callback(valor !== false);
        }).catch(function(erro) {
            console.error("Erro de gravação:", erro);
            callback(false);
        });

        return;
    }

    callback(resultado !== false);
}

function finalizarSalvamento(botao) {
    if (botao) {
        botao.disabled = false;
        botao.textContent = alunoIdEditando ?
            "💾 Atualizar aluno" :
            "💾 Salvar aluno";
    }
}