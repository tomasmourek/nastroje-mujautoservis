# nastroje-mujautoservis — projektová mapa

## Nasazení IC Office Průvodce 2.62.5 — 2026-12-17

- Nasazen merge `b34fc0c` ([PR #59](https://github.com/tomasmourek/nastroje-mujautoservis/pull/59)) z větve `prvni-verze`. Podle `git ls-remote` byl HEAD větve na GitHubu těsně před spuštěním `b34fc0c`. Coolify (RS 1000, `159.195.83.205`, aplikace `5wvbppnjadlaqcwc07ikri3d`) spustil deployment `z8zautzptezbscl7nf1dzbyd` tlačítkem Deploy v 19:51:05 UTC (20:51:05 Europe/Prague). Podle logu stáhl commit `b34fc0c143c560a308b61abc674ea6b78d14a127` a za 13 s skončil stavem Success. Nastavení aplikace se nezměnilo.
- Zdroj `ic-office-pruvodce-v2` `0d82889` ([PR #9](https://github.com/tomasmourek/ic-office-pruvodce-v2/pull/9), v době nasazení otevřený): scénář Sklady vede na „Naskladnit z dodacího listu“ a projde import se třemi panely (Inter Cars) i se čtyřmi („Ostatní“). Verze 2.62.5 nahrazuje 2.62.4, která u Inter Cars na importu uvázla. Verze 2.62.4 byla nasazená týž den od 18:57:58 UTC (merge `5b7381a`, [PR #58](https://github.com/tomasmourek/nastroje-mujautoservis/pull/58), deployment `y5bnwfah9o7jteghnqses0dd`). Její ZIPy zůstávají ke stažení na přímých adresách, stránka na ně neodkazuje.
- Živé ověření přes HTTPS: `/pruvodce/` vrací 200 a ukazuje „Verze 2.62.5“ se šesti ZIPy v2.62.5. Živý `pruvodce/index.html` má stejný SHA256 jako Git objekt v `b34fc0c`. Všech 66 ZIPů z `tutorial/ke-stazeni/` a `pruvodce/ke-stazeni/` se stáhne z `/pruvodce/ke-stazeni/` a SHA256 odpovídá Git objektům. Původní adresa `/tutorial/ke-stazeni/` funguje dál. Ověření nezahrnuje instalaci a chování doplňku v prohlížečích ani potvrzení „Ano“ v IC Office, které zapisuje do skladu.

## Nasazení IC Office Průvodce 2.62.3 — 2026-12-17

- Nasazen merge `d3efecb` ([PR #56](https://github.com/tomasmourek/nastroje-mujautoservis/pull/56)) z větve `prvni-verze`. Podle `git ls-remote` byl HEAD větve na GitHubu těsně před spuštěním `d3efecb`. Coolify (RS 1000, `159.195.83.205`, aplikace `5wvbppnjadlaqcwc07ikri3d`) spustil deployment `ywzpxewkjnrqsbnnmcdxtwpp` tlačítkem Deploy v 17:56:11 UTC (18:56:11 Europe/Prague). Podle logu stáhl commit `d3efecbc76000f4cd2796ec0bacbf4f8c0d8d170` a za 19 s skončil stavem Success. Nastavení aplikace se nezměnilo.
- Živé ověření přes HTTPS: `/pruvodce/` vrací 200 a ukazuje „Verze 2.62.3“ se šesti ZIPy v2.62.3. Živý `pruvodce/index.html` má stejný SHA256 jako Git objekt v `d3efecb`. Všech 54 ZIPů v `pruvodce/ke-stazeni/` vrací 200 a jejich SHA256 odpovídá Git objektům z `tutorial/ke-stazeni/` a `pruvodce/ke-stazeni/`. Původní adresa `/tutorial/ke-stazeni/` funguje dál. Ověření nezahrnuje instalaci a chování doplňků v prohlížečích.

## Rozpracované zakázky s položkami a nákupními cenami — 2026-11-25

- Zdroj `ic-office-ucetni-sestavy` `7cee75b` ([PR #35](https://github.com/tomasmourek/ic-office-ucetni-sestavy/pull/35)): v sestavě Rozpracované zakázky jsou dvě volby, které si prohlížeč pamatuje, „Vypsat položky zakázek“ a „Materiál v nákupních cenách podle skladových karet“. Doplněk 0.6.9 čte položky z editace zakázky a nákupní cenu z výpočtu marže IC Office (jen GET).
- Zdroj: 353 testů prošlo, 4 přeskočeny, build prošel. Funkce doplňku proběhla živě v IC Office na 27 zakázkách; nákup „Sada ložisek kol“ 2 ks = 1 729,80 Kč odpovídá exportu Naskladněné zboží. Webový build 67/67 souborů odpovídá zdrojovému `dist/` podle SHA256; `api/` se nemění (po normalizaci konců řádků shodné se zdrojem).

## Nasazení automatického odesílání účetní — 2026-11-17

- Zdroj `ic-office-ucetni-sestavy` `894e19a` ([PR #25](https://github.com/tomasmourek/ic-office-ucetni-sestavy/pull/25)): serverový denní/měsíční plán s potvrzeným nastavením, ověřením vlastního IČO, kontrolou úplnosti a trvalou ochranou proti opakovanému odeslání.
- Zdrojové testy 303 + 182 prošly (čtyři zákaznické přeskočeny), build a lint prošly. SHA256 kandidáta odpovídá zdroji. Lokální Docker build i spuštění bez síťového přístupu prošly; služba vytvořila čtyři databáze a odmítla neautorizované účetní API.
- Nasazeno bez Computer Use přes Coolify, revize `499b25b` (PR #31 a oprava portu PR #32), dokončeno v 15:58:17 UTC. Všech 67 veřejných a 79 serverových souborů odpovídá Gitu podle SHA256; API je připravené, čtyři databáze mají integritu `ok` a původní trvalý svazek zůstal zachovaný. Není aktivovaný účetní plán ani zaznamenaný pokus o odeslání. Skutečný účetní import a doručení účetní zůstávají neověřené. [Konfigurace, důkazy a podmínky přejímky](docs/nastroje-mujautoservis-automaticke-odesilani-2026-11-17.md).

## Produkční ověření širokého importu — 2026-11-15

- Zdroj 67b59f3 (PR #21), doplněk 0.6.2, nasazovací PR #26 (`eac4298`); Coolify dokončil nasazení v 10:20:15 UTC. Dva skutečné importy 1. 1. 2025 až 31. 10. 2026 zachovaly sedm sestav a 157 PDF; v IC Office zůstalo stejných 164 ID. ZIP má úplný CSV a 157 PDF, doklad 1552053 má 44 stran a 2 309 položek. Při HTTP 500 je připraven ověřený tiskový podklad bez nového vystavení; všechna PDF byla při přejímce dostupná, fallback tedy nebyl použit. Zůstává 19 upozornění na zdrojová účetní data. [Evidence a hranice důkazu](docs/nastroje-mujautoservis-uplny-tiskovy-podklad-2026-11-15.md).

## Ověřený serverový plán katalogu — 2026-11-15

- Nasazena oprava přihlášení z PR #24, revize `39630fb`. Skutečný plán stáhl 15. 11. v 03:17:15 Europe/Prague katalog 3 103 položek z 18 skladů při úplně zavřeném Chrome; procesy Chrome byly před i po termínu nulové. Stažené XML a Excel jsou čitelné a odpovídají počtům serveru.
- Automat zůstal aktivní denně v 06:00, potvrzeno po obnovení stránky. Počítač nebyl fyzicky vypnutý, týdenní/měsíční splatný běh a restart serveru nejsou součástí důkazu. [Nasazení a skutečné ověření](docs/nastroje-mujautoservis-prihlaseni-primo-katalog-2026-11-15.md). Starší oddíly níže zachycují předchozí checkpointy.

## Samoobslužné připojení katalogu — 2026-11-15

- Kandidát ze zdroje `ic-office-ucetni-sestavy` `245aa17`: přihlášení e-mailovým odkazem a průvodce katalogem bez ručně vydávaného kódu. Starší kódy i samostatné oprávnění pro účetní zůstávají zachované. SHA256 se shoduje u všech 67 webových a 12 API souborů.
- Zdroj: 257 aplikačních a 86 serverových testů, build a lint prošly; čtyři zákaznické testy přeskočené, deset dosavadních lint varování. Desktopový/mobilní scénář se simulovaným API prošel, nezávislé review po opravách bez dalších nálezů. Nové nasazení, skutečné SMTP, IC Office a splatný serverový běh zatím nejsou ověřené. [Konfigurace a hranice důkazů](docs/nastroje-mujautoservis-samoobsluzne-pripojeni-2026-11-15.md).

## Oprava skladových pohybů — produkční ověření 2026-11-14

- Doplněk 0.6.1 je nasazen z `nastroje-mujautoservis` `6f81a9a` (zdroj `ic-office-ucetni-sestavy` `f962c84`); Coolify dokončil nasazení v 12:52:51 UTC. Pohyb 1608728 má uložené správné datum 24. 8. 2026. Chyby označují ID pohybu a platná vratka se zpracuje jako příjem.
- Skutečné importy 24. 8. → 24. 9. → opakování prošly. Změna období odstranila staré exporty; opakování zachovalo seznam souborů a všech sedm sestav. V IC Office zůstalo 157 různých ID dokladů, testovaná ID jednotlivě právě jednou.
- Oba stažené ZIPy mají správné souhrny. Zářijový balíček obsahuje stejnou historickou výdejku 20268 pod třemi různými ID pohybů; nejde o nové doklady po opakování, ale deduplikace sdílených originálů zbývá. Široký import 14. 11. blokoval ERROR 500 PDF pohybu 1552053 v IC Office; celé období není úspěšně ověřené. Serverový plán byl následně ověřen 15. 11.; viz aktuální checkpoint výše.
- Cílené kontroly 163/163 a katalogové testy 69/69, lint, TypeScript a build prošly. Při této přejímce 14. 11. selhaly čtyři nesouvisející SMTP mock testy úplné sady; jde o historický výsledek. [Přesné důkazy a omezení](docs/ic-office-ucetni-sestavy-datum-pohybu-2026-11-14.md).


## Nasazení Celkového přehledu s grafy — 2026-11-14

- Zdroj `ic-office-ucetni-sestavy` `38752fc` (PR #15): nový `#prehled` se čtyřmi grafy tržeb, stavu úhrady faktur a skladových příjmů/výdejů. Všech 67 webových souborů odpovídá zdrojovému buildu podle SHA256. API se nemění; kandidát vychází z `d5b7442` a zachovává novější opravu přesměrování přihlášení.
- Deset cílených testů a úplný build prošly po aktualizaci základu. Místní Chrome ověřil částky proti sestavám, změnu období, oba motivy a šířky 1440/390 px; vizuální review skončilo `ship`. [Datový kontrakt a snímky](docs/celkovy-prehled-grafy.md).
- Na výslovný pokyn uživatele začleněno přímo přes GitHub: zdrojové PR #15 (`90afcdf`), nasazovací PR #19 (`7e967b1`). Coolify dokončil deployment `7y4n6kjnuqoaocm3ivuyrfnm` v 08:54:05 UTC. Veřejný JavaScript a CSS odpovídají Git blobům podle SHA256. Produkční Chrome na ukázkových datech ověřil prázdný stav, čtyři grafy proti detailním sestavám, změnu období, oba motivy a šířky 1440/390 px bez vodorovného přesahu. Nejde o nový zákaznický import IC Office. [Nasazovací evidence a snímky](docs/nastroje-mujautoservis-celkovy-prehled-2026-11-14.md).

## Přesměrování serverového přihlášení — 2026-11-14

- Kandidát přebírá zdroj `ic-office-ucetni-sestavy` `5f47eaf`: v přihlašovacím přesměrování dovolí jediný omezený parametr `_fid` a před GET jej odstraní. API modul je bajtově shodný se zdrojem. Produkce `8f51c39` zaznamenala čtyři chyby `IC_LOGIN / presmerovani-parametry`; konkrétní parametr odpovědi není doložený.
- Zdroj: 69 serverových testů, sestavení převodníku a lint prošly (10 dosavadních varování). Syntaxe převzatého API prošla. Oprava je zahrnuta v nasazení `7e967b1` z 14. 11. v 08:54:05 UTC; skutečné přihlášení ani serverový naplánovaný export nejsou tímto ověřením grafů potvrzené. [Důkazy a hranice ověření](docs/serverove-pripojeni-katalogu-diagnostika-2026-11-14.md).

## Diagnostika připojení katalogu — 2026-11-14

- Bezpečný přenos pevných chybových kódů a kroku selhání přes worker, plánovač a API. Místní kontroly prošly; skutečná příčina produkčního přihlášení a serverový export čekají na nový pokus po nasazení. [Důkazy a hranice ověření](docs/serverove-pripojeni-katalogu-diagnostika-2026-11-14.md).


## Kandidát serverového stahování katalogu — 2026-11-14

- Větev `codex/nastroje-mujautoservis-serverovy-katalog`, základ `d31b096`: příprava Node.js 24 se SQLite, nginx a pevného adresáře `/var/lib/ic-office-katalog`. API proxy čeká nejvýše 120 sekund; SMTP a veřejné cesty zůstávají zachované.
- Převzatý zdroj `ic-office-ucetni-sestavy` `ba34083`: 67 souborů webového buildu a 10 souborů API odpovídá zdroji podle SHA256. Před aktivací je nutný explicitní trvalý svazek v Coolify a šifrovací klíč. Uživatel s přístupovým kódem firmy si pak sám připojí svůj účet IC Office a zapne plán. Stejný účet nelze připojit více firmám. Bez konfigurace automat neběží. Kandidát není produkční nasazení.
- Místně prošlo 225 aplikačních a 60 serverových testů, čtyři zákaznické testy bez podkladů jsou přeskočené. Build a lint bez chyb (10 dosavadních varování), syntaxe spouštěcích skriptů a API i instalace závislostí z lockfile prošly. Prohlížeč se simulovaným API ověřil všechny četnosti, stažení a odpojení při šířkách 1440 a 375 px; nejde o skutečný serverový import IC Office. Nezávislé review zdroje uzavřelo nálezy po opravách, reviewer testy nespouštěl.
- Docker daemon na hostiteli není dostupný; kontejner, obnova svazku ani skutečný automatický import dosud nejsou ověřené. [Konfigurace, přejímka a hranice důkazů](docs/nastroje-mujautoservis-serverovy-katalog-2026-11-14.md).

## Nasazení 0.6.0 — export skladového katalogu — 2026-11-13

- Zdroj `ic-office-ucetni-sestavy` `c9f5920` začleněn PR #11 (merge `6729486`). Nová sekce Export skladového katalogu (`#google-sklady`): XML katalog všech skladů a nastavení denního, týdenního a měsíčního běhu. Plán se zatím ukládá jen místně, automatizace není aktivní.
- Claude Code začlenil nasazovací PR #13; Coolify nasadil commit `adb131e`, stav `finished` v 22:26:48 UTC. Ruční i následný skutečný import doplňkem 0.6.0 a stažení XML na produkci: 3 103 položek, 18 skladů, 3 053 kódů; všechna exportovaná pole a součty odpovídají zdroji. Opakování obou způsobů importu nezměnilo počty ani hash XML; všechny čtyři stažené XML jsou bajtově shodné. Denní, týdenní a měsíční nastavení přetrvalo obnovení stránky, 31. den se v listopadu správně omezil na 30. Automatický běh není implementovaný; Firefox a Edge v této etapě nebyly samostatně živě testovány.
- `sestavy/` odpovídá zdrojovému `dist/` (67/67 souborů podle SHA256). Zdroj: 225 testů prošlo, 4 přeskočeny, lint bez chyb, build prošel. [Důkazy a omezení produkčního ověření](docs/nastroje-mujautoservis-export-skladoveho-katalogu-2026-11-13.md).

## Nasazení instalačního panelu doplňku — 2026-11-13

- Claude Code začlenil zdrojové PR #10 a nasazovací PR #11 do `prvni-verze`. Coolify nasadil merge `5e3b36b`, deployment `afzewzgngqhqa0skocd1csae` skončil úspěšně ve 20:58:14 UTC. Produkční HTML, hlavní JavaScript, CSS a ZIP odpovídají kandidátu podle SHA256.
- Na produkci byly v integrovaném prohlížeči ověřeny všechny tři varianty panelu (Chrome, Edge, Firefox), jejich ruční návody a skutečné stažení ZIPu 0.5.3. Nejde o test tří samostatných enginů. Vydavatelské účty ani zveřejněné odkazy dosud nejsou, instalace z obchodů není dostupná.
- Zdroj: 193 testů prošlo, čtyři bez zákaznických dat přeskočeny, TypeScript a build prošly. Místní Chrome ověřil volbu všech tří návodů a stažení ZIPu. Všech 67 souborů kandidáta odpovídá zdrojovému `dist/` podle SHA256. [Podrobnosti a hranice ověření](docs/nastroje-mujautoservis-instalace-doplnku-2026-11-13.md).

## Aktuální checkpoint vydání 0.5.3 — 2026-11-13

- Produkční 0.5.3 je nasazena z `98c6e2b`; Coolify dokončil nasazení v 19:31:19 UTC. Veřejný JavaScript i ZIP odpovídají kandidátu podle SHA256.
- Skutečné A (říjen) → B (11.–12.11.) → B v Chrome prošlo bez ruční změny zapamatované stránky 17. Sedm sestav se při stejném filtru přesně shoduje; v IC Office zůstalo pět stejných dokladů bez duplicit. Stažený ZIP obsahuje pět PDF a správný souhrn dvou příjemek a tří výdejek pouze za B. Lokálně 183 testů a build prošly; nezávislé review Claude Code bez nálezů, 61 cílených testů úspěšných.
- Firefox a Edge samostatně neověřeny. Podrobnosti: [evidence vydání](docs/nastroje-mujautoservis-podpora-firefox-2026-11-13.md). Starší oddíly níže zachycují předchozí etapy.

Projekt: nastroje-mujautoservis. Větev: `prvni-verze`. Datum: 2026-11-03.
Účel: rozcestník projektu, doložený stav a další ověřitelný výsledek.

## Identita a umístění

- Produkt, publikum, doména: rozcestník nástrojů pro autoservisy; majitelé a účetní autoservisů. Doména `https://nastroje.mujautoservis.eu` (wildcard DNS `*.mujautoservis.eu` → Netcup).
- Remote a checkout: `C:\Projekty\nastroje-mujautoservis`, veřejný GitHub `tomasmourek/nastroje-mujautoservis` (zveřejněn 2026-11-03 na pokyn uživatele, aby jej Coolify stahoval bez klíče; obsahuje jen veřejně servírované soubory).
- Nasazení: Coolify na Netcupu, projekt `nastroje-mujautoservis`, aplikace `nastroje-mujautoservis` (Public Git Repository, větev `prvni-verze`, Dockerfile, port 80). Automatické nasazení po pushi není nastavené; nasazuje se tlačítkem Deploy.
- Vztahy: pod `/sestavy/` se nasazuje build repozitáře `ic-office-ucetni-sestavy`. Odkazuje na archiv.mujautoservis.eu, mujkalendar.eu, mojerezervace.eu a mojefaktura.eu. Vzhled podle úvodní stránky archiv.mujautoservis.eu (od 2026-11-03), přepínání motivu z `atomys-design-system` 2.1.0.

## Produkt

- Rozhodnuto uživatelem: publikum autoservisy; obecné nástroje a atomys.eu jen jako odkaz; samostatný repozitář (původně soukromý, 2026-11-03 zveřejněn); nejdřív náhled, nasazení po schválení (schváleno 2026-11-03).
- Hypotézy: zájem servisů o bezplatné nástroje; formulace přínosů čekají na schválení.

## Aktuální stav

- Etapa: první veřejná verze nasazená na produkci.
- Ověřeno lokálně 2026-11-03: stránka bez chyb v konzoli, na 375 px bez vodorovného přetečení, mobilní nabídka se otevírá, odkaz `sestavy/#nacteni` načte aplikaci a ukázková data; řádek faktury 2026102 v sestavě odpovídá číslům na stránce.
- Otevřené: živé ověření informací o úložišti; automatické nasazení po pushi.

## Důkazy a vydání

- Kandidát opravy 2026-11-05: sestavy a API obsahují ochranu neověřeného automatického odeslání, přístupový kód v `sessionStorage` pro relaci panelu místo `localStorage` (při obnovení relace prohlížeče může zůstat dostupný) a povinné TLS pro SMTP. Změny jsou připravené lokálně; nasazení ani živé ověření tím není doložené. Zdroj a regresní testy jsou v repozitáři `ic-office-ucetni-sestavy`.
- Nezávislé review: neproběhlo.
- Živý smoke test 2026-11-03 (commit 2aa80b8): `/`, `/sestavy/` a assety vrací 200, HTTP přesměruje na HTTPS, certifikát Let's Encrypt platný do 2027-02-01, bezpečnostní hlavičky z `deploy/nginx.conf` přítomné; ukázková data se v živé aplikaci načtou bez chyb v konzoli a řádek faktury 2026102 za říjen 2026 odpovídá stránce. Ostatní domény sdíleného serveru odpovídaly 200.

## Oprava načítání období 2026-11-13

- Pracovní větev: `codex/nastroje-mujautoservis-oprava-obdobi`, základ `7904e2d`. Zdroj sestav: `ic-office-ucetni-sestavy`, commit `db6dbaf9aa0707e27fdd630749fea7c43c482a18`.
- Změna období importu odstraní dosud načtené exporty a filtr sestav. Každé načtení přes doplněk nahrazuje celou dávku; opožděná starší odpověď se ignoruje. Návrat ze sestav zachová zvolené období, ruční přidávání souborů zůstává zachováno.
- Build nahrazen ve složce `sestavy/`; všech 67 souborů odpovídá SHA256 zdrojového `dist/`. API a doplněk se nemění.
- Lokální ověření: 58 testů prošlo, 4 zákaznické testy bez externích dat přeskočeny; TypeScript a Vite build prošly. Osm regresních scénářů nad sestavenou verzí prošlo bez chyby prohlížeče. Původní build v regresním průchodu selhal. Scénář je ve zdrojovém repozitáři: `overeni/ic-office-ucetni-sestavy-nacitani-obdobi.js`.
- Regresní ověření před vydáním použilo simulovaný most doplňku a syntetické CSV. Následné skutečné ověření produkce je popsáno níže; nezávislé review této opravy neproběhlo.
- Následné vydání 2026-11-13: obě PR č. 2 začleněna, zdroj `864509b`, nasazení `0c5b714`. Coolify dokončil rolling aktualizaci produkce; všech 67 živých souborů odpovídá Git objektům nasazeného commitu. Živé ověření potvrdilo vymazání exportů ruční i rychlou změnou období, odstranění staré sestavy a zachování dat při opakování stejného období. Po přihlášení byl skutečným doplňkem dokončen import 01.–31.10.2026 → 01.–12.11.2026. Zůstalo jen šest listopadových exportů a čtyři listopadové faktury, žádná z deseti říjnových; kontrolováno přes celé načtené období. Říjnové pokladní doklady také zmizely. Podrobnosti a omezení: [nasazení a ověření opravy období](docs/nastroje-mujautoservis-nasazeni-opravy-obdobi-2026-11-13.md).
- Opakovaný skutečný import 01.–12.11.2026 přes doplněk na produkci 2026-11-13: zůstalo šest jedinečných souborů, čtyři faktury a stejné počty ostatních záznamů. Tabulky včetně částek a součtů i obsah všech sedmi obrazovek sestav se před importem a po něm shodovaly; kontrolováno přes celé načtené období. Ke zdvojení nedošlo. Prázdná pokladna a pracovníci zůstali prázdní; generování a odeslání exportů nebylo součástí ověření. Důkaz je ve stejné dokumentaci nasazení.

## Podpora Firefoxu 2026-11-13

- Kandidát doplňku 0.4.0 pro Firefox 140+, Chrome a Edge; bez rozšíření oprávnění. Lokálně prošlo 81 testů (4 přeskočeny), build a osm regresních scénářů se syntetickými daty. Nezávislé review vedlo k upřesnění aktualizace: starou verzi nejprve odebrat.
- Verze 0.4.0 nasazena z commitu `ff15b25832bf75f53a23158689e639f73fae7cf5`; Coolify potvrdil Success a dokončení aktualizace 2026-11-13 v 16:12:18 UTC. Veřejná stránka vrací HTTP 200, hlavní JavaScript a ZIP odpovídají kandidátu podle SHA256. Skutečný průchod v Chrome s doplňkem 0.4.0: říjen → 12. listopadu → opět 12. listopadu. Původní data zmizela, zůstalo šest jedinečných souborů a jedna listopadová faktura. Po opakování se při stejném filtru přesně shodoval obsah všech sedmi obrazovek sestav. Firefox má připravenou dočasnou nepodepsanou instalaci; skutečné ověření čeká na ruční test uživatele, protože ovládání blokuje politika nástroje. Edge nebyl samostatně živě testován. Evidence a omezení: [podpora Firefoxu](docs/nastroje-mujautoservis-podpora-firefox-2026-11-13.md).

### Vydání 0.5.0 — skladové doklady

- Ruční test Firefoxu 0.4.0 selhal na `constructor`; kandidát opravuje binární přenos. Přidává původní PDF příjemek/výdejek, souhrny a ZIP pro účetní, volitelné vystavení chybějících dokladů s ochranou proti opakovanému zápisu. Podklady jsou jen v paměti; technické ID nepotvrzeného zápisu zůstává na ic-office.eu do potvrzení PDF.
- Zdroj `2581e1a`, pracovní větev `codex/ic-office-ucetni-sestavy-podpora-firefox`. 144 testů prošlo, 4 přeskočeny, TypeScript a build prošly; lint blokuje Windows. Následné úzké nezávislé review: 0 nálezů. 67/67 nasazovacích souborů odpovídá zdrojovému buildu.
- Nasazeno 2026-11-13 z `prvni-verze`, commit `318bd25273627c6b0dedca89c1a78f1bc1e40265` (nasazovací PR č. 5; zdrojové PR č. 4 začleněno jako `dc4fe34`). Coolify deployment `rjecovvywnox9lbsdki6vplk` skončil úspěšně v 17:58:11 UTC. Veřejná stránka, hlavní JavaScript i ZIP vracejí HTTP 200; SHA256 JavaScriptu a ZIPu odpovídá kandidátu.
- Skutečné ověření 0.5.0 A → B → B včetně skladových dokladů a balíčku pro účetní čeká na aktualizaci nainstalovaného doplňku v Chrome z 0.4.0 na 0.5.0. Firefox ani Edge nebyly úspěšně živě ověřeny. Podrobnosti: [dokumentace vydání](docs/nastroje-mujautoservis-podpora-firefox-2026-11-13.md#vydání-050--skladové-doklady).

## Následné opravy importu 0.5.2

- Přejímka 0.5.1 potvrdila nahrazení říjnové dávky listopadovou včetně PDF, ale odhalila odmítnutí neomezeného filtru skladu a chybný převod českých částek CSV. Automatický pokus žádný doklad nevytvořil. Opakování a ZIP dosud nejsou přijaté.
- Zdroj kandidáta 0.5.2 `ic-office-ucetni-sestavy` commit `3b001cb`: opravy filtru a čtení textových CSV. 182 testů prošlo, čtyři přeskočeny, TypeScript a build prošly; review Claude Code vedlo k doplnění ochrany dalších inline skriptů a explicitního měsíce. 67/67 souborů buildu odpovídá podle SHA256. Podrobnosti a hranice ověření: [evidence vydání](docs/nastroje-mujautoservis-podpora-firefox-2026-11-13.md).

## Oprava Firefoxu 0.6.3 — nasazení 2026-11-16

- Zdrojový PR #23 je začleněn jako `43d8620a6ddfb4a8b46c922cad82431ac5a6dd75`. Nasazovací soubory odpovídají zdrojovému buildu; API se nemění.
- Cílené testy: 274 prošlo, čtyři přeskočeny; build prošel. Izolovaný Firefox ověřil opravu se syntetickými vstupy. Produkční import ani balíček pro účetní tím nejsou ověřeny.
- Nasazovací PR #28 začleněn jako `eabac29cc4c3b57ce90c36046250870b45b4b2e1`; Coolify deployment `ajyikhvmar2sc36pyo8gyugz` dokončen úspěšně ve 13:50:53 UTC. Produkční stránka i ZIP vracejí HTTP 200, SHA256 ZIPu odpovídá kandidátu. Následné ruční ověření uživatelem je uvedeno níže.
- Podrobnosti a aktuální omezení: [evidence Firefoxu 0.6.3](docs/nastroje-mujautoservis-firefox-zamek-2026-11-16.md).

## Ruční ověření Firefoxu 0.6.3 — 2026-11-17

- Uživatel po potvrzení připraveného Firefoxu 0.6.3 oznámil úspěšné ruční ověření dvou různých období, opakovaného načtení bez duplicit a balíčku pro účetní na produkci.
- Jde o uživatelovo potvrzení bez předaných počtů, částek a inventáře ZIPu; agent zákaznický průchod nezávisle neprovedl. Ovládání Firefoxu zastavila politika nástroje. Historické syntetické výsledky zůstávají oddělené. [Záznam a hranice ověření](docs/nastroje-mujautoservis-firefox-zamek-2026-11-16.md#ruční-produkční-ověření-uživatelem-2026-11-17).
