// The 48 occasion covers approved on 28 November 2026 (assets/catalogue/proposals-2026-11-28/). Each is concept
// artwork for an occasion, not a developed invitation. Designs are titled by their occasion name because no design
// titles have been approved for them. Alt text describes what each image actually shows (checked by eye), not the
// generation prompt. Web copies: public/images/covers/<slug>-<width>.webp (tools/catalogue-covers/build.mjs).

export interface OccasionCover {
  /** Occasion slug; also the design's address (/templates/<slug>). */
  slug: string;
  alt: string;
}

export const OCCASION_COVERS: readonly OccasionCover[] = [
  { slug: 'new-year', alt: 'A seaside terrace at midnight with two fruit drinks and a lantern on a small table, fireworks over the sea beyond.' },
  { slug: 'easter', alt: 'A sunny kitchen table with a basket of decorated eggs, fresh bread and frangipani flowers by an open window.' },
  { slug: 'holi', alt: 'Bowls of bright pink, green and orange colour powder on a stone bench in a flower-filled courtyard.' },
  { slug: 'ganesh-chaturthi', alt: 'A Ganesh figure garlanded with marigolds, with modak sweets and a lit lamp on the table in front.' },
  { slug: 'maha-shivaratri', alt: 'A brass pot and offering plate with hibiscus and frangipani on a lakeside path leading to a small lit shrine at dusk.' },
  { slug: 'thaipoosam-cavadee', alt: 'A cavadee arch decorated with marigolds and palm leaves in a temple courtyard, with brass pots of milk beside it.' },
  { slug: 'ugadi', alt: 'A wooden doorway hung with mango leaves opening onto a garden, with a brass plate of festive food on a low table.' },
  { slug: 'raksha-bandhan', alt: 'Two separate rakhis on a brass tray beside orange sweets, barfi and a lit lamp.' },
  { slug: 'mauritius-independence', alt: 'A family raising glasses around one shared table on a veranda, a Mauritian flag on a garden pole and the sea beyond.' },
  { slug: 'valentines-day', alt: 'A candlelit table for two on a balcony at sunset, with red wine, a rose and a red envelope.' },
  { slug: 'womens-day', alt: 'A bouquet of tropical flowers, a leather notebook and a sealed letter on a table by an open window.' },
  { slug: 'mothers-day', alt: 'A breakfast tray with tea, a croissant, honey and a card beside a jug of roses on a sunny garden veranda.' },
  { slug: 'fathers-day', alt: 'A comfortable armchair by a garden window, with a small wrapped gift, a book and a cup of tea on a side table.' },
  { slug: 'mens-day', alt: 'A wrapped gift, a flask and a sealed letter on a picnic table overlooking a beach and mountain at sunset.' },
  { slug: 'grandparents-day', alt: 'Two rattan armchairs on a veranda with a tea set, flowers and a photo album on a small round table.' },
  { slug: 'friendship-day', alt: 'Colourful mismatched chairs around a table set with board games, biscuits and mugs under a flowering arch.' },
  { slug: 'childrens-day', alt: 'A picture book, a toy sailing boat, building blocks and a kite on a mat by a window overlooking a lagoon.' },
  { slug: 'teachers-day', alt: 'A bouquet of flowers, a notebook and a card on a desk in a sunlit classroom.' },
  { slug: 'proposal', alt: 'A small ring box and a sealed letter on a garden bench overlooking a lagoon at sunset.' },
  { slug: 'engagement', alt: 'An open ring box with two gold rings, flowers and a sealed letter on a table set for a celebration.' },
  { slug: 'wedding-anniversary', alt: 'A candlelit table for two with a small cake, wine glasses and roses on a balcony at sunset.' },
  { slug: 'vow-renewal', alt: 'Two chairs dressed with ribbons and a small table under a flower arch on a beach at sunset.' },
  { slug: 'milestone-birthday', alt: 'A tiered birthday cake with one candle, wrapped gifts and a sealed envelope in a warm library room.' },
  { slug: 'graduation', alt: 'A graduation cap and a rolled diploma tied with a red ribbon on a desk by a window.' },
  { slug: 'academic-achievement', alt: 'A green certificate folder, a gold star and a sealed letter on a study desk with books and a reading lamp.' },
  { slug: 'new-job', alt: 'A tidy desk with a laptop, notebook and a sealed letter by a window looking out over a city and palm trees.' },
  { slug: 'promotion', alt: 'A leather folder, a fountain pen and a sealed letter on an office desk with roses, overlooking a city at dusk.' },
  { slug: 'retirement', alt: 'A reading chair on a seaside veranda with tea, a sun hat and an open book on a small table.' },
  { slug: 'pregnancy-announcement', alt: 'A pair of knitted baby booties beside a cream envelope on a soft blanket.' },
  { slug: 'baby-shower', alt: 'A garden table with a small cake, wrapped gifts and a toy bunny under strings of bunting.' },
  { slug: 'gender-reveal', alt: 'A large gift box tied with a pink and blue ribbon beside a cake in a garden at dusk.' },
  { slug: 'newborn', alt: 'A woven baby cradle with a knitted blanket, tiny socks and an envelope on a table by a window.' },
  { slug: 'naming-ceremony', alt: 'Lilies and roses in a copper vase beside a silver bowl, an embroidered cloth and a blank card in a courtyard.' },
  { slug: 'baptism', alt: 'A stone baptismal font with a candle, white flowers and an embroidered cloth in a sunlit chapel.' },
  { slug: 'housewarming', alt: 'An open front door leading into a welcoming living room, with a plant, a small gift and keys on a side table.' },
  { slug: 'family-reunion', alt: 'A long outdoor table set with shared dishes and drinks beneath a mango tree.' },
  { slug: 'dinner-party', alt: 'A dinner table set for four with candles and flowers before an open window at sunset over the lagoon.' },
  { slug: 'barbecue', alt: 'A barbecue grill with skewers cooking in a garden, a picnic table and lanterns behind it.' },
  { slug: 'garden-party', alt: 'A lace-covered table with a teapot, cups and cakes in a tropical garden under bunting.' },
  { slug: 'picnic', alt: 'A picnic basket with bread and fruit on a checked blanket by the beach, a mountain across the water.' },
  { slug: 'game-night', alt: 'A board game with pieces and dice, mugs of hot drinks and snacks on a table in a cosy room at dusk.' },
  { slug: 'farewell', alt: 'A suitcase and a travel blanket by a small table on a terrace overlooking a harbour town at sunset.' },
  { slug: 'welcome-home', alt: 'An open front door at night with a travel bag on the step and a warmly lit room set for guests inside.' },
  { slug: 'thank-you', alt: 'A bouquet of tropical flowers, a sealed letter and a cup of tea on a sunny table.' },
  { slug: 'congratulations', alt: 'A gift box with a gold bow, a red envelope and two glasses of sparkling drink on a marble table.' },
  { slug: 'encouragement', alt: 'A sealed letter on a garden bench beside a stone path leading through an open gateway at sunrise.' },
  { slug: 'thinking-of-you', alt: 'A sealed letter, frangipani and a cup of tea on a cushioned window seat while rain falls outside.' },
  { slug: 'get-well', alt: 'A breakfast tray with tea, fruit, flowers and a card on a bed beside an open window.' },
];
