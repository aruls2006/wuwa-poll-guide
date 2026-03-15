const initSqlJs = require('sql.js');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'wuwa.db');

// Helper: Build fandom wiki image URL from filename
function wikiImg(filename) {
  const hash = crypto.createHash('md5').update(filename).digest('hex');
  return `https://static.wikia.nocookie.net/wutheringwaves/images/${hash[0]}/${hash[0]}${hash[1]}/${filename}/revision/latest/scale-to-width-down/400`;
}

async function init() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();

  // ── Create Tables ──────────────────────────────────────────────────────────

  db.run(`
    CREATE TABLE characters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      element TEXT NOT NULL,
      weapon TEXT NOT NULL,
      rarity INTEGER NOT NULL DEFAULT 5,
      description TEXT,
      best_echoes TEXT,
      skill_priority TEXT,
      recommended_build TEXT,
      portrait_url TEXT
    )
  `);

  db.run(`
    CREATE TABLE poll_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      character_id INTEGER NOT NULL,
      question_text TEXT NOT NULL,
      FOREIGN KEY (character_id) REFERENCES characters(id)
    )
  `);

  db.run(`
    CREATE TABLE poll_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL,
      option_text TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (poll_id) REFERENCES poll_questions(id)
    )
  `);

  // ── Seed Characters ──────────────────────────────────────────────────────
  // Complete roster as of early 2026

  const characters = [
    // ─── 5-Star Characters ─────────────────────────────────────────────────
    {
      name: 'Jiyan', element: 'Aero', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Jiyan_Card.png'),
      description: "The General of Jinzhou's Midnight Rangers. A stoic and powerful warrior whose mastery of Aero resonance is unmatched on the battlefield.",
      best_echoes: 'Sierra Gale (4pc) — Maximizes Aero DMG output. Use Feilian Beringal as the 3-cost Echo for massive Aero burst damage.',
      skill_priority: 'Forte Circuit > Resonance Liberation > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack ATK%, Aero DMG%, and Crit Rate/DMG. Use Verdant Summit or Ages of Harvest as weapon.'
    },
    {
      name: 'Yinlin', element: 'Electro', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Yinlin_Card.png'),
      description: 'A mysterious Patroller from the Jinzhou Security Department. Yinlin commands electric puppets in battle, weaving devastating Electro combos.',
      best_echoes: 'Void Thunder (4pc) — Boosts Electro DMG and Resonance Liberation damage. Use Tempest Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Sub-DPS / Quickswap — Focus on Electro DMG%, ATK%, and Crit stats. Use Stringmaster rectifier.'
    },
    {
      name: 'Calcharo', element: 'Electro', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Calcharo_Card.png'),
      description: 'Head of the legendary "Ghost Hounds" mercenary group. A fearsome Electro broadblade wielder whose Death Messenger unleashes devastating spectral slashes.',
      best_echoes: 'Void Thunder (4pc) — Enhances Electro DMG for his burst-heavy playstyle. Use Thundering Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Forte Circuit > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Electro DMG%, Crit Rate/DMG, ATK%. Use Lustrous Razor or Ages of Harvest.'
    },
    {
      name: 'Encore', element: 'Fusion', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Encore_Card.png'),
      description: 'A cheerful girl who carries two woolie companions — Cosmos and Cloudy. Encore commands powerful Fusion flames that engulf the battlefield in scorching fire.',
      best_echoes: 'Molten Rift (4pc) — Maximizes Fusion DMG. Use Inferno Rider as 3-cost Echo for additional Fusion burst.',
      skill_priority: 'Resonance Liberation > Resonance Skill > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Fusion DMG%, ATK%, Crit Rate/DMG. Use Cosmic Ripples or Stringmaster.'
    },
    {
      name: 'Jinhsi', element: 'Spectro', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Jinhsi_Card.png'),
      description: 'The Magistrate of Jinzhou and a Resonator of extraordinary power. Jinhsi channels radiant Spectro force to deliver sweeping, luminous broadblade strikes.',
      best_echoes: 'Celestial Light (4pc) — Boosts Spectro DMG and overall resonance power. Use Jué as the 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Intro Skill > Basic Attack',
      recommended_build: 'Main DPS — Prioritize Spectro DMG%, Crit Rate/DMG, ATK%. Use Ages of Harvest or Verdant Summit.'
    },
    {
      name: 'Changli', element: 'Fusion', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Changli_Card.png'),
      description: 'A legendary tactician and advisor known as the "Blazing Blade." Changli wields Fusion-infused swordsmanship with lethal precision.',
      best_echoes: 'Molten Rift (4pc) — Amplifies her Fusion DMG output. Use Inferno Rider as 3-cost Echo for synergy.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Focus on Fusion DMG%, Crit Rate/DMG, ATK%. Use Blazing Brilliance sword.'
    },
    {
      name: 'Zhezhi', element: 'Glacio', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Zhezhi_Card.png'),
      description: 'A quiet and talented painter whose brushstrokes come alive with Glacio energy. Summons ink creatures and frozen art to support allies.',
      best_echoes: 'Freezing Frost (4pc) — Enhances Glacio DMG for her off-field support abilities. Use Lampylumen Myriad as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Intro Skill > Basic Attack',
      recommended_build: 'Sub-DPS — Build Glacio DMG%, Crit Rate/DMG, ATK%. Use Cosmic Ripples rectifier.'
    },
    {
      name: 'Jianxin', element: 'Aero', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Jianxin_Card.png'),
      description: 'A martial arts master who follows the path of Tai Chi. Jianxin uses her Aero-infused gauntlets to create powerful wind barriers and shields.',
      best_echoes: 'Sierra Gale (4pc) — Boosts Aero DMG for her wind-based attacks. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Support / Sub-DPS — Stack DEF%, Aero DMG%, Energy Regen. Use Abyss Surges or Marcato.'
    },
    {
      name: 'Lingyang', element: 'Glacio', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Lingyang_Card.png'),
      description: 'A theatre performer who fights with aerial acrobatics and Glacio-powered gauntlet strikes. Lingyang transforms into a spectral lion for devastating combos.',
      best_echoes: 'Freezing Frost (4pc) — Enhances Glacio DMG for his aerial combo playstyle. Use Lampylumen Myriad as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Forte Circuit > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Glacio DMG%, Crit Rate/DMG, ATK%. Use Abyss Surges gauntlets.'
    },
    {
      name: 'Verina', element: 'Spectro', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Verina_Card.png'),
      description: 'A botanist and healer who uses the power of nature and Spectro to mend wounds. Verina is one of the most versatile support characters.',
      best_echoes: 'Rejuvenating Glow (4pc) — Enhances healing output and team support. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Support/Healer — Build ATK%, Healing Bonus, Energy Regen. Use Variation rectifier.'
    },
    {
      name: 'Rover (Havoc)', element: 'Havoc', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Rover-Havoc_Card.png'),
      description: 'The awakened Resonator and protagonist. After attuning to Havoc, Rover gains the power to manipulate dark energy for devastating Havoc damage.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Amplifies Havoc DMG and provides energy regeneration. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Basic Attack > Resonance Skill > Resonance Liberation > Intro Skill',
      recommended_build: "Main DPS — Prioritize Havoc DMG%, Crit Rate/DMG, ATK%. Use Emerald of Genesis sword."
    },
    {
      name: 'Rover (Spectro)', element: 'Spectro', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Rover-Spectro_Card.png'),
      description: 'The protagonist in their Spectro form, channeling radiant light energy to support allies and deal Spectro damage.',
      best_echoes: 'Celestial Light (4pc) — Enhances Spectro DMG for balanced damage. Use Jué as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Support — Build Spectro DMG%, ATK%, Energy Regen. Use Emerald of Genesis sword.'
    },
    {
      name: 'Rover (Aero)', element: 'Aero', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Rover-Aero_Card.png'),
      description: 'The protagonist in their Aero form, wielding wind-infused sword techniques for swift aerial combat.',
      best_echoes: 'Sierra Gale (4pc) — Enhances Aero DMG output. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Aero DMG%, Crit Rate/DMG, ATK%. Use Emerald of Genesis or Blazing Brilliance.'
    },
    {
      name: 'Xiangli Yao', element: 'Electro', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Xiangli_Yao_Card.png'),
      description: 'The genius researcher of the Huaxu Academy. Xiangli Yao commands sophisticated Electro constructs and calculated strikes with his gauntlets.',
      best_echoes: 'Void Thunder (4pc) — Maximizes Electro DMG for his construct-based attacks. Use Tempest Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Forte Circuit > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Electro DMG%, Crit Rate/DMG, ATK%. Use Abyss Surges gauntlets.'
    },
    {
      name: 'Shorekeeper', element: 'Spectro', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Shorekeeper_Card.png'),
      description: 'A mysterious guardian who watches over the Black Shores. Shorekeeper provides tremendous Spectro healing and shielding for the entire team.',
      best_echoes: 'Rejuvenating Glow (4pc) — Maximizes healing and team support. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Support/Healer — Stack HP%, Healing Bonus, Energy Regen. Use Variation rectifier.'
    },
    {
      name: 'Camellya', element: 'Havoc', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Camellya_Card.png'),
      description: 'A dangerous and alluring woman wrapped in thorns and Havoc energy. Camellya fights with graceful yet lethal sword techniques.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Amplifies Havoc DMG for her aggressive playstyle. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Havoc DMG%, Crit Rate/DMG, ATK%. Use Red Spring sword.'
    },
    {
      name: 'Carlotta', element: 'Glacio', weapon: 'Pistols', rarity: 5,
      portrait_url: wikiImg('Carlotta_Card.png'),
      description: 'An elegant aristocrat from a noble family who fights with Glacio-infused dual pistols. Her precise marksmanship freezes enemies in their tracks.',
      best_echoes: 'Freezing Frost (4pc) — Boosts Glacio DMG for her burst damage. Use Lampylumen Myriad as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Resonance Skill > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Glacio DMG%, Crit Rate/DMG, ATK%. Use Static Mist pistols.'
    },
    {
      name: 'Roccia', element: 'Havoc', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Roccia_Card.png'),
      description: 'A creative artist who brings her art to life on the battlefield using Havoc energy and powerful gauntlet strikes.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Enhances Havoc DMG output. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Support — Build Havoc DMG%, ATK%, Crit Rate/DMG. Use Abyss Surges gauntlets.'
    },
    {
      name: 'Phoebe', element: 'Spectro', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Phoebe_Card.png'),
      description: 'A brilliant Spectro Resonator who amplifies team damage with her luminous support abilities and coordinated attacks.',
      best_echoes: 'Celestial Light (4pc) — Boosts Spectro DMG and support capabilities. Use Jué as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Intro Skill > Basic Attack',
      recommended_build: 'Support / Sub-DPS — Build Spectro DMG%, ATK%, Energy Regen. Use Cosmic Ripples rectifier.'
    },
    {
      name: 'Brant', element: 'Fusion', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Brant_Card.png'),
      description: 'A bold and fiery swordsman who channels Fusion energy into scorching blade techniques. His aggressive playstyle overwhelms enemies.',
      best_echoes: 'Molten Rift (4pc) — Maximizes Fusion DMG output. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Fusion DMG%, Crit Rate/DMG, ATK%. Use Blazing Brilliance sword.'
    },
    {
      name: 'Cantarella', element: 'Havoc', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Cantarella_Card.png'),
      description: 'A mysterious figure who wields Havoc energy through her rectifier, applying debilitating effects and controlling the battlefield.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Enhances Havoc DMG for her debuff-oriented kit. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Sub-DPS / Support — Build Havoc DMG%, ATK%, Energy Regen. Use Cosmic Ripples rectifier.'
    },
    {
      name: 'Cartethyia', element: 'Aero', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Cartethyia_Card.png'),
      description: 'An agile sword wielder who commands wind currents through graceful Aero-infused blade work.',
      best_echoes: 'Sierra Gale (4pc) — Boosts Aero DMG for swift sword combos. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Aero DMG%, Crit Rate/DMG, ATK%. Use Emerald of Genesis sword.'
    },
    {
      name: 'Ciaccona', element: 'Spectro', weapon: 'Pistols', rarity: 5,
      portrait_url: wikiImg('Ciaccona_Card.png'),
      description: 'A virtuoso performer who channels Spectro energy through her dual pistols, creating dazzling light shows that decimate enemies.',
      best_echoes: 'Celestial Light (4pc) — Maximizes Spectro DMG output. Use Jué as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Resonance Skill > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Spectro DMG%, Crit Rate/DMG, ATK%. Use Static Mist pistols.'
    },
    {
      name: 'Qiuyuan', element: 'Aero', weapon: 'Sword', rarity: 5,
      portrait_url: wikiImg('Qiuyuan_Card.png'),
      description: 'A refined poet and swordswoman who weaves Aero energy into her elegant blade techniques, creating windborne verses of destruction.',
      best_echoes: 'Sierra Gale (4pc) — Enhances Aero DMG for her poetic combat style. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Aero DMG%, Crit Rate/DMG, ATK%. Use Emerald of Genesis sword.'
    },
    {
      name: 'Zani', element: 'Spectro', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Zani_Card.png'),
      description: 'A radiant fighter who channels Spectro energy through her gauntlets, delivering luminous punches that both heal allies and damage foes.',
      best_echoes: 'Celestial Light (4pc) — Boosts Spectro DMG and support output. Use Jué as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Support / DPS Hybrid — Build Spectro DMG%, ATK%, Healing Bonus. Use Abyss Surges gauntlets.'
    },
    {
      name: 'Phrolova', element: 'Havoc', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Phrolova_Card.png'),
      description: 'A dark and enigmatic Havoc user who manipulates corrupted energy through her rectifier, providing unique team support capabilities.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Enhances Havoc DMG and support. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Support — Build HP%, Havoc DMG%, Energy Regen. Use Variation rectifier.'
    },

    // ─── 4-Star Characters ─────────────────────────────────────────────────
    {
      name: 'Aalto', element: 'Aero', weapon: 'Pistols', rarity: 4,
      portrait_url: wikiImg('Aalto_Card.png'),
      description: 'A charming and crafty information broker who uses Aero-infused pistol shots. Aalto creates mirages to confuse enemies.',
      best_echoes: 'Sierra Gale (4pc) — Boosts Aero DMG for his illusion-based combat. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS — Build Aero DMG%, Crit Rate/DMG, ATK%. Use Thunderbolt pistols.'
    },
    {
      name: 'Baizhi', element: 'Glacio', weapon: 'Rectifier', rarity: 4,
      portrait_url: wikiImg('Baizhi_Card.png'),
      description: 'A dedicated researcher with a small companion named You\'angu. Baizhi provides Glacio healing and support for the team.',
      best_echoes: 'Rejuvenating Glow (4pc) — Enhances healing for team support. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Healer/Support — Build HP%, Healing Bonus, Energy Regen. Use Variation rectifier.'
    },
    {
      name: 'Yangyang', element: 'Aero', weapon: 'Sword', rarity: 4,
      portrait_url: wikiImg('Yangyang_Card.png'),
      description: 'A cheerful and determined member of the Midnight Rangers. Yangyang uses swift Aero sword techniques to protect Jinzhou.',
      best_echoes: 'Sierra Gale (4pc) — Enhances Aero DMG. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Battery — Build Aero DMG%, ATK%, Energy Regen. Use Sword of Night sword.'
    },
    {
      name: 'Chixia', element: 'Fusion', weapon: 'Pistols', rarity: 4,
      portrait_url: wikiImg('Chixia_Card.png'),
      description: 'A hot-headed and enthusiastic Midnight Ranger who dual-wields Fusion pistols. Chixia unleashes rapid fire attacks engulfed in flames.',
      best_echoes: 'Molten Rift (4pc) — Boosts Fusion DMG for her rapid-fire playstyle. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Basic Attack > Resonance Liberation > Forte Circuit > Intro Skill',
      recommended_build: 'DPS — Build Fusion DMG%, ATK%, Crit Rate/DMG. Use Thunderbolt pistols.'
    },
    {
      name: 'Danjin', element: 'Havoc', weapon: 'Sword', rarity: 4,
      portrait_url: wikiImg('Danjin_Card.png'),
      description: 'A fierce warrior who sacrifices her own HP to unleash powerful Havoc sword slashes. Danjin\'s aggressive combat style rewards skilled players.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Amplifies Havoc DMG. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Basic Attack > Resonance Liberation > Intro Skill',
      recommended_build: 'Sub-DPS — Build Havoc DMG%, Crit Rate/DMG, ATK%. Use Emerald of Genesis sword.'
    },
    {
      name: 'Mortefi', element: 'Fusion', weapon: 'Pistols', rarity: 4,
      portrait_url: wikiImg('Mortefi_Card.png'),
      description: 'A fiery scholar and researcher who fights with calculated Fusion pistol shots. Mortefi excels at off-field heavy attack coordination.',
      best_echoes: 'Molten Rift (4pc) — Enhances Fusion DMG for coordinated attacks. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Resonance Skill > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Coord. Attack — Build Fusion DMG%, Crit Rate/DMG, ATK%. Use Thunderbolt pistols.'
    },
    {
      name: 'Sanhua', element: 'Glacio', weapon: 'Sword', rarity: 4,
      portrait_url: wikiImg('Sanhua_Card.png'),
      description: 'A stoic and disciplined warrior who wields a Glacio-infused blade with precision. Sanhua\'s quick-swap burst damage is exceptional.',
      best_echoes: 'Freezing Frost (4pc) — Boosts Glacio DMG for her burst playstyle. Use Lampylumen Myriad as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Quickswap — Build Glacio DMG%, Crit Rate/DMG, ATK%. Use Sword of Night.'
    },
    {
      name: 'Taoqi', element: 'Havoc', weapon: 'Broadblade', rarity: 4,
      portrait_url: wikiImg('Taoqi_Card.png'),
      description: 'A jade merchant who doubles as a powerful shield-tank. Taoqi uses her Havoc broadblade to create protective barriers for the team.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Enhances Havoc DMG while she tanks. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Tank/Support — Build DEF%, Havoc DMG%, Energy Regen. Use Discord broadblade.'
    },
    {
      name: 'Yuanwu', element: 'Electro', weapon: 'Gauntlets', rarity: 4,
      portrait_url: wikiImg('Yuanwu_Card.png'),
      description: 'A laid-back bodyguard who fights with Electro-charged gauntlets. Yuanwu provides shields and coordinated Electro attacks.',
      best_echoes: 'Void Thunder (4pc) — Enhances Electro DMG for coordinated support. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Support — Build DEF%, Electro DMG%, Energy Regen. Use Marcato gauntlets.'
    },
    {
      name: 'Youhu', element: 'Glacio', weapon: 'Gauntlets', rarity: 4,
      portrait_url: wikiImg('Youhu_Card.png'),
      description: 'A spiritual medium who channels Glacio energy through her gauntlets, providing ice-based healing and unique team buffs.',
      best_echoes: 'Rejuvenating Glow (4pc) — Enhances healing output. Use Bell-Borne Geochelone as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Intro Skill > Basic Attack',
      recommended_build: 'Support/Healer — Build HP%, Healing Bonus, Energy Regen. Use Marcato gauntlets.'
    },
    {
      name: 'Lumi', element: 'Electro', weapon: 'Broadblade', rarity: 4,
      portrait_url: wikiImg('Lumi_Card.png'),
      description: 'An energetic Electro broadblade user who channels electric power into sweeping strikes and team-wide buffs.',
      best_echoes: 'Void Thunder (4pc) — Boosts Electro DMG. Use Thundering Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS / Support — Build Electro DMG%, ATK%, Energy Regen. Use Discord broadblade.'
    },
    {
      name: 'Augusta', element: 'Electro', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Augusta_Card.png'),
      description: 'A powerful Electro broadblade wielder with commanding battlefield presence and devastating wide-area lightning attacks.',
      best_echoes: 'Void Thunder (4pc) — Maximizes Electro DMG. Use Tempest Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Forte Circuit > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Electro DMG%, Crit Rate/DMG, ATK%. Use Ages of Harvest broadblade.'
    },
    {
      name: 'Aemeath', element: 'Fusion', weapon: 'Rectifier', rarity: 5,
      portrait_url: wikiImg('Aemeath_Card.png'),
      description: 'A Fusion rectifier user who commands blazing energy with grace. Aemeath delivers powerful ranged Fusion attacks and team support.',
      best_echoes: 'Molten Rift (4pc) — Amplifies Fusion DMG output. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Intro Skill > Basic Attack',
      recommended_build: 'Sub-DPS — Build Fusion DMG%, ATK%, Crit Rate/DMG. Use Cosmic Ripples rectifier.'
    },
    {
      name: 'Buling', element: 'Electro', weapon: 'Rectifier', rarity: 4,
      portrait_url: wikiImg('Buling_Card.png'),
      description: 'A young Electro rectifier wielder who brings shocking energy to the battlefield with playful yet effective combat techniques.',
      best_echoes: 'Void Thunder (4pc) — Enhances Electro DMG for quick attacks. Use Tempest Mephis as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS — Build Electro DMG%, ATK%, Crit Rate/DMG. Use Variation rectifier.'
    },
    {
      name: 'Chisa', element: 'Havoc', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Chisa_Card.png'),
      description: 'A formidable Havoc broadblade user who channels dark energy into crushing strikes, dominating the battlefield with raw power.',
      best_echoes: 'Sun-sinking Eclipse (4pc) — Maximizes Havoc DMG output. Use Dreamless as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Havoc DMG%, Crit Rate/DMG, ATK%. Use Ages of Harvest broadblade.'
    },
    {
      name: 'Galbrena', element: 'Fusion', weapon: 'Pistols', rarity: 5,
      portrait_url: wikiImg('Galbrena_Card.png'),
      description: 'A Fusion pistol wielder who ignites the battlefield with scorching dual-wielded firepower and explosive abilities.',
      best_echoes: 'Molten Rift (4pc) — Boosts Fusion DMG for her explosive playstyle. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Fusion DMG%, Crit Rate/DMG, ATK%. Use Static Mist pistols.'
    },
    {
      name: 'Iuno', element: 'Aero', weapon: 'Gauntlets', rarity: 5,
      portrait_url: wikiImg('Iuno_Card.png'),
      description: 'An Aero gauntlet fighter who harnesses wind currents for devastating aerial combos and team-wide Aero buffs.',
      best_echoes: 'Sierra Gale (4pc) — Enhances Aero DMG for wind-based combat. Use Feilian Beringal as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Forte Circuit > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Support / Sub-DPS — Build Aero DMG%, ATK%, Energy Regen. Use Abyss Surges gauntlets.'
    },
    {
      name: 'Lupa', element: 'Fusion', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Lupa_Card.png'),
      description: 'A fierce Fusion broadblade warrior who channels blazing flames into massive sweeping strikes and fiery combos.',
      best_echoes: 'Molten Rift (4pc) — Maximizes Fusion DMG. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Forte Circuit > Resonance Skill > Resonance Liberation > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Stack Fusion DMG%, Crit Rate/DMG, ATK%. Use Ages of Harvest broadblade.'
    },
    {
      name: 'Lynae', element: 'Spectro', weapon: 'Pistols', rarity: 5,
      portrait_url: wikiImg('Lynae_Card.png'),
      description: 'A Spectro pistol wielder who fires radiant light projectiles, providing both damage and illuminating team buffs.',
      best_echoes: 'Celestial Light (4pc) — Enhances Spectro DMG. Use Jué as 3-cost Echo.',
      skill_priority: 'Resonance Skill > Resonance Liberation > Forte Circuit > Basic Attack > Intro Skill',
      recommended_build: 'Sub-DPS — Build Spectro DMG%, Crit Rate/DMG, ATK%. Use Static Mist pistols.'
    },
    {
      name: 'Mornye', element: 'Fusion', weapon: 'Broadblade', rarity: 5,
      portrait_url: wikiImg('Mornye_Card.png'),
      description: 'A powerful Fusion broadblade wielder who summons infernal flames with each devastating swing of her massive blade.',
      best_echoes: 'Molten Rift (4pc) — Amplifies Fusion DMG for her heavy-hitting style. Use Inferno Rider as 3-cost Echo.',
      skill_priority: 'Resonance Liberation > Forte Circuit > Resonance Skill > Basic Attack > Intro Skill',
      recommended_build: 'Main DPS — Build Fusion DMG%, Crit Rate/DMG, ATK%. Use Ages of Harvest broadblade.'
    },
  ];

  const insertChar = db.prepare(
    "INSERT INTO characters (name, element, weapon, rarity, description, best_echoes, skill_priority, recommended_build, portrait_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );

  for (const c of characters) {
    insertChar.run([c.name, c.element, c.weapon, c.rarity, c.description, c.best_echoes, c.skill_priority, c.recommended_build, c.portrait_url]);
  }
  insertChar.free();

  // ── Seed Polls ─────────────────────────────────────────────────────────────

  const polls = [
    { charName: 'Jiyan', questions: [
      { text: 'Which Echo set is best for Jiyan?', options: ['Sierra Gale (4pc)', 'Lingering Tunes (4pc)', 'Hybrid Mix (2+2)'] },
      { text: 'Best role for Jiyan in team comp?', options: ['Main DPS', 'Sub-DPS', 'Burst Support'] }
    ]},
    { charName: 'Yinlin', questions: [
      { text: 'How do you play Yinlin?', options: ['Quickswap Sub-DPS', 'On-field Main DPS', 'Pure Support'] }
    ]},
    { charName: 'Rover (Havoc)', questions: [
      { text: 'Which Rover build do you prefer?', options: ['Havoc DPS (Sun-sinking Eclipse)', 'Hybrid Build', 'Full Crit Build'] }
    ]},
    { charName: 'Calcharo', questions: [
      { text: 'Best weapon for Calcharo?', options: ['Lustrous Razor', 'Ages of Harvest', 'Verdant Summit'] }
    ]},
    { charName: 'Encore', questions: [
      { text: 'How should Encore be built?', options: ['Full Fusion DPS', 'Balanced DPS/Support', 'Energy Recharge Focus'] }
    ]},
    { charName: 'Jinhsi', questions: [
      { text: 'Which Echo is best for Jinhsi?', options: ['Jué (Spectro)', 'Fallacy of No Return', 'Bell-Borne Geochelone'] },
      { text: 'Best team role for Jinhsi?', options: ['Hypercarry Main DPS', 'Quickswap Burst DPS', 'Spectro Support'] }
    ]},
    { charName: 'Changli', questions: [
      { text: 'Preferred Changli playstyle?', options: ['Aggressive Skill Spam', 'Burst Window Rotation', 'Balanced Combo'] }
    ]},
    { charName: 'Zhezhi', questions: [
      { text: 'Best role for Zhezhi?', options: ['Off-field Sub-DPS', 'Glacio Support', 'Main DPS Carry'] }
    ]},
    { charName: 'Camellya', questions: [
      { text: 'Best Camellya team comp?', options: ['Havoc Hypercarry', 'Quickswap Rotation', 'Dual DPS'] }
    ]},
    { charName: 'Carlotta', questions: [
      { text: 'Carlotta playstyle preference?', options: ['Burst Sniper', 'Sustained DPS', 'Freeze Support'] }
    ]},
    { charName: 'Shorekeeper', questions: [
      { text: 'Best Shorekeeper build focus?', options: ['Max Healing', 'HP Shield Tank', 'Hybrid Support'] }
    ]},
    { charName: 'Xiangli Yao', questions: [
      { text: 'How to build Xiangli Yao?', options: ['Full Electro DPS', 'Quickswap Burst', 'Construct Focused'] }
    ]},
    { charName: 'Verina', questions: [
      { text: 'Verina build priority?', options: ['Full Healing', 'ATK Buffer', 'Hybrid Heal + DMG'] }
    ]},
    { charName: 'Phoebe', questions: [
      { text: 'Best role for Phoebe?', options: ['Spectro Buffer', 'Off-field Sub-DPS', 'Main DPS'] }
    ]},
    { charName: 'Brant', questions: [
      { text: 'How should Brant be played?', options: ['Aggressive Main DPS', 'Quickswap Burst', 'Fusion Support'] }
    ]},
  ];

  const insertPoll = db.prepare("INSERT INTO poll_questions (character_id, question_text) VALUES (?, ?)");
  const insertOption = db.prepare("INSERT INTO poll_options (poll_id, option_text, votes) VALUES (?, ?, ?)");

  for (const p of polls) {
    const charRow = db.exec("SELECT id FROM characters WHERE name = '" + p.charName.replace(/'/g, "''") + "'");
    if (charRow.length === 0 || charRow[0].values.length === 0) continue;
    const charId = charRow[0].values[0][0];

    for (const q of p.questions) {
      insertPoll.run([charId, q.text]);
      const pollIdResult = db.exec("SELECT last_insert_rowid()");
      const pollId = pollIdResult[0].values[0][0];

      for (const opt of q.options) {
        const initialVotes = Math.floor(Math.random() * 120) + 10;
        insertOption.run([pollId, opt, initialVotes]);
      }
    }
  }

  insertPoll.free();
  insertOption.free();

  // ── Save to disk ───────────────────────────────────────────────────────────
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);

  console.log('✅ Database initialized successfully!');
  console.log(`   Characters seeded: ${characters.length}`);
  console.log(`   Polls seeded: ${polls.reduce((sum, p) => sum + p.questions.length, 0)}`);

  db.close();
}

init().catch(err => {
  console.error('❌ Database init failed:', err);
  process.exit(1);
});
