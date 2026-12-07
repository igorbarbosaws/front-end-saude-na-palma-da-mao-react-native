// Pré-triagem inteligente: a TrIA analisa o relato do paciente no back-end (Groq) e indica a especialidade.
//
// CONTRATO REAL COM O BACK-END (rota que já existe, módulo "Pré-triagens com IA"):
//   POST /pre-triagens/ia   (exige token)
//     corpo:    { id_paciente, descricao_sintomas, duracao_sintomas (até 60 letras), intensidade (número) }
//     resposta: { id_triagem, id_paciente, resultadoIA: { id_especialidade_sugerida, resumo_ia },
//                 especialidadeValida: { id_especialidade, nome }, disponibilidadesCompativeis: [...] }
//   O servidor salva a pré-triagem ligada ao paciente. Ele não conversa (uma análise por relato) e não avalia
//   urgência: a urgência continua sendo detectada aqui no app, pelos alertas de core/triagem.js.
//
// SE A IA FALHAR (rota fora do ar, erro 5xx, sem especialidade com horário livre ou IA sem resposta válida)
// o app usa as regras locais de core/triagem.js, para a demonstração continuar funcionando.
import { http, ApiError } from "../core/http.js";
import { orientar, PADRAO_DA_AREA } from "../core/triagem.js";
import { especialidadeService } from "./especialidadeService.js";

const SEM_ENDPOINT = [404, 405, 501];
const falhouNoServidor = (e) => e instanceof ApiError && (SEM_ENDPOINT.includes(e.status) || e.status >= 500);
const ORIENTACAO_PADRAO = "Esta é uma orientação inicial e não substitui a avaliação de um profissional de saúde.";
const ROTULO_AREA = { ORTOPEDIA: "Ortopedia", FISIOTERAPIA: "Fisioterapia" };

export const SINTOMAS = [
  ["febre", "Febre"],
  ["dor", "Dor"],
  ["inchaco", "Inchaço"],
  ["lesao", "Lesão"],
  ["limitacao", "Limitação de movimento"],
];
export const REGIOES = ["Joelho", "Ombro", "Coluna", "Quadril", "Mão ou punho", "Tornozelo ou pé", "Outra"];
export const DURACOES = ["Hoje", "Alguns dias", "Algumas semanas", "Meses"];
export const INTENSIDADES = [
  [1, "Leve"],
  [2, "Moderada"],
  [3, "Forte"],
  [4, "Muito forte"],
  [5, "Insuportável"],
];

// Resumo em texto do que o paciente marcou no formulário (vai como primeira mensagem da conversa).
export function contextoParaTexto(ctx) {
  if (!ctx) return "";
  const partes = [];
  const nomes = (ctx.sintomas ?? []).map((k) => SINTOMAS.find(([c]) => c === k)?.[1] ?? k).map((s) => s.toLowerCase());
  if (nomes.length) partes.push(`Estou sentindo ${nomes.join(", ")}`);
  if (ctx.regiao) partes.push(`região: ${ctx.regiao}`);
  if (ctx.duracao) partes.push(`há ${ctx.duracao.toLowerCase()}`);
  const inten = INTENSIDADES.find(([n]) => n === ctx.intensidade)?.[1];
  if (inten) partes.push(`intensidade ${inten.toLowerCase()}`);
  if (ctx.complemento?.trim()) partes.push(ctx.complemento.trim());
  return partes.join("; ") + (partes.length ? "." : "");
}

// Resposta da rota /pre-triagens/ia -> formato que o chat e a tela de resultado usam.
function normalizarRespostaIA(r, relato) {
  const esp = r.especialidadeValida;
  const resumo = String(r.resultadoIA?.resumo_ia ?? "").trim();
  return {
    idPreTriagem: r.id_triagem != null ? Number(r.id_triagem) : null,
    resposta: `Obrigada por contar. Pelo que você descreveu, a especialidade indicada é ${esp.nome}. Toque em "Ver resultado".`,
    concluida: true,
    origem: "ia",
    resultado: {
      urgente: orientar({ texto: relato }).urgente,
      orientacao: ORIENTACAO_PADRAO,
      especialidades: [{ id: Number(esp.id_especialidade), nome: esp.nome, motivo: resumo ? `Resumo do seu relato: ${resumo}` : "" }],
    },
  };
}

// Plano B (sem IA): usa as regras simples. A resposta conclui na primeira mensagem, como a pré-triagem do MVP web.
function respostaLocal({ mensagem, contexto, textosAnteriores = [] }) {
  const texto = [contextoParaTexto(contexto), ...textosAnteriores, mensagem].filter(Boolean).join(". ");
  const rapidas = contexto?.sintomas ?? [];
  const { area, urgente } = orientar({ texto, rapidas });
  return {
    idPreTriagem: null,
    origem: "regras",
    concluida: true,
    resposta: "Obrigada por contar. Já tenho o que preciso para uma primeira orientação. Toque em \"Ver resultado\".",
    resultado: {
      urgente,
      orientacao: ORIENTACAO_PADRAO,
      especialidades: [{ id: null, nome: ROTULO_AREA[area], motivo: "Indicada pelos sintomas que você descreveu." }],
    },
  };
}

export const triagemService = {
  // Envia o relato do paciente para a IA do back-end e devolve a resposta da TrIA.
  // O back-end analisa o relato inteiro de uma vez: juntamos o que o paciente já disse com a mensagem nova.
  // `idPreTriagem` não é usado (cada análise cria uma pré-triagem nova); fica só para o chat não precisar mudar.
  async conversar({ idPaciente, mensagem, contexto = null, textosAnteriores = [] }) {
    const partes = [contextoParaTexto(contexto), ...textosAnteriores, mensagem].map((t) => String(t ?? "").trim()).filter(Boolean);
    const relato = [...new Set(partes)].join(" ").slice(0, 1500);

    // Sem paciente ligado à conta não dá para salvar a pré-triagem: usa as regras locais.
    if (!Number(idPaciente)) return respostaLocal({ mensagem, contexto, textosAnteriores });

    try {
      const r = await http("/pre-triagens/ia", {
        method: "POST",
        body: {
          id_paciente: Number(idPaciente),
          descricao_sintomas: relato,
          duracao_sintomas: contexto?.duracao ? String(contexto.duracao).slice(0, 60) : null,
          intensidade: contexto?.intensidade ?? null,
        },
      });
      if (!r?.especialidadeValida) return respostaLocal({ mensagem, contexto, textosAnteriores });
      return normalizarRespostaIA(r, relato);
    } catch (e) {
      if (!falhouNoServidor(e)) throw e;
      return respostaLocal({ mensagem, contexto, textosAnteriores });
    }
  },

  // Liga o nome indicado (ex.: "Ortopedia") a uma especialidade cadastrada na API, para pré-selecionar no agendamento.
  async acharEspecialidade(sugerida) {
    if (sugerida?.id) return sugerida.id;
    try {
      const lista = await especialidadeService.listar();
      const nome = String(sugerida?.nome ?? "");
      const area = Object.keys(PADRAO_DA_AREA).find((a) => ROTULO_AREA[a] === nome);
      const achada = lista.find((e) => e.nome.toLowerCase() === nome.toLowerCase()) ?? (area ? lista.find((e) => PADRAO_DA_AREA[area].test(e.nome)) : null);
      return achada?.id ?? null;
    } catch {
      return null;
    }
  },
};
