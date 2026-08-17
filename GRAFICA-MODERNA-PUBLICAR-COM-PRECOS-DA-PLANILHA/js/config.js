/**
 * CONFIGURAÇÕES PRINCIPAIS DO SITE
 * Altere este arquivo para trocar contatos, banners e textos gerais.
 */
window.SITE_CONFIG = {
  modoDemonstracao: false,

  empresa: {
    nome: "Gráfica Moderna",
    slogan: "Gráfica rápida, offset e comunicação visual",
    cidade: "Jaru/RO",
    whatsapp: "5569992085224",
    telefoneExibicao: "(69) 99208-5224",
    email: "gmodernaexpress@gmail.com",
    instagram: "",
    endereco: "",
    horario: ""
  },

  catalogo: {
    mostrarPrecos: true,
    moeda: "BRL",
    locale: "pt-BR",
    mensagemInicial: "Olá, Gráfica Moderna! Gostaria de solicitar este orçamento:",
    mensagemFinal: "Por favor, confirme disponibilidade, valor final, prazo de produção e entrega.",
    observacaoPreco: "Valores importados da planilha fornecida; confirme a arte, as especificações, a disponibilidade e o prazo no atendimento."
  },

  categoriasDestaque: [
    { nome: "Blocos e Formulários", icone: "▤", texto: "Blocos, receituários, fichas e formulários" },
    { nome: "Panfletos e Cartazes", icone: "▧", texto: "Panfletos, cartazes, santinhos e impressos" },
    { nome: "Cartões, Tags e Embalagens", icone: "▣", texto: "Cartões, tags, cartelas e solapas" },
    { nome: "Comunicação Visual", icone: "▰", texto: "Banners, faixas, adesivos e estruturas" },
    { nome: "Crachás e Pulseiras", icone: "◆", texto: "Crachás, cordões e pulseiras personalizadas" },
    { nome: "Serviços Rápidos", icone: "◫", texto: "Impressão, plastificação e encadernação" }
  ],

  banners: [
    {
      imagem: "assets/banners/banner-01.svg",
      tema: "claro",
      etiqueta: "Gráfica Moderna",
      titulo: "Impressão que destaca sua marca",
      texto: "Cartões, adesivos, banners, rótulos e materiais personalizados para sua empresa.",
      botao: "Ver produtos",
      destino: "#produtos"
    },
    {
      imagem: "assets/banners/banner-02.svg",
      tema: "escuro",
      etiqueta: "Adesivos e comunicação visual",
      titulo: "Produção sob medida para cada projeto",
      texto: "Configure medidas, quantidade e acabamento e envie o pedido completo pelo WhatsApp.",
      botao: "Montar orçamento",
      destino: "#produtos"
    },
    {
      imagem: "assets/banners/banner-03.svg",
      tema: "claro",
      etiqueta: "Materiais para empresas",
      titulo: "Do cartão à fachada, tudo em um só lugar",
      texto: "Soluções gráficas para empresas, profissionais, eventos, órgãos e instituições.",
      botao: "Falar conosco",
      destino: "#contato"
    }
  ]
};
