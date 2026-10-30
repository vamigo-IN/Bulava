/**
 * Lookalikes retired from the catalog: each was another template's design for
 * the same occasion in a different colourway or on the other stock (the same
 * illustrations in the same places; designLook, heroSimilarity and familyLook
 * in @bulava/template-schema), or a factory copy of a hand-made card. Each maps
 * to the template kept, which takes the retired one's colours as a preset, so
 * no colourway is lost (up to the preset limit). A template kept once and
 * retired later hands its lookalikes on to the one kept in its place. The seed
 * soft-deletes these keys (RETIRED_TEMPLATE_KEYS), and a retired key's link
 * leads to the one kept (TEMPLATE_MOVED_TO); events and cards already made with
 * one keep working, and a film made from one stays (canvas.ts
 * retiredCanvasDesigns). Designs shared by different occasions stay (each has
 * its own wording), and galleries show them once.
 */
export const LOOKALIKES: Readonly<Record<string, string>> = {
  // Retired on 2026-10-09: the same art in the same places in another colourway (designLook).
  // Bandhani Mehfil (Wedding)
  'gulabi-kali-invite': 'bandhani-mehfil-invite',
  'lavanya-khwab-invite': 'bandhani-mehfil-invite',
  'mayur-pal-invite': 'bandhani-mehfil-invite',
  // Cake & Candles (Birthday)
  'fiesta-cake-invite': 'cake-candles-card',
  'rangeela-dhamaal-invite': 'cake-candles-card',
  // Chandni Lamhe (Wedding)
  'kohinoor-chamak-invite': 'chandni-lamhe-invite',
  'panna-pal-invite': 'chandni-lamhe-invite',
  // Chandni Raat (Wedding)
  'neelam-sharad-invite': 'chandni-raat-invite',
  'panna-chandni-invite': 'chandni-raat-invite',
  'rajwada-chandni-invite': 'chandni-raat-invite',
  // Gudiya Muskaan (Birthday)
  'fiesta-snapshot-invite': 'gudiya-muskaan-invite',
  // Gulabi Jharna (Wedding)
  'bandhani-chundadi-invite': 'gulabi-jharna-invite',
  'lavanya-megh-invite': 'gulabi-jharna-invite',
  // Hariyali Kunj (Wedding)
  'gulaab-kunj-invite': 'hariyali-kunj-invite',
  // Haven Home (Housewarming)
  'dehleez-chaukhat-invite': 'haven-home-invite',
  // Heena Haath (Mehendi)
  'mehendi-rang-card': 'heena-haath-invite',
  // Kerala Thali (Wedding)
  'kanchi-kumkum-invite': 'kerala-thali-invite',
  // Kesariya Utsav (Wedding)
  'hariyali-jhula-invite': 'kesariya-utsav-invite',
  // Kovil Mani (Wedding)
  'kanchi-deepa-invite': 'kovil-mani-card',
  // Mayur Kunj (Wedding)
  'bandhani-phool-invite': 'mayur-kunj-invite',
  'gulabi-bagicha-invite': 'mayur-kunj-invite',
  'lavanya-bloom-invite': 'mayur-kunj-invite',
  // Mayur Mahal (Wedding)
  'paithani-wada-invite': 'mayur-mahal-invite',
  // Mehtab Darwaza (Wedding)
  'zardozi-darbar-invite': 'mehtab-darwaza-invite',
  // Mehtab Jharokha (Wedding)
  'zardozi-haveli-invite': 'mehtab-jharokha-invite',
  // Mehtab Qubool (Wedding)
  'zardozi-mubarak-invite': 'mehtab-qubool-invite',
  // Mor Pankh (Wedding)
  'paithani-mor-invite': 'mor-pankh-card',
  // Mudrika Vachan (Engagement)
  'mangni-sutra-invite': 'mudrika-vachan-invite',
  // Noor Mahal (Wedding)
  'zardozi-shab-invite': 'noor-mahal-card',
  // Panna Mehrab (Wedding)
  'chandni-mehrab-invite': 'panna-mehrab-invite',
  'kohinoor-mehrab-invite': 'panna-mehrab-invite',
  // Rajwada Mandap (Wedding)
  'kohinoor-mahal-invite': 'rajwada-mandap-invite',
  'panna-mandap-invite': 'rajwada-mandap-invite',
  // Rajwada Milan (Wedding)
  'kohinoor-heera-invite': 'rajwada-milan-invite',
  'panna-raas-invite': 'rajwada-milan-invite',
  // Rajwada Roop (Wedding)
  'kohinoor-ratna-invite': 'rajwada-roop-invite',
  'panna-shringar-invite': 'rajwada-roop-invite',
  // Rangeela Masti (Birthday)
  'nanha-muskaan-invite': 'rangeela-masti-invite',
  // Rosewood Arbour (Wedding)
  'lily-arch-invite': 'rosewood-arbour-invite',
  // Rosewood Garden (Wedding)
  'lily-bouquet-invite': 'rosewood-garden-invite',
  // Shahi Gajraj (Wedding)
  'rajwada-jharokha-invite': 'shahi-gajraj-card',
  // Sona Sutra (Wedding)
  'bandhani-kanku-invite': 'sona-sutra-invite',
  'gulaab-pankhudi-invite': 'sona-sutra-invite',
  'gulabi-pankhuri-invite': 'sona-sutra-invite',
  'kohinoor-noor-invite': 'sona-sutra-invite',
  'lavanya-shaanti-invite': 'sona-sutra-invite',
  'mayur-sutra-invite': 'sona-sutra-invite',
  'neelam-moti-invite': 'sona-sutra-invite',
  'panna-sutra-invite': 'sona-sutra-invite',
  'rajwada-moti-invite': 'sona-sutra-invite',
  // Swagat Jashn (Reception)
  'velvet-soiree-invite': 'swagat-jashn-invite',
  // Swagat Pal (Reception)
  'velvet-glow-invite': 'swagat-pal-invite',
  // Teddy Bear (Birthday)
  'nanha-taara-invite': 'teddy-bear-invite',
  // Zardozi Zari (Wedding)
  'mehtab-sitara-invite': 'zardozi-zari-invite',

  // Retired on 2026-10-13: a hero as alike as HERO_LOOKALIKE or more to one kept for the occasion (heroSimilarity).
  // Bandhani Mehfil (Wedding)
  'gulaab-mohabbat-invite': 'bandhani-mehfil-invite',
  'rajwada-yaad-invite': 'bandhani-mehfil-invite',
  // Chandni Lamhe (Wedding)
  'banaras-yaadein-invite': 'chandni-lamhe-invite',
  'sona-pal-invite': 'chandni-lamhe-invite',
  // Chandni Raat (Wedding)
  'kohinoor-raat-invite': 'chandni-raat-invite',
  // Dehleez Swagat (Housewarming)
  'haven-doorway-invite': 'dehleez-swagat-invite',
  // Gudiya Muskaan (Birthday)
  'tara-shine-invite': 'gudiya-muskaan-invite',
  // Gudiya Pari (Birthday)
  'fiesta-hooray-invite': 'gudiya-pari-invite',
  // Gudiya Rani (Birthday)
  'tara-glow-invite': 'gudiya-rani-invite',
  // Gulabi Jharna (Wedding)
  'gulaab-phool-invite': 'gulabi-jharna-invite',
  'mitti-diya-invite': 'gulabi-jharna-invite',
  'rajwada-darbar-invite': 'gulabi-jharna-invite',
  // Gulal Abeer (Festival)
  'navrang-shakti-invite': 'gulal-abeer-invite',
  // Gulal Masti (Festival)
  'navrang-raas-invite': 'gulal-masti-invite',
  // Hariyali Saawan (Wedding)
  'gulaab-pyaar-invite': 'hariyali-saawan-invite',
  'lavanya-sapna-invite': 'hariyali-saawan-invite',
  // Haven Home (Housewarming)
  'vastu-deep-invite': 'haven-home-invite',
  // Haven Keys (Housewarming)
  'dehleez-sapna-invite': 'haven-keys-invite',
  // Heena Bel (Mehendi)
  'mehfil-mehrab-invite': 'heena-bel-invite',
  // Kanchi Kalyanam (Wedding)
  'kerala-mangalyam-invite': 'kanchi-kalyanam-invite',
  // Kanchi Malli (Wedding)
  'kerala-mullapoo-invite': 'kanchi-malli-invite',
  // Katha Mangal (Puja & Ceremonies)
  'aarti-om-invite': 'katha-mangal-invite',
  // Kerala Ormakal (Wedding)
  'kanchi-pattu-invite': 'kerala-ormakal-invite',
  // Kerala Pookalam (Wedding)
  'kanchi-muhurtham-invite': 'kerala-pookalam-invite',
  // Kerala Thali (Wedding)
  'paithani-nath-invite': 'kerala-thali-invite',
  // Kerala Vilakku (Wedding)
  'kanchi-kolam-invite': 'kerala-vilakku-invite',
  // Kesariya Aangan (Wedding)
  'bandhani-pol-invite': 'kesariya-aangan-invite',
  // Kesariya Utsav (Wedding)
  'bandhani-garba-invite': 'kesariya-utsav-invite',
  'chandni-taara-invite': 'kesariya-utsav-invite',
  'mayur-neel-invite': 'kesariya-utsav-invite',
  // Lily Moment (Wedding)
  'rosewood-forever-invite': 'lily-moment-invite',
  // Lily Veil (Wedding)
  'rosewood-ivory-invite': 'lily-veil-invite',
  // Mangni Gokh (Engagement)
  'sagai-haveli-invite': 'mangni-gokh-invite',
  // Mangni Pal (Engagement)
  'sagai-rasm-invite': 'mangni-pal-invite',
  // Mangni Toran (Engagement)
  'sagai-tilak-invite': 'mangni-toran-invite',
  // Mayur Kunj (Wedding)
  'gulaab-ishq-invite': 'mayur-kunj-invite',
  'kesariya-genda-invite': 'mayur-kunj-invite',
  'mitti-patte-invite': 'mayur-kunj-invite',
  'paithani-bel-invite': 'mayur-kunj-invite',
  // Mayur Mahal (Wedding)
  'panna-jharokha-invite': 'mayur-mahal-invite',
  // Mayur Rang (Wedding)
  'kesariya-saathi-invite': 'mayur-rang-invite',
  // Mehfil Noor (Mehendi)
  'heena-bootah-invite': 'mehfil-noor-invite',
  // Mehfil Shaam (Mehendi)
  'heena-rang-invite': 'mehfil-shaam-invite',
  // Panna Mehrab (Wedding)
  'sona-kamaan-invite': 'panna-mehrab-invite',
  // Raja Beta (Birthday)
  'amrit-ashirwad-invite': 'raja-beta-invite',
  // Rajat Gulab (Anniversary)
  'humsafar-mausam-invite': 'rajat-gulab-invite',
  // Rajat Jayanti (Anniversary)
  'humsafar-safar-invite': 'rajat-jayanti-invite',
  // Rajat Lamhe (Anniversary)
  'humsafar-kahani-invite': 'rajat-lamhe-invite',
  // Rajwada Mandap (Wedding)
  'gulabi-hawa-invite': 'rajwada-mandap-invite',
  // Rajwada Milan (Wedding)
  'gulabi-shaam-invite': 'rajwada-milan-invite',
  'mayur-bagh-invite': 'rajwada-milan-invite',
  'neelam-raas-invite': 'rajwada-milan-invite',
  'sona-jodi-invite': 'rajwada-milan-invite',
  // Rajwada Roop (Wedding)
  'gulabi-rani-invite': 'rajwada-roop-invite',
  // Rajwada Varmala (Wedding)
  'panna-varmala-invite': 'rajwada-varmala-invite',
  // Rangeela Masti (Birthday)
  'blossom-grace-invite': 'rangeela-masti-invite',
  'glow-selfie-invite': 'rangeela-masti-invite',
  // Rosewood Chapel (Wedding)
  'lily-aisle-invite': 'rosewood-chapel-invite',
  // Rosewood Vows (Wedding)
  'lily-ever-after-invite': 'rosewood-vows-invite',
  // Shahi Gajraj (Wedding)
  'gulabi-mahal-invite': 'shahi-gajraj-card',
  'kohinoor-taj-invite': 'shahi-gajraj-card',
  // Sindoor Rajanigandha (Wedding)
  'kerala-thamara-invite': 'sindoor-rajanigandha-invite',
  // Sona Sutra (Wedding)
  'chandni-rekha-invite': 'sona-sutra-invite',
  // Stork Dreams (Baby Shower)
  'lori-taare-invite': 'stork-dreams-invite',
  // Swagat Shaam (Reception)
  'velvet-gala-invite': 'swagat-shaam-invite',
  // Swagat Toast (Reception)
  'velvet-noir-invite': 'swagat-toast-invite',
  // Swarna Sutra (Anniversary)
  'manik-moti-invite': 'swarna-sutra-invite',
  // Tara Dreamer (Birthday)
  'fiesta-buddy-invite': 'tara-dreamer-invite',
  // Teddy Hugs (Birthday)
  'cupcake-candy-invite': 'teddy-hugs-invite',
  'dino-dreams-invite': 'teddy-hugs-invite',
  'galaxy-orbit-invite': 'teddy-hugs-invite',
  'nanha-chanda-invite': 'teddy-hugs-invite',
  'tara-moon-invite': 'teddy-hugs-invite',
  'unicorn-dreams-invite': 'teddy-hugs-invite',
  // Valaikappu Kumkum (Baby Shower)
  'godh-nanhi-invite': 'valaikappu-kumkum-invite',

  // Retired on 2026-10-23: one occasion, composition and subject (the same tradition's couple, child, mascot or
  // centrepiece) on the same stock, told apart only by colours and small trims (one familyLook; gallery thumbnails
  // 0.78 to 0.96 alike), and four factory copies of hand-made cards (Mayur Pankh, Jaali Shab and Nanha Mela;
  // Shubh Griha, the hand-made one, gives way to Vastu Shanti, whose film stays).
  // Bandhani Mehfil (Wedding)
  'hariyali-mausam-invite': 'bandhani-mehfil-invite',
  'kesariya-mela-invite': 'bandhani-mehfil-invite',
  'mitti-sondhi-invite': 'bandhani-mehfil-invite',
  // Cake & Candles (Birthday)
  'nanha-mela-invite': 'cake-candles-card',
  // Chandni Lamhe (Wedding)
  'neelam-yamuna-invite': 'chandni-lamhe-invite',
  // Chandni Raat (Wedding)
  'banaras-aarti-invite': 'chandni-raat-invite',
  // Covenant Blessing (Wedding)
  'rosewood-promise-invite': 'covenant-blessing-invite',
  // Dehleez Basera (Housewarming)
  'haven-welcome-invite': 'dehleez-basera-invite',
  'vastu-ghar-invite': 'dehleez-basera-invite',
  // Dehleez Swagat (Housewarming)
  'vastu-dwar-invite': 'dehleez-swagat-invite',
  // Fiesta Champ (Birthday)
  'raja-darbar-invite': 'fiesta-champ-invite',
  // Fiesta Princess (Birthday)
  'gudiya-masti-invite': 'fiesta-princess-invite',
  // Godh Mamta (Baby Shower)
  'stork-mama-invite': 'godh-mamta-invite',
  // Gudiya Pari (Birthday)
  'rangeela-chutki-invite': 'gudiya-pari-invite',
  'tara-wish-invite': 'gudiya-pari-invite',
  // Gudiya Rangoli (Birthday)
  'rangeela-jhoola-invite': 'gudiya-rangoli-invite',
  // Gulabi Jharna (Wedding)
  'hariyali-patta-invite': 'gulabi-jharna-invite',
  'kesariya-baraat-invite': 'gulabi-jharna-invite',
  // Hariyali Saawan (Wedding)
  'bandhani-lagan-invite': 'hariyali-saawan-invite',
  'kesariya-varmala-invite': 'hariyali-saawan-invite',
  'mitti-rang-invite': 'hariyali-saawan-invite',
  // Haven Keys (Housewarming)
  'vastu-naya-invite': 'haven-keys-invite',
  // Janeu Diksha (Puja & Ceremonies)
  'aarti-prasad-invite': 'janeu-diksha-invite',
  // Janeu Sanskar (Puja & Ceremonies)
  'aarti-ghanti-invite': 'janeu-sanskar-invite',
  // Janeu Vatu (Puja & Ceremonies)
  'aarti-deep-invite': 'janeu-vatu-invite',
  // Katha Path (Puja & Ceremonies)
  'janeu-yagna-invite': 'katha-path-invite',
  // Kerala Ormakal (Wedding)
  'paithani-saptapadi-invite': 'kerala-ormakal-invite',
  // Kesariya Aangan (Wedding)
  'mitti-aangan-invite': 'kesariya-aangan-invite',
  // Kesariya Dwar (Wedding)
  'bandhani-mandvo-invite': 'kesariya-dwar-invite',
  // Kesariya Utsav (Wedding)
  'gulaab-ada-invite': 'kesariya-utsav-invite',
  'gulabi-rang-invite': 'kesariya-utsav-invite',
  'mitti-chaak-invite': 'kesariya-utsav-invite',
  'sona-saath-invite': 'kesariya-utsav-invite',
  // Kesri Shagun (Wedding)
  'laavan-shagun-invite': 'kesri-shagun-invite',
  // Laavan Karaj (Wedding)
  'kesri-jodi-invite': 'laavan-karaj-invite',
  // Lilium Bells (Wedding)
  'rosewood-dusk-invite': 'lilium-bells-invite',
  // Mangni Pal (Engagement)
  'mudrika-pal-invite': 'mangni-pal-invite',
  // Mangni Toran (Engagement)
  'mudrika-kamaan-invite': 'mangni-toran-invite',
  // Mayur Kunj (Wedding)
  'hariyali-bagh-invite': 'mayur-kunj-invite',
  'sona-patti-invite': 'mayur-kunj-invite',
  // Mayur Rang (Wedding)
  'gulaab-jodi-invite': 'mayur-rang-invite',
  'sona-chitra-invite': 'mayur-rang-invite',
  // Mayur Sarovar (Wedding)
  'lavanya-kamal-invite': 'mayur-sarovar-invite',
  // Mehtab Qubool (Wedding)
  'jaali-qubool-invite': 'mehtab-qubool-invite',
  // Mor Pankh (Wedding)
  'mayur-pankh-invite': 'mor-pankh-card',
  // Mudrika Ishq (Engagement)
  'mangni-bandhan-invite': 'mudrika-ishq-invite',
  // Naam Aashish (Naming Ceremony)
  'palna-taara-invite': 'naam-aashish-invite',
  // Naam Utsav (Naming Ceremony)
  'palna-nanhe-invite': 'naam-utsav-invite',
  // Nanha Kadam (Birthday)
  'teddy-cuddles-invite': 'nanha-kadam-invite',
  // Navrang Dandiya (Festival)
  'gulal-holi-invite': 'navrang-dandiya-invite',
  // Navrang Garba (Festival)
  'gulal-pichkari-invite': 'navrang-garba-invite',
  // Neelam Mahal (Wedding)
  'sindoor-rajbari-invite': 'neelam-mahal-invite',
  // Neelam Vrindavan (Wedding)
  'chandni-sarovar-invite': 'neelam-vrindavan-invite',
  // Noor Mahal (Wedding)
  'jaali-shab-invite': 'noor-mahal-card',
  // Palna Naam (Naming Ceremony)
  'naam-akshar-invite': 'palna-naam-invite',
  // Palna Pyaara (Naming Ceremony)
  'naam-pehchaan-invite': 'palna-pyaara-invite',
  // Panna Mehrab (Wedding)
  'banaras-deep-invite': 'panna-mehrab-invite',
  // Peeli Urli (Haldi)
  'manjal-kolam-invite': 'peeli-urli-invite',
  // Pongal Kolam (Festival)
  'navrang-aarti-invite': 'pongal-kolam-invite',
  // Rajat Moti (Anniversary)
  'humsafar-saathi-invite': 'rajat-moti-invite',
  // Rajwada Milan (Wedding)
  'banaras-ganga-invite': 'rajwada-milan-invite',
  'chandni-saath-invite': 'rajwada-milan-invite',
  // Rajwada Roop (Wedding)
  'banaras-shringar-invite': 'rajwada-roop-invite',
  'chandni-roop-invite': 'rajwada-roop-invite',
  // Rajwada Varmala (Wedding)
  'neelam-leela-invite': 'rajwada-varmala-invite',
  // Rosewood Chapel (Wedding)
  'lilium-altar-invite': 'rosewood-chapel-invite',
  // Rosewood Garden (Wedding)
  'lilium-bouquet-invite': 'rosewood-garden-invite',
  // Rosewood Vows (Wedding)
  'covenant-vows-invite': 'rosewood-vows-invite',
  // Sona Sutra (Wedding)
  'hariyali-hara-invite': 'sona-sutra-invite',
  'kesariya-kesar-invite': 'sona-sutra-invite',
  'mitti-kumhar-invite': 'sona-sutra-invite',
  // Tara Dreamer (Birthday)
  'rangeela-chhotu-invite': 'tara-dreamer-invite',
  // Vastu Shanti (Housewarming)
  'dehleez-aangan-invite': 'vastu-shanti-invite',
  'shubh-griha-card': 'vastu-shanti-invite',
  // Zardozi Afreen (Wedding)
  'mehtab-lamha-invite': 'zardozi-afreen-invite',
  // Zardozi Mehrab (Wedding)
  'mehtab-mehrab-invite': 'zardozi-mehrab-invite',
};

/**
 * Hand-made websites retired as lookalikes of another hand-made website (the
 * same hero scene, gallery thumbnails 0.83 to 0.92 alike), each mapped to the
 * one kept. foldLookalikes folds canvas designs only, so the one kept carries
 * their colours as presets written by hand (website.ts, signature.ts).
 */
export const RETIRED_WEBSITES: Readonly<Record<string, string>> = {
  // Retired on 2026-10-23: the same toran hero (Marigold Mahal) and the same lotus pond (Lotus Blessings).
  'bandhani-bliss': 'marigold-mahal',
  'satyanarayan-katha': 'lotus-blessings',
};
