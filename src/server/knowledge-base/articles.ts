export type KnowledgeArticle = {
  id: string;
  title: string;
  content: string;
  keywords: string[];
  category: string;
  applicableOperatingSystems?: string[];
};

export const knowledgeArticles: KnowledgeArticle[] = [
  {
    id: "VPN-001",
    title: "Erro 809 ao conectar à VPN",
    content:
      "Se você utiliza Windows 10 e encontra o erro 809 ao conectar à VPN, " +
      "reinstale o cliente de VPN pelo portal de softwares e reinicie o computador. " +
      "Esse procedimento é válido somente para Windows 10. " +
      "Se você utiliza Windows 11, abra um chamado para o Service Desk.",
    keywords: [
      "vpn",
      "erro 809",
      "erro 809 vpn",
      "conexão vpn",
      "conectar vpn",
      "cliente vpn",
      "acesso remoto",
      "windows 10",
      "windows 11",
    ],
    category: "NETWORK_VPN",
    applicableOperatingSystems: ["Windows 10"],
  },
  {
    id: "SD-001",
    title: "Horário de atendimento do Service Desk",
    content:
      "O Service Desk funciona de segunda a sexta-feira, das 8h às 18h. " +
      "Para chamados classificados como críticos, existe atendimento em regime de plantão 24 horas.",
    keywords: [
      "horário",
      "horário de atendimento",
      "service desk",
      "atendimento",
      "funcionamento",
      "plantão",
      "chamado crítico",
      "chamados críticos",
      "emergência",
    ],
    category: "OTHER",
  },
];