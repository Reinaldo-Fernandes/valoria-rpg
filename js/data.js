const STORAGE_KEY = 'valoria_rpg_mvp_v1_2';
const MAX_LEVEL = 5;
const REGEN_INTERVAL_MS = 300000; // 5 minutos (use 5000 em testes)

const STUDY_MS = 300000;

const COSTS = {
  train: 10,
};

const HOUSES = [
  'Ordem do Sol',
  'Ordem do Corvo',
  'Ordem do Carvalho',
  'Ordem da Víbora',
];

const ATTRIBUTES = [
  { key: 'power',        label: 'Poder',        extra: 'Dano dos feitiços', duelW: 0.4, huntW: 0.2 },
  { key: 'intelligence', label: 'Inteligência', extra: 'Poções e sabotagem', duelW: 0.3, huntW: 0.4 },
  { key: 'resistance',   label: 'Resistência',  extra: 'Vida e recuperação', duelW: 0.2, huntW: 0.3 },
  { key: 'charisma',     label: 'Carisma',      extra: 'Liderança e preços', duelW: 0.1, huntW: 0.1 },
];

const HUNTS = [
  { id: 'rat',      tier: 'Tier I · Iniciação',   minLevel: 1, name: 'Ratos das Masmorras',  difficulty: 9,  cost: 8,  gold: 20,  xp: 35 },
  { id: 'imp',      tier: 'Tier I · Iniciação',   minLevel: 1, name: 'Diabrete do Bosque',   difficulty: 14, cost: 10, gold: 32,  xp: 55 },
  { id: 'wolf',     tier: 'Tier II · Patrulha',    minLevel: 2, name: 'Lobo da Névoa',        difficulty: 20, cost: 12, gold: 55,  xp: 80 },
  { id: 'golem',    tier: 'Tier III · Expedição',  minLevel: 3, name: 'Gárgula de Pedra',     difficulty: 28, cost: 15, gold: 90,  xp: 110 },
  { id: 'guardian', tier: 'Tier IV · Prova Final', minLevel: 4, name: 'Guardião das Sombras', difficulty: 38, cost: 18, gold: 150, xp: 150 },
];

const DUEL_OPPONENTS = [
  { id: 'rival_1', cost: 12, name: 'Novato da Torre',      power: 12, gold: 30,  xp: 40 },
  { id: 'rival_2', cost: 15, name: 'Duelista de Corredor', power: 22, gold: 70,  xp: 85 },
  { id: 'rival_3', cost: 18, name: 'Campeão da Arena',     power: 35, gold: 130, xp: 140 },
];

const PROFESSIONS = [
  { id: 'warden',    name: 'Guardião',   bonus: '+15% Poder de Duelo',      duelMult: 1.15, huntMult: 1.0,  goldMult: 1.0 },
  { id: 'merchant',  name: 'Mercador',   bonus: '+30% Moedas em ações',     duelMult: 1.0,  huntMult: 1.0,  goldMult: 1.3 },
  { id: 'alchemist', name: 'Alquimista', bonus: '+15% Poder de Caçada',     duelMult: 1.0,  huntMult: 1.15, goldMult: 1.0 },
  { id: 'occultist', name: 'Ocultista',  bonus: '+10% Duelo e +10% Caçada', duelMult: 1.1,  huntMult: 1.1,  goldMult: 1.0 },
];

const INITIAL_EQUIPMENT = [
  { slot: 'Bastão',   item: 'Bastão de Carvalho' },
  { slot: 'Traje',    item: 'Traje de Aprendiz' },
  { slot: 'Amuleto',  item: 'Amuleto Antigo' },
  { slot: 'Planador', item: 'Planador de Treino' },
  { slot: 'Mascote',  item: 'Falcão das Torres' },
];

function nowStamp() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function createInitialState(name = 'Arthur Pendelton', house = HOUSES[0]) {
  return {
    onboarded: false,
    missionsDone: 0,
    items: { heal: 2, bomb: 1, ward: 1 },
    equipped: {},
    buff: null,
    chessFen: '',
    chessLevel: 1,
    chessDay: '',
    chessWins: 0,
    shopDay: '',
    bought: {},
    studyAt: 0,
    pastime: { day: '', count: 0 },
    game: { day: '', count: 0 },
    potion: { day: '', count: 0 },
    createdAt: Date.now(),
    energyAt: Date.now(),
    progress: { power: 0, intelligence: 0, resistance: 0, charisma: 0 },
    name,
    house,
    level: 1,
    title: 'Aprendiz',
    profession: null,
    spirit: 'Desconhecido',
    energy: 100,
    maxEnergy: 100,
    hp: 100,
    maxHp: 100,
    gold: 100,
    xp: 0,
    xpToNext: 100,
    protectionDays: 3,
    attributes: {
      power: 10,
      intelligence: 10,
      resistance: 10,
      charisma: 10,
    },
    stats: {
      huntWins: 0,
      huntLosses: 0,
      duelWins: 0,
      duelLosses: 0,
    },
    news: [
      { time: nowStamp(), text: 'Edição v1.2: A Crônica de Valoria abre o jogo e novas caçadas surgem a cada nível.' },
      { time: nowStamp(), text: 'Meta da temporada: alcance o Nível 5 para escolher sua Profissão.' },
    ],
    logs: [
      { time: nowStamp(), text: 'Conta criada com 100 M$, 100 de Energia e proteção de 3 dias.' },
    ],
  };
}