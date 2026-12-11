# Sources and gaps (compiled 2026-12-10)

## Ceremony / date
- Official site https://thegameawards.com/ (title "The Game Awards - December 10, 2026"; "7:30P ET / 4:30P PT / 12:30A GMT"). `showStart` = 2026-12-10T19:30:00-05:00 (the site states 7:30 pm ET; the offset is my conversion of ET in December to -05:00).
- Wikipedia https://en.wikipedia.org/wiki/The_Game_Awards_2026 : Peacock Theater, Los Angeles; Opening Act preshow.

## Nominee list (all pages confirmed to be the 2026 ceremony; nominees announced 2026-11-17)
The official nominees page could not be read: https://thegameawards.com/nominees is behind a Cloudflare challenge for scripts and, once loaded in a real browser, redirects to the home page on show day (same for /categories and /news). So the official list itself was NOT directly read. Instead:
1. Gematsu https://www.gematsu.com/2026/11/the-game-awards-2026-nominees-announced : 30 categories, category order used for data.js (after Game of the Year, which I put first).
2. Dexerto https://www.dexerto.com/gaming/the-game-awards-2026-3428374 : same 30 categories and entries.
3. GamesBeat https://gamesbeat.com/the-game-awards-lists-all-of-its-2026-nominees-yes-gta-vi-made-the-cut/ : same 30 categories plus developer/publisher credits (used for subtitles; developers cross-checked against Steam store data where the game is on Steam) and the User Creation source games.
4. Wikipedia The Game Awards 2026 : same lists; also supplied Best Performance characters (Grace Ashcroft, Wolverine / James Howlett, Lucia Caminos, James Bond, Arjun Devraj), esports athletes' full names, and the Players' Voice finalists.
All four agree on every category and entry count: Game of the Year, Action/Adventure, Games for Impact, Multiplayer and Esports Team have 6; the rest have 5.

### Players' Voice (31st category, my addition)
Fan-voted award announced separately (30 nominees on Nov 30, narrowed in rounds). Final five: Grand Theft Auto VI, PRAGMATA, Resident Evil Requiem, The Legend of Zelda: Ocarina of Time, Wuthering Waves. Sources: Wikipedia (above) and KitGuru https://www.kitguru.net/gaming/mustafa-mahmoud/the-final-round-of-voting-for-tgas-players-voice-award-is-now-live/ . The main outlet lists do not include it. Delete the last category in data.js if you do not want it.

### Where sources disagreed (resolved as noted)
- "Grand Theft Auto VI" (Gematsu/GamesBeat/Wikipedia) vs "Grand Theft Auto 6" (Dexerto): used VI.
- "The Witcher IV" (Gematsu, Wikipedia) vs "The Witcher 4": used IV. "Helldivers II" vs "Helldivers 2": used 2 (Steam title). "Mewgenics!" (Gematsu) vs "Mewgenics" (others, Steam): used without "!". "TTK" (Gematsu) vs "TTK Testing" (others): used TTK Testing.
- "Angela Sant'albo" (Gematsu typo) vs Sant'Albano (all others): used Sant'Albano.
- Category "Best Score and Music": GamesBeat adds "Leveled up by Spotify"; omitted.
- Control Resonant publisher: GamesBeat says Remedy/Annapurna, Steam lists Remedy as publisher; used the GamesBeat credit.
- Category descriptions: none available (official page unreadable), so all `description` are ''.
- Category order beyond Game of the Year follows Gematsu, not verified against the official site.

## Images
- Steam (cover = library 600x900 capsule from store_item_assets via IStoreBrowseService/GetItems; background = library_hero 1920x620; logo = legacy `cdn.cloudflare.steamstatic.com/steam/apps/<id>/logo.png`, which only exists for some apps). App ids were found with storesearch and the returned title and developer checked against the nominee. Steam apps used: 007 First Light 3768760, CONTROL Resonant 3669870, Phantom Blade Zero 4115450, Resident Evil Requiem 3764200, PRAGMATA 3357650, Blood of Dawnwalker 3751260, MOUSE 2416450, Ace Combat 8 2288340, Mixtape 2582320, SW Galactic Racer 4078430, AC Black Flag Resynced 3751950, Forza Horizon 6 2483190, Gears E-Day 3010850, Big Walk 1478500, Cairn 1588550, Forever Ago 1215940, LiS Reunion 2624870, lily's world XD 3195580, ARC Raiders 1808500, FFXIV 39210, No Man's Sky 275850, Witcher 3 292030 (Steam title "Remastered"), Crimson Desert 3321460 (Steam title "Crimson Desert Enhanced"), Helldivers 2 553850, Warframe 230410, Denshattack! 2524850, Mewgenics 686060, Mina 1875580, Dressmaker 4019220, Esoteric Ebb 2057760, REPLACED 1663850, Silver Pines 2333000, Arknights: Endfield 4732690, NTE 4508340, Where Winds Meet 3564740, Forefront 2981220, Into the Radius 2 2307350, Little Nightmares VR 2482940, TMNT Empire City 3713650, Thief VR 2800080, Onimusha 2638890, FF Resonance 3259780, MH Stories 3 2852190, Trails 2nd Chapter 4225980, Avatar Legends 2424420, Invincible VS 2353060, Marvel Tokon 3787240, MHA All's Justice 2362050, LEGO Batman 2215200, Planet Zoo 2 3219030, Slay the Spire 2 2868840, SW Zero Company 2075800, EA FC 27 4080220, Screamer 2814990, CoD MW4 4435490, Marathon 3065800, Meccha Chameleon 4704690, Fable 2769570, FF VII Revelation 4354570, RE Veronica 4824610, Counter-Strike 2 730, Dota 2 570, Wuthering Waves 3513350, Baldur's Gate 3 1086940, GTA V 271590.
  (Steam `2x` cover files are not served for these apps; covers are 600x900.)
- Rockstar https://www.rockstargames.com/VI (og image) : GTA VI.
- PlayStation.com og images (1024x1024 key art): Marvel's Wolverine, Saros, God of War Laufey.
- Nintendo eShop og images (2000x1125 key art, carry a small Switch 2 corner badge on some): Zelda Ocarina of Time, Yoshi, Switch Sports Resort, Rhythm Heaven Groove, Fire Emblem Fortune's Weave, Pokemon Pokopia, Pokemon Champions, Orbitals.
- Others: monsterhunteroutlanders.com (MH Outlanders), thewitcher.com (Witcher IV), Riot 2XKO and League sites (2XKO, LoL), mobilelegends.com (MLBB), mortalkombatmovie.com (Mortal Kombat II), Wikimedia Commons logos (Fortnite, VALORANT, Roblox, Gen.G, LOUD, Team Spirit, Team Falcons, Team Vitality; dark logos were flattened onto a light tile so they show on dark backgrounds).
- Wikipedia infobox art (low resolution): Cyberpunk: Edgerunners 2, Fallout season 2, Resident Evil (2026 film), The Super Mario Galaxy Movie posters.
- People: Wikimedia Commons photos for Liam McIntyre, Patrick Gibson, Rahul Kohli, Chovy, donk, ZywOo, iShowSpeed, CDawg(VA), OhnePixel, Cellbit; Liquipedia (erde https://liquipedia.net/valorant/Erde, Yatoro https://liquipedia.net/dota2/Yatoro; names matched to the nominee full names); Twitch channel avatar for LilSimsie; PCGamesN interview article image for Angela Sant'Albano.
- Create Aeronautics: Modrinth gallery screenshot (https://modrinth.com/mod/create-aeronautics).

## Gaps and weak spots
- Manni L. Perez: no verified photo found (no Wikipedia/Wikidata image; Rockstar has not published a cast portrait). image is null.
- Angela Sant'Albano: headshot is the lead image of a PCGamesN interview with her; not independently verified as a headshot, cropped to a square.
- Proxy art (the nominee itself has no findable artwork; subtitle names the host game): A Dream of Silence: Revamped (Baldur's Gate 3 cover), Nopixel V (GTA V cover), Star Wars Droid Tycoon (Fortnite logo), TTK Testing (Roblox logo). Create Aeronautics uses a real mod screenshot.
- Orbitals: not on Steam (Switch 2 game); art from Nintendo eShop.
- No transparent title logo for most games: Steam logo.png only exists for older app ids (newer hashed apps expose no logo asset through the API); non-Steam games have none. `logo` is null where absent. Backgrounds exist only for Steam games.
- Low resolution (<600px short side): Cyberpunk: Edgerunners 2 (283x354), Fallout S2 (250x370), Resident Evil film (260x385), Super Mario Galaxy Movie (260x385), OhnePixel (331x441), Chovy (542x639), Cellbit (655x590, photo is of him with a dog), League of Legends (837x469 art), Mobile Legends (600x315 logo art).
- Esports/creator subtitle lines for creators are empty (no verified detail fetched).

## Image updates (2026-12-10, late)
- Grand Theft Auto VI cover: official cover art revealed by Rockstar 2026-06-18, 1920x2124 original as published by Game Informer (https://www.gameinformer.com/2026/06/18/grand-theft-auto-vi-pre-order-date-and-cover-art-revealed), resized to 1200 wide. The wide Rockstar og image is kept as grand-theft-auto-vi-wide.jpg and used only for Manni L. Perez.
- The Legend of Zelda: Ocarina of Time: official Switch 2 package art, 632x1024, from Nintendo's product page https://www.nintendo.com/ph/games/switch2/aa9ja/index.html (img/package.png), flattened onto the page background colour.
