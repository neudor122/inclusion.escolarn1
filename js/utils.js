"use strict";

/* ==========================================================
   UTILS.JS
   Inclusão Escolar
   ----------------------------------------------------------
   Funções utilitárias utilizadas pelos demais arquivos
   JavaScript do sistema.
========================================================== */

const Utils = (() => {

    /* ======================================================
       ID
    ====================================================== */

    function gerarId(prefixo = "ID") {

        return `${prefixo}_${Date.now()}_${Math.random()
            .toString(36)
            .substring(2, 8)}`;

    }


    /* ======================================================
       DATA E HORA
    ====================================================== */

    function dataAtual() {

        const agora = new Date();

        const ano = agora.getFullYear();

        const mes = String(
            agora.getMonth() + 1
        ).padStart(2, "0");

        const dia = String(
            agora.getDate()
        ).padStart(2, "0");

        return `${ano}-${mes}-${dia}`;

    }


    function horaAtual() {

        const agora = new Date();

        const horas = String(
            agora.getHours()
        ).padStart(2, "0");

        const minutos = String(
            agora.getMinutes()
        ).padStart(2, "0");

        return `${horas}:${minutos}`;

    }


    function formatarData(data) {

        if (!data) {
            return "-";
        }

        /*
         * Para datas no formato YYYY-MM-DD,
         * evitamos o deslocamento causado pelo UTC.
         */
        const texto = String(data);

        const correspondencia =
            texto.match(
                /^(\d{4})-(\d{2})-(\d{2})$/
            );

        if (correspondencia) {

            return `${correspondencia[3]}/` +
                `${correspondencia[2]}/` +
                `${correspondencia[1]}`;

        }

        const dataObj = new Date(data);

        if (Number.isNaN(dataObj.getTime())) {
            return "-";
        }

        return dataObj.toLocaleDateString(
            "pt-BR"
        );

    }


    function formatarDataHora(dataHora) {

        if (!dataHora) {
            return "-";
        }

        const data = new Date(dataHora);

        if (Number.isNaN(data.getTime())) {
            return "-";
        }

        return data.toLocaleString(
            "pt-BR", {
                dateStyle: "short",
                timeStyle: "short"
            }
        );

    }


    function formatarHora(hora) {

        if (!hora) {
            return "-";
        }

        const texto = String(hora);

        const correspondencia =
            texto.match(/^(\d{2}):(\d{2})/);

        if (!correspondencia) {
            return texto;
        }

        return `${correspondencia[1]}:${correspondencia[2]}`;

    }


    /* ======================================================
       IDADE
    ====================================================== */

    function calcularIdade(dataNascimento) {

        if (!dataNascimento) {
            return null;
        }

        const nascimento =
            new Date(
                `${dataNascimento}T00:00:00`
            );

        if (
            Number.isNaN(
                nascimento.getTime()
            )
        ) {
            return null;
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
                hoje.getDate() <
                nascimento.getDate()
            )
        ) {
            idade--;
        }

        return idade >= 0 ?
            idade :
            null;

    }


    /* ======================================================
       CPF
    ====================================================== */

    function apenasNumeros(valor) {

        return String(valor || "")
            .replace(/\D/g, "");

    }


    function formatarCPF(valor) {

        const numeros =
            apenasNumeros(valor)
            .substring(0, 11);

        if (!numeros) {
            return "";
        }

        let resultado = numeros;

        if (numeros.length > 3) {

            resultado =
                numeros.substring(0, 3) +
                "." +
                numeros.substring(3);

        }

        if (numeros.length > 6) {

            resultado =
                resultado.substring(0, 7) +
                "." +
                resultado.substring(7);

        }

        if (numeros.length > 9) {

            resultado =
                resultado.substring(0, 11) +
                "-" +
                resultado.substring(11);

        }

        return resultado;

    }


    function validarCPF(valor) {

        const cpf =
            apenasNumeros(valor);

        if (cpf.length !== 11) {
            return false;
        }

        /*
         * Rejeita CPFs compostos pelo mesmo número.
         */
        if (/^(\d)\1{10}$/.test(cpf)) {
            return false;
        }

        let soma = 0;

        for (let i = 0; i < 9; i++) {

            soma +=
                Number(cpf[i]) *
                (10 - i);

        }

        let resto =
            (soma * 10) % 11;

        if (resto === 10) {
            resto = 0;
        }

        if (
            resto !==
            Number(cpf[9])
        ) {
            return false;
        }

        soma = 0;

        for (let i = 0; i < 10; i++) {

            soma +=
                Number(cpf[i]) *
                (11 - i);

        }

        resto =
            (soma * 10) % 11;

        if (resto === 10) {
            resto = 0;
        }

        return (
            resto ===
            Number(cpf[10])
        );

    }


    /* ======================================================
       CEP
    ====================================================== */

    function formatarCEP(valor) {

        const numeros =
            apenasNumeros(valor)
            .substring(0, 8);

        if (numeros.length <= 5) {
            return numeros;
        }

        return (
            numeros.substring(0, 5) +
            "-" +
            numeros.substring(5)
        );

    }


    function validarCEP(valor) {

        const cep =
            apenasNumeros(valor);

        return /^\d{8}$/.test(cep);

    }


    /* ======================================================
       TELEFONE
    ====================================================== */

    function formatarTelefone(valor) {

        const numeros =
            apenasNumeros(valor)
            .substring(0, 11);

        if (!numeros) {
            return "";
        }

        if (numeros.length <= 2) {
            return `(${numeros}`;
        }

        if (numeros.length <= 6) {

            return (
                `(${numeros.substring(0, 2)}) ` +
                numeros.substring(2)
            );

        }

        if (numeros.length <= 10) {

            return (
                `(${numeros.substring(0, 2)}) ` +
                numeros.substring(2, 6) +
                "-" +
                numeros.substring(6)
            );

        }

        return (
            `(${numeros.substring(0, 2)}) ` +
            numeros.substring(2, 7) +
            "-" +
            numeros.substring(7)
        );

    }


    /* ======================================================
       TEXTO
    ====================================================== */

    function normalizarTexto(valor) {

        return String(valor || "")
            .trim()
            .replace(/\s+/g, " ");

    }


    function capitalizar(valor) {

        const texto =
            normalizarTexto(valor);

        if (!texto) {
            return "";
        }

        return texto
            .toLocaleLowerCase("pt-BR")
            .replace(
                /(^|\s)\S/g,
                letra => letra.toLocaleUpperCase(
                    "pt-BR"
                )
            );

    }


    /* ======================================================
       SEGURANÇA — ESCAPE HTML
       
       Importante porque nomes, observações, atividades etc.
       podem vir de campos digitados pelo usuário.
    ====================================================== */

    function escaparHTML(valor) {

        const texto =
            String(valor || "");

        return texto
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    }


    /* ======================================================
       ARQUIVOS / IMAGENS
    ====================================================== */

    function imagemBase64(arquivo) {

        return new Promise(
            (resolve, reject) => {

                if (!(arquivo instanceof File)) {

                    reject(
                        new Error(
                            "Arquivo de imagem inválido."
                        )
                    );

                    return;
                }

                const leitor =
                    new FileReader();

                leitor.onload = () =>
                    resolve(leitor.result);

                leitor.onerror = () =>
                    reject(
                        new Error(
                            "Não foi possível ler a imagem."
                        )
                    );

                leitor.readAsDataURL(
                    arquivo
                );

            }
        );

    }


    function arquivoParaBase64(arquivo) {

        return new Promise(
            (resolve, reject) => {

                if (!(arquivo instanceof File)) {

                    reject(
                        new Error(
                            "Arquivo inválido."
                        )
                    );

                    return;
                }

                const leitor =
                    new FileReader();

                leitor.onload = () => {

                    resolve({

                        nome: arquivo.name,

                        tipo: arquivo.type,

                        tamanho: arquivo.size,

                        dados: leitor.result

                    });

                };

                leitor.onerror = () => {

                    reject(
                        new Error(
                            `Não foi possível ler o arquivo ${arquivo.name}.`
                        )
                    );

                };

                leitor.readAsDataURL(
                    arquivo
                );

            }
        );

    }


    function formatarTamanhoArquivo(bytes) {

        const tamanho =
            Number(bytes);

        if (!Number.isFinite(tamanho)) {
            return "0 B";
        }

        if (tamanho < 1024) {
            return `${tamanho} B`;
        }

        if (tamanho < 1024 * 1024) {

            return (
                `${(tamanho / 1024).toFixed(1)} KB`
            );

        }

        if (tamanho < 1024 * 1024 * 1024) {

            return (
                `${(tamanho / (1024 * 1024)).toFixed(1)} MB`
            );

        }

        return (
            `${(
                tamanho /
                (1024 * 1024 * 1024)
            ).toFixed(1)} GB`
        );

    }


    /* ======================================================
       VALIDAÇÕES
    ====================================================== */

    function campoObrigatorio(valor) {

        return (
            valor !== null &&
            valor !== undefined &&
            String(valor).trim() !== ""
        );

    }


    function validarEmail(email) {

        const valor =
            String(email || "")
            .trim();

        if (!valor) {
            return false;
        }

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(valor);

    }


    function validarData(valor) {

        if (!valor) {
            return false;
        }

        const data =
            new Date(
                `${valor}T00:00:00`
            );

        return !Number.isNaN(
            data.getTime()
        );

    }


    /* ======================================================
       NECESSIDADE ESPECÍFICA
    ====================================================== */

    function obterNomeNecessidade(aluno) {

        if (!aluno) {
            return "-";
        }

        const necessidade =
            normalizarTexto(
                aluno.necessidade
            );

        if (
            necessidade.toLowerCase() ===
            "outro"
        ) {

            return (
                normalizarTexto(
                    aluno.necessidadeOutra
                ) || "Outro"
            );

        }

        return necessidade || "-";

    }


    /* ======================================================
       SAUDAÇÃO
    ====================================================== */

    function saudacao() {

        const hora =
            new Date().getHours();

        if (hora < 12) {
            return "Bom dia";
        }

        if (hora < 18) {
            return "Boa tarde";
        }

        return "Boa noite";

    }


    /* ======================================================
       DEBOUNCE
       
       Útil para pesquisa de alunos/turmas sem executar
       a função a cada caractere instantaneamente.
    ====================================================== */

    function debounce(funcao, atraso = 300) {

        let temporizador;

        return function(...args) {

            clearTimeout(
                temporizador
            );

            temporizador =
                setTimeout(
                    () => funcao.apply(
                        this,
                        args
                    ),
                    atraso
                );

        };

    }


    /* ======================================================
       ORDENAÇÃO
    ====================================================== */

    function ordenarPorNome(lista, campo = "nome") {

        if (!Array.isArray(lista)) {
            return [];
        }

        return [...lista].sort(
            (a, b) => {

                const nomeA =
                    String(
                        a ? a[campo] || "" : ""
                    );

                const nomeB =
                    String(
                        b ? b[campo] || "" : ""
                    );

                return nomeA.localeCompare(
                    nomeB,
                    "pt-BR", {
                        sensitivity: "base"
                    }
                );

            }
        );

    }


    /* ======================================================
       DOWNLOAD / EXPORTAÇÃO
       
       Não é utilizado para Importar/Exportar dados do
       sistema. Esta função existe apenas como utilitário
       genérico para arquivos que futuramente possam ser
       gerados pela aplicação.
    ====================================================== */

    function baixarArquivo(
        conteudo,
        nomeArquivo,
        tipo = "text/plain;charset=utf-8"
    ) {

        const blob =
            new Blob(
                [conteudo], { type: tipo }
            );

        const url =
            URL.createObjectURL(blob);

        const link =
            document.createElement("a");

        link.href = url;

        link.download =
            nomeArquivo;

        document.body.appendChild(
            link
        );

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

    }


    /* ======================================================
       API PÚBLICA
    ====================================================== */

    return {

        gerarId,

        dataAtual,
        horaAtual,
        formatarData,
        formatarDataHora,
        formatarHora,

        calcularIdade,

        apenasNumeros,

        formatarCPF,
        validarCPF,

        formatarCEP,
        validarCEP,

        formatarTelefone,

        normalizarTexto,
        capitalizar,
        escaparHTML,

        imagemBase64,
        arquivoParaBase64,
        formatarTamanhoArquivo,

        campoObrigatorio,
        validarEmail,
        validarData,

        obterNomeNecessidade,

        saudacao,

        debounce,

        ordenarPorNome,

        baixarArquivo

    };

})();