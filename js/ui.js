/* ==========================================================
   INCLUSÃO ESCOLAR
   ui.js
   Funções de interface do sistema
   ========================================================== */

"use strict";

var UI = (function() {

    /* ------------------------------------------------------
       LOCALIZA ELEMENTOS
    ------------------------------------------------------ */

    function elemento(referencia) {
        if (!referencia) {
            return null;
        }

        if (typeof referencia === "string") {
            return document.getElementById(referencia);
        }

        if (referencia.nodeType === 1) {
            return referencia;
        }

        return null;
    }


    /* ------------------------------------------------------
       ESCAPA TEXTO HTML
    ------------------------------------------------------ */

    function escapar(texto) {
        if (
            window.Utils &&
            typeof window.Utils.escaparHTML === "function"
        ) {
            return window.Utils.escaparHTML(texto);
        }

        return String(texto == null ? "" : texto)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }


    /* ------------------------------------------------------
       MENSAGENS DE FEEDBACK
    ------------------------------------------------------ */

    function mensagem(tipo, texto, duracao) {
        var container = document.getElementById("uiMensagens");

        if (!container) {
            container = document.createElement("div");
            container.id = "uiMensagens";
            container.setAttribute("aria-live", "polite");
            container.setAttribute("aria-atomic", "true");

            container.style.position = "fixed";
            container.style.top = "16px";
            container.style.right = "16px";
            container.style.zIndex = "99999";
            container.style.width = "min(360px, calc(100vw - 32px))";

            document.body.appendChild(container);
        }

        var aviso = document.createElement("div");
        aviso.className = "ui-mensagem ui-mensagem-" + tipo;
        aviso.setAttribute("role", tipo === "erro" ? "alert" : "status");

        aviso.style.padding = "14px 16px";
        aviso.style.marginBottom = "10px";
        aviso.style.borderRadius = "8px";
        aviso.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
        aviso.style.backgroundColor =
            tipo === "erro" ? "#fee2e2" :
            tipo === "aviso" ? "#fef3c7" :
            "#dcfce7";

        aviso.style.color =
            tipo === "erro" ? "#991b1b" :
            tipo === "aviso" ? "#92400e" :
            "#166534";

        aviso.style.border =
            "1px solid " +
            (
                tipo === "erro" ? "#fecaca" :
                tipo === "aviso" ? "#fde68a" :
                "#bbf7d0"
            );

        var textoMensagem = document.createElement("span");
        textoMensagem.textContent = String(
            texto == null ? "" : texto
        );

        aviso.appendChild(textoMensagem);

        var botaoFechar = document.createElement("button");
        botaoFechar.type = "button";
        botaoFechar.textContent = " ×";
        botaoFechar.setAttribute("aria-label", "Fechar mensagem");
        botaoFechar.style.float = "right";
        botaoFechar.style.border = "0";
        botaoFechar.style.background = "transparent";
        botaoFechar.style.cursor = "pointer";
        botaoFechar.style.fontSize = "18px";

        botaoFechar.addEventListener("click", function() {
            if (aviso.parentNode) {
                aviso.parentNode.removeChild(aviso);
            }
        });

        aviso.appendChild(botaoFechar);
        container.appendChild(aviso);

        var tempo = typeof duracao === "number" ? duracao : 4000;

        if (tempo > 0) {
            window.setTimeout(function() {
                if (aviso.parentNode) {
                    aviso.parentNode.removeChild(aviso);
                }
            }, tempo);
        }

        return aviso;
    }


    function sucesso(texto, duracao) {
        return mensagem("sucesso", texto, duracao);
    }


    function erro(texto, duracao) {
        return mensagem("erro", texto, duracao);
    }


    function aviso(texto, duracao) {
        return mensagem("aviso", texto, duracao);
    }


    function info(texto, duracao) {
        return mensagem("info", texto, duracao);
    }


    /* ------------------------------------------------------
       MODAIS
    ------------------------------------------------------ */

    function abrirModal(referencia) {
        var modal = elemento(referencia);

        if (!modal) {
            console.warn("Modal não encontrado:", referencia);
            return false;
        }

        modal.style.display = "flex";
        modal.setAttribute("aria-hidden", "false");
        modal.classList.add("ativo");

        document.body.classList.add("modal-aberto");

        var campo = modal.querySelector(
            "input:not([type='hidden']), select, textarea, button"
        );

        if (campo) {
            try {
                campo.focus();
            } catch (e) {
                // O foco é opcional.
            }
        }

        return true;
    }


    function fecharModal(referencia) {
        var modal = elemento(referencia);

        if (!modal) {
            return false;
        }

        modal.style.display = "none";
        modal.setAttribute("aria-hidden", "true");
        modal.classList.remove("ativo");

        var modaisAbertos = document.querySelectorAll(
            ".modal.ativo, [role='dialog'].ativo"
        );

        if (modaisAbertos.length === 0) {
            document.body.classList.remove("modal-aberto");
        }

        return true;
    }


    /* ------------------------------------------------------
       CONFIRMAÇÃO
    ------------------------------------------------------ */

    function confirmar(texto) {
        return window.confirm(
            String(texto || "Deseja realmente continuar?")
        );
    }


    /* ------------------------------------------------------
       LIMPEZA DE FORMULÁRIOS
    ------------------------------------------------------ */

    function limparFormulario(referencia) {
        var formulario = elemento(referencia);

        if (!formulario) {
            return false;
        }

        if (
            formulario.tagName !== "FORM" &&
            typeof formulario.querySelectorAll !== "function"
        ) {
            return false;
        }

        if (formulario.tagName === "FORM") {
            formulario.reset();
        }

        var campos = formulario.querySelectorAll(
            "input, textarea, select"
        );

        Array.prototype.forEach.call(campos, function(campo) {
            if (
                campo.type === "checkbox" ||
                campo.type === "radio"
            ) {
                campo.checked = false;
            } else if (campo.tagName === "SELECT") {
                campo.selectedIndex = 0;
            } else if (campo.type !== "hidden") {
                campo.value = "";
            }

            campo.classList.remove("is-invalid");
            campo.removeAttribute("aria-invalid");
        });

        return true;
    }


    /* ------------------------------------------------------
       VALIDAÇÃO VISUAL DE CAMPOS
    ------------------------------------------------------ */

    function marcarErro(referencia, texto) {
        var campo = elemento(referencia);

        if (!campo) {
            return false;
        }

        campo.classList.add("is-invalid");
        campo.setAttribute("aria-invalid", "true");

        if (texto) {
            erro(texto);
        }

        return true;
    }


    function limparErro(referencia) {
        var campo = elemento(referencia);

        if (!campo) {
            return false;
        }

        campo.classList.remove("is-invalid");
        campo.removeAttribute("aria-invalid");

        return true;
    }


    /* ------------------------------------------------------
       API PÚBLICA
    ------------------------------------------------------ */

    return {
        mensagem: mensagem,
        sucesso: sucesso,
        erro: erro,
        aviso: aviso,
        info: info,

        abrirModal: abrirModal,
        fecharModal: fecharModal,
        confirmar: confirmar,
        limparFormulario: limparFormulario,

        marcarErro: marcarErro,
        limparErro: limparErro,

        escaparHTML: escapar
    };

})();


/* Disponibiliza o módulo globalmente. */
window.UI = UI;