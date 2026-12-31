import type { GoalFrequency } from "@/generated/prisma/client";

type Action = [title: string, frequency: GoalFrequency, target?: number];

/** A starting point to edit, not a prescription. Eight daily items in total. */
export const MANDALA_TEMPLATE: { name: string; actions: Action[] }[] = [
  {
    name: "Sono",
    actions: [
      ["Dormir bem a noite toda", "DAILY"],
      ["Sem tela antes de dormir", "WEEKLY", 5],
      ["Deitar no horário", "WEEKLY", 5],
      ["Acordar no mesmo horário", "WEEKLY", 5],
      ["Sem café à noite", "WEEKLY", 5],
      ["Ler antes de dormir", "WEEKLY", 3],
      ["Avaliar como dormi no mês", "MONTHLY", 1],
      ["Deixar o quarto escuro e silencioso", "ONCE"],
    ],
  },
  {
    name: "Foco",
    actions: [
      ["Definir a prioridade do dia", "DAILY"],
      ["Bloco sem celular", "DAILY"],
      ["Manhã sem redes sociais", "WEEKLY", 5],
      ["Planejar a semana", "WEEKLY", 1],
      ["Zerar a caixa de entrada", "WEEKLY", 1],
      ["Revisar projetos e cortar um", "MONTHLY", 1],
      ["Organizar arquivos", "MONTHLY", 1],
      ["Desligar notificações inúteis", "ONCE"],
    ],
  },
  {
    name: "Dinheiro",
    actions: [
      ["Anotar os gastos", "DAILY"],
      ["Dia sem gastar", "WEEKLY", 2],
      ["Conferir as contas", "WEEKLY", 1],
      ["Guardar uma parte da renda", "MONTHLY", 1],
      ["Fechar o mês", "MONTHLY", 1],
      ["Cancelar algo que não uso", "MONTHLY", 1],
      ["Montar o orçamento do ano", "ONCE"],
      ["Definir a reserva de emergência", "ONCE"],
    ],
  },
  {
    name: "Família",
    actions: [
      ["Falar com alguém da família", "DAILY"],
      ["Refeição juntos sem celular", "WEEKLY", 3],
      ["Tempo só para a família", "WEEKLY", 1],
      ["Ajudar em algo da casa", "WEEKLY", 3],
      ["Programa especial juntos", "MONTHLY", 1],
      ["Visitar parentes", "MONTHLY", 1],
      ["Anotar as datas importantes", "ONCE"],
      ["Planejar uma viagem em família", "ONCE"],
    ],
  },
  {
    name: "Pessoas",
    actions: [
      ["Agradecer alguém", "DAILY"],
      ["Chamar um amigo", "WEEKLY", 1],
      ["Ouvir sem interromper", "WEEKLY", 3],
      ["Ajudar alguém sem pedir nada", "WEEKLY", 1],
      ["Conhecer alguém novo", "MONTHLY", 1],
      ["Encontrar amigos", "MONTHLY", 2],
      ["Reatar um contato antigo", "MONTHLY", 1],
      ["Encontrar um mentor", "ONCE"],
    ],
  },
  {
    name: "Saúde",
    actions: [
      ["Beber água ao longo do dia", "DAILY"],
      ["Treinar", "WEEKLY", 3],
      ["Caminhar", "WEEKLY", 3],
      ["Comer comida de verdade", "WEEKLY", 5],
      ["Alongar", "WEEKLY", 3],
      ["Atividade ao ar livre", "MONTHLY", 2],
      ["Fazer o check-up do ano", "ONCE"],
      ["Ir ao dentista", "ONCE"],
    ],
  },
  {
    name: "Aprender",
    actions: [
      ["Estudar um pouco", "WEEKLY", 5],
      ["Ler algumas páginas", "DAILY"],
      ["Praticar o que estudei", "WEEKLY", 2],
      ["Anotar um aprendizado", "WEEKLY", 1],
      ["Terminar um livro", "MONTHLY", 1],
      ["Ensinar algo a alguém", "MONTHLY", 1],
      ["Escolher o tema do ano", "ONCE"],
      ["Concluir um curso", "ONCE"],
    ],
  },
  {
    name: "Mente",
    actions: [
      ["Momento de silêncio", "WEEKLY", 5],
      ["Escrever sobre o dia", "WEEKLY", 3],
      ["Tempo para um hobby", "WEEKLY", 1],
      ["Um dia sem trabalho", "WEEKLY", 1],
      ["Passeio diferente", "MONTHLY", 1],
      ["Revisar minhas metas", "MONTHLY", 1],
      ["Doar o que não uso", "MONTHLY", 1],
      ["Tirar férias", "ONCE"],
    ],
  },
];
