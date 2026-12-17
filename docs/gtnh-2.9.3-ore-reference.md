# GTNH 2.9.3 Ore Reference (pinned)

> **Game version**: GregTech: New Horizons **2.9.3**
> **Upstream source commit**: [`98f5fee`](https://github.com/GTNewHorizons/GT5-Unofficial/tree/98f5fee) (GTNewHorizons/GT5-Unofficial, master == release 2.9.3)
> **Extracted**: 2026-12-17
> **Sources**: upstream Java at 98f5fee — `gregtech/api/enums/OreMixes.java` (§1), `gregtech/api/enums/SmallOres.java` (§2), `gregtech/api/enums/Element.java` (§4); research backup `docs/gtnh-research/gtnh-ores-and-alloys.html` embedded DATA JSON — `produces` (§3.1, 178 recipes), `uses` (§3.2, 133 entries), `veins` (§3.3, 269 backup vein-name entries cross-checked against §1).
> **Purpose**: source of truth for every GTNH-derived value authored in `src/content/mining.ts` vein content (feature 025-gtnh-ore-deposits, FR-009/FR-010). Edit this file directly to correct values; §5 adaptation notes record every game-specific divergence.

---

## 1. Ore Veins (OreMixes.java — 122 veins)

GTNH vein model: each vein has a spawn `weight`, `density`, `size`, world `heightRange` (Y-band), dimension list, and a **4-slot material mix** — `primary` (dominant body), `secondary`, `inBetween`, `sporadic` (rare finds). Material cells show the GT material name (Materials.* prefix stripped).

| Vein | Weight | Density | Size | Y-range | Primary | Secondary | In-between | Sporadic | Dims |
|---|---|---|---|---|---|---|---|---|---|
| Naquadah | 30 | 4 | 32 | 10–90 | Naquadah | Naquadah | Naquadah | NaquadahEnriched | EndAsteroids, Maahes, Asteroids, BarnardE +9 |
| LigniteCoal | 160 | 7 | 32 | 80–210 | Lignite | Lignite | Lignite | Coal | OW, BarnardC |
| Coal | 80 | 5 | 32 | 30–80 | Coal | Coal | Coal | Lignite | OW, TWILIGHT_FOREST |
| Magnetite | 160 | 2 | 32 | 60–180 | Magnetite | Magnetite | Iron | VanadiumMagnetite | OW, TWILIGHT_FOREST, Seth, BarnardE +5 |
| Gold | 160 | 2 | 32 | 30–60 | Magnetite | Magnetite | VanadiumMagnetite | Gold | OW, THE_END, TWILIGHT_FOREST, EndAsteroids +10 |
| Iron | 120 | 3 | 24 | 10–40 | BrownLimonite | YellowLimonite | BandedIron | Malachite | OW, NETHER, TWILIGHT_FOREST, Mars +6 |
| Cassiterite | 50 | 4 | 24 | 60–220 | Tin | Tin | Cassiterite | Tin | EndAsteroids, MehenBelt, Seth, Moon +7 |
| Tetrahedrite | 70 | 3 | 24 | 80–120 | Tetrahedrite | Tetrahedrite | Copper | Stibnite | NETHER, THE_END, EndAsteroids, Asteroids +8 |
| NetherQuartz | 80 | 4 | 24 | 40–80 | NetherQuartz | NetherQuartz | NetherQuartz | Quartzite | NETHER, Neper, CentauriBb |
| Sulfur | 100 | 4 | 24 | 5–20 | Sulfur | Sulfur | Pyrite | Sphalerite | NETHER, Anubis, Mars, CentauriBb +4 |
| Copper | 80 | 3 | 24 | 5–60 | Chalcopyrite | Iron | Pyrite | Copper | EndAsteroids, Moon, BarnardE, BarnardF +7 |
| Bauxite | 80 | 3 | 24 | 10–80 | Bauxite | Ilmenite | Aluminium | Ilmenite | Seth, Moon, Asteroids, Ganymede +9 |
| Salts | 50 | 2 | 24 | 50–70 | RockSalt | Salt | Lepidolite | Spodumene | OW, TWILIGHT_FOREST, Mars, BarnardC +1 |
| Redstone | 60 | 2 | 24 | 5–40 | Redstone | Redstone | Ruby | Cinnabar | OW, NETHER, Mars, BarnardF +6 |
| Soapstone | 40 | 2 | 16 | 20–50 | Soapstone | Talc | Glauconite | Pentlandite | OW, TWILIGHT_FOREST, Anubis, Maahes +1 |
| Nickel | 40 | 2 | 16 | 10–40 | Garnierite | Nickel | Cobaltite | Pentlandite | THE_END, TWILIGHT_FOREST, EndAsteroids, MehenBelt +7 |
| Platinum | 5 | 2 | 16 | 40–50 | Cooperite | Palladium | Platinum | Iridium | EndAsteroids, Asteroids, Maahes, MehenBelt |
| Pitchblende | 40 | 2 | 16 | 30–60 | Pitchblende | Pitchblende | Uraninite | Uraninite | Mars, BarnardF, CentauriBb, Haumea +7 |
| Monazite | 30 | 2 | 16 | 20–40 | Bastnasite | Bastnasite | Monazite | Neodymium | Seth, Moon, BarnardF, Callisto +8 |
| Molybdenum | 5 | 2 | 16 | 20–50 | Wulfenite | Molybdenite | Molybdenum | Powellite | NETHER, THE_END, TWILIGHT_FOREST, EndAsteroids +8 |
| Tungstate | 10 | 2 | 16 | 20–60 | Scheelite | Scheelite | Tungstate | Lithium | EndAsteroids, Asteroids, Mars, Callisto +10 |
| Sapphire | 60 | 2 | 16 | 10–25 | Almandine | Pyrope | Sapphire | GreenSapphire | TWILIGHT_FOREST, Horus |
| Manganese | 20 | 2 | 16 | 20–30 | Grossular | Spessartine | Pyrolusite | Tantalite | OW, NETHER, EndAsteroids, BarnardE +7 |
| Quartz | 20 | 2 | 16 | 80–120 | Quartzite | Barite | CertusQuartz | CertusQuartz | NETHER, Neper |
| Diamond | 40 | 1 | 16 | 5–20 | Graphite | Graphite | Diamond | Coal | BarnardF, Ganymede, KuiperBelt, Mercury +7 |
| Olivine | 60 | 2 | 16 | 10–25 | Bentonite | Magnesite | Olivine | Glauconite | TWILIGHT_FOREST, EndAsteroids, Anubis, MehenBelt +4 |
| Apatite | 60 | 2 | 16 | 40–60 | Apatite | Apatite | TricalciumPhosphate | Pyrochlore | TcetiE, OW, TWILIGHT_FOREST |
| Galena | 40 | 4 | 16 | 5–45 | Galena | Galena | Silver | Lead | Moon, Mars, Ganymede, Oberon +3 |
| Lapis | 40 | 4 | 16 | 20–50 | Lazurite | Sodalite | Lapis | Calcite | OW, TWILIGHT_FOREST, EndAsteroids, MehenBelt +4 |
| Beryllium | 30 | 2 | 16 | 5–30 | Beryllium | Beryllium | Emerald | Thorium | NETHER, THE_END, EndAsteroids, Mars +8 |
| Uranium | 20 | 2 | 16 | 20–30 | Uraninite | Uraninite | Uranium | Uranium | MehenBelt, BarnardE, Ceres, Deimos +7 |
| OilSand | 40 | 5 | 16 | 50–80 | Oilsands | Oilsands | Oilsands | Oilsands | OW, BarnardC, TcetiE |
| Neutronium | 10 | 2 | 16 | 5–30 | Neutronium | Adamantium | Naquadah | Titanium | Maahes, MehenBelt, BarnardE, BarnardF +7 |
| AquaIgnis | 16 | 2 | 16 | 5–20 | InfusedWater | InfusedFire | Amber | Cinnabar | Neper, TWILIGHT_FOREST |
| TerraAer | 16 | 2 | 16 | 5–20 | InfusedEarth | InfusedAir | Amber | Cinnabar | Neper, TWILIGHT_FOREST |
| PerditioOrdo | 16 | 2 | 16 | 5–20 | InfusedEntropy | InfusedOrder | Amber | Cinnabar | TWILIGHT_FOREST, Neper |
| CopperTin | 80 | 3 | 24 | 80–200 | Chalcopyrite | Vermiculite | Cassiterite | Alunite | OW |
| TitaniumChrome | 16 | 2 | 16 | 10–70 | Ilmenite | Chromite | Uvarovite | Perlite | MehenBelt, Moon, Asteroids, Callisto +7 |
| MineralSand | 80 | 3 | 24 | 50–60 | BasalticMineralSand | GraniticMineralSand | FullersEarth | Gypsum | OW, Anubis, Maahes, BarnardC +1 |
| GarnetTin | 80 | 3 | 24 | 50–60 | CassiteriteSand | GarnetSand | Asbestos | Diatomite | OW, CentauriBb, DimensionDef.Europa |
| KaoliniteZeolite | 60 | 4 | 16 | 50–70 | Kaolinite | Zeolite | FullersEarth | GlauconiteSand | OW, Neper, TcetiE |
| Mica | 20 | 2 | 16 | 20–40 | Kyanite | Mica | Cassiterite | Pollucite | Anubis, Neper, BarnardC, OW |
| Dolomite | 40 | 4 | 24 | 150–200 | Dolomite | Wollastonite | Trona | Andradite | OW, Anubis, Neper |
| PlatinumChrome | 10 | 2 | 16 | 5–30 | Platinum | Chrome | Cooperite | Palladium | Asteroids, MehenBelt, Seth, Callisto +7 |
| IridiumMytryl | 10 | 2 | 16 | 15–40 | Nickel | Iridium | Palladium | Mithril | MehenBelt, Seth, Enceladus, Io +6 |
| Osmium | 10 | 2 | 16 | 5–30 | Nickel | Osmium | Iridium | Nickel | MehenBelt, Seth, BarnardC, Enceladus +6 |
| SaltPeterElectrotine | 40 | 3 | 16 | 5–45 | Saltpeter | Diatomite | Electrotine | Alunite | NETHER, CentauriBb, Ceres |
| Desh | 30 | 2 | 16 | 5–40 | Desh | Desh | Scheelite | Tungstate | Anubis, Mars, Miranda |
| Draconium | 40 | 1 | 16 | 20–40 | Draconium | Electrotine | Jade | Vinteum | Horus, Seth, Deimos, Mercury +2 |
| Quantium | 30 | 3 | 24 | 5–25 | Quantium | Amethyst | Rutile | Ardite | Horus, Maahes, Venus |
| CallistoIce | 40 | 2 | 16 | 40–60 | CallistoIce | Topaz | BlueTopaz | Alduorite | Anubis, Maahes, Callisto |
| Mytryl | 40 | 2 | 16 | 10–30 | Mytryl | Jasper | Ceruclase | Vulcanite | Anubis, Horus, Io |
| Ledox | 30 | 2 | 24 | 55–65 | Ledox | Opal | Orikalkum | Rubracium | Horus, Enceladus, DimensionDef.Europa |
| Oriharukon | 40 | 2 | 16 | 30–60 | Oriharukon | Tanzanite | Vyroxeres | Mirabilite | Horus, Deimos, Phobos |
| BlackPlutonium | 40 | 2 | 24 | 5–25 | BlackPlutonium | GarnetRed | GarnetYellow | Borax | Horus, BarnardC, CentauriBb, MakeMake +2 |
| InfusedGold | 30 | 2 | 16 | 15–40 | Gold | Gold | InfusedGold | Platinum | BarnardE, Haumea, Io, Proteus +2 |
| Niobium | 60 | 2 | 24 | 5–30 | Niobium | Yttrium | Gallium | Gallium | BarnardF, MakeMake, Triton, VegaB |
| TungstenIrons | 16 | 2 | 30 | 5–25 | Tungsten | Silicon | DeepIron | ShadowIron | Neper, BarnardC, BarnardE, BarnardF +4 |
| UraniumGTNH | 60 | 2 | 24 | 10–30 | Thorium | Uranium | Plutonium241 | Uranium235 | BarnardE, BarnardF, Haumea, Pluto +2 |
| VanadiumGold | 60 | 2 | 24 | 10–50 | Vanadium | Magnetite | Gold | Chrome | Maahes, BarnardF, Enceladus, MakeMake +2 |
| NetherStar | 60 | 2 | 24 | 20–60 | GarnetSand | NetherStar | GarnetRed | GarnetYellow | Horus, BarnardE, Haumea, TcetiE +1 |
| Garnet | 40 | 2 | 16 | 10–30 | GarnetRed | GarnetYellow | Chrysotile | Realgar | Horus, BarnardF, MakeMake, VegaB |
| RareEarth | 40 | 2 | 24 | 30–60 | Cadmium | Caesium | Lanthanum | Cerium | BarnardE, BarnardF, CentauriBb, VegaB |
| RichNuclear | 5 | 2 | 8 | 5–40 | Uranium | Plutonium | Thorium | Thorium | Callisto, Ceres, Ganymede, Io |
| HeavyPentele | 60 | 5 | 32 | 40–60 | Arsenic | Bismuth | Antimony | Antimony | Neper, Mars, BarnardC, Mercury +3 |
| Europa | 110 | 4 | 24 | 55–65 | Magnesite | BandedIron | Sulfur | Opal | Horus, DimensionDef.Europa, TcetiE |
| EuropaCore | 5 | 2 | 16 | 5–15 | Chrome | Tungstate | Molybdenum | Manganese | Maahes, DimensionDef.Europa, TcetiE |
| SecondLanthanid | 10 | 3 | 24 | 10–40 | Samarium | Neodymium | Tartarite | Tartarite | Seth, BarnardC, CentauriBb |
| QuartzSpace | 20 | 3 | 16 | 40–80 | Quartzite | Barite | CertusQuartz | CertusQuartz | Horus, Moon, Mars, CentauriBb +5 |
| Rutile | 8 | 4 | 12 | 5–20 | Rutile | Titanium | Bauxite | MeteoricIron | Anubis, Titan, Venus |
| TFGalena | 40 | 4 | 16 | 5–20 | Galena | Silver | Lead | Cryolite | TWILIGHT_FOREST, Anubis, Maahes |
| LuVTantalite | 10 | 4 | 16 | 20–30 | Pyrolusite | Apatite | Tantalite | Pyrochlore | Io, Miranda |
| CertusQuartz | 60 | 5 | 32 | 40–80 | CertusQuartz | CertusQuartz | CertusQuartzCharged | QuartzSand | Horus, Neper |
| InfinityCatalyst | 15 | 2 | 16 | 5–20 | Neutronium | Adamantium | InfinityCatalyst | Bedrockium | Anubis |
| CosmicNeutronium | 15 | 2 | 16 | 5–20 | Neutronium | CosmicNeutronium | BlackPlutonium | Bedrockium | Horus |
| Dilithium | 30 | 3 | 24 | 30–100 | Dilithium | Dilithium | MysteriousCrystal | Vinteum | Neper |
| Naquadria | 40 | 4 | 24 | 10–90 | Naquadah | NaquadahEnriched | Naquadria | Trinium | Maahes |
| AwakenedDraconium | 20 | 3 | 16 | 20–40 | Draconium | Draconium | DraconiumAwakened | NetherStar | MehenBelt |
| Tengam | 80 | 2 | 32 | 30–180 | TengamRaw | TengamRaw | Electrotine | Samarium | Seth |
| NitrogenIce | 80 | 2 | 16 | 30–180 | Nitrogen | Ammonia | Hydrogen | Hydrogen | ASTEROIDS, KUIPERBELT |
| HydrocarbonIce | 40 | 2 | 12 | 30–180 | Methane | Hydrogen | Carbon | Carbon | ASTEROIDS, KUIPERBELT |
| CarbonIce | 40 | 2 | 12 | 30–180 | CarbonDioxide | Oxygen | Carbon | Carbon | ASTEROIDS, KUIPERBELT |
| HHOIce | 80 | 2 | 16 | 30–180 | Oxygen | Hydrogen | Oxygen | Hydrogen | ASTEROIDS, KUIPERBELT |
| SulfurIce | 20 | 2 | 8 | 30–180 | SulfurDioxide | Oxygen | Sulfur | Oxygen | ASTEROIDS, KUIPERBELT |
| GTPP0 | 1 | 1 | 128 | 20–40 | Iron | Iron | Iron | Iron | EVERGLADES |
| GTPP1 | 30 | 2 | 16 | 0–60 | AGARDITE_CD | AGARDITE_LA | DEMICHELEITE_BR | IRARSITE | EVERGLADES |
| GTPP2 | 30 | 2 | 16 | 0–60 | AGARDITE_ND | AGARDITE_Y | KASHINITE | CERITE | EVERGLADES |
| GTPP3 | 30 | 3 | 32 | 0–60 | CERITE | NICHROMITE | XENOTIME | HIBONITE | EVERGLADES |
| GTPP4 | 40 | 3 | 32 | 0–60 | GEIKIELITE | CRYOLITE | GADOLINITE_CE | AGARDITE_ND | EVERGLADES |
| GTPP5 | 20 | 2 | 48 | 15–58 | HIBONITE | YTTRIALITE | ZIRCONILITE | CERITE | EVERGLADES |
| GTPP6 | 20 | 2 | 48 | 0–40 | XENOTIME | ZIRKELITE | CROCROITE | IRARSITE | EVERGLADES |
| GTPP7 | 20 | 2 | 48 | 20–58 | HONEAITE | MIESSIITE | SAMARSKITE_Y | SAMARSKITE_YB | EVERGLADES |
| GTPP8 | 20 | 2 | 48 | 0–40 | TITANITE | ZIMBABWEITE | ZIRCON | FLORENCITE | EVERGLADES |
| GTPP9 | 20 | 1 | 48 | 10–30 | LANTHANITE_CE | — | LAFOSSAITE | FLORENCITE | EVERGLADES |
| GTPP10 | 20 | 2 | 32 | 20–50 | GEIKIELITE | YTTROCERITE | LANTHANITE_LA | RADIOBARITE | EVERGLADES |
| GTPP11 | 20 | 1 | 48 | 18–58 | — | KASHINITE | ZIRCON | CRYOLITE | EVERGLADES |
| GTPP12 | 20 | 3 | 32 | 22–58 | CERITE | ALBURNITE | MIESSIITE | HIBONITE | EVERGLADES |
| GTPP13 | 5 | 1 | 16 | 5–15 | CRYOLITE | RADIOBARITE | HONEAITE | FLORENCITE | EVERGLADES |
| GTPP14 | 8 | 2 | 16 | 10–20 | DEMICHELEITE_BR | PERROUDITE | IRARSITE | RADIOBARITE | EVERGLADES |
| GTPP15 | 5 | 3 | 24 | 5–25 | FLUORCAPHITE | LAFOSSAITE | GADOLINITE_CE | GADOLINITE_Y | EVERGLADES |
| GTPP16 | 4 | 2 | 32 | 0–25 | YTTROCERITE | LEPERSONNITE | LAUTARITE | — | EVERGLADES |
| GTPP17 | 4 | 1 | 32 | 10–35 | FLORENCITE | LAUTARITE | SAMARSKITE_YB | POLYCRASE | EVERGLADES |
| GTPP18 | 4 | 1 | 48 | 15–40 | GADOLINITE_CE | GADOLINITE_Y | AGARDITE_LA | AGARDITE_CD | EVERGLADES |
| GTPP19 | 4 | 1 | 16 | 0–20 | — | — | — | — | EVERGLADES |
| Thorianit | 17 | 1 | 16 | 30–60 | Thorianit | Uraninite | Lepidolite | Spodumene | ROSS128B |
| RossCarbon | 5 | 4 | 12 | 5–25 | Graphite | Diamond | Coal | Graphite | ROSS128B |
| Bismuth | 30 | 1 | 16 | 5–80 | Bismuthinit | Stibnite | Bismuth | Bismutite | ROSS128B |
| TurmalinAlkali | 15 | 4 | 48 | 5–80 | Olenit | FluorBuergerit | ChromoAluminoPovondrait | VanadioOxyDravit | ROSS128B |
| Roquesit | 3 | 1 | 12 | 30–50 | Arsenopyrite | Ferberite | Loellingit | Roquesit | ROSS128B |
| RossTungstate | 10 | 4 | 14 | 5–40 | Ferberite | Huebnerit | Loellingit | Scheelite | ROSS128B |
| CopperSulfits | 80 | 3 | 24 | 40–70 | Djurleit | Bornite | Wittichenit | Tetrahedrite | ROSS128B |
| Forsterit | 50 | 2 | 32 | 20–90 | Forsterit | Fayalit | DescloiziteCUVO4 | DescloiziteZNVO4 | ROSS128B |
| Hedenbergit | 50 | 2 | 32 | 20–90 | Hedenbergit | Fayalit | DescloiziteCUVO4 | DescloiziteZNVO4 | ROSS128B |
| RedZircon | 40 | 3 | 24 | 10–80 | Fayalit | FuchsitAL | RedZircon | FuchsitCR | ROSS128B |
| Tiberium | 6 | 1 | 16 | 30–60 | Tiberium | Tiberium | NaquadahEnriched | NaquadahEnriched | ROSS128BA |
| Ross128baTungstate | 60 | 4 | 14 | 5–40 | Ferberite | Huebnerit | Loellingit | Scheelite | ROSS128BA |
| Bart | 1 | 1 | 1 | 30–60 | BArTiMaEuSNeK | BArTiMaEuSNeK | BArTiMaEuSNeK | BArTiMaEuSNeK | ROSS128BA |
| Ross128baTurmalinAlkali | 60 | 4 | 48 | 5–80 | Olenit | FluorBuergerit | ChromoAluminoPovondrait | VanadioOxyDravit | ROSS128BA |
| Ross128baAmethyst | 35 | 2 | 8 | 5–80 | Amethyst | Olivine | Prasiolite | Hedenbergit | ROSS128BA |
| Ross128baCopperSulfits | 80 | 3 | 24 | 40–70 | Djurleit | Bornite | Wittichenit | Tetrahedrite | ROSS128BA |
| Ross128baRedZircon | 40 | 3 | 24 | 10–80 | Fayalit | FuchsitAL | RedZircon | FuchsitCR | ROSS128BA |
| Fluorspar | 35 | 4 | 8 | 10–80 | Galena | Sphalerite | Fluorspar | Barite | ROSS128BA |

Per-dimension height overrides (heightRangeOverride): `Coal` → TwilightForest:15-40; `Magnetite` → TwilightForest:20-32; `Gold` → TwilightForest:15-30; `Iron` → TwilightForest:5-20; `Cassiterite` → TwilightForest:20-32; `Salts` → TwilightForest:25-45; `Soapstone` → TwilightForest:10-25; `Nickel` → TwilightForest:5-20; `Molybdenum` → TwilightForest:10-25; `Apatite` → TwilightForest:20-30; `Lapis` → TwilightForest:10-25; `TFGalena` → TwilightForest:5-30.

## 2. Small Surface Ores (SmallOres.java — 55 entries)

GTNH surface "small ores": scattered single-material deposits with a spawn `amount` and Y-band, independent of the §1 vein system.

| Small Ore | Y-range | Amount | Material | Dims |
|---|---|---|---|---|
| Copper | 60–180 | 32 | Copper | Mars, Phobos, Proteus, Triton +3 |
| Tin | 80–220 | 32 | Tin | MehenBelt, Mars, Deimos, Ganymede +6 |
| Bismuth | 80–120 | 8 | Bismuth | Mars, Callisto, Ceres, Io +5 |
| Coal | 120–250 | 24 | Coal | OW |
| Iron | 40–100 | 16 | Iron | Asteroids, Mars, BarnardE, BarnardF +13 |
| Lead | 40–180 | 16 | Lead | Asteroids, Mars, Ceres, Deimos +13 |
| Zinc | 80–210 | 24 | Zinc | Mars, BarnardE, Enceladus, Ganymede +9 |
| Gold | 20–60 | 8 | Gold | Asteroids, Mars, BarnardF, Callisto +9 |
| Silver | 20–60 | 20 | Silver | Enceladus, Io, Oberon, Pluto +8 |
| Nickel | 80–150 | 8 | Nickel | MehenBelt, Asteroids, Mars, BarnardE +11 |
| Lapis | 10–50 | 4 | Lapis | MehenBelt, Enceladus, Ganymede, Io +4 |
| Diamond | 5–15 | 2 | Diamond | Asteroids, Callisto, Ceres, Deimos +7 |
| Emerald | 5–35 | 2 | Emerald | Horus, TWILIGHT_FOREST |
| Ruby | 5–35 | 2 | Ruby | Horus, TWILIGHT_FOREST |
| Sapphire | 5–35 | 2 | Sapphire | Horus, TWILIGHT_FOREST |
| Greensapphire | 5–35 | 2 | GreenSapphire | Horus, TWILIGHT_FOREST |
| Olivine | 5–35 | 2 | Olivine | Horus, MehenBelt, TWILIGHT_FOREST |
| Topaz | 5–35 | 2 | Topaz | Horus, TWILIGHT_FOREST |
| Tanzanite | 5–35 | 2 | Tanzanite | Horus, TWILIGHT_FOREST |
| Amethyst | 5–35 | 2 | Amethyst | Horus, TWILIGHT_FOREST |
| Opal | 5–35 | 2 | Opal | Horus, TWILIGHT_FOREST |
| Jasper | 5–35 | 2 | Jasper | Horus, TWILIGHT_FOREST |
| Bluetopaz | 5–35 | 2 | BlueTopaz | Horus, TWILIGHT_FOREST |
| Amber | 5–35 | 2 | Amber | TWILIGHT_FOREST |
| Foolsruby | 5–35 | 2 | Spinel | Horus, TWILIGHT_FOREST |
| Garnetred | 5–35 | 2 | GarnetRed | Horus, TWILIGHT_FOREST |
| Garnetyellow | 5–35 | 2 | GarnetYellow | Horus, TWILIGHT_FOREST |
| Redstone | 5–25 | 8 | Redstone | Mars, Ganymede, Io, Mercury +4 |
| Netherquartz | 30–120 | 64 | NetherQuartz | NETHER |
| Saltpeter | 10–60 | 8 | Saltpeter | Mars, Deimos, Enceladus, Ganymede +5 |
| Sulfur | 5–60 | 40 | Sulfur | NETHER |
| Titanium | 10–180 | 32 | Titanium | MehenBelt, Asteroids, Mars, BarnardE +19 |
| Tungsten | 10–120 | 16 | Tungsten | Io, Venus |
| Meteoriciron | 50–70 | 8 | MeteoricIron | Moon, Mars, Deimos, Io +3 |
| Firestone | 5–15 | 2 | Firestone | Io, Venus |
| Neutronium | 5–15 | 8 | Neutronium | MehenBelt, BarnardE, BarnardF, Enceladus +10 |
| Chromite | 20–40 | 8 | Chromite | MehenBelt, Asteroids, Mars, Callisto +17 |
| Tungstate | 20–40 | 8 | Tungstate | Asteroids, Mars, Callisto, Ceres +14 |
| Naquadah | 5–25 | 8 | Naquadah | BarnardE, BarnardF, Ceres, Enceladus +6 |
| Quantium | 5–25 | 6 | Quantium | Ceres, Haumea, Io, MakeMake +2 |
| Mythril | 5–25 | 6 | Mytryl | Horus, Callisto, MakeMake, Miranda +2 |
| Ledox | 40–60 | 4 | Ledox | Callisto, Enceladus, Haumea, Mercury +2 |
| Oriharukon | 20–40 | 6 | Oriharukon | Mars, Ceres, Haumea, MakeMake +3 |
| Draconium | 5–15 | 4 | Draconium | Seth, Deimos, Ganymede, Haumea +5 |
| Awdraconium | 5–15 | 2 | DraconiumAwakened | Seth, BarnardE, BarnardF, TcetiE +1 |
| Desh | 10–30 | 6 | Desh | Callisto, Deimos, Haumea, MakeMake +5 |
| Blackplutonium | 25–45 | 6 | BlackPlutonium | BarnardE, BarnardF, Haumea, MakeMake +3 |
| Infinitycatalyst | 40–80 | 6 | InfinityCatalyst | Anubis, VegaB |
| Infinity | 2–40 | 2 | Infinity |  |
| Bedrockium | 5–25 | 6 | Bedrockium | BarnardF |
| Realgar | 15–85 | 32 | Realgar | BarnardF, NETHER |
| Certusquartz | 5–115 | 16 | CertusQuartz | Horus, NETHER |
| Jade | 5–35 | 2 | Jade | Horus, TWILIGHT_FOREST |
| Deepiron | 5–40 | 8 | DeepIron | Mercury |
| Chargedcertus | 5–115 | 4 | CertusQuartzCharged | Horus |

Backup cross-check: the research HTML's `veins` map carries 55 entries annotated "мелкая руда" (small ore), consistent with the 55 upstream `SmallOres` entries.

## 3. Smelting Routes, Alloys & Material Uses (backup DATA JSON)

### 3.1 Produces (178 recipes — dust/ingot → product)

Machine sources: `Alloy Smelter`, `Mixer`, `Blast Furnace`, etc. Inputs use GTNH stack notation (`×N` = count).

| Product | Machine | Inputs | Note |
|---|---|---|---|
| Bronze | Alloy Smelter | Tetrahedrite×3, Tin |  |
| Bronze | Alloy Smelter | Copper×3, Tin |  |
| Bronze | Alloy Smelter | AnnealedCopper×3, Tin |  |
| Bronze | Mixer | Copper×3, Tin |  |
| Brass | Alloy Smelter | Tetrahedrite×3, Zinc |  |
| Brass | Alloy Smelter | Copper×3, Zinc |  |
| Brass | Alloy Smelter | AnnealedCopper×3, Zinc |  |
| Brass | Mixer | Copper×3, Zinc |  |
| Cupronickel | Alloy Smelter | Copper, Nickel |  |
| Cupronickel | Alloy Smelter | AnnealedCopper, Nickel |  |
| Cupronickel | Mixer | Copper, Nickel |  |
| RedAlloy | Alloy Smelter | Copper, Redstone×4 |  |
| RedAlloy | Alloy Smelter | AnnealedCopper, Redstone×4 |  |
| TinAlloy | Alloy Smelter | Iron, Tin |  |
| TinAlloy | Alloy Smelter | CastIron, Tin |  |
| TinAlloy | Mixer | Iron, Tin |  |
| Invar | Alloy Smelter | Iron×2, Nickel |  |
| Invar | Alloy Smelter | CastIron×2, Nickel |  |
| Invar | Mixer | Iron×2, Nickel |  |
| SolderingAlloy | Alloy Smelter | Tin×9, Antimony |  |
| BatteryAlloy | Alloy Smelter | Lead×4, Antimony |  |
| Electrum | Alloy Smelter | Gold, Silver |  |
| Electrum | Mixer | Gold, Silver |  |
| Magnalium | Alloy Smelter | Magnesium, Aluminium×2 |  |
| BlueAlloy | Alloy Smelter | Silver, Electrotine×4 |  |
| BorosilicateGlass | Alloy Smelter | Boron, Glass×7 |  |
| BorosilicateGlass | Mixer | Boron, Glass×7 |  |
| Rubber | Alloy Smelter | Rubber×3, Sulfur |  |
| SterlingSilver | Mixer | Copper, Silver×4 |  |
| BlackBronze | Mixer | Copper×3, Electrum×2 |  |
| BismuthBronze | Mixer | Bismuth, Brass×4 |  |
| Kanthal | Mixer | Iron, Aluminium, Chrome |  |
| Nichrome | Mixer | Nickel×4, Chrome |  |
| TungstenSteel | Mixer | Tungsten, Steel |  |
| StainlessSteel | Mixer | Iron×4, Invar×3, Manganese, Chrome |  |
| Osmiridium | Mixer | Osmium, Iridium×3 |  |
| NiobiumTitanium | Mixer | Niobium, Titanium |  |
| VanadiumGallium | Mixer | Vanadium×3, Gallium |  |
| TungstenCarbide | Mixer | Tungsten, Carbon |  |
| Ultimet | Mixer | Cobalt×5, Chrome×2, Nickel, Molybdenum |  |
| CobaltBrass | Mixer | Brass×7, Tin, Cobalt |  |
| TPV | Mixer | Titanium×3, Platinum×3, Vanadium |  |
| HSS-G | Mixer | TungstenSteel×5, Chrome, Molybdenum×2, Vanadium |  |
| HSS-E | Mixer | HSS-G×6, Cobalt, Manganese, Silicon |  |
| HSS-S | Mixer | HSS-G×6, Iridium×2, Osmium |  |
| FerriteMixture | Mixer | Nickel, Zinc, Iron×4 |  |
| IndiumGalliumPhosphide | Mixer | Indium, Gallium, Phosphorus |  |
| EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium | gt++: базовый compound + S/Si/C |
| Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |  |
| BlackSteel | Mixer | BlackBronze, Nickel, Steel×3 | мелкая партия |
| BlackSteel | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 | крупная партия |
| RedSteel | Mixer | SterlingSilver, BismuthBronze, BlackSteel×4, Steel×2 | мелкая партия |
| RedSteel | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 | крупная партия |
| BlueSteel | Mixer | RoseGold, Brass, BlackSteel×4, Steel×2 | мелкая партия |
| BlueSteel | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 | крупная партия |
| EnrichedHolmium | Mixer | NaquadahEnriched×4, Holmium | эндгейм |
| Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst | эндгейм |
| Churitsu | Mixer | TinAlloy×8 | эндгейм |
| Mellion | Mixer | Tritanium×11, Rubidium×11, FierySteel×7, Firestone×13 | + DTR-жидкость, эндгейм |
| Energy Crystal | Alloy Blast Smelter | Aer×25, Terra×25, Ignis×25, Aqua×25 |  |
| Blood Steel | Alloy Blast Smelter | Steel×5, Ignis×5 | не blast: обычная плавка |
| Staballoy | Alloy Blast Smelter | Uranium 238×9, Titanium×1 |  |
| Tantalloy-60 | Alloy Blast Smelter | Tungsten×4, Tantalum×46 |  |
| Tantalloy-61 | Alloy Blast Smelter | Tantalloy-60×2, Titanium×12, Yttrium×8 |  |
| Tumbaga | Alloy Blast Smelter | Gold×70, Copper×30 | не blast: обычная плавка |
| Potin | Alloy Blast Smelter | Lead×40, Bronze×40, Tin×20 | не blast: обычная плавка |
| Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |  |
| Inconel-690 | Alloy Blast Smelter | Chrome×5, Niobium×10, Molybdenum×10, Nichrome×15 |  |
| Inconel-792 | Alloy Blast Smelter | Nickel×20, Niobium×10, Aluminium×20, Nichrome×10 |  |
| Nitinol 60 | Alloy Blast Smelter | Nickel×40, Titanium×60 |  |
| Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |  |
| Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |  |
| Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |  |
| Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |  |
| Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |  |
| Stellite | Alloy Blast Smelter | Cobalt×35, Chrome×35, Manganese×20, Titanium×10 |  |
| Talonite | Alloy Blast Smelter | Cobalt×40, Chrome×30, Phosphorus×20, Molybdenum×10 |  |
| Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |  |
| Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |  |
| Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |  |
| Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |  |
| Incoloy-020 | Alloy Blast Smelter | Iron×40, Copper×4, Chrome×20, Nickel×36 |  |
| Incoloy-DS | Alloy Blast Smelter | Iron×46, Cobalt×18, Chrome×18, Nickel×18 |  |
| Incoloy-MA956 | Alloy Blast Smelter | Iron×64, Aluminium×12, Chrome×20, Yttrium×4 |  |
| Tungsten Titanium Carbide | Alloy Blast Smelter | TungstenCarbide×70, Titanium×30 |  |
| Silicon Carbide | Alloy Blast Smelter | Silicon×50, Carbon×50 | не blast: обычная плавка |
| Tantalum Carbide | Alloy Blast Smelter | Tantalum×50, Carbon×50 |  |
| Zirconium Carbide | Alloy Blast Smelter | Zirconium×50, Carbon×50 | не blast: обычная плавка |
| Niobium Carbide | Alloy Blast Smelter | Niobium×50, Carbon×50 |  |
| Arcanite | Alloy Blast Smelter | Thorium 232×40, Energy Crystal×40, Ordo×10, Perditio×10 |  |
| Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |  |
| Eglin Steel Base Compound | Alloy Blast Smelter | Iron×12, Kanthal×3, Invar×15 | не blast: обычная плавка |
| Eglin Steel | Alloy Blast Smelter | Eglin Steel Base Compound×10, Sulfur×1, Silicon×4, Carbon×1 | не blast: обычная плавка |
| HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 | не blast: обычная плавка |
| HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |  |
| Trinium Titanium Alloy | Alloy Blast Smelter | Trinium×3, Titanium×7 |  |
| Trinium Naquadah Alloy | Alloy Blast Smelter | Trinium×5, Naquadah×9 | не blast: обычная плавка |
| Trinium Naquadah Carbonite | Alloy Blast Smelter | Trinium Naquadah Alloy×9, Carbon×1 |  |
| Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |  |
| Koboldite | Alloy Blast Smelter | Nickel×35, Thaumium×30, Iron×35 |  |
| HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |  |
| Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |  |
| Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |  |
| Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |  |
| Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |  |
| Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |  |
| Botmium | Alloy Blast Smelter | Nitinol 60×2, Osmium×12, Ruthenium×12, Thallium×6 |  |
| Titansteel | Alloy Blast Smelter | Tungsten Titanium Carbide×3, Ignis×1, Terra×1, Perditio×1 |  |
| Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |  |
| Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |  |
| Babbit Alloy | Alloy Blast Smelter | Tin×10, Lead×72, Antimony×16, Arsenic×2 |  |
| Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 | не blast: обычная плавка |
| Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |  |
| Steel | Primitive BF | Iron + Coal×4 |  iron block → Steel×9 |
| Copper | руды | Chalcopyrite (прямая плавка) |  |
| Copper | руды | Malachite (прямая плавка) |  |
| Copper | руды | Tetrahedrite (прямая плавка) |  |
| Copper | побочный продукт руды | Gold (переработка) |  |
| Iron | руды | Magnetite (прямая плавка) |  |
| Iron | руды | BrownLimonite (прямая плавка) |  |
| Iron | руды | YellowLimonite (прямая плавка) |  |
| Iron | руды | BandedIron (прямая плавка) |  |
| Iron | руды | Pyrite (прямая плавка) |  |
| Iron | руды | GraniticMineralSand (прямая плавка) |  |
| Iron | руды | BasalticMineralSand (прямая плавка) |  |
| Iron | побочный продукт руды | Ilmenite (переработка) |  |
| Iron | побочный продукт руды | Andradite (переработка) |  |
| Iron | побочный продукт руды | Glauconite (переработка) |  |
| Iron | побочный продукт руды | Vermiculite (переработка) |  |
| Iron | побочный продукт руды | Magnetite (переработка) |  |
| Iron | побочный продукт руды | Pyrite (переработка) |  |
| Iron | побочный продукт руды | Pentlandite (переработка) |  |
| Iron | побочный продукт руды | Chromite (переработка) |  |
| Iron | побочный продукт руды | Tin (переработка) |  |
| Iron | побочный продукт руды | Nickel (переработка) |  |
| Iron | побочный продукт руды | Antimony (переработка) |  |
| Iron | побочный продукт руды | Chrome (переработка) |  |
| Iron | побочный продукт руды | Manganese (переработка) |  |
| Tin | руды | Cassiterite (прямая плавка) |  |
| Tin | руды | CassiteriteSand (прямая плавка) |  |
| Tin | побочный продукт руды | Cassiterite (переработка) |  |
| Tin | побочный продукт руды | CassiteriteSand (переработка) |  |
| Tin | побочный продукт руды | Iron (переработка) |  |
| Tin | побочный продукт руды | Zinc (переработка) |  |
| Zinc | руды | Sphalerite (прямая плавка) |  |
| Zinc | побочный продукт руды | Tetrahedrite (переработка) |  |
| Zinc | побочный продукт руды | Sphalerite (переработка) |  |
| Zinc | побочный продукт руды | Tin (переработка) |  |
| Zinc | побочный продукт руды | Antimony (переработка) |  |
| Lead | руды | Galena (прямая плавка) |  |
| Lead | побочный продукт руды | Pitchblende (переработка) |  |
| Lead | побочный продукт руды | Galena (переработка) |  |
| Lead | побочный продукт руды | Silver (переработка) |  |
| Nickel | руды | Garnierite (прямая плавка) |  |
| Nickel | руды | Pentlandite (прямая плавка) |  |
| Nickel | побочный продукт руды | YellowLimonite (переработка) |  |
| Nickel | побочный продукт руды | Garnierite (переработка) |  |
| Nickel | побочный продукт руды | Iron (переработка) |  |
| Nickel | побочный продукт руды | Copper (переработка) |  |
| Nickel | побочный продукт руды | Gold (переработка) |  |
| Cobalt | руды | Cobaltite (прямая плавка) |  |
| Cobalt | побочный продукт руды | Chalcopyrite (переработка) |  |
| Cobalt | побочный продукт руды | YellowLimonite (переработка) |  |
| Cobalt | побочный продукт руды | Pentlandite (переработка) |  |
| Cobalt | побочный продукт руды | Cobaltite (переработка) |  |
| Cobalt | побочный продукт руды | Copper (переработка) |  |
| Cobalt | побочный продукт руды | Nickel (переработка) |  |
| Antimony | руды | Stibnite (прямая плавка) |  |
| Antimony | побочный продукт руды | Tetrahedrite (переработка) |  |
| Antimony | побочный продукт руды | Stibnite (переработка) |  |
| Molybdenum | руды | Molybdenite (прямая плавка) |  |
| Molybdenum | побочный продукт руды | Scheelite (переработка) |  |
| Molybdenum | побочный продукт руды | Molybdenite (переработка) |  |
| Chrome | руды | Chromite (прямая плавка) |  |
| Chrome | побочный продукт руды | Uvarovite (переработка) |  |
| Chrome | побочный продукт руды | Ruby (переработка) |  |
| Chrome | побочный продукт руды | Manganese (переработка) |  |
| Mercury | руды | Cinnabar (прямая плавка) |  |
| Magnetite | побочный продукт руды | VanadiumMagnetite (переработка) |  |
| Magnetite | побочный продукт руды | GraniticMineralSand (переработка) |  |
| Magnetite | побочный продукт руды | BasalticMineralSand (переработка) |  |
| Vanadium | побочный продукт руды | VanadiumMagnetite (переработка) |  |
| Rutile | побочный продукт руды | Ilmenite (переработка) |  |
| Rutile | побочный продукт руды | Bauxite (переработка) |  |
| Grossular | побочный продукт руды | Bauxite (переработка) |  |
| Grossular | побочный продукт руды | GarnetYellow (переработка) |  |
| Gallium | побочный продукт руды | Bauxite (переработка) |  |
| Gallium | побочный продукт руды | Sphalerite (переработка) |  |
| Gallium | побочный продукт руды | Zinc (переработка) |  |
| TricalciumPhosphate | побочный продукт руды | Apatite (переработка) |  |
| TricalciumPhosphate | побочный продукт руды | Pyrite (переработка) |  |
| Phosphate | побочный продукт руды | Apatite (переработка) |  |
| Phosphate | побочный продукт руды | TricalciumPhosphate (переработка) |  |
| Pyrochlore | побочный продукт руды | Apatite (переработка) |  |
| Pyrochlore | побочный продукт руды | TricalciumPhosphate (переработка) |  |
| Apatite | побочный продукт руды | TricalciumPhosphate (переработка) |  |
| Apatite | побочный продукт руды | Pyrochlore (переработка) |  |
| Calcite | побочный продукт руды | Pyrochlore (переработка) |  |
| Calcite | побочный продукт руды | Malachite (переработка) |  |
| Niobium | побочный продукт руды | Pyrochlore (переработка) |  |
| Niobium | побочный продукт руды | Tantalite (переработка) |  |
| Niobium | побочный продукт руды | Pyrolusite (переработка) |  |
| Manganese | побочный продукт руды | Tantalite (переработка) |  |
| Manganese | побочный продукт руды | Pyrolusite (переработка) |  |
| Manganese | побочный продукт руды | Tungstate (переработка) |  |
| Manganese | побочный продукт руды | Scheelite (переработка) |  |
| Manganese | побочный продукт руды | Spessartine (переработка) |  |
| Tantalum | побочный продукт руды | Tantalite (переработка) |  |
| Tantalite | побочный продукт руды | Pyrolusite (переработка) |  |
| Lithium | побочный продукт руды | Lepidolite (переработка) |  |
| Lithium | побочный продукт руды | Spodumene (переработка) |  |
| Lithium | побочный продукт руды | Tungstate (переработка) |  |
| Caesium | побочный продукт руды | Lepidolite (переработка) |  |
| Caesium | побочный продукт руды | Pollucite (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Spodumene (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Pollucite (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Almandine (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Glauconite (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Vermiculite (переработка) |  |
| Aluminiumoxide | побочный продукт руды | FullersEarth (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Bentonite (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Sapphire (переработка) |  |
| Aluminiumoxide | побочный продукт руды | GreenSapphire (переработка) |  |
| Aluminiumoxide | побочный продукт руды | Emerald (переработка) |  |
| Rubidium | побочный продукт руды | Pollucite (переработка) |  |
| Thorium | побочный продукт руды | Monazite (переработка) |  |
| Thorium | побочный продукт руды | Pitchblende (переработка) |  |
| Thorium | побочный продукт руды | Uraninite (переработка) |  |
| Thorium | побочный продукт руды | Coal (переработка) |  |
| Neodymium | побочный продукт руды | Monazite (переработка) |  |
| Neodymium | побочный продукт руды | Bastnasite (переработка) |  |
| RareEarth | побочный продукт руды | Monazite (переработка) |  |
| RareEarth | побочный продукт руды | Bastnasite (переработка) |  |
| RareEarth | побочный продукт руды | Redstone (переработка) |  |
| Uranium | побочный продукт руды | Pitchblende (переработка) |  |
| Uranium | побочный продукт руды | Uraninite (переработка) |  |
| Uranium235 | побочный продукт руды | Uraninite (переработка) |  |
| Silver | побочный продукт руды | Tungstate (переработка) |  |
| Silver | побочный продукт руды | Galena (переработка) |  |
| Silver | побочный продукт руды | Lead (переработка) |  |
| Calcium | побочный продукт руды | Scheelite (переработка) |  |
| Calcium | побочный продукт руды | Grossular (переработка) |  |
| Calcium | побочный продукт руды | Bentonite (переработка) |  |
| GarnetRed | побочный продукт руды | Almandine (переработка) |  |
| GarnetRed | побочный продукт руды | Pyrope (переработка) |  |
| GarnetRed | побочный продукт руды | Spessartine (переработка) |  |
| GarnetRed | побочный продукт руды | Ruby (переработка) |  |
| GarnetYellow | побочный продукт руды | Andradite (переработка) |  |
| GarnetYellow | побочный продукт руды | Grossular (переработка) |  |
| GarnetYellow | побочный продукт руды | Uvarovite (переработка) |  |
| GarnetYellow | побочный продукт руды | Sphalerite (переработка) |  |
| Magnesium | побочный продукт руды | Pyrope (переработка) |  |
| Magnesium | побочный продукт руды | Vermiculite (переработка) |  |
| Magnesium | побочный продукт руды | Asbestos (переработка) |  |
| Magnesium | побочный продукт руды | Chrysotile (переработка) |  |
| Magnesium | побочный продукт руды | FullersEarth (переработка) |  |
| Magnesium | побочный продукт руды | Bentonite (переработка) |  |
| Magnesium | побочный продукт руды | Olivine (переработка) |  |
| Magnesium | побочный продукт руды | Magnesite (переработка) |  |
| Magnesium | побочный продукт руды | Chromite (переработка) |  |
| Magnesium | побочный продукт руды | Chrome (переработка) |  |
| Spessartine | побочный продукт руды | GarnetRed (переработка) |  |
| Pyrope | побочный продукт руды | GarnetRed (переработка) |  |
| Pyrope | побочный продукт руды | Olivine (переработка) |  |
| Almandine | побочный продукт руды | GarnetRed (переработка) |  |
| Andradite | побочный продукт руды | GarnetYellow (переработка) |  |
| Andradite | побочный продукт руды | Calcite (переработка) |  |
| Uvarovite | побочный продукт руды | GarnetYellow (переработка) |  |
| Sodalite | побочный продукт руды | Lazurite (переработка) |  |
| Lapis | побочный продукт руды | Lazurite (переработка) |  |
| Lapis | побочный продукт руды | Sodalite (переработка) |  |
| Lazurite | побочный продукт руды | Sodalite (переработка) |  |
| Malachite | побочный продукт руды | Calcite (переработка) |  |
| Malachite | побочный продукт руды | BrownLimonite (переработка) |  |
| Sodium | побочный продукт руды | Glauconite (переработка) |  |
| Asbestos | побочный продукт руды | Asbestos (переработка) |  |
| Asbestos | побочный продукт руды | Chrysotile (переработка) |  |
| SiliconDioxide | побочный продукт руды | Asbestos (переработка) |  |
| SiliconDioxide | побочный продукт руды | Chrysotile (переработка) |  |
| SiliconDioxide | побочный продукт руды | FullersEarth (переработка) |  |
| BandedIron | побочный продукт руды | Diatomite (переработка) |  |
| Sapphire | побочный продукт руды | Diatomite (переработка) |  |
| Sapphire | побочный продукт руды | GreenSapphire (переработка) |  |
| CertusQuartz | побочный продукт руды | Quartzite (переработка) |  |
| Barite | побочный продукт руды | Quartzite (переработка) |  |
| Barite | побочный продукт руды | CertusQuartz (переработка) |  |
| Quartzite | побочный продукт руды | CertusQuartz (переработка) |  |
| Netherrack | побочный продукт руды | NetherQuartz (переработка) |  |
| BlueTopaz | побочный продукт руды | Topaz (переработка) |  |
| Topaz | побочный продукт руды | BlueTopaz (переработка) |  |
| Opal | побочный продукт руды | Tanzanite (переработка) |  |
| Tanzanite | побочный продукт руды | Opal (переработка) |  |
| GreenSapphire | побочный продукт руды | Sapphire (переработка) |  |
| Beryllium | побочный продукт руды | Emerald (переработка) |  |
| Pyrite | побочный продукт руды | Chalcopyrite (переработка) |  |
| Cadmium | побочный продукт руды | Chalcopyrite (переработка) |  |
| Cadmium | побочный продукт руды | Sphalerite (переработка) |  |
| Gold | побочный продукт руды | Chalcopyrite (переработка) |  |
| Gold | побочный продукт руды | Magnetite (переработка) |  |
| Gold | побочный продукт руды | Copper (переработка) |  |
| BrownLimonite | побочный продукт руды | Malachite (переработка) |  |
| BrownLimonite | побочный продукт руды | YellowLimonite (переработка) |  |
| YellowLimonite | побочный продукт руды | BrownLimonite (переработка) |  |
| Sulfur | побочный продукт руды | Pyrite (переработка) |  |
| Sulfur | побочный продукт руды | Galena (переработка) |  |
| Sulfur | побочный продукт руды | Pentlandite (переработка) |  |
| Sulfur | побочный продукт руды | Cinnabar (переработка) |  |
| Sulfur | побочный продукт руды | Lead (переработка) |  |
| Sulfur | побочный продукт руды | Silver (переработка) |  |
| Redstone | побочный продукт руды | Cinnabar (переработка) |  |
| Glowstone | побочный продукт руды | Cinnabar (переработка) |  |
| Glowstone | побочный продукт руды | Redstone (переработка) |  |
| GraniteBlack | побочный продукт руды | GraniticMineralSand (переработка) |  |
| Basalt | побочный продукт руды | BasalticMineralSand (переработка) |  |
| Platinum | побочный продукт руды | Nickel (переработка) |  |
| Olivine | побочный продукт руды | Magnesium (переработка) |  |
| Cinnabar | побочный продукт руды | Redstone (переработка) |  |
| Lignite | побочный продукт руды | Coal (переработка) |  |
| Carbon | побочный продукт руды | Graphite (переработка) |  |
| Graphite | побочный продукт руды | Diamond (переработка) |  |
| Salt | побочный продукт руды | RockSalt (переработка) |  |
| Borax | побочный продукт руды | RockSalt (переработка) |  |
| Borax | побочный продукт руды | Salt (переработка) |  |
| RockSalt | побочный продукт руды | Salt (переработка) |  |

### 3.2 Uses (133 entries — material → downstream recipes)

| Material | Product | Machine | Inputs |
|---|---|---|---|
| Tetrahedrite | Bronze×3 | Alloy Smelter | Tetrahedrite×3, Tin |
| Tetrahedrite | Brass×3 | Alloy Smelter | Tetrahedrite×3, Zinc |
| Tin | Bronze×3 | Alloy Smelter | Tetrahedrite×3, Tin |
| Tin | Bronze×4 | Alloy Smelter | Copper×3, Tin |
| Tin | Bronze×4 | Alloy Smelter | AnnealedCopper×3, Tin |
| Tin | TinAlloy×2 | Alloy Smelter | Iron, Tin |
| Tin | TinAlloy×2 | Alloy Smelter | CastIron, Tin |
| Tin | SolderingAlloy×10 | Alloy Smelter | Tin×9, Antimony |
| Tin | Bronze×4 | Mixer | Copper×3, Tin |
| Tin | CobaltBrass×9 | Mixer | Brass×7, Tin, Cobalt |
| Tin | TinAlloy×2 | Mixer | Iron, Tin |
| Tin | Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |
| Tin | Potin | Alloy Blast Smelter | Lead×40, Bronze×40, Tin×20 |
| Tin | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Tin | Babbit Alloy | Alloy Blast Smelter | Tin×10, Lead×72, Antimony×16, Arsenic×2 |
| Tin | Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 |
| Copper | Bronze×4 | Alloy Smelter | Copper×3, Tin |
| Copper | Brass×4 | Alloy Smelter | Copper×3, Zinc |
| Copper | Cupronickel×2 | Alloy Smelter | Copper, Nickel |
| Copper | RedAlloy | Alloy Smelter | Copper, Redstone×4 |
| Copper | Bronze×4 | Mixer | Copper×3, Tin |
| Copper | Brass×4 | Mixer | Copper×3, Zinc |
| Copper | Cupronickel×2 | Mixer | Copper, Nickel |
| Copper | SterlingSilver×5 | Mixer | Copper, Silver×4 |
| Copper | BlackBronze×5 | Mixer | Copper×3, Electrum×2 |
| Copper | BlackSteel×25 | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 |
| Copper | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| Copper | BlueSteel×64/64/32 | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 |
| Copper | Tumbaga | Alloy Blast Smelter | Gold×70, Copper×30 |
| Copper | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Copper | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Copper | Incoloy-020 | Alloy Blast Smelter | Iron×40, Copper×4, Chrome×20, Nickel×36 |
| Copper | HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 |
| AnnealedCopper | Bronze×4 | Alloy Smelter | AnnealedCopper×3, Tin |
| AnnealedCopper | Brass×4 | Alloy Smelter | AnnealedCopper×3, Zinc |
| AnnealedCopper | Cupronickel×2 | Alloy Smelter | AnnealedCopper, Nickel |
| AnnealedCopper | RedAlloy | Alloy Smelter | AnnealedCopper, Redstone×4 |
| Zinc | Brass×3 | Alloy Smelter | Tetrahedrite×3, Zinc |
| Zinc | Brass×4 | Alloy Smelter | Copper×3, Zinc |
| Zinc | Brass×4 | Alloy Smelter | AnnealedCopper×3, Zinc |
| Zinc | Brass×4 | Mixer | Copper×3, Zinc |
| Zinc | FerriteMixture×6 | Mixer | Nickel, Zinc, Iron×4 |
| Zinc | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| Zinc | BlueSteel×64/64/32 | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 |
| Nickel | Cupronickel×2 | Alloy Smelter | Copper, Nickel |
| Nickel | Cupronickel×2 | Alloy Smelter | AnnealedCopper, Nickel |
| Nickel | Invar×3 | Alloy Smelter | Iron×2, Nickel |
| Nickel | Invar×3 | Alloy Smelter | CastIron×2, Nickel |
| Nickel | Cupronickel×2 | Mixer | Copper, Nickel |
| Nickel | Invar×3 | Mixer | Iron×2, Nickel |
| Nickel | Nichrome×5 | Mixer | Nickel×4, Chrome |
| Nickel | Ultimet×9 | Mixer | Cobalt×5, Chrome×2, Nickel, Molybdenum |
| Nickel | FerriteMixture×6 | Mixer | Nickel, Zinc, Iron×4 |
| Nickel | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Nickel | BlackSteel×5 | Mixer | BlackBronze, Nickel, Steel×3 |
| Nickel | BlackSteel×25 | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 |
| Nickel | Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |
| Nickel | Inconel-792 | Alloy Blast Smelter | Nickel×20, Niobium×10, Aluminium×20, Nichrome×10 |
| Nickel | Nitinol 60 | Alloy Blast Smelter | Nickel×40, Titanium×60 |
| Nickel | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Nickel | Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |
| Nickel | Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |
| Nickel | Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |
| Nickel | Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |
| Nickel | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Nickel | Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |
| Nickel | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Nickel | Incoloy-020 | Alloy Blast Smelter | Iron×40, Copper×4, Chrome×20, Nickel×36 |
| Nickel | Incoloy-DS | Alloy Blast Smelter | Iron×46, Cobalt×18, Chrome×18, Nickel×18 |
| Nickel | Koboldite | Alloy Blast Smelter | Nickel×35, Thaumium×30, Iron×35 |
| Nickel | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Redstone | RedAlloy | Alloy Smelter | Copper, Redstone×4 |
| Redstone | RedAlloy | Alloy Smelter | AnnealedCopper, Redstone×4 |
| Iron | TinAlloy×2 | Alloy Smelter | Iron, Tin |
| Iron | Invar×3 | Alloy Smelter | Iron×2, Nickel |
| Iron | Invar×3 | Mixer | Iron×2, Nickel |
| Iron | Kanthal×3 | Mixer | Iron, Aluminium, Chrome |
| Iron | StainlessSteel×9 | Mixer | Iron×4, Invar×3, Manganese, Chrome |
| Iron | FerriteMixture×6 | Mixer | Nickel, Zinc, Iron×4 |
| Iron | TinAlloy×2 | Mixer | Iron, Tin |
| Iron | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Iron | Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |
| Iron | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Iron | Incoloy-020 | Alloy Blast Smelter | Iron×40, Copper×4, Chrome×20, Nickel×36 |
| Iron | Incoloy-DS | Alloy Blast Smelter | Iron×46, Cobalt×18, Chrome×18, Nickel×18 |
| Iron | Incoloy-MA956 | Alloy Blast Smelter | Iron×64, Aluminium×12, Chrome×20, Yttrium×4 |
| Iron | Eglin Steel Base Compound | Alloy Blast Smelter | Iron×12, Kanthal×3, Invar×15 |
| Iron | Koboldite | Alloy Blast Smelter | Nickel×35, Thaumium×30, Iron×35 |
| CastIron | TinAlloy×2 | Alloy Smelter | CastIron, Tin |
| CastIron | Invar×3 | Alloy Smelter | CastIron×2, Nickel |
| Antimony | SolderingAlloy×10 | Alloy Smelter | Tin×9, Antimony |
| Antimony | BatteryAlloy×5 | Alloy Smelter | Lead×4, Antimony |
| Antimony | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Antimony | Babbit Alloy | Alloy Blast Smelter | Tin×10, Lead×72, Antimony×16, Arsenic×2 |
| Lead | BatteryAlloy×5 | Alloy Smelter | Lead×4, Antimony |
| Lead | Potin | Alloy Blast Smelter | Lead×40, Bronze×40, Tin×20 |
| Lead | Babbit Alloy | Alloy Blast Smelter | Tin×10, Lead×72, Antimony×16, Arsenic×2 |
| Lead | Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 |
| Gold | Electrum×2 | Alloy Smelter | Gold, Silver |
| Gold | Electrum×2 | Mixer | Gold, Silver |
| Gold | BlackSteel×25 | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 |
| Gold | BlueSteel×64/64/32 | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 |
| Gold | Tumbaga | Alloy Blast Smelter | Gold×70, Copper×30 |
| Silver | Electrum×2 | Alloy Smelter | Gold, Silver |
| Silver | BlueAlloy | Alloy Smelter | Silver, Electrotine×4 |
| Silver | Electrum×2 | Mixer | Gold, Silver |
| Silver | SterlingSilver×5 | Mixer | Copper, Silver×4 |
| Silver | Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |
| Silver | BlackSteel×25 | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 |
| Silver | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| Magnesium | Magnalium×3 | Alloy Smelter | Magnesium, Aluminium×2 |
| Aluminium | Magnalium×3 | Alloy Smelter | Magnesium, Aluminium×2 |
| Aluminium | Kanthal×3 | Mixer | Iron, Aluminium, Chrome |
| Aluminium | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Aluminium | Inconel-792 | Alloy Blast Smelter | Nickel×20, Niobium×10, Aluminium×20, Nichrome×10 |
| Aluminium | Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |
| Aluminium | Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |
| Aluminium | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Aluminium | Incoloy-MA956 | Alloy Blast Smelter | Iron×64, Aluminium×12, Chrome×20, Yttrium×4 |
| Aluminium | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Aluminium | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Electrotine | BlueAlloy | Alloy Smelter | Silver, Electrotine×4 |
| Boron | BorosilicateGlass×8 | Alloy Smelter | Boron, Glass×7 |
| Boron | BorosilicateGlass×8 | Mixer | Boron, Glass×7 |
| Glass | BorosilicateGlass×8 | Alloy Smelter | Boron, Glass×7 |
| Glass | BorosilicateGlass×8 | Mixer | Boron, Glass×7 |
| Rubber | Rubber | Alloy Smelter | Rubber×3, Sulfur |
| Sulfur | Rubber | Alloy Smelter | Rubber×3, Sulfur |
| Sulfur | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Sulfur | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Sulfur | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Sulfur | Eglin Steel | Alloy Blast Smelter | Eglin Steel Base Compound×10, Sulfur×1, Silicon×4, Carbon×1 |
| Electrum | BlackBronze×5 | Mixer | Copper×3, Electrum×2 |
| Bismuth | BismuthBronze×5 | Mixer | Bismuth, Brass×4 |
| Bismuth | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| Bismuth | Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 |
| Bismuth | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Brass | BismuthBronze×5 | Mixer | Bismuth, Brass×4 |
| Brass | CobaltBrass×9 | Mixer | Brass×7, Tin, Cobalt |
| Brass | BlueSteel×8 | Mixer | RoseGold, Brass, BlackSteel×4, Steel×2 |
| Chrome | Kanthal×3 | Mixer | Iron, Aluminium, Chrome |
| Chrome | Nichrome×5 | Mixer | Nickel×4, Chrome |
| Chrome | StainlessSteel×9 | Mixer | Iron×4, Invar×3, Manganese, Chrome |
| Chrome | Ultimet×9 | Mixer | Cobalt×5, Chrome×2, Nickel, Molybdenum |
| Chrome | HSS-G×9 | Mixer | TungstenSteel×5, Chrome, Molybdenum×2, Vanadium |
| Chrome | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Chrome | Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |
| Chrome | Inconel-690 | Alloy Blast Smelter | Chrome×5, Niobium×10, Molybdenum×10, Nichrome×15 |
| Chrome | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Chrome | Stellite | Alloy Blast Smelter | Cobalt×35, Chrome×35, Manganese×20, Titanium×10 |
| Chrome | Talonite | Alloy Blast Smelter | Cobalt×40, Chrome×30, Phosphorus×20, Molybdenum×10 |
| Chrome | Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |
| Chrome | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Chrome | Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |
| Chrome | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Chrome | Incoloy-020 | Alloy Blast Smelter | Iron×40, Copper×4, Chrome×20, Nickel×36 |
| Chrome | Incoloy-DS | Alloy Blast Smelter | Iron×46, Cobalt×18, Chrome×18, Nickel×18 |
| Chrome | Incoloy-MA956 | Alloy Blast Smelter | Iron×64, Aluminium×12, Chrome×20, Yttrium×4 |
| Chrome | Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |
| Tungsten | TungstenSteel×2 | Mixer | Tungsten, Steel |
| Tungsten | TungstenCarbide×2 | Mixer | Tungsten, Carbon |
| Tungsten | Tantalloy-60 | Alloy Blast Smelter | Tungsten×4, Tantalum×46 |
| Tungsten | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Tungsten | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Tungsten | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Tungsten | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Steel | TungstenSteel×2 | Mixer | Tungsten, Steel |
| Steel | BlackSteel×5 | Mixer | BlackBronze, Nickel, Steel×3 |
| Steel | BlackSteel×25 | Mixer | Copper×3, Gold, Silver, Nickel×5, Steel×15 |
| Steel | RedSteel×8 | Mixer | SterlingSilver, BismuthBronze, BlackSteel×4, Steel×2 |
| Steel | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| Steel | BlueSteel×8 | Mixer | RoseGold, Brass, BlackSteel×4, Steel×2 |
| Steel | BlueSteel×64/64/32 | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 |
| Steel | Blood Steel | Alloy Blast Smelter | Steel×5, Ignis×5 |
| Steel | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Steel | Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |
| Steel | Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |
| Steel | Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |
| Steel | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Invar | StainlessSteel×9 | Mixer | Iron×4, Invar×3, Manganese, Chrome |
| Invar | Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |
| Invar | Eglin Steel Base Compound | Alloy Blast Smelter | Iron×12, Kanthal×3, Invar×15 |
| Manganese | StainlessSteel×9 | Mixer | Iron×4, Invar×3, Manganese, Chrome |
| Manganese | HSS-E×9 | Mixer | HSS-G×6, Cobalt, Manganese, Silicon |
| Manganese | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Manganese | Stellite | Alloy Blast Smelter | Cobalt×35, Chrome×35, Manganese×20, Titanium×10 |
| Manganese | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Manganese | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Osmium | Osmiridium×4 | Mixer | Osmium, Iridium×3 |
| Osmium | HSS-S×9 | Mixer | HSS-G×6, Iridium×2, Osmium |
| Osmium | Botmium | Alloy Blast Smelter | Nitinol 60×2, Osmium×12, Ruthenium×12, Thallium×6 |
| Iridium | Osmiridium×4 | Mixer | Osmium, Iridium×3 |
| Iridium | HSS-S×9 | Mixer | HSS-G×6, Iridium×2, Osmium |
| Niobium | NiobiumTitanium×2 | Mixer | Niobium, Titanium |
| Niobium | Inconel-690 | Alloy Blast Smelter | Chrome×5, Niobium×10, Molybdenum×10, Nichrome×15 |
| Niobium | Inconel-792 | Alloy Blast Smelter | Nickel×20, Niobium×10, Aluminium×20, Nichrome×10 |
| Niobium | Niobium Carbide | Alloy Blast Smelter | Niobium×50, Carbon×50 |
| Niobium | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Titanium | NiobiumTitanium×2 | Mixer | Niobium, Titanium |
| Titanium | TPV×7 | Mixer | Titanium×3, Platinum×3, Vanadium |
| Titanium | Staballoy | Alloy Blast Smelter | Uranium 238×9, Titanium×1 |
| Titanium | Tantalloy-61 | Alloy Blast Smelter | Tantalloy-60×2, Titanium×12, Yttrium×8 |
| Titanium | Nitinol 60 | Alloy Blast Smelter | Nickel×40, Titanium×60 |
| Titanium | Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |
| Titanium | Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |
| Titanium | Stellite | Alloy Blast Smelter | Cobalt×35, Chrome×35, Manganese×20, Titanium×10 |
| Titanium | Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |
| Titanium | Tungsten Titanium Carbide | Alloy Blast Smelter | TungstenCarbide×70, Titanium×30 |
| Titanium | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Titanium | Trinium Titanium Alloy | Alloy Blast Smelter | Trinium×3, Titanium×7 |
| Titanium | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Titanium | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Vanadium | VanadiumGallium×4 | Mixer | Vanadium×3, Gallium |
| Vanadium | TPV×7 | Mixer | Titanium×3, Platinum×3, Vanadium |
| Vanadium | HSS-G×9 | Mixer | TungstenSteel×5, Chrome, Molybdenum×2, Vanadium |
| Gallium | VanadiumGallium×4 | Mixer | Vanadium×3, Gallium |
| Gallium | IndiumGalliumPhosphide×3 | Mixer | Indium, Gallium, Phosphorus |
| Gallium | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Carbon | TungstenCarbide×2 | Mixer | Tungsten, Carbon |
| Carbon | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Carbon | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Carbon | Silicon Carbide | Alloy Blast Smelter | Silicon×50, Carbon×50 |
| Carbon | Tantalum Carbide | Alloy Blast Smelter | Tantalum×50, Carbon×50 |
| Carbon | Zirconium Carbide | Alloy Blast Smelter | Zirconium×50, Carbon×50 |
| Carbon | Niobium Carbide | Alloy Blast Smelter | Niobium×50, Carbon×50 |
| Carbon | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Carbon | Eglin Steel | Alloy Blast Smelter | Eglin Steel Base Compound×10, Sulfur×1, Silicon×4, Carbon×1 |
| Carbon | Trinium Naquadah Carbonite | Alloy Blast Smelter | Trinium Naquadah Alloy×9, Carbon×1 |
| Carbon | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Cobalt | Ultimet×9 | Mixer | Cobalt×5, Chrome×2, Nickel, Molybdenum |
| Cobalt | CobaltBrass×9 | Mixer | Brass×7, Tin, Cobalt |
| Cobalt | HSS-E×9 | Mixer | HSS-G×6, Cobalt, Manganese, Silicon |
| Cobalt | Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |
| Cobalt | Maraging Steel 300 | Alloy Blast Smelter | Steel×64, Titanium×4, Aluminium×4, Nickel×16, Cobalt×8 |
| Cobalt | Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |
| Cobalt | Stellite | Alloy Blast Smelter | Cobalt×35, Chrome×35, Manganese×20, Titanium×10 |
| Cobalt | Talonite | Alloy Blast Smelter | Cobalt×40, Chrome×30, Phosphorus×20, Molybdenum×10 |
| Cobalt | Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |
| Cobalt | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Cobalt | Incoloy-DS | Alloy Blast Smelter | Iron×46, Cobalt×18, Chrome×18, Nickel×18 |
| Cobalt | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Cobalt | HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |
| Cobalt | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Molybdenum | Ultimet×9 | Mixer | Cobalt×5, Chrome×2, Nickel, Molybdenum |
| Molybdenum | HSS-G×9 | Mixer | TungstenSteel×5, Chrome, Molybdenum×2, Vanadium |
| Molybdenum | Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |
| Molybdenum | Inconel-690 | Alloy Blast Smelter | Chrome×5, Niobium×10, Molybdenum×10, Nichrome×15 |
| Molybdenum | Zeron-100 | Alloy Blast Smelter | Chrome×26, Nickel×6, Molybdenum×4, Copper×20, Tungsten×4, Steel×40 |
| Molybdenum | Maraging Steel 250 | Alloy Blast Smelter | Steel×64, Molybdenum×4, Titanium×4, Nickel×16, Cobalt×8 |
| Molybdenum | Maraging Steel 350 | Alloy Blast Smelter | Steel×64, Aluminium×4, Molybdenum×4, Nickel×16, Cobalt×8 |
| Molybdenum | Talonite | Alloy Blast Smelter | Cobalt×40, Chrome×30, Phosphorus×20, Molybdenum×10 |
| Molybdenum | Hastelloy-W | Alloy Blast Smelter | Iron×6, Cobalt×2, Molybdenum×24, Chrome×6, Nickel×62 |
| Molybdenum | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Molybdenum | Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |
| Molybdenum | Hastelloy-C276 | Alloy Blast Smelter | Cobalt×2, Molybdenum×16, Tungsten×2, Copper×2, Chrome×14, Nickel×64 |
| Platinum | TPV×7 | Mixer | Titanium×3, Platinum×3, Vanadium |
| Platinum | Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |
| Platinum | HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |
| Platinum | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| TungstenSteel | HSS-G×9 | Mixer | TungstenSteel×5, Chrome, Molybdenum×2, Vanadium |
| HSS-G | HSS-E×9 | Mixer | HSS-G×6, Cobalt, Manganese, Silicon |
| HSS-G | HSS-S×9 | Mixer | HSS-G×6, Iridium×2, Osmium |
| Silicon | HSS-E×9 | Mixer | HSS-G×6, Cobalt, Manganese, Silicon |
| Silicon | EglinSteel | Mixer | Sulfur×3, Iron×23, Nickel×5, Chrome, Silicon×12, Carbon×3, Aluminium |
| Silicon | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Silicon | Hastelloy-X | Alloy Blast Smelter | Iron×18, Manganese×2, Silicon×2, Molybdenum×8, Chrome×22, Nickel×48 |
| Silicon | Silicon Carbide | Alloy Blast Smelter | Silicon×50, Carbon×50 |
| Silicon | Eglin Steel | Alloy Blast Smelter | Eglin Steel Base Compound×10, Sulfur×1, Silicon×4, Carbon×1 |
| Indium | IndiumGalliumPhosphide×3 | Mixer | Indium, Gallium, Phosphorus |
| Indium | Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |
| Indium | Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 |
| Phosphorus | IndiumGalliumPhosphide×3 | Mixer | Indium, Gallium, Phosphorus |
| Phosphorus | Watertight Steel | Alloy Blast Smelter | Steel×60, Carbon×10, Manganese×5, Silicon×10, Phosphorus×5, Sulfur×5, Aluminium×5 |
| Phosphorus | Talonite | Alloy Blast Smelter | Cobalt×40, Chrome×30, Phosphorus×20, Molybdenum×10 |
| Phosphorus | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Thaumium | Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |
| Thaumium | Koboldite | Alloy Blast Smelter | Nickel×35, Thaumium×30, Iron×35 |
| Thaumium | Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |
| EnderPearl | Enderium | Mixer | Platinum×2, Silver×2, Tin×2, Thaumium×3, EnderPearl×3 |
| BlackBronze | BlackSteel×5 | Mixer | BlackBronze, Nickel, Steel×3 |
| SterlingSilver | RedSteel×8 | Mixer | SterlingSilver, BismuthBronze, BlackSteel×4, Steel×2 |
| BismuthBronze | RedSteel×8 | Mixer | SterlingSilver, BismuthBronze, BlackSteel×4, Steel×2 |
| BlackSteel | RedSteel×8 | Mixer | SterlingSilver, BismuthBronze, BlackSteel×4, Steel×2 |
| BlackSteel | RedSteel×40 | Mixer | Copper×4, Silver×4, Bismuth, Zinc, BlackSteel×20, Steel×10 |
| BlackSteel | BlueSteel×8 | Mixer | RoseGold, Brass, BlackSteel×4, Steel×2 |
| BlackSteel | BlueSteel×64/64/32 | Mixer | Copper×19, Gold×16, Zinc×5, BlackSteel×80, Steel×40 |
| RoseGold | BlueSteel×8 | Mixer | RoseGold, Brass, BlackSteel×4, Steel×2 |
| NaquadahEnriched | EnrichedHolmium | Mixer | NaquadahEnriched×4, Holmium |
| NaquadahEnriched | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Holmium | EnrichedHolmium | Mixer | NaquadahEnriched×4, Holmium |
| NetherStar | Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst |
| Terbium | Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst |
| Unstable | Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst |
| Flerovium | Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst |
| InfinityCatalyst | Shijima | Mixer | NetherStar×8, Terbium×7, Unstable×4, Flerovium×3, InfinityCatalyst |
| TinAlloy | Churitsu | Mixer | TinAlloy×8 |
| Tritanium | Mellion | Mixer | Tritanium×11, Rubidium×11, FierySteel×7, Firestone×13 |
| Rubidium | Mellion | Mixer | Tritanium×11, Rubidium×11, FierySteel×7, Firestone×13 |
| FierySteel | Mellion | Mixer | Tritanium×11, Rubidium×11, FierySteel×7, Firestone×13 |
| Firestone | Mellion | Mixer | Tritanium×11, Rubidium×11, FierySteel×7, Firestone×13 |
| Aer | Energy Crystal | Alloy Blast Smelter | Aer×25, Terra×25, Ignis×25, Aqua×25 |
| Terra | Energy Crystal | Alloy Blast Smelter | Aer×25, Terra×25, Ignis×25, Aqua×25 |
| Terra | Titansteel | Alloy Blast Smelter | Tungsten Titanium Carbide×3, Ignis×1, Terra×1, Perditio×1 |
| Ignis | Energy Crystal | Alloy Blast Smelter | Aer×25, Terra×25, Ignis×25, Aqua×25 |
| Ignis | Blood Steel | Alloy Blast Smelter | Steel×5, Ignis×5 |
| Ignis | Titansteel | Alloy Blast Smelter | Tungsten Titanium Carbide×3, Ignis×1, Terra×1, Perditio×1 |
| Aqua | Energy Crystal | Alloy Blast Smelter | Aer×25, Terra×25, Ignis×25, Aqua×25 |
| Uranium 238 | Staballoy | Alloy Blast Smelter | Uranium 238×9, Titanium×1 |
| Tantalum | Tantalloy-60 | Alloy Blast Smelter | Tungsten×4, Tantalum×46 |
| Tantalum | Tantalum Carbide | Alloy Blast Smelter | Tantalum×50, Carbon×50 |
| Tantalloy-60 | Tantalloy-61 | Alloy Blast Smelter | Tantalloy-60×2, Titanium×12, Yttrium×8 |
| Yttrium | Tantalloy-61 | Alloy Blast Smelter | Tantalloy-60×2, Titanium×12, Yttrium×8 |
| Yttrium | Hastelloy-N | Alloy Blast Smelter | Yttrium×8, Molybdenum×16, Chrome×8, Titanium×8, Nickel×60 |
| Yttrium | Incoloy-MA956 | Alloy Blast Smelter | Iron×64, Aluminium×12, Chrome×20, Yttrium×4 |
| Bronze | Potin | Alloy Blast Smelter | Lead×40, Bronze×40, Tin×20 |
| Bronze | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Nichrome | Inconel-625 | Alloy Blast Smelter | Nickel×3, Chrome×7, Molybdenum×10, Invar×10, Nichrome×13 |
| Nichrome | Inconel-690 | Alloy Blast Smelter | Chrome×5, Niobium×10, Molybdenum×10, Nichrome×15 |
| Nichrome | Inconel-792 | Alloy Blast Smelter | Nickel×20, Niobium×10, Aluminium×20, Nichrome×10 |
| Nichrome | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| TungstenCarbide | Tungsten Titanium Carbide | Alloy Blast Smelter | TungstenCarbide×70, Titanium×30 |
| Zirconium | Zirconium Carbide | Alloy Blast Smelter | Zirconium×50, Carbon×50 |
| Thorium 232 | Arcanite | Alloy Blast Smelter | Thorium 232×40, Energy Crystal×40, Ordo×10, Perditio×10 |
| Energy Crystal | Arcanite | Alloy Blast Smelter | Thorium 232×40, Energy Crystal×40, Ordo×10, Perditio×10 |
| Energy Crystal | Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |
| Energy Crystal | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Ordo | Arcanite | Alloy Blast Smelter | Thorium 232×40, Energy Crystal×40, Ordo×10, Perditio×10 |
| Perditio | Arcanite | Alloy Blast Smelter | Thorium 232×40, Energy Crystal×40, Ordo×10, Perditio×10 |
| Perditio | Titansteel | Alloy Blast Smelter | Tungsten Titanium Carbide×3, Ignis×1, Terra×1, Perditio×1 |
| Potassium | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Lithium | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Lithium | HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |
| Hydrogen | Grisium | Alloy Blast Smelter | Titanium×18, Carbon×18, Potassium×18, Lithium×18, Sulfur×18, Hydrogen×10 |
| Kanthal | Eglin Steel Base Compound | Alloy Blast Smelter | Iron×12, Kanthal×3, Invar×15 |
| Eglin Steel Base Compound | Eglin Steel | Alloy Blast Smelter | Eglin Steel Base Compound×10, Sulfur×1, Silicon×4, Carbon×1 |
| Mercury | HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 |
| Mercury | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Barium | HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 |
| Calcium | HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 |
| Oxygen | HG-1223 | Alloy Blast Smelter | Mercury×1, Barium×2, Calcium×2, Copper×3, Oxygen×8 |
| Hafnium | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Talonite | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Rhenium | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Rhenium | Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |
| Niobium Carbide | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Hastelloy-X | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Tungsten Steel | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Tungsten Steel | Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |
| Tungsten Steel | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Zirconium Carbide | HS188-A | Alloy Blast Smelter | Cobalt×20, Hafnium×20, Talonite×16, Rhenium×10, Niobium Carbide×10, Hastelloy-X×8, Tungsten Steel×8, Zirconium Carbide×8 |
| Trinium | Trinium Titanium Alloy | Alloy Blast Smelter | Trinium×3, Titanium×7 |
| Trinium | Trinium Naquadah Alloy | Alloy Blast Smelter | Trinium×5, Naquadah×9 |
| Trinium | Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |
| Naquadah | Trinium Naquadah Alloy | Alloy Blast Smelter | Trinium×5, Naquadah×9 |
| Naquadah | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Trinium Naquadah Alloy | Trinium Naquadah Carbonite | Alloy Blast Smelter | Trinium Naquadah Alloy×9, Carbon×1 |
| Maraging Steel 350 | Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |
| Osmiridium | Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |
| Osmiridium | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Strontium | Arceus Alloy 2B | Alloy Blast Smelter | Trinium×30, Maraging Steel 350×40, Tungsten Steel×20, Osmiridium×10, Strontium×10 |
| Helium | HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |
| Erbium | HeLiCoPtEr | Alloy Blast Smelter | Helium×20, Lithium×20, Cobalt×20, Platinum×20, Erbium×20 |
| Hastelloy-N | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Samarium | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Argon | Lafium Compound | Alloy Blast Smelter | Hastelloy-N×8, Naquadah×4, Samarium×2, Tungsten×4, Argon×2, Aluminium×6, Nickel×8, Carbon×2 |
| Argon | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Zeron-100 | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Naquadria | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Gadolinium | Cinobite A243 | Alloy Blast Smelter | Zeron-100×16, Naquadria×7, Gadolinium×5, Aluminium×3, Mercury×2, Tin×2, Titanium×12, Osmiridium×6 |
| Inconel-792 | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Eglin Steel | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Eglin Steel | Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |
| Cerium | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Ytterbium | Pikyonium 64B | Alloy Blast Smelter | Inconel-792×16, Eglin Steel×10, NaquadahEnriched×8, Cerium×6, Antimony×4, Platinum×4, Ytterbium×2, Tungsten Steel×8 |
| Stainless Steel | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Tungsten Carbide | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Incoloy-MA956 | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Iodine | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Radon | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Germanium | Abyssal Alloy | Alloy Blast Smelter | Stainless Steel×10, Tungsten Carbide×10, Nichrome×10, Bronze×10, Incoloy-MA956×10, Iodine×2, Radon×2, Germanium×2 |
| Germanium | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Dysprosium | Laurenium | Alloy Blast Smelter | Eglin Steel×40, Indium×10, Chrome×20, Dysprosium×5, Rhenium×5 |
| Nitinol 60 | Botmium | Alloy Blast Smelter | Nitinol 60×2, Osmium×12, Ruthenium×12, Thallium×6 |
| Ruthenium | Botmium | Alloy Blast Smelter | Nitinol 60×2, Osmium×12, Ruthenium×12, Thallium×6 |
| Thallium | Botmium | Alloy Blast Smelter | Nitinol 60×2, Osmium×12, Ruthenium×12, Thallium×6 |
| Tungsten Titanium Carbide | Titansteel | Alloy Blast Smelter | Tungsten Titanium Carbide×3, Ignis×1, Terra×1, Perditio×1 |
| Arcanite | Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |
| Titansteel | Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |
| Black Steel | Octiron | Alloy Blast Smelter | Arcanite×30, Titansteel×30, Energy Crystal×5, Black Steel×10, Thaumium×25 |
| Lanthanum | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Palladium | Black Titanium | Alloy Blast Smelter | Titanium×55, Lanthanum×12, Tungsten×8, Cobalt×6, Manganese×4, Phosphorus×4, Palladium×4, Niobium×2, Argon×5 |
| Palladium | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Arsenic | Babbit Alloy | Alloy Blast Smelter | Tin×10, Lead×72, Antimony×16, Arsenic×2 |
| Cadmium | Indalloy 140 | Alloy Blast Smelter | Bismuth×47, Lead×25, Tin×13, Cadmium×10, Indium×5 |
| Stellite | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Silicon Carbide | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |
| Americium | Quantum | Alloy Blast Smelter | Stellite×15, Energy Crystal×5, Silicon Carbide×5, Gallium×5, Americium×5, Palladium×5, Bismuth×5, Germanium×5 |

### 3.3 Backup vein-name entries (269)

The backup HTML's `veins` map (vein display-name → material list; repetition approximates material weight) is the secondary source cross-checked against §1. Entries:

- **Naquadah**: `Naquadah`, `Naquadah`, `Naquadah`, `Neutronium`, `Naquadria`, `Naquadah (мелкая руда)`
- **NaquadahEnriched**: `Naquadah`, `Naquadria`, `Tiberium`, `Tiberium`
- **Lignite**: `LigniteCoal`, `LigniteCoal`, `LigniteCoal`, `Coal`
- **Coal**: `LigniteCoal`, `Coal`, `Coal`, `Coal`, `Diamond`, `RossCarbon`, `Coal (мелкая руда)`
- **Magnetite**: `Magnetite`, `Magnetite`, `Gold`, `Gold`, `VanadiumGold`
- **Iron**: `Magnetite`, `Copper`, `GTPP0`, `GTPP0`, `GTPP0`, `GTPP0`, `Iron (мелкая руда)`
- **VanadiumMagnetite**: `Magnetite`, `Gold`
- **Gold**: `Gold`, `InfusedGold`, `InfusedGold`, `VanadiumGold`, `Gold (мелкая руда)`
- **BrownLimonite**: `Iron`
- **YellowLimonite**: `Iron`
- **BandedIron**: `Iron`, `Europa`
- **Malachite**: `Iron`
- **Tin**: `Cassiterite`, `Cassiterite`, `Cassiterite`, `Tin (мелкая руда)`
- **Cassiterite**: `Cassiterite`, `CopperTin`, `Mica`
- **Tetrahedrite**: `Tetrahedrite`, `Tetrahedrite`, `CopperSulfits`, `Ross128baCopperSulfits`
- **Copper**: `Tetrahedrite`, `Copper`, `Copper (мелкая руда)`
- **Stibnite**: `Tetrahedrite`, `Bismuth`
- **NetherQuartz**: `NetherQuartz`, `NetherQuartz`, `NetherQuartz`, `Netherquartz (мелкая руда)`
- **Quartzite**: `NetherQuartz`, `Quartz`, `QuartzSpace`
- **Sulfur**: `Sulfur`, `Sulfur`, `Europa`, `SulfurIce`, `Sulfur (мелкая руда)`
- **Pyrite**: `Sulfur`, `Copper`
- **Sphalerite**: `Sulfur`, `Fluorspar`
- **Chalcopyrite**: `Copper`, `CopperTin`
- **Bauxite**: `Bauxite`, `Rutile`
- **Ilmenite**: `Bauxite`, `Bauxite`, `TitaniumChrome`
- **Aluminium**: `Bauxite`
- **RockSalt**: `Salts`
- **Salt**: `Salts`
- **Lepidolite**: `Salts`, `Thorianit`
- **Spodumene**: `Salts`, `Thorianit`
- **Redstone**: `Redstone`, `Redstone`, `Redstone (мелкая руда)`
- **Ruby**: `Redstone`, `Ruby (мелкая руда)`
- **Cinnabar**: `Redstone`, `AquaIgnis`, `TerraAer`, `PerditioOrdo`
- **Soapstone**: `Soapstone`
- **Talc**: `Soapstone`
- **Glauconite**: `Soapstone`, `Olivine`
- **Pentlandite**: `Soapstone`, `Nickel`
- **Garnierite**: `Nickel`
- **Nickel**: `Nickel`, `IridiumMytryl`, `Osmium`, `Osmium`, `Nickel (мелкая руда)`
- **Cobaltite**: `Nickel`
- **Cooperite**: `Platinum`, `PlatinumChrome`
- **Palladium**: `Platinum`, `PlatinumChrome`, `IridiumMytryl`
- **Platinum**: `Platinum`, `PlatinumChrome`, `InfusedGold`
- **Iridium**: `Platinum`, `IridiumMytryl`, `Osmium`
- **Pitchblende**: `Pitchblende`, `Pitchblende`
- **Uraninite**: `Pitchblende`, `Pitchblende`, `Uranium`, `Uranium`, `Thorianit`
- **Bastnasite**: `Monazite`, `Monazite`
- **Monazite**: `Monazite`
- **Neodymium**: `Monazite`, `SecondLanthanid`
- **Wulfenite**: `Molybdenum`
- **Molybdenite**: `Molybdenum`
- **Molybdenum**: `Molybdenum`, `EuropaCore`
- **Powellite**: `Molybdenum`
- **Scheelite**: `Tungstate`, `Tungstate`, `Desh`, `RossTungstate`, `Ross128baTungstate`
- **Tungstate**: `Tungstate`, `Desh`, `EuropaCore`, `Tungstate (мелкая руда)`
- **Lithium**: `Tungstate`
- **Almandine**: `Sapphire`
- **Pyrope**: `Sapphire`
- **Sapphire**: `Sapphire`, `Sapphire (мелкая руда)`
- **GreenSapphire**: `Sapphire`, `Greensapphire (мелкая руда)`
- **Grossular**: `Manganese`
- **Spessartine**: `Manganese`
- **Pyrolusite**: `Manganese`, `LuVTantalite`
- **Tantalite**: `Manganese`, `LuVTantalite`
- **Barite**: `Quartz`, `QuartzSpace`, `Fluorspar`
- **CertusQuartz**: `Quartz`, `Quartz`, `QuartzSpace`, `QuartzSpace`, `CertusQuartz`, `CertusQuartz`, `Certusquartz (мелкая руда)`
- **Graphite**: `Diamond`, `Diamond`, `RossCarbon`, `RossCarbon`
- **Diamond**: `Diamond`, `RossCarbon`, `Diamond (мелкая руда)`
- **Bentonite**: `Olivine`
- **Magnesite**: `Olivine`, `Europa`
- **Olivine**: `Olivine`, `Ross128baAmethyst`, `Olivine (мелкая руда)`
- **Apatite**: `Apatite`, `Apatite`, `LuVTantalite`
- **TricalciumPhosphate**: `Apatite`
- **Pyrochlore**: `Apatite`, `LuVTantalite`
- **Galena**: `Galena`, `Galena`, `TFGalena`, `Fluorspar`
- **Silver**: `Galena`, `TFGalena`, `Silver (мелкая руда)`
- **Lead**: `Galena`, `TFGalena`, `Lead (мелкая руда)`
- **Lazurite**: `Lapis`
- **Sodalite**: `Lapis`
- **Lapis**: `Lapis`, `Lapis (мелкая руда)`
- **Calcite**: `Lapis`
- **Beryllium**: `Beryllium`, `Beryllium`
- **Emerald**: `Beryllium`, `Emerald (мелкая руда)`
- **Thorium**: `Beryllium`, `UraniumGTNH`, `RichNuclear`, `RichNuclear`
- **Uranium**: `Uranium`, `Uranium`, `UraniumGTNH`, `RichNuclear`
- **Oilsands**: `OilSand`, `OilSand`, `OilSand`, `OilSand`
- **Neutronium**: `Neutronium`, `InfinityCatalyst`, `CosmicNeutronium`, `Neutronium (мелкая руда)`
- **Adamantium**: `Neutronium`, `InfinityCatalyst`
- **Titanium**: `Neutronium`, `Rutile`, `Titanium (мелкая руда)`
- **InfusedWater**: `AquaIgnis`
- **InfusedFire**: `AquaIgnis`
- **Amber**: `AquaIgnis`, `TerraAer`, `PerditioOrdo`, `Amber (мелкая руда)`
- **InfusedEarth**: `TerraAer`
- **InfusedAir**: `TerraAer`
- **InfusedEntropy**: `PerditioOrdo`
- **InfusedOrder**: `PerditioOrdo`
- **Vermiculite**: `CopperTin`
- **Alunite**: `CopperTin`, `SaltPeterElectrotine`
- **Chromite**: `TitaniumChrome`, `Chromite (мелкая руда)`
- **Uvarovite**: `TitaniumChrome`
- **Perlite**: `TitaniumChrome`
- **BasalticMineralSand**: `MineralSand`
- **GraniticMineralSand**: `MineralSand`
- **FullersEarth**: `MineralSand`, `KaoliniteZeolite`
- **Gypsum**: `MineralSand`
- **CassiteriteSand**: `GarnetTin`
- **GarnetSand**: `GarnetTin`, `NetherStar`
- **Asbestos**: `GarnetTin`
- **Diatomite**: `GarnetTin`, `SaltPeterElectrotine`
- **Kaolinite**: `KaoliniteZeolite`
- **Zeolite**: `KaoliniteZeolite`
- **GlauconiteSand**: `KaoliniteZeolite`
- **Kyanite**: `Mica`
- **Mica**: `Mica`
- **Pollucite**: `Mica`
- **Dolomite**: `Dolomite`
- **Wollastonite**: `Dolomite`
- **Trona**: `Dolomite`
- **Andradite**: `Dolomite`
- **Chrome**: `PlatinumChrome`, `VanadiumGold`, `EuropaCore`
- **Mithril**: `IridiumMytryl`
- **Osmium**: `Osmium`
- **Saltpeter**: `SaltPeterElectrotine`, `Saltpeter (мелкая руда)`
- **Electrotine**: `SaltPeterElectrotine`, `Draconium`, `Tengam`
- **Desh**: `Desh`, `Desh`, `Desh (мелкая руда)`
- **Draconium**: `Draconium`, `AwakenedDraconium`, `AwakenedDraconium`, `Draconium (мелкая руда)`
- **Jade**: `Draconium`, `Jade (мелкая руда)`
- **Vinteum**: `Draconium`, `Dilithium`
- **Quantium**: `Quantium`, `Quantium (мелкая руда)`
- **Amethyst**: `Quantium`, `Ross128baAmethyst`, `Amethyst (мелкая руда)`
- **Rutile**: `Quantium`, `Rutile`
- **Ardite**: `Quantium`
- **CallistoIce**: `CallistoIce`
- **Topaz**: `CallistoIce`, `Topaz (мелкая руда)`
- **BlueTopaz**: `CallistoIce`, `Bluetopaz (мелкая руда)`
- **Alduorite**: `CallistoIce`
- **Mytryl**: `Mytryl`, `Mythril (мелкая руда)`
- **Jasper**: `Mytryl`, `Jasper (мелкая руда)`
- **Ceruclase**: `Mytryl`
- **Vulcanite**: `Mytryl`
- **Ledox**: `Ledox`, `Ledox (мелкая руда)`
- **Opal**: `Ledox`, `Europa`, `Opal (мелкая руда)`
- **Orikalkum**: `Ledox`
- **Rubracium**: `Ledox`
- **Oriharukon**: `Oriharukon`, `Oriharukon (мелкая руда)`
- **Tanzanite**: `Oriharukon`, `Tanzanite (мелкая руда)`
- **Vyroxeres**: `Oriharukon`
- **Mirabilite**: `Oriharukon`
- **BlackPlutonium**: `BlackPlutonium`, `CosmicNeutronium`, `Blackplutonium (мелкая руда)`
- **GarnetRed**: `BlackPlutonium`, `NetherStar`, `Garnet`, `Garnetred (мелкая руда)`
- **GarnetYellow**: `BlackPlutonium`, `NetherStar`, `Garnet`, `Garnetyellow (мелкая руда)`
- **Borax**: `BlackPlutonium`
- **InfusedGold**: `InfusedGold`
- **Niobium**: `Niobium`
- **Yttrium**: `Niobium`
- **Gallium**: `Niobium`, `Niobium`
- **Tungsten**: `TungstenIrons`, `Tungsten (мелкая руда)`
- **Silicon**: `TungstenIrons`
- **DeepIron**: `TungstenIrons`, `Deepiron (мелкая руда)`
- **ShadowIron**: `TungstenIrons`
- **Plutonium241**: `UraniumGTNH`
- **Uranium235**: `UraniumGTNH`
- **Vanadium**: `VanadiumGold`
- **NetherStar**: `NetherStar`, `AwakenedDraconium`
- **Chrysotile**: `Garnet`
- **Realgar**: `Garnet`, `Realgar (мелкая руда)`
- **Cadmium**: `RareEarth`
- **Caesium**: `RareEarth`
- **Lanthanum**: `RareEarth`
- **Cerium**: `RareEarth`
- **Plutonium**: `RichNuclear`
- **Arsenic**: `HeavyPentele`
- **Bismuth**: `HeavyPentele`, `Bismuth`, `Bismuth (мелкая руда)`
- **Antimony**: `HeavyPentele`, `HeavyPentele`
- **Manganese**: `EuropaCore`
- **Samarium**: `SecondLanthanid`, `Tengam`
- **Tartarite**: `SecondLanthanid`, `SecondLanthanid`
- **MeteoricIron**: `Rutile`, `Meteoriciron (мелкая руда)`
- **Cryolite**: `TFGalena`
- **CertusQuartzCharged**: `CertusQuartz`, `Chargedcertus (мелкая руда)`
- **QuartzSand**: `CertusQuartz`
- **InfinityCatalyst**: `InfinityCatalyst`, `Infinitycatalyst (мелкая руда)`
- **Bedrockium**: `InfinityCatalyst`, `CosmicNeutronium`, `Bedrockium (мелкая руда)`
- **CosmicNeutronium**: `CosmicNeutronium`
- **Dilithium**: `Dilithium`, `Dilithium`
- **MysteriousCrystal**: `Dilithium`
- **Naquadria**: `Naquadria`
- **Trinium**: `Naquadria`
- **DraconiumAwakened**: `AwakenedDraconium`, `Awdraconium (мелкая руда)`
- **TengamRaw**: `Tengam`, `Tengam`
- **Nitrogen**: `NitrogenIce`
- **Ammonia**: `NitrogenIce`
- **Hydrogen**: `NitrogenIce`, `NitrogenIce`, `HydrocarbonIce`, `HHOIce`, `HHOIce`
- **Methane**: `HydrocarbonIce`
- **Carbon**: `HydrocarbonIce`, `HydrocarbonIce`, `CarbonIce`, `CarbonIce`
- **CarbonDioxide**: `CarbonIce`
- **Oxygen**: `CarbonIce`, `HHOIce`, `HHOIce`, `SulfurIce`, `SulfurIce`
- **SulfurDioxide**: `SulfurIce`
- **AGARDITE_CD**: `GTPP1`, `GTPP18`
- **AGARDITE_LA**: `GTPP1`, `GTPP18`
- **DEMICHELEITE_BR**: `GTPP1`, `GTPP14`
- **IRARSITE**: `GTPP1`, `GTPP6`, `GTPP14`
- **AGARDITE_ND**: `GTPP2`, `GTPP4`
- **AGARDITE_Y**: `GTPP2`
- **KASHINITE**: `GTPP2`, `GTPP11`
- **CERITE**: `GTPP2`, `GTPP3`, `GTPP5`, `GTPP12`
- **NICHROMITE**: `GTPP3`
- **XENOTIME**: `GTPP3`, `GTPP6`
- **HIBONITE**: `GTPP3`, `GTPP5`, `GTPP12`
- **GEIKIELITE**: `GTPP4`, `GTPP10`
- **CRYOLITE**: `GTPP4`, `GTPP11`, `GTPP13`
- **GADOLINITE_CE**: `GTPP4`, `GTPP15`, `GTPP18`
- **YTTRIALITE**: `GTPP5`
- **ZIRCONILITE**: `GTPP5`
- **ZIRKELITE**: `GTPP6`
- **CROCROITE**: `GTPP6`
- **HONEAITE**: `GTPP7`, `GTPP13`
- **MIESSIITE**: `GTPP7`, `GTPP12`
- **SAMARSKITE_Y**: `GTPP7`
- **SAMARSKITE_YB**: `GTPP7`, `GTPP17`
- **TITANITE**: `GTPP8`
- **ZIMBABWEITE**: `GTPP8`
- **ZIRCON**: `GTPP8`, `GTPP11`
- **FLORENCITE**: `GTPP8`, `GTPP9`, `GTPP13`, `GTPP17`
- **LANTHANITE_CE**: `GTPP9`
- **MaterialsFluorides.FLUORITE**: `GTPP9`, `GTPP11`, `GTPP16`
- **LAFOSSAITE**: `GTPP9`, `GTPP15`
- **YTTROCERITE**: `GTPP10`, `GTPP16`
- **LANTHANITE_LA**: `GTPP10`
- **RADIOBARITE**: `GTPP10`, `GTPP13`, `GTPP14`
- **ALBURNITE**: `GTPP12`
- **PERROUDITE**: `GTPP14`
- **FLUORCAPHITE**: `GTPP15`
- **GADOLINITE_Y**: `GTPP15`, `GTPP18`
- **LEPERSONNITE**: `GTPP16`
- **LAUTARITE**: `GTPP16`, `GTPP17`
- **POLYCRASE**: `GTPP17`
- **MaterialsElements.STANDALONE.RUNITE**: `GTPP19`, `GTPP19`, `GTPP19`, `GTPP19`
- **Thorianit**: `Thorianit`
- **Bismuthinit**: `Bismuth`
- **Bismutite**: `Bismuth`
- **Olenit**: `TurmalinAlkali`, `Ross128baTurmalinAlkali`
- **FluorBuergerit**: `TurmalinAlkali`, `Ross128baTurmalinAlkali`
- **ChromoAluminoPovondrait**: `TurmalinAlkali`, `Ross128baTurmalinAlkali`
- **VanadioOxyDravit**: `TurmalinAlkali`, `Ross128baTurmalinAlkali`
- **Arsenopyrite**: `Roquesit`
- **Ferberite**: `Roquesit`, `RossTungstate`, `Ross128baTungstate`
- **Loellingit**: `Roquesit`, `RossTungstate`, `Ross128baTungstate`
- **Roquesit**: `Roquesit`
- **Huebnerit**: `RossTungstate`, `Ross128baTungstate`
- **Djurleit**: `CopperSulfits`, `Ross128baCopperSulfits`
- **Bornite**: `CopperSulfits`, `Ross128baCopperSulfits`
- **Wittichenit**: `CopperSulfits`, `Ross128baCopperSulfits`
- **Forsterit**: `Forsterit`
- **Fayalit**: `Forsterit`, `Hedenbergit`, `RedZircon`, `Ross128baRedZircon`
- **DescloiziteCUVO4**: `Forsterit`, `Hedenbergit`
- **DescloiziteZNVO4**: `Forsterit`, `Hedenbergit`
- **Hedenbergit**: `Hedenbergit`, `Ross128baAmethyst`
- **FuchsitAL**: `RedZircon`, `Ross128baRedZircon`
- **RedZircon**: `RedZircon`, `Ross128baRedZircon`
- **FuchsitCR**: `RedZircon`, `Ross128baRedZircon`
- **Tiberium**: `Tiberium`, `Tiberium`
- **BArTiMaEuSNeK**: `Bart`, `Bart`, `Bart`, `Bart`
- **Prasiolite**: `Ross128baAmethyst`
- **Fluorspar**: `Fluorspar`
- **Zinc**: `Zinc (мелкая руда)`
- **Spinel**: `Foolsruby (мелкая руда)`
- **Firestone**: `Firestone (мелкая руда)`
- **Infinity**: `Infinity (мелкая руда)`

## 4. Elements & Isotopes (Element.java — periodic table)

Fields: protons / neutrons / additional mass / is-isotope flag. `_NULL` is the sentinel entry.

| Symbol | Protons | Neutrons | Add. mass | Name | Isotope |
|---|---|---|---|---|---|
| _NULL | 0 | 0 | 0 |  |  |
| H | 1 | 0 | 0 | Hydrogen |  |
| D | 1 | 1 | 0 | Deuterium | yes |
| T | 1 | 2 | 0 | Tritium | yes |
| He | 2 | 2 | 0 | Helium |  |
| He_3 | 2 | 1 | 0 | Helium-3 | yes |
| Li | 3 | 4 | 0 | Lithium |  |
| Be | 4 | 5 | 0 | Beryllium |  |
| B | 5 | 5 | 0 | Boron |  |
| C | 6 | 6 | 0 | Carbon |  |
| N | 7 | 7 | 0 | Nitrogen |  |
| O | 8 | 8 | 0 | Oxygen |  |
| F | 9 | 9 | 0 | Fluorine |  |
| Ne | 10 | 10 | 0 | Neon |  |
| Na | 11 | 11 | 0 | Sodium |  |
| Mg | 12 | 12 | 0 | Magnesium |  |
| Al | 13 | 13 | 0 | Aluminium |  |
| Si | 14 | 14 | 0 | Silicon |  |
| P | 15 | 15 | 0 | Phosphorus |  |
| S | 16 | 16 | 0 | Sulfur |  |
| Cl | 17 | 18 | 0 | Chlorine |  |
| Ar | 18 | 22 | 0 | Argon |  |
| K | 19 | 20 | 0 | Potassium |  |
| Ca | 20 | 20 | 0 | Calcium |  |
| Sc | 21 | 24 | 0 | Scandium |  |
| Ti | 22 | 26 | 0 | Titanium |  |
| V | 23 | 28 | 0 | Vanadium |  |
| Cr | 24 | 28 | 0 | Chrome |  |
| Mn | 25 | 30 | 0 | Manganese |  |
| Fe | 26 | 30 | 0 | Iron |  |
| Co | 27 | 32 | 0 | Cobalt |  |
| Ni | 28 | 30 | 0 | Nickel |  |
| Cu | 29 | 34 | 0 | Copper |  |
| Zn | 30 | 35 | 0 | Zinc |  |
| Ga | 31 | 39 | 0 | Gallium |  |
| Ge | 32 | 40 | 0 | Germanium |  |
| As | 33 | 42 | 0 | Arsenic |  |
| Se | 34 | 45 | 0 | Selenium |  |
| Br | 35 | 44 | 0 | Bromine |  |
| Kr | 36 | 48 | 0 | Krypton |  |
| Rb | 37 | 48 | 0 | Rubidium |  |
| Sr | 38 | 49 | 0 | Strontium |  |
| Y | 39 | 50 | 0 | Yttrium |  |
| Zr | 40 | 51 | 0 | Zirconium |  |
| Nb | 41 | 53 | 0 | Niobium |  |
| Mo | 42 | 53 | 0 | Molybdenum |  |
| Tc | 43 | 55 | 0 | Technetium |  |
| Ru | 44 | 57 | 0 | Ruthenium |  |
| Rh | 45 | 58 | 0 | Rhodium |  |
| Pd | 46 | 60 | 0 | Palladium |  |
| Ag | 47 | 60 | 0 | Silver |  |
| Cd | 48 | 64 | 0 | Cadmium |  |
| In | 49 | 65 | 0 | Indium |  |
| Sn | 50 | 68 | 0 | Tin |  |
| Sb | 51 | 70 | 0 | Antimony |  |
| Te | 52 | 75 | 0 | Tellurium |  |
| I | 53 | 74 | 0 | Iodine |  |
| Xe | 54 | 77 | 0 | Xenon |  |
| Cs | 55 | 77 | 0 | Caesium |  |
| Ba | 56 | 81 | 0 | Barium |  |
| La | 57 | 81 | 0 | Lantanium |  |
| Ce | 58 | 82 | 0 | Cerium |  |
| Pr | 59 | 81 | 0 | Praseodymium |  |
| Nd | 60 | 84 | 0 | Neodymium |  |
| Pm | 61 | 83 | 0 | Promethium |  |
| Sm | 62 | 88 | 0 | Samarium |  |
| Eu | 63 | 88 | 0 | Europium |  |
| Gd | 64 | 93 | 0 | Gadolinium |  |
| Tb | 65 | 93 | 0 | Terbium |  |
| Dy | 66 | 96 | 0 | Dysprosium |  |
| Ho | 67 | 97 | 0 | Holmium |  |
| Er | 68 | 99 | 0 | Erbium |  |
| Tm | 69 | 99 | 0 | Thulium |  |
| Yb | 70 | 103 | 0 | Ytterbium |  |
| Lu | 71 | 103 | 0 | Lutetium |  |
| Hf | 72 | 106 | 0 | Hafnium |  |
| Ta | 73 | 107 | 0 | Tantalum |  |
| W | 74 | 109 | 0 | Wolframium |  |
| Re | 75 | 111 | 0 | Rhenium |  |
| Os | 76 | 114 | 0 | Osmium |  |
| Ir | 77 | 115 | 0 | Iridium |  |
| Pt | 78 | 117 | 0 | Platinum |  |
| Au | 79 | 117 | 0 | Gold |  |
| Hg | 80 | 120 | 0 | Mercury |  |
| Tl | 81 | 123 | 0 | Thallium |  |
| Pb | 82 | 125 | 0 | Lead |  |
| Bi | 83 | 125 | 0 | Bismuth |  |
| Po | 84 | 124 | 0 | Polonium |  |
| At | 85 | 124 | 0 | Astatine |  |
| Rn | 86 | 134 | 0 | Radon |  |
| Fr | 87 | 134 | 0 | Francium |  |
| Ra | 88 | 136 | 0 | Radium |  |
| Ac | 89 | 136 | 0 | Actinium |  |
| Th | 90 | 140 | 0 | Thorium |  |
| Pa | 91 | 138 | 0 | Protactinium |  |
| U | 92 | 146 | 0 | Uranium |  |
| U_235 | 92 | 143 | 0 | Uranium-235 | yes |
| Np | 93 | 144 | 0 | Neptunium |  |
| Pu | 94 | 152 | 0 | Plutonium |  |
| Pu_241 | 94 | 149 | 0 | Plutonium-241 | yes |
| Am | 95 | 150 | 0 | Americium |  |
| Cm | 96 | 153 | 0 | Curium |  |
| Bk | 97 | 152 | 0 | Berkelium |  |
| Cf | 98 | 153 | 0 | Californium |  |
| Es | 99 | 153 | 0 | Einsteinium |  |
| Fm | 100 | 157 | 0 | Fermium |  |
| Md | 101 | 157 | 0 | Mendelevium |  |
| No | 102 | 157 | 0 | Nobelium |  |
| Lr | 103 | 159 | 0 | Lawrencium |  |
| Rf | 104 | 161 | 0 | Rutherfordium |  |
| Db | 105 | 163 | 0 | Dubnium |  |
| Sg | 106 | 165 | 0 | Seaborgium |  |
| Bh | 107 | 163 | 0 | Bohrium |  |
| Hs | 108 | 169 | 0 | Hassium |  |
| Mt | 109 | 167 | 0 | Meitnerium |  |
| Ds | 110 | 171 | 0 | Darmstadtium |  |
| Rg | 111 | 169 | 0 | Roentgenium |  |
| Cn | 112 | 173 | 0 | Copernicium |  |
| Nh | 113 | 171 | 0 | Nihonium |  |
| Fl | 114 | 175 | 0 | Flerovium |  |
| Mc | 115 | 173 | 0 | Moscovium |  |
| Lv | 116 | 177 | 0 | Livermorium |  |
| Ts | 117 | 177 | 0 | Teness |  |
| Og | 118 | 176 | 0 | Oganesson |  |
| Tn | 125 | 198 | 0 | Tritanium |  |
| SpFe | 26 | 42 | 0 | Meteoric Iron |  |
| De | 22 | 27 | 0 | Desh |  |
| Oh | 76 | 125 | 0 | Oriharukon |  |
| Di | 500 | 500 | 0 | Dimensionally Transcendent Matter |  |
| Ma | 0 | 0 | 100 | Magic |  |
| Nq | 130 | 200 | 0 | Naquadah |  |
| Nt | 0 | 100 | 0 | Neutronium |  |
| Tr | 123 | 203 | 0 | Tiberium |  |

---

## 5. Adaptation Notes (FR-010 traceability anchor)

Every value authored in `src/content/mining.ts` vein content traces to a table
above or to a note here.

**Feature 026 roster reconciliation (planning decision, 2026-12-17)**: the
§1 dimension filter yields **18** Overworld-bearing rows, while
`docs/gtnh-ore-veins-tool-requirements.csv` curates **17**. The feature adopts
the CSV roster: it **drops Manganese** (§1: Grossular/Spessartine/Pyrolusite/
Tantalite — gem/rare-earth class, no Overworld starter–mid band fit) and
**Apatite** (§1: Apatite/TricalciumPhosphate/Pyrochlore — fertilizer class),
and **adds Europa** (§1 dims Horus/DimensionDef.Europa/TcetiE — curated as an
"Europa-like" mid-band body; Magnesite/BandedIron/Sulfur/Opal fit the T2–T3
band). The CSV is the source of truth for 026 because it is the only source
carrying per-slot tier columns and min pickaxe/hammer tiers (FR-005 traceability).
Tier mapping for 026: CSV slot tiers {1,2,3,4} → game hardness/density
{2,3,4,6} (Wood→rusty, Stone→iron pickaxe, Iron→steel, Diamond→diamond
pickaxe), per material taking the max over its slot occurrences. Known
divergence: the Gold row's prose ("requires iron pickaxe for sporadic gold")
contradicts its own `sporadic_tier = 4` — the structured column wins (Gold →
H6, diamond era); the prose is stale. Accepted consequences: 41/49 channel
materials sit at H3 (the Overworld band really is Stone-tier bulk), and the
H5 rung (tungsten pickaxe) gates no ore.

Standing divergence rules (feature 025; rules 1–2 reworded for the 026
17-shaft model):

1. **Mechanics-only derivation** (FR-004, owner decision 2026-12-17): veins are
   authored for the game's 17-shaft ladder and 49-ore set using GTNH's *model
   shape* (4-slot material mix, rare sporadic finds) — never a port of
   GTNH's 122 veins / 55 small ores / Minecraft dimensions or Y-coordinates.
2. **Shaft ↔ vein-row mapping** (026): each shaft plays one §1 GTNH vein row
   1:1 (per-vein notes below); the shaft's position in the unlock ladder and
   its refresh percent play the role GTNH's global spawn weights + dimension
   bands play — starter rungs ↔ shallow Overworld rows (Copper/LigniteCoal/
   Coal/CopperTin), mid rungs ↔ bulk Overworld bodies (Iron/Magnetite/Salts/
   Soapstone/MineralSand/GarnetTin/KaoliniteZeolite/Europa/OilSand/Dolomite/
   Mica), late rungs ↔ diamond-era rich bodies (Gold/Redstone).
3. **Spawn weights** (`VeinDef.spawnWeight`) are scaled from the §1 per-vein
   `weight` column, renormalized per shaft so the authored shares are small
   integers; they are relative within a shaft only.
4. **Material shares** (`startMin`/`startMax`) scale the §1 slot semantics:
   primary = dominant body (≈55–75% of the vein's deposit total), secondary /
   in-between = smaller shares, sporadic = small band gated by `rareFreq`.
   Per-vein deposit totals stay within the shaft's current depletion band
   (~125 ore for the starter shaft) so FR-006 pacing does not regress.
5. **Sporadic `rareFreq`**: GTNH's sporadic slot is a chance-based extra
   material; the game gates it with an explicit percent roll, authored ≤ 25
   unless a higher frequency is explicitly noted (SC-002).
6. **GTNH materials with no game counterpart** (55+ small ores, dozens of vein
   materials) map onto the nearest game ore by role; where a §1 row's material
   earns a channel of its own in the 026 49-ore roster it keeps its GTNH name
   (e.g. `vanadium-magnetite`, `cassiterite-sand`), and Naquadah-class
   endgame materials stay unmapped — the 026 roster stops at gold/redstone.
   Recorded per-vein below.

### Per-vein authored notes (feature 026)

One bullet per authored node type in `src/content/mining.ts` (026: one body
per shaft — single-vein node types, `spawnWeight` 1 everywhere; §1's global
weight column is expressed through the shaft unlock ladder instead, so
standing rule 3's within-shaft renormalization is vacuous for this model).
Each shaft's 4-slot mix is taken 1:1 from its §1 GTNH row where that row has
4 distinct materials. Slot bands (standing rule 4 shape): primary 65–90,
secondary 26–38, in-between 13–21, sporadic 6–12, with three systematic
exceptions — rich late bodies (Magnetite/Gold/Redstone rows) take a wider
primary 85–110; same-material rows (LigniteCoal/Coal/OilSand, all 4 GTNH
slots one material) collapse to a single 108–132 primary; gold's sporadic
band widens to 8–16 (precious-metal widening). Sporadic gates: `rareFreq`
20 = standard GTNH sporadic slot; 15 = rare-trace sporadic (GTNH low-rank
materials, standing rule 3 rank compression); 25 = cross-ore sporadic where
both materials are major body channels (the LigniteCoal/Coal rows). Where a
GTNH row's secondary repeats its primary (Magnetite, Gold, Redstone,
LigniteCoal, Coal, OilSand), the secondary collapses into the primary. H/D
tiers per the tier-mapping note above (CSV slot tier → game H/D, max over
slot occurrences).

**Starter–mid bulk band (credits-earned thresholds 10–350, refresh 0.25):**

- `copper-vein` (copper shaft — starter, no unlock rule, free refresh) ← §1
  **Copper** (w80: Chalcopyrite primary / Iron secondary / Pyrite in-between /
  Copper sporadic). Exact 4-slot port: chalcopyrite H2/D2 65–90, iron H3/D3
  26–38, pyrite H3/D3 13–21, copper sporadic rf20 6–12.
- `lignite-coal-vein` ← §1 **LigniteCoal** (w160: Lignite×3 + Coal sporadic).
  Same-material row: lignite H2/D2 primary 108–132; coal sporadic rf25 6–12
  (cross-ore frequency — coal is a major body channel two rungs up the ladder).
- `coal-vein` ← §1 **Coal** (w80: Coal×3 + Lignite sporadic). Mirror of the
  row above: coal H2/D2 primary 108–132, lignite sporadic rf25 6–12.
- `copper-tin-vein` ← §1 **CopperTin** (w80: Chalcopyrite/Vermiculite/
  Cassiterite/Alunite). Exact 4-slot port, all at standing-rule-4 bands;
  alunite sporadic rf20 6–12.
- `magnetite-vein` ← §1 **Magnetite** (w160: Magnetite/Magnetite/Iron/
  VanadiumMagnetite). Secondary (Magnetite) collapses into the primary:
  magnetite H3/D3 85–110, iron H3/D3 in-between 16–24, vanadium-magnetite
  H4/D4 sporadic rf15 6–12 (rare-trace frequency).
- `iron-vein` ← §1 **Iron** (w120: BrownLimonite/YellowLimonite/BandedIron/
  Malachite). Exact 4-slot port, all H3/D3; malachite sporadic rf20 6–12.
- `europa-vein` ← §1 **Europa** (w110: Magnesite/BandedIron/Sulfur/Opal).
  Exact 4-slot port — curated into the roster per the reconciliation note
  above (§1 dims Horus/DimensionDef.Europa/TcetiE, played as a mid-band
  "Europa-like" body); opal sporadic rf20 6–12.
- `mineral-sand-vein` ← §1 **MineralSand** (w80: BasalticMineralSand/
  GraniticMineralSand/FullersEarth/Gypsum). Exact 4-slot port; gypsum
  sporadic rf20 6–12.
- `garnet-tin-vein` ← §1 **GarnetTin** (w80: CassiteriteSand/GarnetSand/
  Asbestos/Diatomite). Exact 4-slot port; diatomite sporadic rf20 6–12.

**Mid–late bulk band (thresholds 500–1800, refresh 0.28–0.30):**

- `kaolinite-zeolite-vein` ← §1 **KaoliniteZeolite** (w60: Kaolinite/Zeolite/
  FullersEarth/GlauconiteSand). Exact 4-slot port; glauconite-sand sporadic
  rf20 6–12.
- `salts-vein` ← §1 **Salts** (w50: RockSalt/Salt/Lepidolite/Spodumene).
  Exact 4-slot port; spodumene sporadic rf20 6–12.
- `soapstone-vein` ← §1 **Soapstone** (w40: Soapstone/Talc/Glauconite/
  Pentlandite). Exact 4-slot port; pentlandite sporadic rf20 6–12.
- `oil-sand-vein` ← §1 **OilSand** (w40: Oilsands×4). Same-material row:
  single oilsands H3/D3 primary 108–132, no sporadic slot.
- `dolomite-vein` ← §1 **Dolomite** (w40: Dolomite/Wollastonite/Trona/
  Andradite). Exact 4-slot port; andradite sporadic rf20 6–12.
- `mica-vein` ← §1 **Mica** (w20: Kyanite/Mica/Cassiterite/Pollucite). Exact
  4-slot port; pollucite sporadic rf15 6–12 (GTNH w20 low-rank row →
  rare-trace frequency).

**Late diamond-era band:**

- `gold-vein` (threshold 2500, refresh 0.30) ← §1 **Gold** (w160:
  Magnetite/Magnetite/VanadiumMagnetite/Gold). Secondary collapses into the
  primary: magnetite H3/D3 85–110, vanadium-magnetite H4/D4 in-between
  16–24, gold H6/D6 sporadic rf15 8–16. Tier divergence per the note above:
  the CSV `sporadic_tier = 4` column wins over the row's stale "requires
  iron pickaxe" prose → gold is diamond-era (earliest pickaxe tier 5).
- `redstone-vein` (pickaxe-tier gate: diamond — the ladder's only
  pickaxe-tier rule) ← §1 **Redstone** (w60: Redstone/Redstone/Ruby/
  Cinnabar). Secondary collapses into the primary: redstone H6/D6 85–110,
  ruby H4/D4 in-between 16–24, cinnabar H3/D3 sporadic rf20 6–12. The H6
  body is diamond-era by construction (tier mapping above).
