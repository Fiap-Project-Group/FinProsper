/*
 * Regras-base do Tormenta20 necessárias para o builder funcionar.
 * Fonte "T20" = Tormenta20 Livro Básico (Jogo do Ano), referenciado pelos suplementos enviados
 * mas NÃO incluso nos PDFs: aqui entram só nomes, números e estruturas, sem descrições.
 * Fontes "HdA", "DdA", "DB199", "DB204" = conteúdo dos PDFs enviados.
 */
window.T20_BASE = (function () {
  const ATTRS = [
    { id: 'FOR', n: 'Força' }, { id: 'DES', n: 'Destreza' }, { id: 'CON', n: 'Constituição' },
    { id: 'INT', n: 'Inteligência' }, { id: 'SAB', n: 'Sabedoria' }, { id: 'CAR', n: 'Carisma' }
  ];
  // compra de pontos: 10 pontos, valores de -1 a 4
  const POINT_COST = { '-1': -1, '0': 0, '1': 1, '2': 2, '3': 4, '4': 7 };
  const POINTS = 10;

  // t: só pode ser usada treinada; a: sofre penalidade de armadura
  const SKILLS = [
    ['Acrobacia', 'DES', 0, 1], ['Adestramento', 'CAR', 1, 0], ['Atletismo', 'FOR', 0, 0],
    ['Atuação', 'CAR', 1, 0], ['Cavalgar', 'DES', 0, 0], ['Conhecimento', 'INT', 1, 0],
    ['Cura', 'SAB', 0, 0], ['Diplomacia', 'CAR', 0, 0], ['Enganação', 'CAR', 0, 0],
    ['Fortitude', 'CON', 0, 0], ['Furtividade', 'DES', 0, 1], ['Guerra', 'INT', 1, 0],
    ['Iniciativa', 'DES', 0, 0], ['Intimidação', 'CAR', 0, 0], ['Intuição', 'SAB', 0, 0],
    ['Investigação', 'INT', 0, 0], ['Jogatina', 'CAR', 1, 0], ['Ladinagem', 'DES', 1, 1],
    ['Luta', 'FOR', 0, 0], ['Misticismo', 'INT', 1, 0], ['Nobreza', 'INT', 1, 0],
    ['Ofício', 'INT', 1, 0], ['Percepção', 'SAB', 0, 0], ['Pilotagem', 'DES', 1, 0],
    ['Pontaria', 'DES', 0, 0], ['Reflexos', 'DES', 0, 0], ['Religião', 'SAB', 1, 0],
    ['Sobrevivência', 'SAB', 0, 0], ['Vontade', 'SAB', 0, 0]
  ].map(([n, a, t, p]) => ({ n, a, t: !!t, p: !!p }));

  const DEUSES = ['Aharadak', 'Allihanna', 'Arsenal', 'Azgher', 'Hyninn', 'Kallyadranoch', 'Khalmyr', 'Lena', 'Lin-Wu', 'Marah', 'Megalokk', 'Nimb', 'Oceano', 'Sszzaas', 'Tanna-Toh', 'Tenebra', 'Thwor', 'Thyatis', 'Valkaria', 'Wynna'];

  // Poderes concedidos do livro básico (somente nomes; os novos vêm de Deuses de Arton)
  const CONCEDIDOS_T20 = {
    Aharadak: ['Afinidade com a Tormenta', 'Êxtase da Loucura', 'Percepção Temporal', 'Rejeição Divina'],
    Allihanna: ['Compreender os Ermos', 'Dedo Verde', 'Descanso Natural', 'Voz da Natureza'],
    Arsenal: ['Conjurar Arma', 'Coragem Total', 'Fé Guerreira', 'Sangue de Ferro'],
    Azgher: ['Espada Solar', 'Fulgor Solar', 'Habitante do Deserto', 'Inimigo de Tenebra'],
    Hyninn: ['Apostar com o Trapaceiro', 'Farsa do Fingidor', 'Forma de Macaco', 'Golpista Divino'],
    Kallyadranoch: ['Aura de Medo', 'Escamas Dracônicas', 'Presas Primordiais', 'Servos do Dragão'],
    Khalmyr: ['Coragem Total', 'Dom da Verdade', 'Espada Justiceira', 'Reparar Injustiça'],
    Lena: ['Ataque Piedoso', 'Aura Restauradora', 'Cura Gentil', 'Curandeira Perfeita'],
    'Lin-Wu': ['Coragem Total', 'Kiai Divino', 'Mente Vazia', 'Tradição de Lin-Wu'],
    Marah: ['Aura de Paz', 'Dom da Esperança', 'Palavras de Bondade', 'Talento Artístico'],
    Megalokk: ['Olhar Amedrontador', 'Presas Primordiais', 'Urro Divino', 'Voz dos Monstros'],
    Nimb: ['Êxtase da Loucura', 'Poder Oculto', 'Sorte dos Loucos', 'Transmissão da Loucura'],
    Oceano: ['Anfíbio', 'Arsenal das Profundezas', 'Mestre dos Mares', 'Sopro do Mar'],
    Sszzaas: ['Astúcia da Serpente', 'Familiar Ofídico', 'Presas Venenosas', 'Sangue Ofídico'],
    'Tanna-Toh': ['Conhecimento Enciclopédico', 'Mente Analítica', 'Pesquisa Abençoada', 'Voz da Civilização'],
    Tenebra: ['Carícia Sombria', 'Manto da Penumbra', 'Visão nas Trevas', 'Zumbificar'],
    Thwor: ['Almejar o Impossível', 'Fúria Divina', 'Olhar Amedrontador', 'Tropas Duyshidakk'],
    Thyatis: ['Ataque Piedoso', 'Dom da Imortalidade', 'Dom da Profecia', 'Visão do Futuro'],
    Valkaria: ['Almejar o Impossível', 'Armas da Ambição', 'Coragem Total', 'Liberdade Divina'],
    Wynna: ['Bênção do Mana', 'Centelha Mágica', 'Escudo Mágico', 'Teurgista Místico']
  };
  // Deuses que aceitam druidas (T20 + Deuses de Arton/DB 204) e paladinos (T20 + Deuses de Arton)
  const DRUIDA_DEUSES = ['Allihanna', 'Megalokk', 'Oceano', 'Aharadak', 'Tenebra', 'Arton (sem divindade)'];
  const PALADINO_DEUSES = ['Azgher', 'Khalmyr', 'Lena', 'Lin-Wu', 'Marah', 'Tanna-Toh', 'Thyatis', 'Valkaria', 'Paladino do Bem (sem divindade)'];

  // ---------- RAÇAS ----------
  // attr: bônus fixos; free: {n, v, except}: escolhas livres
  const R = (n, src, attr, extra) => Object.assign({ n, src, attr, size: 'Médio', speed: 9, feats: [] }, extra);
  const RACAS = [
    R('Humano', 'T20', {}, { free: { n: 3, v: 1 }, feats: ['Versátil (treinado em duas perícias, ou uma perícia e um poder geral)'], devocao: 'Qualquer', bonusSkills: 2 }),
    R('Anão', 'T20', { CON: 2, SAB: 1, DES: -1 }, { speed: 6, feats: ['Conhecimento das Rochas', 'Devagar e Sempre', 'Duro como Pedra (+3 PV no 1º nível e +1 por nível seguinte)', 'Tradição de Heredrimm'], pvBonus: [3, 1] }),
    R('Dahllan', 'T20', { SAB: 2, DES: 1, INT: -1 }, { feats: ['Amiga das Plantas', 'Armadura de Allihanna', 'Empatia Selvagem'] }),
    R('Elfo', 'T20', { INT: 2, DES: 1, CON: -1 }, { speed: 12, feats: ['Graça de Glórienn', 'Sangue Mágico (+1 PM por nível)', 'Sentidos Élficos'], pmPerLevel: 1 }),
    R('Goblin', 'T20', { DES: 2, INT: 1, CAR: -1 }, { size: 'Pequeno', feats: ['Engenhoso', 'Espelunqueiro', 'Peste Esguia', 'Rato das Ruas'] }),
    R('Lefou', 'T20', { CAR: -1 }, { free: { n: 3, v: 1, except: ['CAR'] }, feats: ['Cria da Tormenta', 'Deformidade'] }),
    R('Minotauro', 'T20', { FOR: 2, CON: 1, SAB: -1 }, { feats: ['Chifres', 'Couro Rígido (+1 Defesa)', 'Faro', 'Medo de Altura'], defBonus: 1 }),
    R('Qareen', 'T20', { CAR: 2, INT: 1, SAB: -1 }, { feats: ['Desejos', 'Resistência Elemental', 'Tatuagem Mística'] }),
    R('Golem', 'T20', { FOR: 2, CON: 1, CAR: -1 }, { speed: 6, feats: ['Chassi', 'Criatura Artificial', 'Propósito de Criação', 'Fonte Elemental'] }),
    R('Hynne', 'T20', { DES: 2, CAR: 1, FOR: -1 }, { size: 'Pequeno', speed: 6, feats: ['Arremessador', 'Pequeno e Rechonchudo', 'Sorte Salvadora'] }),
    R('Kliren', 'T20', { INT: 2, CAR: 1, FOR: -1 }, { size: 'Pequeno', feats: ['Híbrido', 'Engenhosidade', 'Ossos Frágeis', 'Vanguardista'] }),
    R('Medusa', 'T20', { DES: 2, CAR: 1 }, { feats: ['Cria de Megalokk', 'Natureza Venenosa', 'Olhar Atordoante'] }),
    R('Osteon', 'T20', { CON: -1 }, { free: { n: 3, v: 1, except: ['CON'] }, feats: ['Armadura Óssea', 'Memória Póstuma', 'Natureza Esquelética', 'Preço da Não Vida'] }),
    R('Sereia/Tritão', 'T20', {}, { free: { n: 3, v: 1 }, feats: ['Canção dos Mares', 'Mestre do Tridente', 'Transformação Anfíbia'] }),
    R('Sílfide', 'T20', { CAR: 2, DES: 1, FOR: -2 }, { size: 'Minúsculo', speed: 6, feats: ['Asas de Borboleta', 'Espírito da Natureza', 'Magia das Fadas'] }),
    R('Suraggel (Aggelus)', 'T20', { SAB: 2, CAR: 1 }, { feats: ['Herança Divina', 'Luz Sagrada (pode trocar por uma Herança — Deuses de Arton p. 36)'], suraggel: true }),
    R('Suraggel (Sulfure)', 'T20', { DES: 2, INT: 1 }, { feats: ['Herança Divina', 'Sombras Profanas (pode trocar por uma Herança — Deuses de Arton p. 36)'], suraggel: true }),
    R('Trog', 'T20', { CON: 2, FOR: 1, INT: -1 }, { feats: ['Mau Cheiro', 'Mordida', 'Reptiliano', 'Sangue Frio'] }),
    // ----- Heróis de Arton -----
    R('Duende', 'HdA', {}, { p: 8, duende: true, devocao: 'Allihanna, Hyninn, Nimb, Wynna',
      feats: ['Tipo espírito', 'Natureza (animal, vegetal ou mineral)', 'Tamanho à escolha', 'Dons: +1 em dois atributos diferentes', 'Três Presentes de Magia e de Caos', 'Limitações: Aversão a Ferro, Aversão a Sinos, Tabu'] }),
    R('Eiradaan', 'HdA', { SAB: 2, CAR: 1, FOR: -1 }, { p: 12, devocao: 'Allihanna, Lena, Thyatis, Wynna',
      feats: ['Essência Feérica: tipo espírito, visão na penumbra, falar com animais', 'Magia Instintiva: usa Sab como atributo-chave de magias arcanas e Misticismo; +1 PM para aprimoramentos', 'Sentidos Místicos: sempre sob Visão Mística', 'Canção da Melancolia: rola dois dados e usa o pior em Vontade contra efeitos mentais', 'Longevidade x5'] }),
    R('Galokk', 'HdA', { FOR: 1, CON: 1, CAR: -1 }, { p: 13, size: 'Grande', free: { n: 1, v: 1 }, devocao: 'Allihanna, Arsenal, Megalokk', bonusSkills: 1,
      feats: ['Força dos Titãs: 1 PM para dados de dano explosivos (limite = Força)', 'Meio-Gigante: tipo humanoide (gigante), Grande, pode usar For em Intimidação', 'Infância entre os Pequenos: treinado em uma perícia'] }),
    R('Meio-Elfo', 'HdA', { INT: 1 }, { p: 14, free: { n: 2, v: 1, except: ['CON'] }, devocao: 'Qualquer', pmOdd: 1,
      feats: ['Ambição Herdada: um poder geral ou poder único de origem', 'Entre Dois Mundos: +1 em perícias baseadas em Carisma', 'Sangue Élfico: visão na penumbra, +1 PM a cada nível ímpar, conta como elfo', 'Longevidade x2'] }),
    R('Sátiro', 'HdA', { CAR: 2, DES: 1, SAB: -1 }, { p: 15, speed: 12, devocao: 'Allihanna, Hyninn, Marah, Nimb, Wynna',
      feats: ['Festeiro Feérico: tipo espírito, visão na penumbra, +2 em Atuação e Fortitude', 'Instrumentista Mágico: Amedrontar, Enfeitiçar, Hipnotismo e Sono com instrumento (Car)', 'Marrada: arma natural 1d6, x2, impacto', 'Pernas Caprinas: deslocamento 12m, Des em Atletismo'] })
  ];
  const DUENDE = {
    natureza: [
      { n: 'Animal', d: '+1 em um atributo a sua escolha.' },
      { n: 'Vegetal', d: 'Natureza Vegetal (imune a atordoamento e metamorfose; afetado como planta) e Florescer Feérico (PM limitados por Con para curar 2d8 PV/PM).' },
      { n: 'Mineral', d: 'Imune a metabolismo, redução de corte, fogo e perfuração 5; não se beneficia de alimentação.' }
    ],
    tamanho: [
      { n: 'Minúsculo', speed: 6, d: '+5 Furtividade, –5 manobras, armas reduzidas, –1 Força.', attr: { FOR: -1 } },
      { n: 'Pequeno', speed: 6, d: '+2 Furtividade, –2 manobras.' },
      { n: 'Médio', speed: 9, d: 'Sem modificadores.' },
      { n: 'Grande', speed: 9, d: '–2 Furtividade, +2 manobras, armas aumentadas, –1 Destreza.', attr: { DES: -1 } }
    ],
    presentes: ['Afinidade Elemental (água)', 'Afinidade Elemental (fogo)', 'Afinidade Elemental (vegetação)', 'Encantar Objetos', 'Enfeitiçar', 'Invisibilidade', 'Língua da Natureza', 'Maldição', 'Mais Lá do que Aqui', 'Metamorfose Animal', 'Sonhos Proféticos', 'Velocidade do Pensamento', 'Visão Feérica', 'Voo']
  };

  // ---------- CLASSES ----------
  const C = (n, src, pv, pvl, pm, fixed, choose, list, prof, extra) => Object.assign({ n, src, pv, pvl, pm, fixed, choose, list, prof }, extra || {});
  const CLASSES = [
    C('Arcanista', 'T20', 8, 2, 6, ['Misticismo', 'Vontade'], 2, ['Conhecimento', 'Diplomacia', 'Enganação', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Nobreza', 'Ofício', 'Percepção'], [],
      { magic: { tipo: 'Arcana', circ: [1, 5, 9, 13, 17], ini: 3, per: 'nível' }, key: 'INT', lv1: 'Caminho do arcanista (bruxo, feiticeiro ou mago), magias (1º círculo)', cap: 'Alta arcana' }),
    C('Bárbaro', 'T20', 24, 6, 3, ['Fortitude', 'Luta'], 4, ['Adestramento', 'Atletismo', 'Cavalgar', 'Iniciativa', 'Intimidação', 'Ofício', 'Percepção', 'Pontaria', 'Sobrevivência', 'Vontade'], ['marciais', 'escudos'], { lv1: 'Fúria', cap: 'Fúria titânica' }),
    C('Bardo', 'T20', 12, 3, 4, ['Atuação', 'Reflexos'], 6, ['Acrobacia', 'Cavalgar', 'Conhecimento', 'Diplomacia', 'Enganação', 'Furtividade', 'Iniciativa', 'Intuição', 'Investigação', 'Jogatina', 'Ladinagem', 'Luta', 'Misticismo', 'Nobreza', 'Percepção', 'Pontaria', 'Vontade'], ['marciais'],
      { magic: { tipo: 'Arcana', circ: [1, 6, 10, 14], ini: 2, per: 'par' }, key: 'CAR', lv1: 'Inspiração, magias (1º círculo)', cap: 'Artista completo' }),
    C('Bucaneiro', 'T20', 16, 4, 3, [['Luta', 'Pontaria'], 'Reflexos'], 4, ['Acrobacia', 'Atletismo', 'Atuação', 'Enganação', 'Fortitude', 'Furtividade', 'Iniciativa', 'Intimidação', 'Jogatina', 'Luta', 'Ofício', 'Percepção', 'Pilotagem', 'Pontaria'], ['marciais'], { lv1: 'Audácia, insolência', cap: 'Sorte de Nimb' }),
    C('Caçador', 'T20', 16, 4, 4, [['Luta', 'Pontaria'], 'Sobrevivência'], 6, ['Adestramento', 'Atletismo', 'Cavalgar', 'Cura', 'Fortitude', 'Furtividade', 'Iniciativa', 'Investigação', 'Luta', 'Ofício', 'Percepção', 'Pontaria', 'Reflexos'], ['marciais', 'escudos'], { lv1: 'Marca da presa, rastreador', cap: 'Mestre caçador' }),
    C('Cavaleiro', 'T20', 20, 5, 3, ['Fortitude', 'Luta'], 2, ['Adestramento', 'Atletismo', 'Cavalgar', 'Diplomacia', 'Guerra', 'Iniciativa', 'Intimidação', 'Nobreza', 'Percepção', 'Vontade'], ['marciais', 'pesadas', 'escudos'], { lv1: 'Baluarte, código de honra', cap: 'Bravura final' }),
    C('Clérigo', 'T20', 16, 4, 5, ['Religião', 'Vontade'], 2, ['Conhecimento', 'Cura', 'Diplomacia', 'Fortitude', 'Iniciativa', 'Intuição', 'Luta', 'Misticismo', 'Nobreza', 'Ofício', 'Percepção'], ['pesadas', 'escudos'],
      { magic: { tipo: 'Divina', circ: [1, 5, 9, 13, 17], ini: 3, per: 'nível' }, key: 'SAB', devoto: true, lv1: 'Devoto fiel, magias (1º círculo)', cap: 'Mão da divindade' }),
    C('Druida', 'T20', 16, 4, 4, ['Sobrevivência', 'Vontade'], 4, ['Adestramento', 'Atletismo', 'Cavalgar', 'Conhecimento', 'Cura', 'Fortitude', 'Iniciativa', 'Intuição', 'Luta', 'Misticismo', 'Ofício', 'Percepção', 'Religião'], ['escudos'],
      { magic: { tipo: 'Divina', circ: [1, 6, 10, 14], ini: 2, per: 'par' }, key: 'SAB', devoto: 'druida', lv1: 'Devoto fiel, empatia selvagem, magias (1º círculo)', cap: 'Avatar da natureza' }),
    C('Guerreiro', 'T20', 20, 5, 3, [['Luta', 'Pontaria'], 'Fortitude'], 2, ['Adestramento', 'Atletismo', 'Cavalgar', 'Guerra', 'Iniciativa', 'Intimidação', 'Luta', 'Ofício', 'Percepção', 'Pontaria', 'Reflexos'], ['marciais', 'pesadas', 'escudos'], { lv1: 'Ataque especial', cap: 'Campeão' }),
    C('Inventor', 'T20', 12, 3, 4, ['Ofício', 'Vontade'], 4, ['Conhecimento', 'Cura', 'Diplomacia', 'Fortitude', 'Iniciativa', 'Investigação', 'Luta', 'Misticismo', 'Ofício', 'Pilotagem', 'Percepção', 'Pontaria'], [], { lv1: 'Engenhosidade, protótipo', cap: 'Obra-prima' }),
    C('Ladino', 'T20', 12, 3, 4, ['Ladinagem', 'Reflexos'], 8, ['Acrobacia', 'Atletismo', 'Atuação', 'Cavalgar', 'Conhecimento', 'Diplomacia', 'Enganação', 'Furtividade', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Jogatina', 'Luta', 'Ofício', 'Percepção', 'Pilotagem', 'Pontaria'], [], { lv1: 'Ataque furtivo, especialista', cap: 'A pessoa certa para o trabalho' }),
    C('Lutador', 'T20', 20, 5, 3, ['Fortitude', 'Luta'], 4, ['Acrobacia', 'Adestramento', 'Atletismo', 'Enganação', 'Furtividade', 'Iniciativa', 'Intimidação', 'Ofício', 'Percepção', 'Pontaria', 'Reflexos'], [], { lv1: 'Briga, golpe relâmpago', cap: 'Dono da rua' }),
    C('Nobre', 'T20', 16, 4, 4, [['Diplomacia', 'Intimidação'], 'Vontade'], 4, ['Adestramento', 'Atuação', 'Cavalgar', 'Conhecimento', 'Diplomacia', 'Enganação', 'Fortitude', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Jogatina', 'Luta', 'Nobreza', 'Ofício', 'Percepção', 'Pontaria'], ['marciais', 'pesadas', 'escudos'], { lv1: 'Autoconfiança, espólio, orgulho', cap: 'Realeza' }),
    C('Paladino', 'T20', 20, 5, 3, ['Luta', 'Vontade'], 2, ['Adestramento', 'Atletismo', 'Cavalgar', 'Cura', 'Diplomacia', 'Fortitude', 'Guerra', 'Iniciativa', 'Intuição', 'Nobreza', 'Percepção', 'Religião'], ['marciais', 'pesadas', 'escudos'], { devoto: 'paladino', lv1: 'Abençoado, código do herói, golpe divino', cap: 'Vingador sagrado' }),
    // ----- novas classes dos PDFs -----
    C('Treinador', 'HdA', 12, 3, 4, ['Adestramento', 'Vontade'], 4, ['Atletismo', 'Cavalgar', 'Diplomacia', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Luta', 'Ofício', 'Percepção', 'Pontaria', 'Reflexos', 'Religião', 'Sobrevivência'], [], { p: 16, key: 'CAR', table: 'Treinador' }),
    C('Frade', 'DdA', 12, 3, 6, ['Religião', 'Vontade'], 4, ['Adestramento', 'Atuação', 'Conhecimento', 'Cura', 'Diplomacia', 'Fortitude', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Misticismo', 'Ofício', 'Percepção', 'Nobreza'], [],
      { p: 38, magic: { tipo: 'Divina', circ: [1, 5, 9, 13, 17], ini: 3, per: 'nível' }, key: 'SAB', devoto: true, table: 'Frade' }),
    C('Miragem', 'DB199', 16, 4, 3, [['Luta', 'Pontaria'], 'Reflexos'], 2, ['Acrobacia', 'Adestramento', 'Atletismo', 'Fortitude', 'Furtividade', 'Guerra', 'Iniciativa', 'Intimidação', 'Luta', 'Ofício', 'Percepção', 'Pontaria', 'Sobrevivência'], ['marciais', 'escudos'], { table: 'Miragem' }),
    C('Místico', 'DB199', 16, 4, 4, ['Misticismo', 'Vontade'], 4, ['Acrobacia', 'Atletismo', 'Conhecimento', 'Cura', 'Diplomacia', 'Fortitude', 'Iniciativa', 'Luta', 'Ofício', 'Percepção', 'Pontaria', 'Reflexos'], ['marciais'],
      { magic: { tipo: 'Arcana/Elemental', circ: [1, 6, 10, 14], ini: 2, per: 'par' }, table: 'Místico' }),
    C('Samurai', 'DB199', 20, 5, 3, ['Luta', 'Vontade'], 2, ['Acrobacia', 'Adestramento', 'Atletismo', 'Cavalgar', 'Conhecimento', 'Diplomacia', 'Fortitude', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Nobreza', 'Ofício', 'Percepção', 'Pontaria'], ['marciais', 'pesadas'], { table: 'Samurai' })
  ];

  // ---------- ORIGENS DO LIVRO BÁSICO (só nomes; escolha 2 benefícios conforme o livro) ----------
  const ORIGENS_T20 = ['Acólito', 'Amigo dos Animais', 'Amnésico', 'Aristocrata', 'Artesão', 'Artista', 'Assistente de Laboratório', 'Batedor', 'Capanga', 'Charlatão', 'Circense', 'Criminoso', 'Curandeiro', 'Eremita', 'Escravo', 'Estudioso', 'Fazendeiro', 'Forasteiro', 'Gladiador', 'Guarda', 'Herdeiro', 'Herói Camponês', 'Marujo', 'Mateiro', 'Membro de Guilda', 'Mercador', 'Minerador', 'Nômade', 'Pivete', 'Refugiado', 'Seguidor', 'Selvagem', 'Soldado', 'Taverneiro', 'Trabalhador'];

  // ---------- PODERES GERAIS DO LIVRO BÁSICO (só nomes, usados como pré-requisito) ----------
  const PODERES_T20 = {
    Combate: ['Acuidade com Arma', 'Arma Secundária Grande', 'Arremesso Potente', 'Arremesso Múltiplo', 'Ataque com Escudo', 'Ataque Pesado', 'Ataque Preciso', 'Bloqueio com Escudo', 'Carga de Cavalaria', 'Combate Defensivo', 'Derrubar Aprimorado', 'Desarmar Aprimorado', 'Disparo Preciso', 'Disparo Rápido', 'Empunhadura Poderosa', 'Encouraçado', 'Esquiva', 'Estilo de Arma e Escudo', 'Estilo de Arma Longa', 'Estilo de Arremesso', 'Estilo de Disparo', 'Estilo de Duas Armas', 'Estilo de Duas Mãos', 'Estilo de Uma Arma', 'Estilo Desarmado', 'Finta Aprimorada', 'Foco em Arma', 'Ginete', 'Inexpugnável', 'Mira Apurada', 'Piqueiro', 'Presença Aterradora', 'Proficiência', 'Quebrar Aprimorado', 'Reflexos de Combate', 'Saque Rápido', 'Trespassar', 'Vitalidade'],
    Destino: ['Acrobático', 'Ao Sabor do Destino', 'Aparência Inofensiva', 'Atlético', 'Atraente', 'Comandar', 'Costas Largas', 'Foco em Perícia', 'Inventário Organizado', 'Investigador', 'Lobo Solitário', 'Medicina', 'Parceiro', 'Sentidos Aguçados', 'Sortudo', 'Surto Heroico', 'Torcida', 'Treinamento em Perícia', 'Venefício', 'Vontade de Ferro'],
    Magia: ['Celebrar Ritual', 'Escrever Pergaminho', 'Foco em Magia', 'Magia Acelerada', 'Magia Ampliada', 'Magia Discreta', 'Magia Ilimitada', 'Preparar Poção'],
    Tormenta: ['Anatomia Insana', 'Antenas', 'Armamento Aberrante', 'Articulações Flexíveis', 'Asas Insetoides', 'Carapaça', 'Corpo Aberrante', 'Cuspir Enxame', 'Dentes Afiados', 'Desprezar a Realidade', 'Empunhadura Rubra', 'Fome de Mana', 'Larva Explosiva', 'Legião Aberrante', 'Mãos Membranosas', 'Membros Estendidos', 'Membros Extras', 'Mente Aberrante', 'Olhos Vermelhos', 'Pele Corrompida', 'Sangue Ácido', 'Visco Rubro']
  };

  // ---------- EQUIPAMENTO BÁSICO (estatísticas do livro básico, necessárias para Defesa/ataques) ----------
  const W = (n, prof, cat, pr, dano, crit, alc, tipo, esp) => ({ n, prof, cat, pr, dano, crit, alc, tipo, esp, src: 'T20' });
  const ARMAS_T20 = [
    W('Adaga', 'Simples', 'Corpo a Corpo — Leves', 'T$ 2', '1d4', '19', 'Curto', 'Perfuração', '1'),
    W('Espada curta', 'Simples', 'Corpo a Corpo — Leves', 'T$ 10', '1d6', '19', '—', 'Perfuração', '1'),
    W('Foice', 'Simples', 'Corpo a Corpo — Leves', 'T$ 4', '1d6', 'x3', '—', 'Corte', '1'),
    W('Clava', 'Simples', 'Corpo a Corpo — Uma Mão', 'T$ 0', '1d6', 'x2', '—', 'Impacto', '1'),
    W('Lança', 'Simples', 'Corpo a Corpo — Uma Mão', 'T$ 2', '1d6', 'x2', 'Curto', 'Perfuração', '1'),
    W('Maça', 'Simples', 'Corpo a Corpo — Uma Mão', 'T$ 12', '1d8', 'x2', '—', 'Impacto', '1'),
    W('Bordão', 'Simples', 'Corpo a Corpo — Duas Mãos', 'T$ 0', '1d6/1d6', 'x2', '—', 'Impacto', '2'),
    W('Pique', 'Simples', 'Corpo a Corpo — Duas Mãos', 'T$ 2', '1d8', 'x2', '—', 'Perfuração', '2'),
    W('Tacape', 'Simples', 'Corpo a Corpo — Duas Mãos', 'T$ 0', '1d10', 'x2', '—', 'Impacto', '2'),
    W('Azagaia', 'Simples', 'Ataque à Distância — Uma Mão', 'T$ 1', '1d6', 'x2', 'Médio', 'Perfuração', '1'),
    W('Besta leve', 'Simples', 'Ataque à Distância — Duas Mãos', 'T$ 35', '1d8', '19', 'Médio', 'Perfuração', '2'),
    W('Funda', 'Simples', 'Ataque à Distância — Uma Mão', 'T$ 0', '1d4', 'x2', 'Médio', 'Impacto', '1'),
    W('Arco curto', 'Simples', 'Ataque à Distância — Duas Mãos', 'T$ 30', '1d6', 'x3', 'Médio', 'Perfuração', '2'),
    W('Machadinha', 'Marciais', 'Corpo a Corpo — Leves', 'T$ 6', '1d6', 'x3', 'Curto', 'Corte', '1'),
    W('Cimitarra', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 15', '1d6', '18', '—', 'Corte', '1'),
    W('Espada longa', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 15', '1d8', '19', '—', 'Corte', '1'),
    W('Florete', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 20', '1d6', '18', '—', 'Perfuração', '1'),
    W('Machado de batalha', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 10', '1d8', 'x3', '—', 'Corte', '1'),
    W('Mangual', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 8', '1d8', 'x2', '—', 'Impacto', '1'),
    W('Martelo de guerra', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 12', '1d8', 'x3', '—', 'Impacto', '1'),
    W('Picareta', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 8', '1d6', 'x4', '—', 'Perfuração', '1'),
    W('Tridente', 'Marciais', 'Corpo a Corpo — Uma Mão', 'T$ 15', '1d8', 'x2', 'Curto', 'Perfuração', '1'),
    W('Alabarda', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 10', '1d10', 'x3', '—', 'Corte/perfuração', '2'),
    W('Alfange', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 75', '2d4', '18', '—', 'Corte', '2'),
    W('Gadanho', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 18', '2d4', 'x4', '—', 'Corte', '2'),
    W('Lança montada', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 10', '1d8', 'x3', '—', 'Perfuração', '2'),
    W('Machado de guerra', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 20', '1d12', 'x3', '—', 'Corte', '2'),
    W('Marreta', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 20', '3d4', 'x2', '—', 'Impacto', '2'),
    W('Montante', 'Marciais', 'Corpo a Corpo — Duas Mãos', 'T$ 50', '2d6', '19', '—', 'Corte', '2'),
    W('Arco longo', 'Marciais', 'Ataque à Distância — Duas Mãos', 'T$ 100', '1d8', 'x3', 'Médio', 'Perfuração', '2'),
    W('Besta pesada', 'Marciais', 'Ataque à Distância — Duas Mãos', 'T$ 50', '1d12', '19', 'Médio', 'Perfuração', '2'),
    W('Chicote', 'Exóticas', 'Corpo a Corpo — Uma Mão', 'T$ 2', '1d3', 'x2', '—', 'Corte', '1'),
    W('Espada bastarda', 'Exóticas', 'Corpo a Corpo — Uma Mão', 'T$ 35', '1d10/1d12', '19', '—', 'Corte', '1'),
    W('Katana', 'Exóticas', 'Corpo a Corpo — Uma Mão', 'T$ 100', '1d10/1d12', '19', '—', 'Corte', '1'),
    W('Machado anão', 'Exóticas', 'Corpo a Corpo — Uma Mão', 'T$ 30', '1d10', 'x3', '—', 'Corte', '1'),
    W('Corrente de espinhos', 'Exóticas', 'Corpo a Corpo — Duas Mãos', 'T$ 25', '2d4/2d4', '19', '—', 'Corte', '2'),
    W('Machado táurico', 'Exóticas', 'Corpo a Corpo — Duas Mãos', 'T$ 50', '2d8', 'x3', '—', 'Corte', '2'),
    W('Pistola', 'de Fogo', 'Ataque à Distância — Uma Mão', 'T$ 250', '2d6', '19/x3', 'Curto', 'Perfuração', '1'),
    W('Mosquete', 'de Fogo', 'Ataque à Distância — Duas Mãos', 'T$ 500', '2d8', '19/x3', 'Médio', 'Perfuração', '2')
  ];
  const A = (n, cat, pr, def, pen) => ({ n, cat, pr, def: '+' + def, pen: String(pen), src: 'T20' });
  const ARMADURAS_T20 = [
    A('Armadura acolchoada', 'Armaduras Leves', 'T$ 5', 1, 0), A('Armadura de couro', 'Armaduras Leves', 'T$ 20', 2, 0),
    A('Couro batido', 'Armaduras Leves', 'T$ 35', 3, -1), A('Gibão de peles', 'Armaduras Leves', 'T$ 25', 4, -3),
    A('Couraça', 'Armaduras Leves', 'T$ 500', 5, -4),
    A('Brunea', 'Armaduras Pesadas', 'T$ 50', 5, -2), A('Cota de malha', 'Armaduras Pesadas', 'T$ 150', 6, -2),
    A('Loriga segmentada', 'Armaduras Pesadas', 'T$ 250', 7, -3), A('Meia armadura', 'Armaduras Pesadas', 'T$ 600', 8, -4),
    A('Armadura completa', 'Armaduras Pesadas', 'T$ 3.000', 10, -5),
    A('Escudo leve', 'Escudos', 'T$ 5', 1, -1), A('Escudo pesado', 'Escudos', 'T$ 15', 2, -2)
  ];

  return { ATTRS, POINT_COST, POINTS, SKILLS, DEUSES, CONCEDIDOS_T20, DRUIDA_DEUSES, PALADINO_DEUSES, RACAS, DUENDE, CLASSES, ORIGENS_T20, PODERES_T20, ARMAS_T20, ARMADURAS_T20 };
})();
