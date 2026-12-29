// Páginas de condomínio (/condominios/...).
// "nomes" são as formas como o condomínio foi escrito no cadastro dos imóveis:
// se surgir uma nova grafia, inclua aqui. "lazer" vem dos anúncios da Fontana.
export interface PaginaCondominio {
  slug: string;
  nome: string;
  bairro: string;
  nomes: string[];
  texto: string;
  lazer?: string[];
}

export const CONDOMINIOS: PaginaCondominio[] = [
  {
    slug: "damha-golf",
    nome: "Damha Golf",
    bairro: "Damha",
    nomes: ["Damha Golf"],
    texto:
      "Condomínio de alto padrão na região do Damha, em São Carlos, com lagos, áreas verdes e lazer completo.",
    lazer: [
      "Salão de festas",
      "Lagos e áreas verdes",
      "Academia",
      "Espaço gourmet",
      "Piscinas adulto e infantil",
      "Quadra de tênis",
      "Campo de futebol",
      "Quadra de beach tennis",
      "Quadra poliesportiva",
      "Playground",
      "Salão de jogos",
      "Spa",
    ],
  },
  {
    slug: "faber-4",
    nome: "Faber 4",
    bairro: "Parque Faber",
    nomes: [
      "Faber 4",
      "Condomínio Faber 4",
      "Condomínio Residencial 4",
      "Residencial 4 Parque Faber",
      "Condomínio residencial Parque Faber Castell 4",
    ],
    texto:
      "Também conhecido como Residencial Parque Faber Castell IV, é um condomínio consolidado de alto padrão no Parque Faber, em São Carlos.",
    lazer: [
      "Piscina com raia semiolímpica",
      "Piscina infantil",
      "Quadra de tênis",
      "Academia completa",
      "Salão de festas",
      "Espaço gourmet",
      "Quadra poliesportiva",
      "Portaria com controle de acesso",
    ],
  },
  {
    slug: "swiss-park",
    nome: "Swiss Park",
    bairro: "Parque Faber",
    nomes: ["Swiss Park"],
    texto: "Condomínio em São Carlos, na região do Parque Faber.",
  },
  {
    slug: "village-damha-2",
    nome: "Village Damha 2",
    bairro: "Damha",
    nomes: ["Village Damha 2"],
    texto: "Condomínio residencial na região do Damha, em São Carlos.",
  },
  {
    slug: "village-damha-4",
    nome: "Village Damha 4",
    bairro: "Damha",
    nomes: ["Village Damha 4"],
    texto: "Condomínio residencial na região do Damha, em São Carlos.",
  },
  {
    slug: "villas-damha-impper",
    nome: "Villas Damha Impper",
    bairro: "Damha",
    nomes: ["Villas Damha Impper"],
    texto:
      "Empreendimento com 88 sobrados independentes na região dos Damhas, com acesso fácil às rodovias, à UFSCar e ao Hospital Universitário.",
    lazer: [
      "Portaria com controle de acesso",
      "Piscina com conceito praia, spa e vestiários",
      "Academia completa e academia ao ar livre",
      "Quadra recreativa",
      "Quadra de areia para beach tennis",
      "Salão de festas",
      "Espaço gourmet",
      "Coworking interno e externo",
      "Mini market",
      "Playground",
      "Pet place",
      "Praça de convivência",
    ],
  },
  {
    slug: "recanto-do-sabia",
    nome: "Recanto do Sabiá",
    bairro: "Samambaia",
    nomes: ["Condomínio Recanto do Sabiá", "Recanto do Sabiá"],
    texto: "Condomínio residencial no Samambaia, em São Carlos.",
    lazer: ["Salão de festas", "Playground"],
  },
  {
    slug: "faixa-azul",
    nome: "Faixa Azul",
    bairro: "Samambaia",
    nomes: ["Condomínio Residencial Faixa Azul", "Faixa Azul"],
    texto: "Condomínio residencial no Samambaia, em São Carlos.",
  },
  {
    slug: "sonata-residencial",
    nome: "Sonata Residencial",
    bairro: "Recreio São Judas Tadeu",
    nomes: ["Edifício Sonata residencial", "Sonata Residencial"],
    texto:
      "Condomínio clube de apartamentos no Recreio São Judas Tadeu, em São Carlos.",
    lazer: [
      "Piscinas",
      "Mini mercado",
      "Quadra de areia",
      "Espaço gourmet",
      "Playground",
      "Espaço pet",
      "Academia equipada",
      "Portaria 24 horas",
    ],
  },
];

const chave = (nome: string) =>
  nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Acha a página a partir do nome gravado no imóvel.
export function condominioDoImovel(nome: string | null | undefined) {
  if (!nome) return undefined;
  return CONDOMINIOS.find((c) => c.nomes.some((n) => chave(n) === chave(nome)));
}
