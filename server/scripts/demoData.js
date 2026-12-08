/** daysAgo – скільки днів тому запис «додано», key – внутрішнє ім’я для зв’язків і нотаток. */

export const DEMO_USER = {
  email: 'demo@mediahub.local',
  username: 'Demo',
  password: 'Demo12345',
};

export const DEMO_ITEMS = [
  { key: 'witcher', title: 'The Witcher 3: Wild Hunt', category: 'games', status: 'completed', rating: 10, creator: 'CD Projekt Red', year: 2015, genres: ['RPG', 'Open world'], progress: { current: 140, total: null, unit: 'hours' }, daysAgo: 60, description: 'Геральт шукає Цірі у світі, що охоплений війною.' },
  { key: 'zelda', title: 'The Legend of Zelda: Tears of the Kingdom', category: 'games', status: 'in_progress', rating: 9, creator: 'Nintendo', year: 2023, genres: ['Adventure'], progress: { current: 42, total: 65, unit: 'hours' }, daysAgo: 20 },
  { key: 'hades', title: 'Hades', category: 'games', status: 'completed', rating: 9, creator: 'Supergiant Games', year: 2020, genres: ['Roguelike'], progress: { current: 100, total: null, unit: 'percent' }, daysAgo: 45 },
  { key: 'bg3', title: "Baldur's Gate 3", category: 'games', status: 'planned', rating: null, creator: 'Larian Studios', year: 2023, genres: ['RPG'], progress: { current: 0, total: null, unit: 'hours' }, daysAgo: 2 },
  { key: 'duneMovie', title: 'Dune: Part Two', category: 'movies', status: 'completed', rating: 8, creator: 'Denis Villeneuve', year: 2024, genres: ['Sci-fi'], progress: { current: 166, total: 166, unit: 'minutes' }, daysAgo: 30 },
  { key: 'pastLives', title: 'Past Lives', category: 'movies', status: 'completed', rating: 9, creator: 'Celine Song', year: 2023, genres: ['Drama'], progress: { current: 105, total: 105, unit: 'minutes' }, daysAgo: 25 },
  { key: 'oppenheimer', title: 'Oppenheimer', category: 'movies', status: 'planned', rating: null, creator: 'Christopher Nolan', year: 2023, genres: ['Drama', 'History'], progress: { current: 0, total: 180, unit: 'minutes' }, daysAgo: 1 },
  { key: 'shogun', title: 'Shōgun', category: 'series', status: 'in_progress', rating: 9, creator: 'FX', year: 2024, season: 1, genres: ['Drama', 'History'], progress: { current: 4, total: 10, unit: 'episodes' }, daysAgo: 10, description: 'Англійський штурман опиняється у феодальній Японії 1600 року.' },
  { key: 'severance', title: 'Severance', category: 'series', status: 'in_progress', rating: 8, creator: 'Apple TV+', year: 2022, season: 1, genres: ['Thriller'], progress: { current: 6, total: 9, unit: 'episodes' }, daysAgo: 7 },
  { key: 'arcane', title: 'Arcane', category: 'series', status: 'completed', rating: 10, creator: 'Fortiche', year: 2021, season: 1, genres: ['Animation'], progress: { current: 9, total: 9, unit: 'episodes' }, daysAgo: 50 },
  { key: 'duneBook', title: 'Dune', category: 'books', status: 'completed', rating: 10, creator: 'Frank Herbert', year: 1965, genres: ['Sci-fi'], progress: { current: 896, total: 896, unit: 'pages' }, daysAgo: 90 },
  { key: 'leftHand', title: 'The Left Hand of Darkness', category: 'books', status: 'in_progress', rating: null, creator: 'Ursula K. Le Guin', year: 1969, genres: ['Sci-fi'], progress: { current: 120, total: 304, unit: 'pages' }, daysAgo: 15 },
  { key: 'shogunBook', title: 'Shōgun (James Clavell)', category: 'books', status: 'planned', rating: null, creator: 'James Clavell', year: 1975, genres: ['Historical'], progress: { current: 0, total: 1152, unit: 'pages' }, daysAgo: 5 },
  { key: 'hailMary', title: 'Project Hail Mary', category: 'books', status: 'dropped', rating: 6, creator: 'Andy Weir', year: 2021, genres: ['Sci-fi'], progress: { current: 80, total: 476, unit: 'pages' }, daysAgo: 70 },
];

export const DEMO_LINKS = [
  ['duneBook', 'duneMovie'],
  ['shogun', 'shogunBook'],
  ['duneBook', 'leftHand'],
  ['duneBook', 'hailMary'],
  ['witcher', 'bg3'],
  ['arcane', 'hades'],
  ['severance', 'pastLives'],
  ['oppenheimer', 'duneMovie'],
];

export const DEMO_NOTES = [
  ['shogun', 'Сильний початок. Продакшн-дизайн неймовірно продуманий.'],
  ['shogun', 'Епізод 4 — чудовий темп. Тиша в сцені чайного будинку говорить більше за монолог.'],
  ['duneBook', '«Страх убиває розум». Перечитати додатки про екологію Арракіса.'],
  ['zelda', 'Нарешті зібрав усі святилища на небесних островах.'],
  ['severance', 'Фінал сезону — один з найнапруженіших за останні роки.'],
  ['hailMary', 'Кинув на середині: подобається наука, але не зачепив стиль.'],
];
