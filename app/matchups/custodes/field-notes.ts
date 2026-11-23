const base = 'https://wahapedia.ru/wh40k11ed/';
export const sources = {
  custodes: base + 'factions/adeptus-custodes/',
  daemons: base + 'factions/chaos-daemons/',
  core: base + 'the-rules/core-rules/',
  mission: base + 'the-rules/warhammer-event-companion/',
};

export const unitNotes: Record<string, string[]> = {
  'trajann-valoris': [
    'Deep Strike, 5+ Feel No Pain and Aquila Commander (+1 CP each round while he is Warlord). His 6″ aura gives eligible Custodes rerolls of hit and wound rolls of 1. Vehicles are excluded.',
    'Moment Shackle once per battle, declared at the start of a phase. Choose +3 axe attacks or a 3+ invulnerable save for Trajann for that phase.',
  ],
  'allarus-custodians': [
    'Deep Strike. Slayer of Tyrants gives +1 to melee wound rolls against targets with higher Toughness. That includes your Greater Daemons. Vexilla adds 1 OC to the unit and lets it ignore Leadership modifiers.',
    'Lions lets unengaged Terminators leave at the end of your Fight phase. Keep late-game screen coverage even after the Allarus have committed elsewhere.',
  ],
  'caladius-annihilator-grav-tank': [
    'Deep Strike, Damaged 5, Deadly Demise D3. Against Monsters and Vehicles it can reroll one hit, one wound and one damage roll. The carronade also has Lethal Hits against those targets.',
    'This is the priority ranged threat to your Monsters. Ask whether it starts on the table before choosing which lane is safe.',
  ],
  'contemptor-galatus-dreadnought': [
    'Damaged 4, Deadly Demise D3. High-Strength attacks (S greater than its T) take −1 to wound.',
    'Memento Moritoi makes the equipped melee Warblade 9 attacks at S11 and D4. The ranged Warblade stays at its printed profile. Its melee Sustained Hits applies against targets other than Monsters and Vehicles.',
  ],
  'telemon-heavy-dreadnought': [
    'Damaged 5, Deadly Demise D3. Guardian Eternal reduces incoming ranged damage by 1. Augury Uplink gives a 5+ Feel No Pain.',
    'Two projector copies each use the displayed profile. The dual fists are S14, D4 and Twin-linked. Consider winning another objective while the Telemon holds its lane.',
  ],
  'venatari-with-verutum-lances': [
    'Deep Strike. Take Wing lets the unengaged unit leave at the end of your Fight phase. Swift Ruin gives a separate discounted Rapid Ingress, even if another unit uses it.',
    'Once per battle at the start of any phase, the mine targets an enemy within 3″. On 2+ it deals D3 mortal wounds, or 2D3 to a Monster or Vehicle. The melee lance wounds better on the charge and has Precision.',
  ],
  'prosecutor-squad': [
    'OC2 each. In their Shooting phase they can tag one visible unit within 18″ as detected, extending its detection range by 3″. Their boltguns have Anti-Psyker 4+.',
    'Psychic Null shelters nearby Custodes from Psychic attacks. Remove the Sisters before committing the Lord of Change’s fire into a protected target when possible.',
  ],
  'witchseeker-squad': [
    'Scouts 7″. After shooting, one enemy they hit must test Battle-shock, at −1 if it has the Psyker keyword. Their flamers have Anti-Psyker 4+, Blast 1 and Torrent.',
    'Treat their Scout move as an early screen and respect their 12″ weapons. They also supply Psychic Null.',
  ],
  'be-lakor': [
    'Stealth, Deep Strike, Deadly Demise D6. Dark Master projects a 6″ area of Shadow regardless of the Shadow Form selected. As Warlord, Be’lakor starts on the board in this plan.',
    'Choose one form each round. Wreathed limits ranged targeting of friendly Daemons within 6″ to attackers within 18″. Shadow Lord grants hit rerolls of 1 within 6″. Pall forces tests on depleted enemies within 9″ in their Battle-shock step and heals Be’lakor when nearby enemies fail.',
    'At 1–7 wounds he takes −1 to hit, subject to applicable weapon rules.',
  ],
  'lord-of-change': [
    'Deep Strike, Deadly Demise D6. Friendly Tzeentch Daemons within 6″ are in Shadow and get +1 Strength on ranged attacks. That includes the Lord of Change itself.',
    'Everstave adds +2 S and +6″ range in Shadow (+1 S and +3″ otherwise), separate from the aura. With both buffs the rod is 24″ S11 and Bolt of Change is 24″ S12. Master of Magicks gives the Bolt a choice of Ignores Cover, Lethal Hits or Sustained Hits D3 for that Shooting phase.',
    'Both equipped guns are Psychic. At 1–7 wounds the datasheet applies −1 to hit. Check the Psychic weapon rule when resolving the shot.',
  ],
  'plaguebearers': [
    'Deep Strike. Equipped icon gives Leadership 6+ and instrument gives +1 to charge. The Great Unclean One’s aura raises them to T6 within 6″.',
    'At the end of your Command phase they can secure an objective they already control and are in range of. Keep the home objective screened even after it is secured.',
  ],
  'flamers': [
    'Deep Strike. Can shoot after falling back. Their ranged weapon is Psychic and Torrent. Clearing Sisters can take more effort than the save profile suggests because of their 3+ Feel No Pain against Psychic attacks.',
  ],
  'screamers': [
    'Deep Strike. M14″, with Anti-Monster and Anti-Vehicle 4+ in melee. After a Normal move they can pick one enemy they flew over and roll one die per Screamer, each 4+ dealing one mortal wound.',
    'Use their reach for an open scoring lane or to block a landing. Leave a route for them to escape the Venatari.',
  ],
  'flesh-hounds': [
    'Deep Strike. A 3+ Feel No Pain against Psychic attacks. Only the Gore Hound carries the burning roar.',
    'At the end of the enemy turn unengaged Hounds can pick themselves up for free. Use them first as a screen or late-scoring piece and keep Realm of Chaos available for another unit.',
  ],
  'skarbrand': [
    'Deep Strike, Deadly Demise D6. Can Advance and charge. Nearby Khorne Daemons within 6″ gain Shadow and +1 melee attack per weapon. His own strike rises to 9 attacks in the aura, then 11 while on 1–7 wounds.',
    'Use strike against dreads, the tank or Allarus. Check which target can be reached without offering Trajann a countercharge.',
  ],
  'great-unclean-one': [
    'Deep Strike, Deadly Demise D6. Endless Gift gives 5+ Feel No Pain. Nearby Nurgle Daemons within 6″ gain Shadow and +1 Toughness, including the GUO itself (T13).',
    'At the end of your Movement phase pick one enemy unit within 12″ for −1 Toughness until the start of your next Movement phase. Choose it after arrivals and before shooting. The GUO takes −1 to hit at 1–7 wounds.',
  ],
  'bloodcrushers': [
    'Deep Strike. Equipped icon gives Leadership 6+, and the instrument gives +1 to charge while its bearer lives.',
    'After a charge choose one engaged enemy and roll a die for each model in the unit, including the Skullmaster. Each 4+ deals D3 mortals. A full attached unit rolls seven dice, for seven mortal wounds on average before applicable Feel No Pain.',
  ],
  'skullmaster': [
    'Deep Strike. After the attached unit charges, each engaged enemy tests Battle-shock and the unit’s horns gain Devastating Wounds through the end of that turn.',
    'Use Skarbrand’s Khorne aura if the whole landing and charge fit. Horns retain Lance and Extra Attacks, and they get the extra melee attack from Skarbrand.',
  ],
};

export const custodesRules = [
  ['Martial Ka’tah', 'Ask which units are readied and mark when each spends its stance. Solar Watch Calistus adds 2″ to its move and can move through models, with legal endpoints still required. Rendax adds Lethal Hits against Monsters and Vehicles. Kaptaris makes melee attacks against the unit −1 to hit. Salvus ignores BS, hit and wound modifiers for shooting. Dacatarai rerolls melee hit rolls of 1 against non-Monsters and non-Vehicles. Conservai lets engaged or shocked units start actions and lets them shoot after starting one.'],
  ['Solar Watch', 'Units can charge after falling back. At Spear’s Length (1 CP) also restores shooting for a falling-back unit. Inexorable (1 CP) ignores movement, advance and charge modifiers. Gravimetric Grenade (1 CP) picks a visible enemy within 12″ of an unengaged Custodes unit at the start of your Charge phase and applies −1 to that enemy’s charge rolls.'],
  ['Lions of the Emperor', 'On Gilded Wings picks up unengaged Terminators at the end of your Fight phase. Unleash the Lions (1 CP) splits a multi-model Terminator unit into singles in their Command phase. Fury of the Emperor (1 CP) gives Terminators +2 to charge after they arrive. Vigil Unending (2 CP) reduces incoming damage by 1 for one attacking unit in shooting or melee.'],
  ['Might of the Moritoi', 'Full-strength dreads get +2 OC (Telemon 6, Galatus 5). Once damaged below starting strength they reroll hits of 1, and below half-strength they also reroll wounds of 1. A wound on a fresh dread can change the objective math. Unceasing Onslaught (1 CP) gives a dread Advance-and-charge and Assault. Unstoppable Momentum (1 CP) grants Mobile for a move or charge, so trace the route through ruins. Honoured Interred (1 CP) grants a hit-reroll-of-1 aura within 6″.'],
  ['Aegis and Psychic Null', 'Aegis gives 5+ Feel No Pain against mortal wounds. Sisters have 3+ Feel No Pain against Psychic attacks and project a 6″ aura giving friendly Custodes 5+ Feel No Pain against Psychic attacks. Prioritize non-Psychic attacks into Sisters when available. Check what caused the mortal wounds before rolling any Feel No Pain.'],
] as const;

export const daemonRules = [
  ['Shadow of Chaos', 'Your deployment zone always qualifies. Recheck at the start of each phase. Controlling at least half the objectives in No Man’s Land or the enemy zone adds that area for the phase, provided that area has objectives. Be’lakor extends a 6″ area. Greater Daemons and Corrupt Realspace add their own coverage.'],
  ['Warp Rifts', 'Normal 11th-edition Deep Strike is more than 8″ away. Place the whole arriving unit wholly in Shadow or wholly within 6″ of a listed same-god Greater Daemon to use the more-than-6″ placement. Be’lakor’s on-board Shadow can serve every god. Place Skarbrand first if using his aura as the Bloodcrusher landing point.'],
  ['Battle-shock', 'Daemons in Shadow get +1 on their tests and successful rolls can heal D3 or return up to D3 Battleline models. Enemies in your Shadow or within 6″ of the listed Greater Daemons receive −1 on tests and take D3 mortals on failure. Losing OC can win the point before melee damage is resolved.'],
  ['The Realm of Chaos · 1 CP', 'End of the enemy turn. Pick up two unengaged Daemon units in Shadow, or one unengaged unit outside it. They must ingress in your next Movement phase, even on your first turn. Deployment reserves and this reposition have different timing.'],
  ['Denizens of the Warp · 1 CP', 'Your Movement phase only. An arriving Deep Strike unit can land more than 6″ away without the usual Warp Rifts setup. Useful when the Sisters block your Shadow landing lane.'],
  ['Corrupt Realspace · 1 CP', 'Start of either Command phase. Pick a friendly unit in range of an objective you control. The marker stays controlled until the opponent controls it at a start or end of turn and projects Shadow within 6″ while corrupted and controlled.'],
  ['Warp Surge · 1 CP', 'Your Charge phase. Give a unit in Shadow permission to charge after Advancing. Skarbrand already has that permission.'],
  ['Draught of Terror · 1 CP', 'Your Shooting or either Fight phase. One unit still to shoot or fight improves weapon AP by 1 for the phase and can reroll wounds against Battle-shocked targets. Speak the target and timing before rolling.'],
  ['Daemonic Invulnerability · 1 CP', 'In the opponent’s Shooting phase, after an enemy selects targets, one targeted Daemon unit rerolls invulnerable saves of 1 for the phase. Save it for a meaningful volley.'],
] as const;
