// Receptenboekje: avondeten met foto, ingedeeld op hoeveel tijd jullie hebben.
// Ma en wo (sport kinderen): snel. Di, do en vr: meer tijd. Zaterdag: uitgebreid en leuk. Zondag: patat.
// Elk recept is voor 4 personen. k = de vier onderdelen van Avondeten in het weekmenu (posities in SLOTS van menu.js),
// zodat "Zet op het menu" de calorieën van Frans meteen goed telt.
// Foto's: Pexels (gratis te gebruiken, ook zonder naamsvermelding: https://www.pexels.com/license/). foto = het Pexels-fotonummer.
import { SLOTS, DAYS, REC } from './menu.js';

const G = 'Groente', V = 'Vlees, vis & eieren', Z = 'Zuivel', B = 'Brood, granen & aardappelen', BA = 'Basis', O = 'Overig';
// Ingrediënt: [naam, hoeveelheid, afdeling, heb-je-meestal-al?]
export const SOORTEN = [
  { id: 'snel', n: 'Snel', sub: 'ma & wo: sportavond', dagen: [0, 2] },
  { id: 'tijd', n: 'Meer tijd', sub: 'di, do & vr', dagen: [1, 3, 4] },
  { id: 'zaterdag', n: 'Zaterdag', sub: 'uitgebreid en leuk', dagen: [5] },
  { id: 'zondag', n: 'Zondag', sub: 'patat, borrelplank of pizza', dagen: [6] },
  { id: 'borrel', n: 'Borrelen', sub: 'lichte hapjes en plankjes, geen avondeten', dagen: [] }
];
const r = (id, soort, n, es, min, foto, k, ingr, stap, tip) => ({ id, soort, n, es, min, foto, k: { 'd.eiwit': k[0], 'd.groente': k[1], 'd.koolh': k[2], 'd.saus': k[3] }, ingr, stap, tip });

export const RECIPES = [
  // ---------- Snel (ma & wo) ----------
  r('pasta-kip-spinazie', 'snel', 'Pasta met kip, tomaat en spinazie', 'Pasta con pollo y espinacas', 20, 1373915, [0, 4, 2, 2],
    [['Volkorenpasta', '300 g', B], ['Kipfilet', '500 g', V], ['Verse spinazie', '400 g', G], ['Snoeptomaatjes', '250 g', G], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Knoflook', '2 teentjes', G], ['Geraspte Parmezaan', '40 g', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Zet water op en kook de pasta in 10 tot 12 minuten.', 'Snijd de kip in blokjes en bak hem 6 minuten in de olie met de knoflook.', 'Halveer de tomaatjes en doe ze met de tomatensaus bij de kip. Laat 3 minuten pruttelen.', 'Roer de spinazie er handje voor handje door tot hij geslonken is.', 'Schep de pasta erdoor en strooi de Parmezaan erover.'],
    'Jouw portie: 75 g droge pasta. Zin in meer? Neem extra spinazie, geen extra pasta.'),
  r('arroz-tres-delicias', 'snel', 'Gebakken rijst met ei, ham en doperwten', 'Arroz tres delicias', 20, 1410236, [8, 10, 3, 1],
    [['Rijst (liefst van gisteren)', '280 g droog', B], ['Eieren', '6 stuks', V], ['Hamblokjes (taquitos de jamón)', '150 g', V], ['Doperwten en worteltjes (diepvries)', '450 g', G], ['Lente-uitjes', '1 bosje', G], ['Sojasaus', '2 el', BA], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst (of gebruik rijst van gisteren: die bakt het lekkerst).', 'Klop de eieren los, bak er een dunne omelet van in de wok en snijd hem in reepjes.', 'Bak de hamblokjes en de doperwten met wortel 4 minuten in dezelfde pan.', 'Doe de rijst erbij en bak alles 3 minuten op hoog vuur.', 'Roer de sojasaus, de reepjes ei en de lente-ui erdoor.'],
    'Tip: kook op zondag of dinsdag een dubbele portie rijst, dan staat dit op maandag in 10 minuten op tafel.'),
  r('merluza-krieltjes', 'snel', 'Merluza met krieltjes en sperziebonen', 'Merluza a la plancha', 20, 4013723, [4, 2, 1, 1],
    [['Merluza- of kabeljauwfilet', '700 g', V], ['Krieltjes (voorgekookt)', '1 kg', B], ['Sperziebonen', '500 g', G], ['Citroen', '1 stuk', G], ['Knoflook', '1 teentje', G], ['Peterselie', '1 bosje', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de sperziebonen in 8 minuten gaar.', 'Bak de krieltjes in een pan met een beetje olie in 10 minuten goudbruin.', 'Bestrooi de vis met peper en zout en bak hem 3 minuten per kant in een hete pan.', 'Hak knoflook en peterselie fijn, meng met een scheutje olie en citroensap en schep dit over de vis.'],
    'Vis is mager en zit vol eiwit: je zit hiermee ruim binnen je zone.'),
  r('pollo-pimientos', 'snel', 'Kip met paprika en tomaat, met rijst', 'Pollo con pimientos', 25, 17321119, [0, 9, 3, 1],
    [['Rijst', '280 g droog', B], ['Kipfilet', '600 g', V], ['Paprika’s (rood en groen)', '3 stuks', G], ['Ui', '1 grote', G], ['Tomate frito', '1 pak (400 g)', BA], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Snijd kip, paprika en ui in reepjes.', 'Bak de kip 5 minuten, doe ui en paprika erbij en bak nog 5 minuten.', 'Roer pimentón en tomate frito erdoor en laat 5 minuten zachtjes pruttelen.', 'Serveer met de rijst.'],
    'Pimentón de la Vera geeft een rooksmaak zonder extra calorieën.'),

  // ---------- Meer tijd (di, do, vr) ----------
  r('pollo-al-ajillo', 'tijd', 'Knoflookkip met aardappeltjes en sla', 'Pollo al ajillo', 40, 5956828, [0, 8, 0, 0],
    [['Kipfilet of kippendijen zonder vel', '700 g', V], ['Aardappelen', '1 kg', B], ['Knoflook', '1 hele bol', G], ['Sla, tomaat en komkommer', 'voor 4', G], ['Witte wijn of bouillon', '100 ml', BA], ['Laurierblad', '2 stuks', BA, 1], ['Olijfolie', '2 el', BA, 1]],
    ['Schil de aardappelen, snijd ze in blokjes en kook ze 10 minuten voor.', 'Bak de stukken kip in 2 el olie rondom bruin (10 minuten).', 'Doe de gekneusde teentjes knoflook en de laurier erbij en bak 2 minuten mee.', 'Blus af met wijn of bouillon, doe de aardappelen erbij en laat 15 minuten zachtjes garen met de deksel op de pan.', 'Maak intussen een simpele salade.'],
    'Klassieker uit de Andalusische keuken. Kippendij is sappiger, kipfilet is magerder.'),
  r('albondigas', 'tijd', 'Gehaktballetjes in tomatensaus met rijst', 'Albóndigas en salsa', 45, 6248797, [2, 10, 3, 2],
    [['Mager rundergehakt', '500 g', V], ['Ei', '1 stuk', V], ['Paneermeel', '3 el', BA], ['Ui', '1 stuk', G], ['Knoflook', '2 teentjes', G], ['Tomate frito of passata', '2 pakken (800 g)', BA], ['Doperwten en worteltjes (diepvries)', '450 g', G], ['Rijst', '280 g droog', B]],
    ['Meng gehakt, ei, paneermeel, een snuf zout en peper en draai er zo’n 20 balletjes van. Leuk om samen met de kinderen te doen.', 'Bak de balletjes rondom bruin in een grote pan.', 'Fruit ui en knoflook mee, giet de tomatensaus erbij en laat 15 minuten zachtjes stoven.', 'Doe de doperwten en worteltjes de laatste 5 minuten erbij.', 'Kook intussen de rijst.'],
    'Jouw portie: 5 balletjes. Vries de rest in voor een snelle maandag.'),
  r('espinacas-garbanzos', 'tijd', 'Kikkererwten met spinazie (vega)', 'Espinacas con garbanzos', 30, 23384627, [9, 4, 3, 1],
    [['Kikkererwten (pot)', '2 potten (800 g uitgelekt)', BA], ['Verse spinazie', '500 g', G], ['Ui', '1 stuk', G], ['Knoflook', '3 teentjes', G], ['Gerookt paprikapoeder en komijn', '1 tl van elk', BA, 1], ['Gepelde tomaten (blik)', '1 blik', BA], ['Rijst of stokbrood', '200 g droog', B], ['Olijfolie', '1 el', BA, 1]],
    ['Fruit ui en knoflook 5 minuten in de olie.', 'Roer pimentón en komijn erdoor en bak 30 seconden mee.', 'Doe de tomaten erbij en laat 5 minuten inkoken.', 'Voeg de uitgelekte kikkererwten toe en de spinazie in delen. Laat 10 minuten zachtjes doorkoken.', 'Lekker met rijst of een stuk stokbrood.'],
    'Typisch Sevilla. Vol vezels en eiwit, dus je zit lang vol.'),
  r('solomillo-champis', 'tijd', 'Varkenshaas met champignons en aardappelen', 'Solomillo con champiñones', 35, 36183176, [3, 7, 0, 1],
    [['Varkenshaas (solomillo de cerdo)', '2 stuks (ca. 700 g)', V], ['Champignons', '500 g', G], ['Aardappelen', '1 kg', B], ['Broccoli', '1 stuk', G], ['Kookroom light', '100 ml', Z], ['Knoflook', '1 teentje', G], ['Olijfolie', '½ el', BA, 1]],
    ['Kook de aardappelen en de broccoli.', 'Snijd de varkenshaas in medaillons van 2 cm en bak ze 3 minuten per kant. Haal ze uit de pan.', 'Bak de plakjes champignon met de knoflook in dezelfde pan tot ze bruin zijn.', 'Roer de room erdoor, doe het vlees terug en laat 2 minuten warm worden.'],
    'Varkenshaas is het magerste stuk van het varken: veel eiwit, weinig vet.'),
  r('pollo-al-horno', 'tijd', 'Kip uit de oven met aardappel en paprika', 'Pollo al horno con patatas', 50, 37100056, [0, 9, 0, 0],
    [['Kipfilet of kippendijen zonder vel', '700 g', V], ['Aardappelen', '1 kg', B], ['Paprika’s', '2 stuks', G], ['Rode ui', '2 stuks', G], ['Citroen', '1 stuk', G], ['Rozemarijn of tijm (gedroogd)', '1 el', BA, 1], ['Olijfolie', '2 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Snijd aardappel in partjes, paprika en ui in grove stukken. Meng alles met de olie, kruiden, peper en zout op een bakplaat.', 'Zet de plaat 20 minuten in de oven.', 'Leg de kip ertussen, knijp de citroen erover uit en bak nog 25 minuten.'],
    'Weinig werk: de oven doet het meeste. Intussen kun je even met de kettlebell aan de slag.'),

  // ---------- Zaterdag: uitgebreid en leuk ----------
  r('paella-pollo', 'zaterdag', 'Paella met kip en groente', 'Paella de pollo y verduras', 60, 24906297, [0, 2, 3, 0],
    [['Paellarijst (arroz bomba of redondo)', '320 g', B], ['Kipfilet of kippendijen', '600 g', V], ['Sperziebonen (judías planas)', '300 g', G], ['Rode paprika', '1 stuk', G], ['Rijpe tomaat', '2 stuks', G], ['Kippenbouillon', '1 liter', BA], ['Saffraan of colorante', '1 zakje', BA], ['Citroen', '1 stuk', G], ['Olijfolie', '2 el', BA, 1]],
    ['Bak de stukken kip in de paellapan rondom bruin in de olie.', 'Doe sperziebonen en reepjes paprika erbij en bak 5 minuten mee.', 'Rasp de tomaten en bak ze 3 minuten mee.', 'Strooi de rijst erover, roer één keer en giet de hete bouillon met saffraan erbij.', 'Nu niet meer roeren! 10 minuten op hoog vuur, dan 8 minuten zacht. Laat 5 minuten rusten onder een theedoek.', 'Serveer met partjes citroen. De knapperige bodem (socarrat) is het lekkerst.'],
    'Een echte zaterdagklus om samen te doen. Paellapan te leen of voor een paar euro bij de ferretería in Cómpeta.'),
  r('hamburgers', 'zaterdag', 'Zelfgemaakte hamburgers met ovenpartjes', 'Hamburguesas caseras', 50, 14014041, [2, 11, 7, 1],
    [['Mager rundergehakt', '600 g', V], ['Volkoren hamburgerbroodjes', '4 stuks', B], ['Aardappelen (voor partjes)', '600 g', B], ['Sla, tomaat en rode ui', 'voor 4', G], ['Plakjes kaas 30+', '4 plakjes', Z], ['Augurk en ketchup', 'naar smaak', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd de aardappelen in partjes, meng met olie, paprikapoeder en zout en bak ze 30 minuten op 200 °C (oven of airfryer).', 'Kneed het gehakt met peper en zout en vorm 4 burgers van 150 g. Druk met je duim een kuiltje in het midden, dan blijven ze plat.', 'Bak de burgers 4 minuten per kant. Leg de laatste minuut de kaas erop.', 'Laat iedereen zelf zijn burger beleggen met sla, tomaat en ui.'],
    'Jouw portie: 1 burger met broodje en veel sla. Een handje partjes erbij is ongeveer 100 kcal extra.'),
  r('pinchitos', 'zaterdag', 'Spiesjes met rijst en salade', 'Pinchitos morunos', 45, 17312401, [0, 11, 3, 1],
    [['Kipfilet (of varkenshaas)', '700 g', V], ['Rijst', '280 g droog', B], ['Sla, tomaat en ui', 'voor 4', G], ['Citroen', '1 stuk', G], ['Pinchito-kruiden of komijn, pimentón en oregano', '2 el', BA], ['Knoflook', '2 teentjes', G], ['Satéprikkers', '1 pak', O], ['Olijfolie', '2 el', BA, 1]],
    ['Snijd het vlees in blokjes en meng met kruiden, knoflook, olie en citroensap. Laat minstens 30 minuten (of ’s ochtends al) marineren.', 'Rijg het vlees aan de prikkers. Leuk werk voor de kinderen.', 'Gril de spiesjes 8 tot 10 minuten op de barbecue of in een grillpan, af en toe draaien.', 'Kook de rijst en maak een frisse salade.'],
    'Pinchitos zie je hier op elke feria. Op de barbecue is dit een feestje.'),
  r('dorada-horno', 'zaterdag', 'Dorade uit de oven met aardappelschijfjes', 'Dorada al horno', 50, 19239119, [4, 11, 0, 0],
    [['Dorade, schoongemaakt (vraag het aan de visboer)', '4 stuks', V], ['Aardappelen', '1 kg', B], ['Ui', '2 stuks', G], ['Citroen', '2 stuks', G], ['Knoflook', '3 teentjes', G], ['Sla en tomaat', 'voor 4', G], ['Witte wijn', '100 ml', BA], ['Olijfolie', '2 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Snijd aardappelen en ui in dunne schijfjes, meng met 1 el olie en zout en bak ze 20 minuten in een ovenschaal.', 'Leg de vissen erop, met plakjes citroen en knoflook in de buik. Sprenkel de wijn en de rest van de olie erover.', 'Bak nog 20 minuten tot de vis gaar is (het vlees laat makkelijk los van de graat).', 'Serveer met een frisse salade.'],
    'Dorade is goedkoop bij de vismarkt in Torre del Mar of Vélez. Jouw portie: 1 vis.'),
  r('tacos-pollo', 'zaterdag', 'Taco-avond met kip', 'Tacos de pollo', 40, 28895960, [0, 9, 6, 1],
    [['Kipfilet', '600 g', V], ['Tortilla-wraps (klein)', '12 stuks', B], ['Paprika’s', '2 stuks', G], ['Ui', '1 stuk', G], ['Avocado', '1 stuk', G], ['Tomaat en sla', 'voor 4', G], ['Mais (blik)', '1 klein blik', BA], ['Griekse yoghurt 0%', '150 g', Z], ['Taco- of fajitakruiden', '1 zakje', BA], ['Limoen', '1 stuk', G]],
    ['Snijd kip, paprika en ui in reepjes en bak ze met de kruiden 10 minuten.', 'Maak een snelle salsa: blokjes tomaat, ui en een beetje limoen.', 'Prak de avocado met limoensap en zout.', 'Zet alles in schaaltjes op tafel, warm de wraps even op en laat iedereen zelf vullen.'],
    'Gebruik Griekse yoghurt in plaats van zure room: veel minder calorieën, extra eiwit.'),

  // ---------- Zondag: patat ----------
  r('nuggets-patat', 'zondag', 'Patat met zelfgemaakte kipnuggets', 'Patatas con nuggets caseros', 35, 10183543, [0, 11, 4, 4],
    [['Kipfilet', '600 g', V], ['Eieren', '2 stuks', V], ['Cornflakes zonder suiker of paneermeel', '100 g', BA], ['Diepvriespatat', '1 kg', B], ['Sla en komkommer', 'voor 4', G], ['Fritessaus light of ketchup', 'naar smaak', BA]],
    ['Snijd de kip in stukjes zo groot als een nugget.', 'Haal ze door losgeklopt ei en daarna door verkruimelde cornflakes.', 'Bak ze 12 tot 15 minuten in de airfryer of oven op 200 °C, halverwege omdraaien.', 'Bak de patat in de airfryer.', 'Een bakje sla en komkommer erbij, en klaar.'],
    'Airfryer in plaats van frituur scheelt je zo’n 125 kcal. Zelfgemaakte nuggets hebben veel meer eiwit dan uit de diepvries.'),

  // ---------- Erbij gekomen: meer rijst, wraps, en zondag ook eens iets anders dan patat ----------
  r('curry-rijst', 'snel', 'Kip-kerrie met rijst en doperwten', 'Arroz con pollo al curry', 25, 6113813, [0, 10, 3, 6],
    [['Rijst', '280 g droog', B], ['Kipfilet', '500 g', V], ['Doperwten en worteltjes (diepvries)', '450 g', G], ['Ui', '1 stuk', G], ['Kokosmelk light', '1 blik (400 ml)', BA], ['Kerriepoeder', '2 el', BA, 1]],
    ['Kook de rijst.', 'Snijd kip en ui in stukjes en bak ze 5 minuten.', 'Strooi de kerrie erover en bak 1 minuut mee.', 'Giet de kokosmelk erbij, doe de doperwten en worteltjes erin en laat 8 minuten zachtjes pruttelen.', 'Serveer met de rijst.'],
    'Kinderen houden het mild: begin met 1 el kerrie en maak je eigen bord pittiger met een beetje sambal.'),
  r('rijstbowl', 'tijd', 'Rijstbowl met kip, zwarte bonen en mais', 'Bol de arroz mexicano', 30, 10696501, [0, 9, 3, 1],
    [['Rijst', '280 g droog', B], ['Kipfilet', '500 g', V], ['Zwarte bonen (blik)', '1 blik', BA], ['Mais (blik)', '1 klein blik', BA], ['Paprika’s', '2 stuks', G], ['Avocado', '1 stuk', G], ['Tomaat en sla', 'voor 4', G], ['Geraspte kaas', '60 g', Z], ['Taco- of fajitakruiden', '1 zakje', BA], ['Olijfolie', '½ el', BA, 1]],
    ['Kook de rijst.', 'Bak reepjes kip en paprika met de kruiden 8 minuten.', 'Warm de bonen en de mais even op in een pannetje.', 'Zet alles los op tafel: iedereen maakt zijn eigen bowl met rijst, kip of bonen, groente, avocado en een beetje kaas.'],
    'Een bowl is makkelijk voor iedereen: de kinderen kiezen zelf, en jij schept meer groente en minder rijst.'),
  r('wraps-kip', 'snel', 'Wraps met kip, sla en knoflooksaus', 'Wraps de pollo', 15, 12464909, [0, 11, 6, 1],
    [['Tortilla-wraps', '8 stuks', B], ['Kipfilet (of kant-en-klare kipreepjes)', '500 g', V], ['IJsbergsla', '1 krop', G], ['Tomaten', '3 stuks', G], ['Komkommer', '1 stuk', G], ['Griekse yoghurt 0%', '200 g', Z], ['Knoflook', '1 teentje', G], ['Olijfolie', '½ el', BA, 1]],
    ['Bak de kipreepjes met peper, zout en paprikapoeder in 6 minuten gaar.', 'Roer voor de saus de yoghurt met de geraspte knoflook en een snuf zout door elkaar.', 'Snijd sla, tomaat en komkommer.', 'Warm de wraps 20 seconden in een droge pan of de magnetron, en vullen maar.'],
    'Jouw portie: 2 wraps. Yoghurtsaus in plaats van mayo of knoflooksaus uit de fles scheelt zo 100 kcal.'),
  r('wraps-oven', 'tijd', 'Wraps uit de oven met gehakt, bonen en kaas', 'Enchiladas al horno', 35, 12097599, [2, 9, 6, 1],
    [['Tortilla-wraps', '8 stuks', B], ['Mager rundergehakt', '400 g', V], ['Kidneybonen (blik)', '1 blik', BA], ['Paprika’s', '2 stuks', G], ['Ui', '1 stuk', G], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Geraspte kaas', '80 g', Z], ['Taco- of fajitakruiden', '1 zakje', BA], ['Sla', '1 zak', G]],
    ['Verwarm de oven voor op 200 °C.', 'Bak gehakt, ui en paprika met de kruiden 8 minuten rul. Doe de uitgelekte bonen erbij.', 'Vul de wraps, rol ze op en leg ze naast elkaar in een ovenschaal.', 'Giet de tomatensaus erover, strooi de kaas erop en bak 15 minuten tot de kaas bruin is.', 'Lekker met een frisse salade.'],
    'Jouw portie: 2 wraps. Wil je meer, neem dan een extra schep salade.'),
  r('borrelplank', 'zondag', 'Borrelplank-avond', 'Tabla de picoteo', 20, 5975472, [10, 12, 8, 7],
    [['Serranoham', '150 g', V], ['Gebakken kipreepjes of kipfilet (beleg)', '200 g', V], ['Manchego of jonge kaas', '200 g', Z], ['Hummus', '1 bakje', Z], ['Olijven', '1 bakje', BA], ['Stokbrood (barra)', '1 stuk', B], ['Komkommer, paprika, worteltjes en snoeptomaatjes', 'voor 4', G], ['Druiven of mandarijnen', '1 tros of 4 stuks', 'Fruit'], ['Chips (voor de kinderen)', '1 zak', BA]],
    ['Snijd de groente in reepjes en leg ze als eerste op de plank: dat wordt de basis.', 'Rol de ham op, snijd de kaas in blokjes en leg de kip erbij.', 'Zet hummus, olijven en chips in schaaltjes.', 'Snijd het stokbrood en leg het fruit in de hoekjes.', 'Laat de kinderen helpen met leggen: dat is de halve pret.'],
    'Zo blijf je binnen je schema: begin met groente en ham of kip, neem 2 sneetjes brood en wat hummus. Een klein handje chips (20 g) is ongeveer 105 kcal: dat past als je die avond je laatste snack overslaat.'),
  r('pizza-avond', ['zondag', 'snel'], 'Pizza-avond met een grote salade', 'Noche de pizza', 20, 5710200, [7, 11, 9, 1],
    [['Diepvriespizza’s (bijv. Ristorante)', '3 stuks', B], ['Snoeptomaatjes', '250 g', G], ['Sla of rucola', '1 zak', G], ['Komkommer', '1 stuk', G], ['Extra groente erop: paprika, champignons, ui', 'naar smaak', G], ['Olijfolie en balsamico', 'voor de dressing', BA, 1]],
    ['Verwarm de oven volgens de verpakking.', 'Beleg de pizza’s eventueel nog met extra paprika, champignons of ui: meer groente, meer vulling.', 'Maak intussen een grote salade met een dun laagje dressing.', 'Snijd elke pizza in 8 punten en zet alles op tafel.'],
    'Mag pizza? Ja, met een halve pizza. Een hele Dr. Oetker Ristorante is al gauw 800 tot 950 kcal, een halve met een grote salade is ongeveer 535 kcal. Pizza heeft weinig eiwit, dus neem ’s middags een gekookt ei extra.'),

  // ---------- Volledig vegetarisch: voor het hele gezin, ook voor Frans ----------
  r('vega-bolognese', 'snel', 'Pasta bolognese met vega gehakt', 'Espaguetis boloñesa vegetarianos', 20, 21906876, [5, 9, 2, 2],
    [['Spaghetti of penne (volkoren)', '350 g', B], ['Vega gehakt', '2 pakken (400 g)', V], ['Ui', '1 stuk', G], ['Wortel', '2 stuks', G], ['Paprika', '1 stuk', G], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Geraspte kaas', '50 g', Z], ['Italiaanse kruiden', '1 tl', BA, 1], ['Olijfolie', '½ el', BA, 1]],
    ['Kook de pasta.', 'Rasp de wortel fijn en snipper ui en paprika. Bak ze 5 minuten in de olie.', 'Doe het vega gehakt erbij en bak 4 minuten mee.', 'Giet de tomatensaus erbij, kruiden erin en laat 5 minuten pruttelen.', 'Kaas apart op tafel.'],
    'Geraspte wortel verdwijnt in de saus: de kinderen proeven het niet, en jij krijgt extra groente.'),
  r('ovenpasta', 'tijd', 'Ovenpasta met tomaat, courgette en mozzarella', 'Pasta al horno', 35, 11889305, [15, 4, 2, 2],
    [['Penne (volkoren)', '350 g', B], ['Courgette', '1 stuk', G], ['Verse spinazie', '200 g', G], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Mozzarella light', '2 bollen', Z], ['Geraspte Parmezaan', '30 g', Z], ['Olijfolie', '½ el', BA, 1]],
    ['Verwarm de oven voor op 200 °C en kook de pasta 2 minuten korter dan op het pak staat.', 'Bak blokjes courgette 4 minuten, roer de spinazie erdoor tot hij slinkt.', 'Meng pasta, groente en tomatensaus in een ovenschaal.', 'Leg plakjes mozzarella erop, Parmezaan erover en bak 15 minuten.'],
    'Maak de schaal ’s middags klaar en schuif hem om 18:30 de oven in: makkelijk op een drukke dag.'),
  r('tortilla-patatas', 'tijd', 'Tortilla de patatas met salade', 'Tortilla de patatas', 40, 4765652, [11, 11, 0, 0],
    [['Eieren', '8 stuks', V], ['Aardappelen (vastkokend)', '800 g', B], ['Ui', '1 stuk', G], ['Sla, tomaat en komkommer', 'voor 4', G], ['Olijfolie', '2 el', BA, 1]],
    ['Schil de aardappelen en snijd ze in dunne plakjes. Snipper de ui.', 'Bak aardappel en ui in 2 el olie met de deksel op de pan in 20 minuten zacht. Af en toe omscheppen.', 'Klop de eieren los met zout en meng de aardappel erdoor.', 'Giet alles terug in de pan en bak 5 minuten op laag vuur. Keer hem met een groot bord en bak de andere kant 3 minuten.', 'Snijd in punten en geef er een frisse salade bij.'],
    'De Spaanse klassieker, maar met 2 el olie in plaats van een halve fles. Een punt over is je lunch van morgen.'),
  r('shakshuka', 'snel', 'Eieren in tomatensaus met brood', 'Huevos a la flamenca', 25, 6275165, [11, 9, 8, 2],
    [['Eieren', '8 stuks', V], ['Paprika’s', '2 stuks', G], ['Ui', '1 stuk', G], ['Gepelde tomaten (blik)', '2 blikken', BA], ['Gerookt paprikapoeder en komijn', '1 tl van elk', BA, 1], ['Stokbrood (barra)', '1 stuk', B], ['Feta', '100 g', Z], ['Olijfolie', '½ el', BA, 1]],
    ['Bak reepjes ui en paprika 5 minuten in een grote pan.', 'Roer de kruiden erdoor, doe de tomaten erbij en laat 8 minuten inkoken.', 'Maak 8 kuiltjes in de saus en breek in elk kuiltje een ei.', 'Deksel erop, 6 tot 8 minuten zachtjes garen tot het eiwit gestold is.', 'Brokkel de feta erover en zet het stokbrood erbij om te dippen.'],
    'Eén pan op tafel, iedereen schept zelf. Jouw portie: 2 eieren en 2 sneetjes brood.'),
  r('lentejas', 'tijd', 'Linzenstoof met groente', 'Lentejas estofadas', 40, 6120506, [12, 3, 8, 1],
    [['Linzen (pot) of droge linzen', '2 potten (800 g) of 300 g droog', BA], ['Wortel', '3 stuks', G], ['Aardappel', '2 stuks', B], ['Ui', '1 stuk', G], ['Paprika', '1 stuk', G], ['Knoflook', '2 teentjes', G], ['Groentebouillon', '1 liter', BA], ['Gerookt paprikapoeder', '1 tl', BA, 1], ['Stokbrood (barra)', '1 stuk', B], ['Olijfolie', '½ el', BA, 1]],
    ['Snijd ui, wortel, paprika en aardappel in blokjes en bak ze 5 minuten in de olie met de knoflook.', 'Roer de pimentón erdoor.', 'Giet de bouillon erbij en laat 15 minuten koken tot de aardappel bijna gaar is.', 'Doe de uitgelekte linzen erbij en laat nog 10 minuten zachtjes doorkoken.', 'Met een stuk brood erbij.'],
    'Lentejas eet half Spanje op een doordeweekse dag. Goedkoop, vult goed en is de volgende dag nog lekkerder.'),
  r('quesadillas', 'snel', 'Quesadillas met bonen, mais en kaas', 'Quesadillas de alubias', 20, 13243944, [14, 9, 6, 1],
    [['Tortilla-wraps', '8 stuks', B], ['Kidneybonen of zwarte bonen (blik)', '1 blik', BA], ['Mais (blik)', '1 klein blik', BA], ['Paprika', '1 stuk', G], ['Geraspte kaas', '150 g', Z], ['Griekse yoghurt 0%', '150 g', Z], ['Sla en tomaat', 'voor 4', G]],
    ['Prak de uitgelekte bonen grof met een vork.', 'Besmeer de helft van elke wrap met bonen, strooi er mais, blokjes paprika en kaas over en vouw dicht.', 'Bak ze in een droge koekenpan 2 tot 3 minuten per kant tot de kaas smelt.', 'Snijd in punten en geef er yoghurt en salade bij.'],
    'Jouw portie: 2 quesadillas met veel salade. Yoghurt in plaats van zure room.'),
  r('halloumi-ovenschotel', 'tijd', 'Halloumi uit de oven met krieltjes en groente', 'Halloumi al horno con verduras', 40, 8751405, [13, 9, 1, 1],
    [['Halloumi', '2 blokken', Z], ['Krieltjes', '1 kg', B], ['Paprika’s', '2 stuks', G], ['Courgette', '1 stuk', G], ['Rode ui', '2 stuks', G], ['Snoeptomaatjes', '250 g', G], ['Gedroogde oregano', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Halveer de krieltjes, snijd de groente in stukken en meng alles met olie, oregano en zout op een bakplaat.', 'Bak 25 minuten.', 'Leg plakken halloumi ertussen en bak nog 10 minuten tot ze goudbruin zijn.'],
    'Halloumi is zout: strooi dus weinig zout over de groente.'),
  // ---------- Erbij (nov 2026): meer vega, en oven- en bakplaatgerechten ----------
  r('pasta-pesto-broccoli', 'snel', 'Pasta met pesto, broccoli en mozzarella', 'Pasta al pesto con brócoli', 15, 6327594, [15, 0, 2, 0],
    [['Volkorenpasta', '350 g', B], ['Broccoli', '2 stronken', G], ['Groene pesto', '1 potje (190 g)', BA], ['Mozzarella light', '2 bollen', Z], ['Snoeptomaatjes', '250 g', G], ['Geraspte Parmezaan', '30 g', Z]],
    ['Kook de pasta. Doe de laatste 4 minuten de broccoliroosjes erbij in dezelfde pan.', 'Giet af en schep 3 el pesto erdoor. Meer hoeft niet.', 'Halveer de tomaatjes en scheur de mozzarella erover.', 'Parmezaan apart op tafel.'],
    'Pesto is vet: 3 eetlepels voor de hele pan is genoeg. Broccoli in hetzelfde water scheelt een pan afwassen.'),
  r('chili-sin-carne', 'tijd', 'Chili sin carne met rijst', 'Chili sin carne', 35, 38551579, [14, 9, 3, 1],
    [['Rijst', '280 g droog', B], ['Kidneybonen (blik)', '2 blikken', BA], ['Zwarte bonen (blik)', '1 blik', BA], ['Mais (blik)', '1 klein blik', BA], ['Ui', '1 stuk', G], ['Paprika’s', '2 stuks', G], ['Gepelde tomaten (blik)', '2 blikken', BA], ['Taco- of fajitakruiden', '1 zakje', BA], ['Griekse yoghurt 0%', '150 g', Z], ['Geraspte kaas', '75 g', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Bak ui en paprika in blokjes 5 minuten in de olie.', 'Roer de kruiden erdoor en doe de tomaten, de uitgelekte bonen en de mais erbij. Laat 15 minuten pruttelen.', 'Serveer met de rijst, een schep yoghurt en wat kaas.'],
    'Bonen geven eiwit en vezels: je zit lang vol. Maak gerust een dubbele portie, chili kan prima de vriezer in.'),
  r('curry-kikkererwten', 'snel', 'Kikkererwtencurry met spinazie en rijst', 'Curry de garbanzos con espinacas', 25, 674574, [9, 4, 3, 6],
    [['Rijst', '280 g droog', B], ['Kikkererwten (pot)', '2 potten', BA], ['Verse spinazie', '300 g', G], ['Ui', '1 stuk', G], ['Knoflook', '2 teentjes', G], ['Kerriepoeder', '2 tl', BA, 1], ['Kokosmelk light', '1 blik (400 ml)', BA], ['Gepelde tomaten (blik)', '1 blik', BA], ['Olijfolie', '½ el', BA, 1]],
    ['Kook de rijst.', 'Fruit ui en knoflook 3 minuten in de olie en bak de kerrie 1 minuut mee.', 'Doe tomaten, kokosmelk en de uitgelekte kikkererwten erbij en laat 10 minuten pruttelen.', 'Roer de spinazie erdoor tot hij geslonken is.'],
    'Light kokosmelk scheelt de helft van de calorieën en je proeft het verschil nauwelijks.'),
  r('lasagne-vega', 'zaterdag', 'Lasagne met vega gehakt en groente', 'Lasaña vegetal', 60, 5864346, [5, 4, 2, 2],
    [['Lasagnebladen', '250 g', B], ['Vega gehakt', '2 pakken (400 g)', V], ['Courgette', '1 stuk', G], ['Verse spinazie', '300 g', G], ['Ui', '1 stuk', G], ['Tomate frito of passata', '2 pakken (800 g)', BA], ['Kookroom light', '200 ml', Z], ['Geraspte kaas', '100 g', Z], ['Italiaanse kruiden', '1 tl', BA, 1], ['Olijfolie', '½ el', BA, 1]],
    ['Verwarm de oven voor op 190 °C.', 'Bak ui, blokjes courgette en het vega gehakt 6 minuten. Roer de tomatensaus en de kruiden erdoor.', 'Maak laagjes in een ovenschaal: saus, lasagnebladen, spinazie, saus. Herhaal en eindig met saus.', 'Giet de kookroom over de bovenste laag en strooi de kaas erover.', 'Zet de schaal 35 minuten in de oven.'],
    'Maak hem ’s middags klaar, dan hoef je ’s avonds alleen de oven aan te zetten. Een stuk over is je lunch van morgen.'),
  r('wraps-falafel', 'snel', 'Wraps met falafel, hummus en salade', 'Wraps de falafel', 15, 6275189, [18, 8, 6, 7],
    [['Tortilla-wraps', '8 stuks', B], ['Falafel (koeling of diepvries)', '2 pakken', O], ['Hummus', '1 bakje (200 g)', O], ['Sla en tomaat', 'voor 4', G], ['Komkommer', '1 stuk', G], ['Griekse yoghurt 0%', '150 g', Z], ['Feta', '100 g', Z]],
    ['Warm de falafel 10 tot 12 minuten op in de airfryer of oven.', 'Snijd sla, tomaat en komkommer.', 'Roer een snufje zout door de yoghurt: dat is de saus.', 'Zet alles op tafel, iedereen vult zelf zijn wrap.'],
    'Jouw portie: 2 wraps met 5 balletjes en veel sla. Yoghurt in plaats van knoflooksaus uit een fles.'),
  r('arroz-cubana', 'snel', 'Rijst met tomatensaus en gebakken ei', 'Arroz a la cubana', 20, 8688803, [11, 11, 3, 2],
    [['Rijst', '280 g droog', B], ['Eieren', '8 stuks', V], ['Tomate frito', '1 pak (400 g)', BA], ['Sla, tomaat en komkommer', 'voor 4', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Warm de tomate frito op in een pannetje.', 'Bak de eieren in een beetje olie.', 'Schep de rijst in een bergje op het bord, de saus ernaast en het ei erop. Salade erbij.'],
    'Een Spaanse klassieker die elk kind hier kent. In Spanje ligt er vaak een gebakken banaan naast: probeer het eens.'),
  r('pisto-ei', 'tijd', 'Pisto met gebakken ei en brood', 'Pisto con huevo', 35, 7439978, [11, 9, 8, 1],
    [['Courgette', '2 stuks', G], ['Paprika’s', '2 stuks', G], ['Ui', '1 stuk', G], ['Gepelde tomaten (blik)', '2 blikken', BA], ['Eieren', '8 stuks', V], ['Stokbrood (barra)', '1 stuk', B], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd ui, paprika en courgette in blokjes.', 'Bak ui en paprika 8 minuten zacht in de olie en doe de courgette erbij voor nog 5 minuten.', 'Doe de tomaten erbij en laat 15 minuten zachtjes inkoken.', 'Bak de eieren en leg ze op de pisto. Brood erbij.'],
    'Pisto is de Spaanse ratatouille. Maak een dubbele portie: de volgende dag lekker over pasta of op brood.'),
  r('veggieburgers', 'zaterdag', 'Veggieburgers met ovenpartjes', 'Hamburguesas vegetales con patatas', 35, 13916440, [17, 11, 7, 1],
    [['Veggieburger', '4 stuks', V], ['Volkoren hamburgerbroodjes', '4 stuks', B], ['Aardappelen (voor partjes)', '1 kg', B], ['Sla, tomaat en rode ui', 'voor 4', G], ['Plakjes kaas 30+', '4 plakjes', Z], ['Augurk en ketchup', 'naar smaak', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Snijd de aardappelen in partjes, meng met olie, paprikapoeder en zout en bak ze 30 minuten.', 'Bak de burgers de laatste 10 minuten in een pan.', 'Warm de broodjes kort op in de oven. Iedereen belegt zelf.'],
    'Jouw portie: één burger op een broodje met een handje partjes en veel sla.'),
  r('rijst-groente-ei', 'snel', 'Gebakken rijst met groente en ei', 'Arroz salteado con verduras', 20, 16365845, [11, 6, 3, 1],
    [['Rijst (liefst van gisteren)', '280 g droog', B], ['Eieren', '6 stuks', V], ['Wokgroente (diepvries of vers)', '600 g', G], ['Doperwten en worteltjes (diepvries)', '300 g', G], ['Lente-uitjes', '1 bosje', G], ['Sojasaus', '2 el', BA], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst, of gebruik rijst van gisteren.', 'Klop de eieren los, bak er roerei van en zet het apart.', 'Bak de groente 5 minuten op hoog vuur in de wok.', 'Doe de rijst erbij en bak 3 minuten mee. Roer sojasaus, ei en lente-ui erdoor.'],
    'De vega broer van de arroz tres delicias. Veel groente en weinig olie: zo blijft het licht.'),
  r('pasta-feta-oven', 'snel', 'Pasta met feta en tomaatjes uit de oven', 'Pasta con feta al horno', 30, 10456299, [16, 4, 2, 1],
    [['Volkorenpasta', '350 g', B], ['Feta', '1 blok (200 g)', Z], ['Snoeptomaatjes', '500 g', G], ['Verse spinazie', '200 g', G], ['Knoflook', '2 teentjes', G], ['Gedroogde oregano', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Doe de tomaatjes en de knoflook in een ovenschaal, leg de feta in het midden en sprenkel olie en oregano erover. 25 minuten in de oven.', 'Kook intussen de pasta.', 'Prak feta en tomaatjes tot een saus en schep de spinazie en de pasta erdoor.'],
    'Snijden hoeft bijna niet: de tomaatjes en de feta gaan heel de oven in.'),
  r('puree-spinazie-ei', 'tijd', 'Aardappelpuree met spinazie en gebakken ei', 'Puré de patatas con espinacas y huevo', 30, 30635680, [11, 4, 0, 1],
    [['Aardappelen', '1 kg', B], ['Verse spinazie', '600 g', G], ['Eieren', '8 stuks', V], ['Melk (halfvol)', '150 ml', Z], ['Geraspte kaas', '50 g', Z], ['Nootmuskaat', 'snufje', BA, 1], ['Olijfolie', '½ el', BA, 1]],
    ['Schil de aardappelen en kook ze in 20 minuten gaar.', 'Laat de spinazie in een grote pan slinken.', 'Stamp de aardappelen met de warme melk en wat nootmuskaat. Roer de spinazie erdoor of geef hem apart.', 'Bak de eieren en strooi de kaas over de puree.'],
    'Hollandse stamppot in een Spaanse keuken. Puree met melk in plaats van boter scheelt flink.'),
  r('huevos-rotos', 'zondag', 'Huevos rotos: patat uit de oven met ei en paprika', 'Huevos rotos', 35, 22420, [11, 9, 4, 1],
    [['Diepvriespatat', '1 kg', B], ['Eieren', '8 stuks', V], ['Paprika’s (rood en groen)', '2 stuks', G], ['Ui', '1 stuk', G], ['Sla, tomaat en komkommer', 'voor 4', G], ['Olijfolie', '1 el', BA, 1]],
    ['Bak de patat 20 tot 25 minuten in de oven of airfryer op 200 °C.', 'Bak intussen reepjes paprika en ui 8 minuten zacht in de olie.', 'Bak de eieren met een zachte dooier.', 'Leg de patat op een schaal, de paprika erover en de eieren erop. Aan tafel prik je de dooiers door de patat.'],
    'Zondag patat, maar dan Andalusisch. Uit de oven in plaats van de frituur scheelt ongeveer 125 kcal per portie.'),
  r('gnocchi-bakplaat', 'snel', 'Gnocchi van de bakplaat met tomaatjes, paprika en mozzarella', 'Ñoquis al horno con verduras', 30, 6659620, [15, 9, 10, 1],
    [['Gnocchi', '2 pakken (800 g)', B], ['Snoeptomaatjes', '250 g', G], ['Paprika’s', '2 stuks', G], ['Rode ui', '1 stuk', G], ['Mozzarella light', '2 bollen', Z], ['Gedroogde oregano', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 210 °C.', 'Leg de gnocchi (ongekookt), de tomaatjes en de paprika en ui in stukken op een bakplaat. Olie, oregano en zout erover en goed omscheppen.', 'Bak 20 minuten en schep halverwege om.', 'Scheur de mozzarella erover en zet de plaat nog 5 minuten terug.'],
    'Gnocchi hoef je niet eerst te koken: in de oven worden ze krokant. Jouw portie: een kwart van de plaat.'),
  r('bakplaat-kip', 'tijd', 'Bakplaat met kippendijen, krieltjes en groente', 'Bandeja de pollo con patatas', 55, 3171130, [0, 9, 1, 1],
    [['Kippendijen zonder vel', '800 g', V], ['Krieltjes', '1 kg', B], ['Paprika’s', '2 stuks', G], ['Courgette', '1 stuk', G], ['Rode ui', '2 stuks', G], ['Citroen', '1 stuk', G], ['Knoflook', '4 teentjes', G], ['Rozemarijn of tijm (gedroogd)', '1 tl', BA, 1], ['Olijfolie', '1½ el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Halveer de krieltjes, snijd de groente in grove stukken en de citroen in partjes. Meng alles op de bakplaat met olie, kruiden, peper, zout en de gekneusde knoflook.', 'Leg de kippendijen ertussen.', 'Zet de plaat 40 minuten in de oven en schep na 20 minuten om. Klaar als de kip goudbruin en gaar is.'],
    'Een kwartier snijden en dan 40 minuten vrij: tijd voor een wandeling of de kettlebell.'),
  r('bakplaat-worstjes', 'tijd', 'Bakplaat met kipworstjes, aardappel en broccoli', 'Salchichas al horno con patatas', 45, 19503826, [19, 0, 0, 1],
    [['Kipworstjes (salchichas de pollo)', '8 stuks (500 g)', V], ['Aardappelen', '1 kg', B], ['Broccoli', '2 stronken', G], ['Rode ui', '2 stuks', G], ['Gerookt paprikapoeder', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1], ['Mosterd', 'naar smaak', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Snijd de aardappelen in blokjes, meng met olie, pimentón en zout op de bakplaat en bak 15 minuten.', 'Leg de worstjes, de broccoliroosjes en de ui in partjes erbij en bak nog 20 minuten.', 'Mosterd erbij op tafel.'],
    'Kipworstjes hebben ongeveer de helft van het vet van gewone worst. Jouw portie: 2 worstjes.'),
  r('bakplaat-vis', 'tijd', 'Bakplaat met witvis, krieltjes, tomaat en courgette', 'Merluza al horno con verduras', 40, 15186039, [4, 9, 1, 1],
    [['Merluza- of kabeljauwfilet', '700 g', V], ['Krieltjes', '1 kg', B], ['Courgette', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Rode ui', '1 stuk', G], ['Citroen', '1 stuk', G], ['Olijven', '1 handje', O], ['Gedroogde oregano', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Halveer de krieltjes, snijd de ui in partjes en bak ze met de olie 15 minuten op de bakplaat.', 'Doe de courgette in plakken en de tomaatjes erbij.', 'Leg de vis erop met plakjes citroen, oregano en olijven en bak nog 12 tot 15 minuten.'],
    'De vis gaat er pas het laatste kwartier op, dan blijft hij sappig.'),
  r('bakplaat-bloemkool', 'tijd', 'Bakplaat met bloemkool, kikkererwten, aardappel en feta', 'Coliflor al horno con garbanzos', 45, 6543754, [9, 1, 0, 1],
    [['Bloemkool', '1 stuk', G], ['Kikkererwten (pot)', '2 potten', BA], ['Aardappelen', '750 g', B], ['Rode ui', '2 stuks', G], ['Feta', '1 blok (200 g)', Z], ['Griekse yoghurt 0%', '150 g', Z], ['Gerookt paprikapoeder en komijn', '1 tl van elk', BA, 1], ['Olijfolie', '1½ el', BA, 1]],
    ['Verwarm de oven voor op 210 °C.', 'Snijd de aardappelen in blokjes, de bloemkool in roosjes en de ui in partjes. Meng alles met de uitgelekte kikkererwten, olie en kruiden op de bakplaat.', 'Bak 35 minuten en schep halverwege om.', 'Brokkel de laatste 10 minuten de feta erover. Roer een snufje zout door de yoghurt als saus.'],
    'Kikkererwten worden krokant als je ze eerst goed droogdept met keukenpapier.'),
  r('ovenschotel-broccoli', 'tijd', 'Ovenschotel met aardappel, broccoli, ei en kaas', 'Gratinado de patatas y brócoli', 55, 33042510, [11, 0, 0, 1],
    [['Aardappelen (vastkokend)', '1 kg', B], ['Broccoli', '2 stronken', G], ['Eieren', '6 stuks', V], ['Kookroom light', '200 ml', Z], ['Geraspte kaas', '100 g', Z], ['Nootmuskaat', 'snufje', BA, 1], ['Olijfolie', '½ el', BA, 1]],
    ['Verwarm de oven voor op 190 °C.', 'Snijd de aardappelen in dunne plakjes en kook ze 5 minuten voor. Doe de broccoliroosjes de laatste 2 minuten erbij.', 'Klop de eieren los met de kookroom, nootmuskaat en zout.', 'Leg aardappel en broccoli in een ingevette ovenschaal, giet het eimengsel erover en strooi de kaas erop.', 'Bak 35 tot 40 minuten tot de bovenkant goudbruin is.'],
    'Het geheim is de plakjes kort voorkoken: dan is alles tegelijk gaar.'),
  r('gehaktballen-oven', 'tijd', 'Gehaktballetjes uit de oven met aardappel en worteltjes', 'Albóndigas al horno con patatas', 50, 5837092, [2, 3, 0, 1],
    [['Mager rundergehakt', '500 g', V], ['Ei', '1 stuk', V], ['Paneermeel', '3 el', BA, 1], ['Aardappelen', '1 kg', B], ['Wortel', '6 stuks', G], ['Rode ui', '1 stuk', G], ['Rozemarijn of tijm (gedroogd)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Snijd de aardappelen in blokjes, de wortel in staafjes en de ui in partjes. Meng ze met olie, kruiden en zout op de bakplaat en bak 15 minuten.', 'Meng intussen gehakt, ei, paneermeel en zout en draai er zo’n 20 balletjes van.', 'Leg de balletjes op de plaat en bak nog 20 minuten.'],
    'Balletjes uit de oven in plaats van uit de pan: geen gespetter en geen extra olie.'),
  // ---------- Voor kieskeurige kinderen (nov 2026): dicht bij wat ze al eten, met telkens één klein nieuw stapje ----------
  r('kind-tomatensoep', 'tijd', 'Tomatensoep met verstopte groente en tosti', 'Sopa de tomate con sándwich mixto', 30, 17302314, [12, 9, 8, 1],
    [['Tomate frito of passata', '2 pakken (800 g)', BA], ['Wortel', '3 stuks', G], ['Rode paprika', '1 stuk', G], ['Ui', '1 stuk', G], ['Rode linzen (droog)', '100 g', BA], ['Groentebouillonblokje', '1 stuk', BA, 1], ['Soepletters of sterretjes', '75 g', B], ['Brood (pan de molde)', '8 sneetjes', B], ['Jonge kaas (plakken)', '8 plakken', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd ui, wortel en paprika in stukjes en bak ze 5 minuten in de olie.', 'Doe de tomatensaus, de linzen, het bouillonblokje en 1 liter water erbij. Laat 20 minuten zachtjes koken.', 'Pureer de soep met de staafmixer helemaal glad: dan zie je niets meer van de groente.', 'Kook de letters of sterretjes 5 minuten mee.', 'Maak intussen tosti’s met kaas in de tosti-ijzer of de pan.'],
    'De linzen maken de soep romig en geven eiwit, zonder dat iemand ze ziet. Jouw portie: één tosti en een grote kom soep.'),
  r('kind-pasta-geheim', 'snel', 'Pasta met geheime groentesaus', 'Pasta con salsa secreta de verduras', 25, 21906876, [16, 3, 2, 2],
    [['Volkorenpasta', '350 g', B], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Wortel', '2 stuks', G], ['Courgette', '1 stuk', G], ['Rode paprika', '1 stuk', G], ['Geraspte kaas', '100 g', Z], ['Komkommer', '1 stuk', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de pasta.', 'Rasp wortel en courgette fijn en snijd de paprika klein. Bak alles 8 minuten zacht in de olie.', 'Doe de tomatensaus erbij, laat 5 minuten pruttelen en pureer de saus glad met de staafmixer.', 'Schep op tafel: pasta in een schaal, saus in een kom, kaas en komkommerstaafjes ernaast. Iedereen schept zelf.'],
    'Maak gerust een dubbele portie saus en vries hem in bakjes in: dan heb je hem voor de volgende pastavond.'),
  r('kind-pannenkoeken', ['zaterdag', 'tijd'], 'Pannenkoekenavond met een oranje wortelpannenkoek', 'Tortitas caseras con zanahoria', 40, 6947229, [11, 3, 6, 0],
    [['Bloem', '400 g', BA], ['Melk (halfvol)', '750 ml', Z], ['Eieren', '4 stuks', V], ['Wortel', '2 stuks', G], ['Jonge kaas (plakken)', '8 plakken', Z], ['Appels', '2 stuks', 'Fruit'], ['Stroop of suiker', '1 pot', BA, 1], ['Boter of olie om te bakken', '2 el', BA, 1]],
    ['Klop bloem, melk, eieren en een snuf zout tot een glad beslag.', 'Rasp de wortel heel fijn. Schep er een kwart van het beslag af en roer de wortel erdoor: dat wordt het oranje beslag.', 'Bak eerst gewone pannenkoeken: met kaas, met appelschijfjes of naturel.', 'Bak daarna een paar kleine oranje pannenkoekjes en zet ze als "proefpannenkoek" midden op tafel.', 'Laat de kinderen zelf beleggen en oprollen.'],
    'Jouw portie: 2 pannenkoeken met kaas en een appel ernaast. Stroop houd je klein.'),
  r('kind-schnitzel-puree', 'tijd', 'Kipschnitzel met aardappelpuree en worteltjes', 'Escalope de pollo con puré', 30, 1352274, [0, 3, 0, 0],
    [['Kipschnitzels (escalopes de pollo)', '4 stuks', V], ['Aardappelen', '1 kg', B], ['Bloemkool', '¼ stronk', G], ['Worteltjes', '500 g', G], ['Melk (halfvol)', '150 ml', Z], ['Boter of olie om te bakken', '1 el', BA, 1]],
    ['Schil de aardappelen en kook ze 20 minuten. Kook de laatste 10 minuten een paar roosjes bloemkool mee.', 'Kook de worteltjes in 10 minuten gaar.', 'Bak de schnitzels in 3 tot 4 minuten per kant goudbruin (of in de airfryer).', 'Stamp aardappel en bloemkool met de melk tot een gladde puree. De bloemkool is wit en verdwijnt helemaal.'],
    'Neem een schnitzel van kipfilet, niet de dikke gepaneerde uit de diepvries: scheelt flink in calorieën. Cordon bleu kan ook, dat is dan het feestje.'),
  r('kind-kippenvleugels', 'tijd', 'Kippenvleugels uit de oven met rijst en maiskolfjes', 'Alitas de pollo al horno con arroz', 45, 8862753, [0, 10, 3, 1],
    [['Kippenvleugels', '1 kg', V], ['Rijst', '280 g droog', B], ['Maiskolfjes', '4 stuks', G], ['Doperwten (diepvries)', '300 g', G], ['Honing', '1 el', BA, 1], ['Sojasaus', '2 el', BA], ['Paprikapoeder (zoet)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C.', 'Meng de vleugels met olie, honing, sojasaus en paprikapoeder. Leg ze op een bakplaat met bakpapier, de maiskolfjes ernaast.', 'Bak 35 minuten, halverwege keren.', 'Kook intussen de rijst en doe de laatste 4 minuten de doperwten erbij.'],
    'Vleugels zijn vrij vet: neem voor jezelf 3 vleugels en een kipfilet uit de oven ernaast, met veel doperwten en mais.'),
  r('kind-wraps-zelf', 'snel', 'Wraps zelf vullen met kipreepjes', 'Wraps para montar con tiras de pollo', 20, 12464909, [0, 12, 6, 1],
    [['Tortilla-wraps', '8 stuks', B], ['Kipfilet', '500 g', V], ['Geraspte kaas', '100 g', Z], ['Komkommer', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Mais (blik)', '1 klein blik', BA], ['Sla', '1 krop', G], ['Paprikapoeder (zoet)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd de kip in reepjes, bestrooi met paprikapoeder en zout en bak ze 6 minuten.', 'Zet alles in eigen schaaltjes op tafel: kip, kaas, komkommer, tomaatjes, mais en sla.', 'Warm de wraps kort op in de pan of magnetron.', 'Iedereen vult zijn eigen wrap.'],
    'Jouw portie: 2 wraps met veel sla en komkommer. De kinderen mogen ook gewoon kip met kaas in de wrap: prima.'),
  r('kind-pizzagezichtjes', ['zondag', 'zaterdag'], 'Pizzagezichtjes zelf beleggen', 'Pizzas caritas para montar', 30, 5710200, [15, 9, 6, 2],
    [['Tortilla-wraps', '8 stuks', B], ['Tomate frito', '1 pak (400 g)', BA], ['Geraspte mozzarella', '200 g', Z], ['Rode paprika', '1 stuk', G], ['Komkommer', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Mais (blik)', '1 klein blik', BA], ['Champignons', '150 g', G], ['Oregano', '1 tl', BA, 1]],
    ['Verwarm de oven voor op 220 °C.', 'Leg de wraps op twee bakplaten met bakpapier en smeer er dun tomatensaus op. Strooi de kaas erover.', 'Zet de groente in schaaltjes: paprikareepjes voor een mond, tomaatjes en mais voor ogen, champignons als neus.', 'Laat iedereen een gezicht leggen. Bak 8 tot 10 minuten tot de kaas smelt.'],
    'Wrap-pizza’s zijn dun en licht: 2 stuks met veel groente is een prima avondeten voor jou.'),
  r('kind-patat-frikandel', 'zondag', 'Patatavond met frikandel en een proefbordje', 'Patatas fritas con frikandel', 30, 10183543, [6, 12, 4, 4],
    [['Ovenfriet of airfryerfriet', '1 kg', B], ['Frikandellen (diepvries)', '6 stuks', V], ['Komkommer', '1 stuk', G], ['Wortel', '3 stuks', G], ['Snoeptomaatjes', '250 g', G], ['Appelmoes', '1 pot', 'Fruit'], ['Fritessaus', '1 fles', BA, 1]],
    ['Bak de friet en de frikandellen in de oven of airfryer.', 'Snijd komkommer en wortel in staafjes en zet ze met de tomaatjes op een "proefbordje" midden op tafel.', 'Zet appelmoes in een schaaltje erbij.', 'Iedereen pakt zelf: friet en frikandel zoals altijd, en van het proefbordje wie wil.'],
    'Jouw portie: één frikandel, een kleine portie friet en een flinke hap van het proefbordje. Fritessaus in een klein schaaltje.'),
  // ---------- Kinderen, deel 2: meer met rijst en pasta (spaghetti, macaroni) ----------
  r('kind-rijstbordje-kip', 'snel', 'Rijstbordje met kipblokjes, mais en komkommer', 'Plato de arroz con pollo y maíz', 20, 10696501, [0, 10, 3, 1],
    [['Rijst', '280 g droog', B], ['Kipfilet', '500 g', V], ['Mais (blik)', '1 klein blik', BA], ['Doperwten (diepvries)', '300 g', G], ['Komkommer', '1 stuk', G], ['Paprikapoeder (zoet)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst. Doe de laatste 4 minuten de doperwten erbij.', 'Snijd de kip in blokjes, bestrooi met paprikapoeder en zout en bak ze 6 minuten.', 'Warm de mais kort op en snijd de komkommer in staafjes.', 'Leg alles in eigen vakjes op het bord of in schaaltjes op tafel.'],
    'Jouw bord: een kleine schep rijst, veel kip, doperwten en komkommer.'),
  r('kind-rode-rijst', 'snel', 'Rode tomatenrijst met gebakken ei', 'Arroz rojo con huevo frito', 25, 8688803, [11, 9, 3, 1],
    [['Rijst', '280 g droog', B], ['Tomate frito', '1 pak (400 g)', BA], ['Rode paprika', '1 stuk', G], ['Ui', '1 stuk', G], ['Eieren', '6 stuks', V], ['Komkommer', '1 stuk', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Bak ui en paprika zacht in de olie, doe de tomatensaus erbij en pureer glad met de staafmixer.', 'Schep een deel van de rijst door de saus: rode rijst. Houd een schaal witte rijst apart.', 'Bak de eieren en leg ze erop. Komkommer ernaast.'],
    'Typisch Spaans gezinseten. Jouw portie: kleine schep rijst, 2 eieren en een flinke schep paprika-tomaat.'),
  r('kind-honingkip', 'snel', 'Honingkip met rijst en broccoliboompjes', 'Pollo a la miel con arroz y brócoli', 25, 6113813, [0, 0, 3, 1],
    [['Rijst', '280 g droog', B], ['Kipfilet', '500 g', V], ['Broccoli', '2 stronken', G], ['Honing', '1 el', BA, 1], ['Sojasaus', '2 el', BA], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Kook de broccoliroosjes 5 minuten: niet langer, dan blijven het stevige "boompjes".', 'Bak de kip in blokjes 6 minuten. Roer honing en sojasaus erdoor en laat 1 minuut plakkerig worden.', 'Alles los naast elkaar op het bord.'],
    'Een theelepel honing per persoon is genoeg. Neem zelf extra broccoli.'),
  r('kind-kipspiesjes-pinda', 'tijd', 'Kipspiesjes met rijst en pindakaasdip', 'Brochetas de pollo con salsa de cacahuete', 30, 17312401, [0, 12, 3, 1],
    [['Rijst', '280 g droog', B], ['Kipfilet', '500 g', V], ['Satéprikkers', '1 pak', O, 1], ['Pindakaas', '3 el', BA], ['Sojasaus', '1 el', BA], ['Komkommer', '1 stuk', G], ['Worteltjes', '300 g', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de rijst.', 'Snijd de kip in blokjes en laat de kinderen ze aan de prikkers rijgen.', 'Bak de spiesjes 8 minuten in de grillpan of 15 minuten in de oven op 200 °C.', 'Roer pindakaas, sojasaus en 4 el heet water tot een dip.', 'Komkommer en worteltjes als staafjes erbij, om ook in de dip te dopen.'],
    'Pindakaasdip is calorierijk: neem 1 el voor jezelf. Veel staafjes erbij.'),
  r('kind-kaasrijst-oven', 'tijd', 'Kaasrijst uit de oven met erwtjes', 'Arroz gratinado con queso y guisantes', 40, 16365845, [11, 10, 3, 1],
    [['Rijst', '280 g droog', B], ['Eieren', '3 stuks', V], ['Melk (halfvol)', '200 ml', Z], ['Geraspte kaas', '150 g', Z], ['Doperwten (diepvries)', '300 g', G], ['Wortel', '2 stuks', G], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C en kook de rijst.', 'Rasp de wortel fijn. Meng rijst, doperwten, wortel, eieren, melk en de helft van de kaas.', 'Doe alles in een ingevette ovenschaal en strooi de rest van de kaas erover.', 'Bak 20 minuten tot de bovenkant goudbruin is. Snijd in vierkantjes.'],
    'Lekker met een salade erbij. Restjes zijn de volgende dag koud ook prima.'),
  r('kind-spaghetti-balletjes', 'tijd', 'Spaghetti met mini-balletjes', 'Espaguetis con albondiguitas', 35, 6248797, [2, 3, 2, 2],
    [['Spaghetti', '350 g', B], ['Mager rundergehakt', '500 g', V], ['Ei', '1 stuk', V], ['Paneermeel', '3 el', BA, 1], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Wortel', '2 stuks', G], ['Geraspte kaas', '75 g', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Meng gehakt, ei, paneermeel en zout en draai er samen met de kinderen knikkerkleine balletjes van.', 'Bak de balletjes in 8 minuten rondom bruin.', 'Rasp de wortel fijn, warm hem 5 minuten met de tomatensaus en pureer glad.', 'Kook de spaghetti. Zet spaghetti, balletjes, saus en kaas los op tafel.'],
    'Jouw portie: 75 g spaghetti en een flinke schep balletjes met saus.'),
  r('kind-macaroni-ham-kaas', 'snel', 'Macaroni met hamblokjes, kaas en doperwten', 'Macarrones con jamón, queso y guisantes', 20, 11889305, [8, 10, 2, 1],
    [['Macaroni', '350 g', B], ['Hamblokjes (taquitos de jamón)', '200 g', V], ['Doperwten (diepvries)', '300 g', G], ['Geraspte kaas', '100 g', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de macaroni. Doe de laatste 4 minuten de doperwten erbij.', 'Bak de hamblokjes 3 minuten in de olie.', 'Giet de macaroni af en schep ham en kaas erdoor, of zet alles los op tafel.'],
    'Een echte "droge pasta" maar met eiwit en groente. Jouw portie: 75 g macaroni.'),
  r('kind-spaghetti-ei', 'snel', 'Spaghetti met roerei, kaas en erwtjes', 'Espaguetis con huevo revuelto y queso', 15, 1373915, [11, 10, 2, 1],
    [['Spaghetti', '350 g', B], ['Eieren', '6 stuks', V], ['Doperwten (diepvries)', '300 g', G], ['Geraspte kaas', '75 g', Z], ['Snoeptomaatjes', '250 g', G], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de spaghetti. Doe de laatste 4 minuten de doperwten erbij.', 'Bak de eieren als roerei.', 'Schep roerei en kaas door de spaghetti, of geef alles los.', 'Tomaatjes ernaast.'],
    'Snelste avondeten in het boekje: 15 minuten. Jouw portie: 75 g spaghetti met 2 eieren.'),
  r('kind-pastasalade', 'snel', 'Pastasalade met mozzarellabolletjes, komkommer en mais', 'Ensalada de pasta con mozzarella', 20, 6327594, [15, 12, 2, 0],
    [['Macaroni', '350 g', B], ['Mozzarellabolletjes', '2 bakjes', Z], ['Komkommer', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Mais (blik)', '1 klein blik', BA], ['Olijfolie', '2 el', BA, 1]],
    ['Kook de macaroni, spoel hem af met koud water en schep er een scheutje olie door.', 'Snijd de komkommer in blokjes en halveer de tomaatjes.', 'Zet pasta, mozzarella, komkommer, tomaatjes en mais in schaaltjes: iedereen maakt zijn eigen salade.'],
    'Fijn op een warme dag of mee naar het strand. Jouw kom: veel groente en mozzarella, 75 g pasta.'),
  r('kind-macaroni-gehakt', 'tijd', 'Macaroni met gehakt en verstopte groente', 'Macarrones con carne picada', 30, 21906876, [2, 9, 2, 2],
    [['Macaroni', '350 g', B], ['Mager rundergehakt', '400 g', V], ['Tomate frito of passata', '1 pak (400 g)', BA], ['Ui', '1 stuk', G], ['Rode paprika', '1 stuk', G], ['Courgette', '1 stuk', G], ['Geraspte kaas', '75 g', Z], ['Olijfolie', '1 el', BA, 1]],
    ['Kook de macaroni.', 'Rasp courgette en ui fijn en snijd de paprika heel klein.', 'Rul het gehakt in de olie, doe de groente erbij en bak 5 minuten.', 'Schep er eerst een portie los gehakt uit voor de kinderen. Roer daarna de tomatensaus door de rest.', 'Kaas apart op tafel.'],
    'Echte gezinsklassieker. Jouw portie: 75 g macaroni en veel saus met groente.'),
  // ---------- Borrelen: lichte hapjes en plankjes (geen avondeten, kcal per portie staat in BORREL) ----------
  r('borrel-groenteplank', 'borrel', 'Rauwkostplank met hummus en kwark-kruidendip', 'Tabla de crudités con hummus', 15, 35440206, [7, 12, -1, -1],
    [['Komkommer', '1 stuk', G], ['Worteltjes', '300 g', G], ['Rode paprika', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Radijsjes', '1 bosje', G], ['Hummus', '1 bakje', Z], ['Magere kwark of skyr', '250 g', Z], ['Knoflook', '1 teentje', G], ['Verse of gedroogde dille', '1 tl', BA, 1]],
    ['Snijd alle groente in lange staafjes en leg ze in bosjes op een plank.', 'Roer de kwark met de geperste knoflook, dille, peper en zout tot een dip.', 'Zet hummus en kwarkdip in schaaltjes midden op de plank.'],
    'Dit is de basis: begin elke borrel met deze plank, dan heb je minder trek in de rest.'),
  r('borrel-lichte-plank', 'borrel', 'Lichte borrelplank met serrano, manchego en fruit', 'Tabla ligera de ibéricos y fruta', 15, 5975472, [10, 12, -1, -1],
    [['Serranoham', '80 g', V], ['Manchego of jonge kaas', '100 g', Z], ['Olijven', '1 bakje', BA], ['Druiven of mandarijnen', '1 tros of 4 stuks', 'Fruit'], ['Komkommer', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Picos (soepstengeltjes)', '1 zakje', B]],
    ['Snijd de kaas in heel dunne plakjes: zo lijkt het meer.', 'Leg groente en fruit als eerste op de plank, en vul daarna aan met ham, kaas, olijven en een handje picos.'],
    'Dunne plakjes kaas en ham, veel groente en fruit. 30 g kaas is al 120 kcal, dus houd de kaas klein.'),
  r('borrel-caprese', 'borrel', 'Caprese-spiesjes met tomaat en mozzarella', 'Brochetas caprese', 10, 22820141, [15, 11, -1, -1],
    [['Snoeptomaatjes', '250 g', G], ['Mozzarellabolletjes', '2 bakjes', Z], ['Verse basilicum', '1 plantje', G], ['Satéprikkers', '1 pak', O, 1], ['Balsamico-azijn', '1 el', BA, 1]],
    ['Rijg om en om een tomaatje, een blaadje basilicum en een mozzarellabolletje aan een prikker.', 'Druppel er een beetje balsamico over, met peper en zout.'],
    'Neem mozzarella light: scheelt bijna de helft aan calorieën.'),
  r('borrel-komkommer-zalm', 'borrel', 'Komkommerhapjes met kwark en gerookte zalm', 'Pepino con queso fresco y salmón ahumado', 10, 3872351, [4, 12, -1, -1],
    [['Komkommer', '2 stuks', G], ['Magere kwark of skyr', '150 g', Z], ['Gerookte zalm', '100 g', V], ['Citroen', '1 stuk', G], ['Verse of gedroogde dille', '1 tl', BA, 1]],
    ['Snijd de komkommer in dikke plakken van 1 cm.', 'Roer de kwark met een beetje citroensap, dille, peper en zout.', 'Leg een klodder op elk plakje en een reepje zalm erop.'],
    'Komkommer in plaats van toastjes: knapperig en bijna geen calorieën.'),
  r('borrel-champis', 'borrel', 'Champignons met knoflook uit de pan', 'Champiñones al ajillo', 15, 36183176, [7, 7, -1, -1],
    [['Champignons', '500 g', G], ['Knoflook', '3 teentjes', G], ['Peterselie', '1 bosje', G], ['Olijfolie', '1 el', BA, 1]],
    ['Halveer de champignons. Bak ze 6 minuten op hoog vuur in 1 el olie tot ze bruin zijn.', 'Doe de fijngesneden knoflook erbij en bak 1 minuut mee.', 'Peterselie, peper en zout erover. Serveer in een schaaltje met prikkers.'],
    'In de bar zwemmen ze in de olie. Thuis is 1 el voor de hele pan genoeg.'),
  r('borrel-gambas', 'borrel', 'Gambas met knoflook, de lichte versie', 'Gambas al ajillo ligeras', 15, 699544, [4, 7, -1, -1],
    [['Gambas (gepeld, diepvries)', '400 g', V], ['Knoflook', '4 teentjes', G], ['Rode peper (guindilla)', '1 stuk', G], ['Peterselie', '1 bosje', G], ['Citroen', '1 stuk', G], ['Olijfolie', '1 el', BA, 1]],
    ['Laat de gambas ontdooien en dep ze droog.', 'Verwarm de olie met knoflook en guindilla in een klein pannetje.', 'Bak de gambas 2 minuten tot ze roze zijn. Citroensap en peterselie erover.'],
    'Gambas zijn bijna puur eiwit: met weinig olie een topper om af te vallen.'),
  r('borrel-kikkererwten', 'borrel', 'Krokante kikkererwten met pimentón', 'Garbanzos crujientes', 30, 23384627, [9, 7, -1, -1],
    [['Kikkererwten (pot)', '1 pot', BA], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Spoel de kikkererwten af en dep ze heel goed droog met keukenpapier.', 'Meng met olie, pimentón en zout.', 'Bak 25 minuten in de oven op 200 °C of 15 minuten in de airfryer, af en toe schudden.', 'Laat even afkoelen: dan worden ze nog krokanter.'],
    'Vervangt de chips of nootjes: knapperig, maar met eiwit en vezels.'),
  r('borrel-eitjes', 'borrel', 'Gevulde eitjes met kwark in plaats van mayo', 'Huevos rellenos ligeros', 20, 6275165, [11, 7, -1, -1],
    [['Eieren', '6 stuks', V], ['Magere kwark of skyr', '3 el', Z], ['Mosterd', '1 tl', BA, 1], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1]],
    ['Kook de eieren 10 minuten, laat ze afkoelen en pel ze.', 'Halveer ze en prak de dooiers met kwark, mosterd, peper en zout.', 'Schep het mengsel terug in de eiwitten en strooi er een beetje pimentón over.'],
    'Kwark in plaats van mayonaise scheelt zo’n 80 kcal per eitje.'),
  r('borrel-padron', 'borrel', 'Pimientos de Padrón met zeezout', 'Pimientos de Padrón', 10, 38681381, [7, 9, -1, -1],
    [['Pimientos de Padrón', '1 bakje (250 g)', G], ['Grof zeezout', 'snufje', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Verhit 1 el olie in een pan.', 'Bak de pepertjes 4 tot 5 minuten tot ze blazen en bruin worden.', 'Grof zout erover en meteen opeten.'],
    'Unos pican y otros no: af en toe zit er een pittige tussen. Leuk spelletje aan tafel.'),
  r('borrel-wrapchips', 'borrel', 'Wrapchips uit de oven met salsa en lichte guacamole', 'Totopos caseros con salsa y guacamole', 20, 13243944, [7, 11, -1, -1],
    [['Tortilla-wraps', '4 stuks', B], ['Avocado', '1 stuk', G], ['Magere kwark of skyr', '3 el', Z], ['Tomaten', '3 stuks', G], ['Rode ui', '1 stuk', G], ['Limoen', '1 stuk', G], ['Olijfolie', '1 el', BA, 1]],
    ['Verwarm de oven voor op 200 °C. Snijd de wraps in punten, kwast ze dun in met olie en bak ze 6 tot 8 minuten.', 'Prak de avocado met kwark, limoensap en zout: lichte guacamole.', 'Snijd tomaat en ui heel fijn, met limoensap en zout: salsa.'],
    'Half avocado, half kwark: dezelfde smaak, de helft van de calorieën.'),
  r('borrel-meloen-ham', 'borrel', 'Meloen met serranoham', 'Melón con jamón', 10, 39350, [10, 12, -1, -1],
    [['Meloen (piel de sapo of galia)', '½ stuk', 'Fruit'], ['Serranoham', '80 g', V], ['Rucola', '1 zakje', G]],
    ['Snijd de meloen in partjes en haal de schil eraf.', 'Wikkel een plakje ham om elk partje en leg ze op een bedje rucola.'],
    'Zoet en zout: voelt als een feestje, maar valt mee in calorieën.'),
  r('borrel-pan-tomate', 'borrel', 'Pan con tomate, kleine toastjes', 'Pan con tomate', 10, 5975472, [7, 11, -1, -1],
    [['Stokbrood (barra)', '1 stuk', B], ['Rijpe tomaten', '3 stuks', G], ['Knoflook', '1 teentje', G], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd het stokbrood in dunne plakjes en rooster ze in de oven of broodrooster.', 'Wrijf elk toastje in met knoflook.', 'Rasp de tomaten op een grove rasp en schep het tomatenmoes erop. Een paar druppels olie en zout.'],
    'Dunne plakjes en de olie druppelen, niet gieten.'),
  // ---------- Borrelen met chips (dec 2026): wel chips, maar slim ----------
  r('borrel-chips-dips', 'borrel', 'Chips met drie lichte dips', 'Patatas fritas con tres salsas ligeras', 10, 7886048, [7, 12, -1, -1],
    [['Chips (liefst al horno of ovengebakken)', '1 zak (150 g)', BA], ['Magere kwark of skyr', '250 g', Z], ['Komkommer', '1 stuk', G], ['Knoflook', '1 teentje', G], ['Hummus', '1 bakje', Z], ['Salsa uit een pot (tomaat)', '1 pot', BA], ['Worteltjes', '300 g', G]],
    ['Rasp de halve komkommer en knijp het vocht eruit. Roer hem met de kwark, knoflook en zout tot tzatziki.', 'Zet tzatziki, hummus en salsa in drie schaaltjes.', 'Snijd de rest van de komkommer en de wortel in staafjes en leg die naast de chips: dippen kan met allebei.', 'Schep chips in kleine bakjes per persoon, niet één grote schaal.'],
    'Een eigen bakje van 25 g chips (een flinke handvol) is genoeg. Dip om en om met een chipje en een staafje.'),
  r('borrel-ovenchips', 'borrel', 'Zelfgemaakte aardappelchips uit de oven of airfryer', 'Patatas chips caseras al horno', 35, 15010284, [7, 7, -1, -1],
    [['Aardappelen', '600 g', B], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1], ['Grof zeezout', 'snufje', BA, 1], ['Olijfolie', '1 el', BA, 1]],
    ['Snijd de aardappelen in flinterdunne plakjes, het liefst met een mandoline of de snijkant van de rasp.', 'Spoel ze af, dep ze heel goed droog en meng met de olie.', 'Leg ze naast elkaar op bakpapier en bak 20 tot 25 minuten op 190 °C (airfryer: 12 tot 15 minuten op 180 °C), halverwege keren.', 'Pimentón en zout erover zodra ze uit de oven komen.'],
    'Echte chips voor een derde van de calorieën: 1 el olie voor de hele schaal in plaats van frituurvet.'),
  r('borrel-groentechips', 'borrel', 'Chips van zoete aardappel, wortel en courgette', 'Chips de boniato y verduras', 35, 9069287, [7, 3, -1, -1],
    [['Zoete aardappel (boniato)', '1 grote', B], ['Wortel', '2 stuks', G], ['Courgette', '1 stuk', G], ['Olijfolie', '1 el', BA, 1], ['Grof zeezout', 'snufje', BA, 1]],
    ['Snijd alles in flinterdunne plakjes en dep de courgette goed droog.', 'Meng met de olie en leg ze naast elkaar op bakpapier.', 'Bak 20 tot 30 minuten op 170 °C tot ze krokant zijn. Haal kleine plakjes er eerder uit.', 'Zout erover en laat afkoelen: dan worden ze knapperig.'],
    'Gekleurde chips zien er feestelijk uit. Boniato heb je bij elke Spaanse supermarkt.'),
  r('borrel-nachos-light', 'borrel', 'Nachoschotel light met bonen en salsa', 'Nachos ligeros al horno', 20, 5211212, [14, 9, -1, -1],
    [['Tortillachips (naturel)', '1 zak (125 g)', BA], ['Zwarte bonen (blik)', '1 blik', BA], ['Tomaten', '3 stuks', G], ['Rode ui', '1 stuk', G], ['Rode paprika', '1 stuk', G], ['Geraspte kaas', '75 g', Z], ['Magere kwark of skyr', '150 g', Z], ['Limoen', '1 stuk', G]],
    ['Verwarm de oven voor op 200 °C.', 'Leg de chips in een ovenschaal. Strooi de uitgelekte bonen, fijngesneden paprika en de kaas erover.', 'Bak 6 tot 8 minuten tot de kaas smelt.', 'Schep er verse salsa van tomaat, ui en limoen op, met een paar klodders kwark als zure room.'],
    'Bonen en groente maken de schaal groot. Kwark in plaats van zure room scheelt veel calorieën.'),
  r('borrel-maiswafels', 'borrel', 'Maiswafeltjes als chips met hummus en komkommer', 'Tortitas de maíz con hummus', 5, 8023869, [9, 12, -1, -1],
    [['Maiswafels (tortitas de maíz)', '1 pak', B], ['Hummus', '1 bakje', Z], ['Komkommer', '1 stuk', G], ['Snoeptomaatjes', '250 g', G], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1]],
    ['Breek de wafels in vieren: dan zijn het grote, knapperige chips.', 'Zet de hummus in een schaaltje met een snufje pimentón erop.', 'Leg komkommerplakjes en tomaatjes ernaast om op te stapelen.'],
    'Maiswafels kraken als chips maar zijn heel licht: 3 wafels zijn zo’n 100 kcal.'),
  r('borrel-parmezaanchips', 'borrel', 'Kaaschips van Parmezaan uit de oven', 'Chips de queso parmesano', 15, 12557544, [16, 12, -1, -1],
    [['Geraspte Parmezaan', '100 g', Z], ['Gedroogde oregano of tijm', '1 tl', BA, 1], ['Komkommer', '1 stuk', G], ['Rode paprika', '1 stuk', G]],
    ['Verwarm de oven voor op 200 °C.', 'Leg kleine hoopjes Parmezaan (1 el) op bakpapier, met ruimte ertussen, en strooi wat oregano erover.', 'Bak 5 tot 6 minuten tot ze goudbruin zijn. Laat ze afkoelen op de plaat: dan worden ze krokant.', 'Serveer met komkommer- en paprikastaafjes.'],
    'Geen koolhydraten en veel smaak: 3 kaaschips zijn genoeg om het chipsgevoel te hebben.'),
  r('borrel-bravas-light', 'borrel', 'Patatas bravas light uit de airfryer', 'Patatas bravas ligeras', 30, 30036946, [7, 7, -1, -1],
    [['Aardappelen', '600 g', B], ['Olijfolie', '1 el', BA, 1], ['Tomate frito', '½ pak (200 g)', BA], ['Gerookt paprikapoeder (pimentón)', '1 tl', BA, 1], ['Rode peper (guindilla)', '1 stuk', G], ['Magere kwark of skyr', '100 g', Z], ['Knoflook', '1 teentje', G]],
    ['Snijd de aardappelen in blokjes, meng met olie en zout en bak ze 20 minuten in de airfryer (of 30 minuten in de oven op 220 °C).', 'Warm de tomate frito met pimentón en een beetje guindilla: de bravasaus.', 'Roer kwark met geperste knoflook en zout: een lichte alioli.', 'Schep beide sauzen in een streep over de aardappelblokjes, of zet ze ernaast.'],
    'In de bar zitten bravas vol frituurvet en mayonaise. Deze versie heeft ongeveer de helft van de calorieën.')
];
// Vega-variant per recept: de partner van Frans eet geen vlees en vis, wel eieren en zuivel.
// [uitleg, extra ingrediënten]. Lege uitleg = het recept is al vegetarisch.
const VEGA = {
  'pasta-kip-spinazie': ['Bak de kip in een apart pannetje en schep hem pas op je eigen bord door de pasta. Op het bord van je partner: kikkererwten of een gebakken ei.', [['Kikkererwten (pot)', '1 pot', BA]]],
  'arroz-tres-delicias': ['Schep een portie apart voordat de ham erbij gaat en bak er 2 extra eieren door.', [['Eieren extra', '2 stuks', V]]],
  'merluza-krieltjes': ['Bak voor je partner plakken halloumi of 2 eieren in plaats van vis.', [['Halloumi', '1 blok', Z]]],
  'pollo-pimientos': ['Maak de saus eerst zonder kip. Haal er een portie uit en warm daarin kikkererwten op. Daarna gaat de kip in de rest.', [['Kikkererwten (pot)', '1 pot', BA]]],
  'pollo-al-ajillo': ['Bak voor je partner champignons met dezelfde knoflook (champiñones al ajillo) en een gebakken ei erbij.', [['Champignons', '250 g', G], ['Eieren', '2 stuks', V]]],
  'albondigas': ['Bak vega balletjes in een eigen pannetje en schep er wat van dezelfde tomatensaus over voordat de vleesballetjes erin gaan.', [['Vegetarische balletjes', '1 pak', V]]],
  'espinacas-garbanzos': ['', []],
  'solomillo-champis': ['Champignonroomsaus is al vega: bak er voor je partner halloumi of een omelet bij in plaats van vlees.', [['Halloumi', '1 blok', Z]]],
  'pollo-al-horno': ['Leg een blok feta en kikkererwten op een hoek van de bakplaat, zonder kip. Feta gaat pas de laatste 15 minuten erin.', [['Feta', '1 blok', Z], ['Kikkererwten (pot)', '1 pot', BA]]],
  'paella-pollo': ['Gebruik groentebouillon en bak de kip apart. Leg die op het eind alleen op jullie helft van de pan. Kikkererwten en extra paprika op de vega-helft.', [['Groentebouillon (in plaats van kip)', '1 liter', BA], ['Kikkererwten (pot)', '1 pot', BA]]],
  'hamburgers': ['Veggieburger voor je partner, in een apart pannetje. Alles eromheen blijft hetzelfde.', [['Veggieburger', '1 of 2 stuks', V]]],
  'pinchitos': ['Maak een paar spiesjes met halloumi, paprika en champignon, in dezelfde marinade.', [['Halloumi', '1 blok', Z], ['Champignons', '250 g', G]]],
  'dorada-horno': ['Bak in een kleiner schaaltje dezelfde aardappelschijfjes met een blok feta en wat tomaatjes.', [['Feta', '1 blok', Z], ['Snoeptomaatjes', '250 g', G]]],
  'tacos-pollo': ['Zet naast de kip een pannetje zwarte bonen met dezelfde kruiden op tafel.', [['Zwarte bonen (blik)', '1 blik', BA]]],
  'nuggets-patat': ['Vega nuggets uit de diepvries gaan tegelijk in de airfryer.', [['Vegetarische nuggets', '1 pak', V]]],
  'curry-rijst': ['Haal een portie saus apart voordat de kip erin gaat en warm daarin kikkererwten op.', [['Kikkererwten (pot)', '1 pot', BA]]],
  'rijstbowl': ['Bowls zijn het makkelijkst: je partner neemt zwarte bonen in plaats van kip. Doe er voor de zekerheid een extra blik bij.', [['Zwarte bonen extra', '1 blik', BA]]],
  'wraps-kip': ['Bak voor je partner roerei met spinazie of een paar plakken halloumi.', [['Eieren', '3 stuks', V], ['Halloumi', '1 blok', Z]]],
  'wraps-oven': ['Maak 2 wraps met vega gehakt of alleen bonen en leg ze aan één kant van de schaal. Steek er een prikker in, dan weet je welke het zijn.', [['Vega gehakt', '1 pak (200 g)', V]]],
  'borrelplank': ['Maak één hoek van de plank vega: kaas, hummus, gekookte eitjes, olijven en tortilla de patatas. Leg de ham aan de andere kant.', [['Eieren (gekookt)', '4 stuks', V], ['Tortilla de patatas (koeling)', '1 stuk', V]]],
  'pizza-avond': ['Kies voor je partner een Margherita, Funghi of Quattro Formaggi: die zijn zonder vlees.', []],
  'vega-bolognese': ['', []], 'ovenpasta': ['', []], 'tortilla-patatas': ['', []], 'shakshuka': ['', []], 'lentejas': ['', []], 'quesadillas': ['', []], 'halloumi-ovenschotel': ['', []],
  'pasta-pesto-broccoli': ['', []], 'chili-sin-carne': ['', []], 'curry-kikkererwten': ['', []], 'lasagne-vega': ['', []], 'wraps-falafel': ['', []], 'arroz-cubana': ['', []],
  'pisto-ei': ['', []], 'veggieburgers': ['', []], 'rijst-groente-ei': ['', []], 'pasta-feta-oven': ['', []], 'puree-spinazie-ei': ['', []], 'huevos-rotos': ['', []],
  'gnocchi-bakplaat': ['', []], 'bakplaat-bloemkool': ['', []], 'ovenschotel-broccoli': ['', []],
  'bakplaat-kip': ['Leg op een hoek van de plaat een blok feta en een pot kikkererwten, zonder kip. De feta gaat er pas de laatste 15 minuten op.', [['Feta', '1 blok', Z], ['Kikkererwten (pot)', '1 pot', BA]]],
  'bakplaat-worstjes': ['Leg vegetarische worstjes op een eigen hoek van de plaat. Die hebben meestal maar 10 minuten nodig.', [['Vegetarische worstjes', '1 pak', V]]],
  'bakplaat-vis': ['Leg plakken halloumi op een hoek van de plaat in plaats van vis, op hetzelfde moment.', [['Halloumi', '1 blok', Z]]],
  'gehaktballen-oven': ['Leg vegetarische balletjes op een eigen hoek van de plaat, het laatste kwartier.', [['Vegetarische balletjes', '1 pak', V]]],
  'kind-tomatensoep': ['', []],
  'kind-pasta-geheim': ['', []],
  'kind-pannenkoeken': ['', []],
  'kind-schnitzel-puree': ['Bak voor je partner een vegetarische schnitzel in een eigen pannetje.', [['Vegetarische schnitzel', '1 stuk', V]]],
  'kind-kippenvleugels': ['Leg voor je partner plakken halloumi of vegetarische kipstukjes op een eigen hoek van de bakplaat, het laatste kwartier.', [['Halloumi', '1 blok', Z]]],
  'kind-wraps-zelf': ['Bak voor je partner kikkererwten of halloumi in een eigen pannetje als vulling.', [['Kikkererwten (pot)', '1 pot', BA]]],
  'kind-pizzagezichtjes': ['', []],
  'kind-patat-frikandel': ['Bak voor je partner een kaassoufflé of vegetarische frikandel mee.', [['Kaassoufflés (diepvries)', '2 stuks', V]]],
  'kind-rijstbordje-kip': ['Bak voor je partner halloumi of kikkererwten in een eigen pannetje.', [['Halloumi', '1 blok', Z]]],
  'kind-rode-rijst': ['', []],
  'kind-honingkip': ['Bak voor je partner blokjes halloumi of tofu met dezelfde honing en soja.', [['Halloumi', '1 blok', Z]]],
  'kind-kipspiesjes-pinda': ['Rijg voor je partner spiesjes van halloumi en paprika, met dezelfde dip.', [['Halloumi', '1 blok', Z]]],
  'kind-kaasrijst-oven': ['', []],
  'kind-spaghetti-balletjes': ['Bak vegetarische balletjes in een eigen pannetje.', [['Vegetarische balletjes', '1 pak', V]]],
  'kind-macaroni-ham-kaas': ['Schep een portie af voordat de ham erbij gaat en doe er een gebakken ei bij.', [['Eieren', '2 stuks', V]]],
  'kind-spaghetti-ei': ['', []],
  'kind-pastasalade': ['', []],
  'kind-macaroni-gehakt': ['Bak vega gehakt met dezelfde groente in een eigen pan.', [['Vega gehakt', '1 pak', V]]],
  'borrel-groenteplank': ['', []],
  'borrel-lichte-plank': ['Leg voor je partner extra kaas, hummus en een paar gevulde eitjes op een eigen hoek in plaats van ham.', [['Hummus', '1 bakje', Z]]],
  'borrel-caprese': ['', []],
  'borrel-komkommer-zalm': ['Maak een deel zonder zalm, met een reepje paprika of een snoeptomaatje op de kwark.', []],
  'borrel-champis': ['', []],
  'borrel-gambas': ['Bak voor je partner champignons met dezelfde knoflook en guindilla.', [['Champignons', '250 g', G]]],
  'borrel-kikkererwten': ['', []],
  'borrel-eitjes': ['', []],
  'borrel-padron': ['', []],
  'borrel-wrapchips': ['', []],
  'borrel-meloen-ham': ['Leg voor je partner meloen met blokjes feta en wat munt.', [['Feta', '1 blok', Z]]],
  'borrel-pan-tomate': ['', []],
  'borrel-chips-dips': ['', []], 'borrel-ovenchips': ['', []], 'borrel-groentechips': ['', []], 'borrel-nachos-light': ['', []],
  'borrel-maiswafels': ['', []], 'borrel-parmezaanchips': ['', []], 'borrel-bravas-light': ['', []]
};

// Zo serveer je het voor de kinderen: zij eten het liefst pasta of rijst los, zonder saus erdoor, en alles naast elkaar op het bord.
const KIDS = {
  'pasta-kip-spinazie': 'Schep hun pasta af voordat alles door elkaar gaat. Kip en tomaatjes los ernaast, saus in een kommetje.',
  'arroz-tres-delicias': 'Bak hun rijst zonder sojasaus, of geef gewone witte rijst met de reepjes ei, ham en doperwten los ernaast.',
  'merluza-krieltjes': 'Vis, krieltjes en boontjes los op het bord. Geen knoflook-peterselie over hun stukje vis.',
  'pollo-pimientos': 'Witte rijst naturel, kip apart uit de pan halen voordat de saus erbij gaat. Saus in een kommetje voor wie wil.',
  'pollo-al-ajillo': 'Hun kip en aardappeltjes zonder de knoflook: haal hun stukken eruit voordat de knoflook erin gaat.',
  'albondigas': 'Witte rijst naturel, balletjes eruit scheppen met een beetje saus apart, doperwten los ernaast.',
  'espinacas-garbanzos': 'Geef ze witte rijst met een paar kikkererwten en een gekookt ei los ernaast. Of kook voor hen gewoon pasta met tomatensaus.',
  'solomillo-champis': 'Varkenshaas, aardappel en broccoli los, zonder champignonsaus.',
  'pollo-al-horno': 'Kip en aardappelpartjes van de bakplaat los op het bord: dat werkt meestal al zonder aanpassing.',
  'paella-pollo': 'Geen paella-fan? Kook een pannetje witte rijst en geef de stukjes kip uit de paella erbij.',
  'hamburgers': 'Laat ze zelf hun burger beleggen. Partjes met een beetje ketchup.',
  'pinchitos': 'Witte rijst naturel en een spiesje zonder kruidenmarinade (kip met alleen een beetje zout en olie).',
  'dorada-horno': 'Haal de graten eruit en leg de vis, aardappeltjes en wat komkommer los op het bord. Of maak voor hen vissticks in de airfryer.',
  'tacos-pollo': 'Ze vullen hun wrap zelf, met wat ze lekker vinden: kip, kaas, mais.',
  'nuggets-patat': 'Kinderfavoriet: hoeft niets aan te veranderen.',
  'curry-rijst': 'Witte rijst naturel met kip en doperwten los. Haal hun kip eruit voordat de curry erin gaat.',
  'rijstbowl': 'Een bowl is al los: rijst, kip, mais en kaas in eigen hoekjes.',
  'wraps-kip': 'Zelf vullen: kip, kaas en komkommer. Saus erbij alleen als ze willen.',
  'wraps-oven': 'Maak 2 wraps met alleen gehakt en kaas, zonder saus erover.',
  'borrelplank': 'Een plank is ideaal: iedereen pakt wat hij lekker vindt. Chips in een eigen bakje.',
  'pizza-avond': 'Hoeft niets aan te veranderen. Komkommer en tomaatjes los ernaast.',
  'vega-bolognese': 'Schep hun pasta af voordat de saus erdoor gaat en geef de saus in een kommetje erbij.',
  'ovenpasta': 'Houd een paar scheppen gewone pasta apart en geef een beetje tomatensaus en geraspte kaas erbij.',
  'tortilla-patatas': 'Tortilla lusten de meeste kinderen. Doe er eventueel wat patat of brood bij.',
  'shakshuka': 'Bak voor hen een gewoon gebakken eitje met brood en wat komkommer.',
  'lentejas': 'Kook voor hen pasta of rijst naturel met een gekookt ei of een stukje kaas erbij.',
  'quesadillas': 'Maak hun quesadilla met alleen kaas (en eventueel mais).',
  'halloumi-ovenschotel': 'Krieltjes en stukjes halloumi los op hun bord, met de groente die ze lusten.',
  'pasta-pesto-broccoli': 'Schep hun pasta en broccoli af voordat de pesto erdoor gaat. Mozzarella en tomaatjes los ernaast.',
  'chili-sin-carne': 'Witte rijst naturel met wat mais, bonen en kaas los ernaast. Chili in een kommetje voor wie durft.',
  'curry-kikkererwten': 'Witte rijst naturel met een gekookt ei of wat kaas en komkommer ernaast. Curry in een kommetje voor wie wil.',
  'lasagne-vega': 'Lasagne lusten de meeste kinderen. Liever los? Kook een handje pasta apart en geef saus en kaas ernaast.',
  'wraps-falafel': 'Zelf vullen: falafel, komkommer en kaas. Saus alleen als ze willen.',
  'arroz-cubana': 'Hoeft bijna niets aan te veranderen: rijst, ei en saus liggen al los naast elkaar.',
  'pisto-ei': 'Gebakken ei met brood en een paar stukjes groente los op het bord, zonder saus.',
  'veggieburgers': 'Laat ze zelf hun burger beleggen. Partjes met een beetje ketchup.',
  'rijst-groente-ei': 'Witte rijst naturel met roerei en doperwten los ernaast, zonder sojasaus.',
  'pasta-feta-oven': 'Schep hun pasta af voordat de saus erdoor gaat, met een paar tomaatjes en een blokje feta ernaast.',
  'puree-spinazie-ei': 'Puree, spinazie en ei los naast elkaar op het bord, met een beetje kaas over hun puree.',
  'huevos-rotos': 'Patat met een gebakken ei los ernaast en een beetje ketchup.',
  'gnocchi-bakplaat': 'Gnocchi en mozzarella los op hun bord, met de tomaatjes en paprika die ze lusten.',
  'bakplaat-kip': 'Kip, krieltjes en groente los op het bord. Leg hun stukken aan de kant van de plaat zonder citroen en knoflook.',
  'bakplaat-worstjes': 'Worstje, aardappelblokjes en broccoli los: kinderen vinden dit meestal meteen lekker.',
  'bakplaat-vis': 'Vis zonder graten, krieltjes en tomaatjes los. Of leg een paar vissticks mee op de plaat.',
  'bakplaat-bloemkool': 'Aardappel, bloemkool en een beetje feta los op het bord. Laat de kruiden weg op hun hoek van de plaat.',
  'ovenschotel-broccoli': 'Schep voor hen een stuk van de rand: veel aardappel en kaas, broccoli ernaast.',
  'gehaktballen-oven': 'Balletjes draaien is leuk om samen te doen. Op het bord alles los, met een beetje ketchup.',
  'kind-tomatensoep': 'Vertrouwd: tomatensoep en een tosti. Nieuw stapje: er zit groente in, maar je ziet en proeft het niet. Vertel het pas als ze het lekker vonden. Letters uit de soep vissen en je naam leggen mag.',
  'kind-pasta-geheim': 'Vertrouwd: pasta met een beetje saus, of droog. Nieuw stapje: de saus is gladde groentesaus. Saus in een kommetje als dip, zodat de pasta droog kan blijven. Eén hapje proberen is genoeg.',
  'kind-pannenkoeken': 'Vertrouwd: pannenkoeken. Nieuw stapje: een klein oranje pannenkoekje met wortel. Laat de kinderen zelf de wortel raspen en het beslag oranje kleuren: wat je zelf maakt, proef je eerder.',
  'kind-schnitzel-puree': 'Vertrouwd voor de oudste: schnitzel. Nieuw stapje: puree in plaats van patat, met een beetje bloemkool erdoor. Worteltjes los op het bord, een paar is genoeg. De jongste kan rijst of droge pasta krijgen naast een stukje schnitzel.',
  'kind-kippenvleugels': 'Vertrouwd voor de oudste: kippenvleugels. Vertrouwd voor de jongste: witte rijst. Nieuw stapje: een maiskolfje vasthouden en afknagen is leuk. Doperwten los in een eigen hoekje.',
  'kind-wraps-zelf': 'Ze vullen hun wrap helemaal zelf. Vertrouwd: kip en kaas. Nieuw stapje: kies één groente uit de schaaltjes. Geen dwang, wel de regel "één ding van de groente op je bord".',
  'kind-pizzagezichtjes': 'Pizza en spelen in één. Ze leggen zelf een gezicht met groente: wat ze zelf neerleggen, eten ze vaker op. De jongste mag ook alleen kaas en tomaat: dat is ook goed.',
  'kind-patat-frikandel': 'Vertrouwd: patat en frikandel, daar verandert niets aan. Nieuw stapje: het proefbordje met staafjes in het midden. Niets moet, wel samen dippen in de appelmoes of fritessaus.',
  'kind-rijstbordje-kip': 'Vertrouwd: witte rijst. Nieuw stapje: kipblokjes en mais in een eigen vakje. Een bord met vakjes (of een muffinvorm als bord) maakt het een spelletje.',
  'kind-rode-rijst': 'Vertrouwd: rijst, en tomaat kennen ze van de soep. Nieuw stapje: de rijst wordt rood. Begin met een lepel rode rijst naast hun witte rijst.',
  'kind-honingkip': 'Vertrouwd: rijst en kip. Nieuw stapje: broccoli als "boompjes". Laat ze het bos op hun bord bouwen; één boompje opeten is al winst.',
  'kind-kipspiesjes-pinda': 'Vertrouwd voor de jongste: pindakaas! Nu als dip bij de kip en rijst. Vertrouwd voor de oudste: kip. Zelf rijgen maakt het leuk.',
  'kind-kaasrijst-oven': 'Vertrouwd: rijst en kaas. Nieuw stapje: erwtjes en geraspte wortel zitten erdoor, met een krokant kaaslaagje erop. Vierkantjes uit de hand eten mag.',
  'kind-spaghetti-balletjes': 'Vertrouwd: spaghetti, gewoon droog of met een beetje saus. Nieuw stapje: zelfgedraaide mini-balletjes, saus met verstopte wortel in een kommetje.',
  'kind-macaroni-ham-kaas': 'Vertrouwd: droge macaroni. Nieuw stapje: hamblokjes en kaas erdoor, of los ernaast. Doperwten mogen ze eruit vissen: dat is ook proeven.',
  'kind-spaghetti-ei': 'Vertrouwd: droge spaghetti. Nieuw stapje: roerei en kaas erdoor. Lekker zacht en mild, dus een kleine stap.',
  'kind-pastasalade': 'Iedereen maakt zijn eigen bakje: kies uit pasta, kaasbolletjes, komkommer, tomaat en mais. Regel: één ding uit de groenteschaaltjes.',
  'kind-macaroni-gehakt': 'Vertrouwd: macaroni. Schep hun gehakt uit de pan voordat de saus erdoor gaat, en geef macaroni en gehakt los. De verstopte groente zit dan al in het gehakt.',
  'borrel-groenteplank': 'Staafjes dippen vinden kinderen leuk. Zet er een klein schaaltje met hun vertrouwde dip bij, bijvoorbeeld een beetje ketchup of pindakaas.',
  'borrel-lichte-plank': 'Laat ze zelf een "bordje" vullen met kaas, druiven en picos. Ham en olijven zijn voor wie wil.',
  'borrel-caprese': 'Zelf rijgen is het leukste. Wie geen tomaat lust, maakt een spiesje van alleen mozzarella en komkommer.',
  'borrel-komkommer-zalm': 'Kinderen: komkommerplakjes met een klodder kwark of smeerkaas, zonder zalm.',
  'borrel-champis': 'Meestal niet voor kinderen. Leg een paar champignons zonder knoflook apart om te proberen.',
  'borrel-gambas': 'Bak een paar gambas zonder peper en knoflook voor wie wil proeven: met een beetje citroen.',
  'borrel-kikkererwten': 'Maak een deel zonder pimentón, alleen met zout: knapperig als chips.',
  'borrel-eitjes': 'Gekookte eitjes lusten veel kinderen. Laat de pimentón weg op hun helft.',
  'borrel-padron': 'Niet voor kinderen: er zit af en toe een pittige tussen.',
  'borrel-wrapchips': 'Wrapchips met een beetje geraspte kaas erop gesmolten: een kinderfavoriet.',
  'borrel-meloen-ham': 'Meloen en ham los naast elkaar, dan kiezen ze zelf.',
  'borrel-pan-tomate': 'Een toastje met alleen een beetje olie en zout, of met kaas, voor wie geen tomaat wil.',
  'borrel-chips-dips': 'Chips lusten ze altijd. Nieuw stapje: één keer dippen in de hummus of de tzatziki, of een wortelstaafje in hun bakje.',
  'borrel-ovenchips': 'Laat ze helpen met plakjes op de plaat leggen. Hun deel zonder pimentón, alleen met zout.',
  'borrel-groentechips': 'Oranje en groene chips: laat ze raden van welke groente elke chip is.',
  'borrel-nachos-light': 'Maak een hoekje met alleen chips en kaas, zonder bonen en salsa.',
  'borrel-maiswafels': 'Maiswafels kennen ze misschien al als tussendoortje. Een beetje pindakaas erop mag ook.',
  'borrel-parmezaanchips': 'Kaas lusten ze meestal: knapperige kaaschips zijn vaak meteen een succes.',
  'borrel-bravas-light': 'Aardappelblokjes zonder saus, met een beetje ketchup: dat zijn gewoon patatjes.'
};
// Oven en bakplaat: [minuten snijden, minuten in de oven]. Daarna heb je je handen vrij.
const OVEN = {
  'pollo-al-horno': [15, 40], 'dorada-horno': [15, 35], 'halloumi-ovenschotel': [10, 35], 'ovenpasta': [20, 15], 'wraps-oven': [20, 15],
  'lasagne-vega': [25, 35], 'veggieburgers': [10, 30], 'pasta-feta-oven': [5, 25], 'huevos-rotos': [10, 25], 'gnocchi-bakplaat': [5, 25],
  'bakplaat-kip': [15, 40], 'bakplaat-worstjes': [10, 35], 'bakplaat-vis': [10, 30], 'bakplaat-bloemkool': [10, 35], 'ovenschotel-broccoli': [15, 40], 'gehaktballen-oven': [15, 35],
  'kind-kippenvleugels': [10, 35], 'kind-pizzagezichtjes': [20, 10], 'kind-kaasrijst-oven': [15, 20], 'borrel-kikkererwten': [5, 25], 'borrel-wrapchips': [10, 8], 'borrel-ovenchips': [10, 25], 'borrel-groentechips': [10, 30], 'borrel-nachos-light': [10, 8], 'borrel-parmezaanchips': [5, 6], 'borrel-bravas-light': [10, 20]
};
// Borrelhapjes zijn geen avondeten: [kcal per portie, gram eiwit, wat is een portie]. Ze komen niet op het menu.
const BORREL = {
  'borrel-groenteplank': [180, 9, '¼ van de plank met 2 el van elke dip'], 'borrel-lichte-plank': [290, 16, '¼ van de plank'],
  'borrel-caprese': [120, 12, '3 spiesjes'], 'borrel-komkommer-zalm': [80, 10, '5 hapjes'], 'borrel-champis': [60, 4, '¼ van de pan'],
  'borrel-gambas': [120, 20, 'zo’n 100 g gambas'], 'borrel-kikkererwten': [120, 5, 'een flinke handvol'], 'borrel-eitjes': [120, 11, '3 halve eitjes'],
  'borrel-padron': [50, 1, '¼ van het bakje'], 'borrel-wrapchips': [290, 9, 'chips van 1 wrap met salsa en guacamole'],
  'borrel-meloen-ham': [130, 7, '2 partjes'], 'borrel-pan-tomate': [200, 5, '3 toastjes'],
  'borrel-chips-dips': [190, 8, 'een bakje van 25 g chips met 2 el dip en staafjes'], 'borrel-ovenchips': [140, 3, '150 g aardappel'],
  'borrel-groentechips': [110, 2, '¼ van de plaat'], 'borrel-nachos-light': [280, 13, '¼ van de schaal'],
  'borrel-maiswafels': [170, 6, '3 wafels met 2 el hummus'], 'borrel-parmezaanchips': [100, 9, '3 kaaschips met staafjes'],
  'borrel-bravas-light': [180, 6, '150 g aardappel met beide sauzen']
};
export const BORREL_TIPS = [
  'Begin met de rauwkostplank: groente vult en kost bijna niets.',
  'Schep één keer een bordje op en eet niet uit de schalen: dan weet je wat je op hebt.',
  'Kies 2 of 3 hapjes, niet alles tegelijk. Reken op 300 tot 400 kcal voor de hele borrel.',
  'Drinken: Cola Zero, bruiswater met citroen of tinto de verano met casera zero. Een glas wijn of een caña is zo’n 100 tot 150 kcal.',
  'Chips: geef iedereen een eigen klein bakje (25 g is een flinke handvol, zo’n 135 kcal) en zet de zak terug in de kast. Chips al horno of zelfgemaakte ovenchips scheelt een derde.'
];
RECIPES.forEach(x => { const v = VEGA[x.id] || ['', []]; x.vega = v[0]; x.vingr = v[1]; x.kids = KIDS[x.id] || ''; x.oven = OVEN[x.id] || null; x.borrel = BORREL[x.id] || null; });
// Spaanse namen van de ingrediënten, met lidwoord (handig in de supermarkt en om Spaans te oefenen). Sleutel = de Nederlandse naam precies zoals in het recept.
export const ES = {
  "Aardappel": "la patata",
  "Aardappelen": "las patatas",
  "Aardappelen (vastkokend)": "las patatas (para freír o guisar)",
  "Aardappelen (voor partjes)": "las patatas",
  "Augurk en ketchup": "los pepinillos y el kétchup",
  "Avocado": "el aguacate",
  "Broccoli": "el brócoli",
  "Champignons": "los champiñones",
  "Chips (voor de kinderen)": "las patatas fritas de bolsa",
  "Citroen": "el limón",
  "Cornflakes zonder suiker of paneermeel": "los copos de maíz sin azúcar o el pan rallado",
  "Courgette": "el calabacín",
  "Diepvriespatat": "las patatas fritas congeladas",
  "Diepvriespizza’s (bijv. Ristorante)": "las pizzas congeladas",
  "Doperwten en worteltjes (diepvries)": "los guisantes con zanahoria (congelados)",
  "Dorade, schoongemaakt (vraag het aan de visboer)": "la dorada, limpia («¿Me la limpia, por favor?»)",
  "Druiven of mandarijnen": "las uvas o las mandarinas",
  "Ei": "el huevo",
  "Eieren": "los huevos",
  "Eieren (gekookt)": "los huevos (cocidos)",
  "Eieren extra": "los huevos",
  "Extra groente erop: paprika, champignons, ui": "el pimiento, los champiñones, la cebolla",
  "Feta": "el queso feta",
  "Fritessaus light of ketchup": "la mayonesa ligera o el kétchup",
  "Gebakken kipreepjes of kipfilet (beleg)": "las tiras de pollo o la pechuga de pollo en lonchas",
  "Gedroogde oregano": "el orégano",
  "Gepelde tomaten (blik)": "el tomate triturado o pelado (lata)",
  "Geraspte Parmezaan": "el parmesano rallado",
  "Geraspte kaas": "el queso rallado",
  "Gerookt paprikapoeder": "el pimentón de la Vera",
  "Gerookt paprikapoeder (pimentón)": "el pimentón de la Vera",
  "Gerookt paprikapoeder en komijn": "el pimentón y el comino",
  "Griekse yoghurt 0%": "el yogur griego 0 %",
  "Groentebouillon": "el caldo de verduras",
  "Groentebouillon (in plaats van kip)": "el caldo de verduras",
  "Halloumi": "el queso halloumi",
  "Hamblokjes (taquitos de jamón)": "los taquitos de jamón",
  "Hummus": "el hummus",
  "IJsbergsla": "la lechuga iceberg",
  "Italiaanse kruiden": "las hierbas italianas",
  "Kerriepoeder": "el curry en polvo",
  "Kidneybonen (blik)": "las alubias rojas (lata)",
  "Kidneybonen of zwarte bonen (blik)": "las alubias rojas o negras (lata)",
  "Kikkererwten (pot)": "los garbanzos cocidos (bote)",
  "Kipfilet": "la pechuga de pollo",
  "Kipfilet (of kant-en-klare kipreepjes)": "la pechuga de pollo (o tiras de pollo)",
  "Kipfilet (of varkenshaas)": "la pechuga de pollo (o el solomillo de cerdo)",
  "Kipfilet of kippendijen": "la pechuga o los contramuslos de pollo",
  "Kipfilet of kippendijen zonder vel": "la pechuga o los contramuslos sin piel",
  "Kippenbouillon": "el caldo de pollo",
  "Knoflook": "el ajo",
  "Kokosmelk light": "la leche de coco ligera",
  "Komkommer": "el pepino",
  "Komkommer, paprika, worteltjes en snoeptomaatjes": "el pepino, el pimiento, las zanahorias y los tomates cherry",
  "Kookroom light": "la nata ligera para cocinar",
  "Krieltjes": "las patatas baby",
  "Krieltjes (voorgekookt)": "las patatas baby (cocidas)",
  "Laurierblad": "el laurel",
  "Lente-uitjes": "las cebolletas",
  "Limoen": "la lima",
  "Linzen (pot) of droge linzen": "las lentejas (cocidas o secas)",
  "Mager rundergehakt": "la carne picada de ternera (magra)",
  "Mais (blik)": "el maíz (lata)",
  "Manchego of jonge kaas": "el queso manchego o tierno",
  "Merluza- of kabeljauwfilet": "los filetes de merluza o bacalao",
  "Mozzarella light": "la mozzarella ligera",
  "Olijfolie": "el aceite de oliva",
  "Olijfolie en balsamico": "el aceite de oliva y el vinagre balsámico",
  "Olijven": "las aceitunas",
  "Paellarijst (arroz bomba of redondo)": "el arroz bomba o redondo",
  "Paneermeel": "el pan rallado",
  "Paprika": "el pimiento",
  "Paprika’s": "los pimientos",
  "Paprika’s (rood en groen)": "los pimientos rojos y verdes",
  "Penne (volkoren)": "los macarrones integrales",
  "Peterselie": "el perejil",
  "Pinchito-kruiden of komijn, pimentón en oregano": "las especias para pinchitos",
  "Plakjes kaas 30+": "el queso en lonchas light",
  "Rijpe tomaat": "los tomates maduros",
  "Rijst": "el arroz",
  "Rijst (liefst van gisteren)": "el arroz",
  "Rijst of stokbrood": "el arroz o la barra de pan",
  "Rode paprika": "el pimiento rojo",
  "Rode ui": "la cebolla morada",
  "Rozemarijn of tijm (gedroogd)": "el romero o el tomillo",
  "Saffraan of colorante": "el azafrán o el colorante",
  "Satéprikkers": "los palillos para brochetas",
  "Serranoham": "el jamón serrano",
  "Sla": "la lechuga",
  "Sla en komkommer": "la lechuga y el pepino",
  "Sla en tomaat": "la lechuga y el tomate",
  "Sla of rucola": "la lechuga o la rúcula",
  "Sla, tomaat en komkommer": "la lechuga, el tomate y el pepino",
  "Sla, tomaat en rode ui": "la lechuga, el tomate y la cebolla morada",
  "Sla, tomaat en ui": "la lechuga, el tomate y la cebolla",
  "Snoeptomaatjes": "los tomates cherry",
  "Sojasaus": "la salsa de soja",
  "Spaghetti of penne (volkoren)": "los espaguetis o macarrones integrales",
  "Sperziebonen": "las judías verdes",
  "Sperziebonen (judías planas)": "las judías verdes planas",
  "Stokbrood (barra)": "la barra de pan",
  "Taco- of fajitakruiden": "las especias para fajitas",
  "Tomaat en sla": "el tomate y la lechuga",
  "Tomate frito": "el tomate frito",
  "Tomate frito of passata": "el tomate frito o triturado",
  "Tomaten": "los tomates",
  "Tortilla de patatas (koeling)": "la tortilla de patatas (refrigerada)",
  "Tortilla-wraps": "las tortillas de trigo",
  "Tortilla-wraps (klein)": "las tortillas de trigo pequeñas",
  "Ui": "la cebolla",
  "Varkenshaas (solomillo de cerdo)": "el solomillo de cerdo",
  "Vega gehakt": "la carne picada vegetal",
  "Vegetarische balletjes": "las albóndigas vegetales",
  "Vegetarische nuggets": "los nuggets vegetales",
  "Veggieburger": "la hamburguesa vegetal",
  "Verse spinazie": "las espinacas frescas",
  "Volkoren hamburgerbroodjes": "los panes de hamburguesa integrales",
  "Volkorenpasta": "la pasta integral",
  "Witte wijn": "el vino blanco",
  "Witte wijn of bouillon": "el vino blanco o el caldo",
  "Wortel": "las zanahorias",
  "Zwarte bonen (blik)": "las alubias negras (lata)",
  "Zwarte bonen extra": "las alubias negras (lata)",
  "Groene pesto": "el pesto verde",
  "Lasagnebladen": "las láminas de lasaña",
  "Falafel (koeling of diepvries)": "el falafel",
  "Wokgroente (diepvries of vers)": "las verduras para saltear",
  "Melk (halfvol)": "la leche semidesnatada",
  "Nootmuskaat": "la nuez moscada",
  "Gnocchi": "los ñoquis",
  "Kippendijen zonder vel": "los contramuslos de pollo sin piel",
  "Kipworstjes (salchichas de pollo)": "las salchichas de pollo",
  "Mosterd": "la mostaza",
  "Vegetarische worstjes": "las salchichas vegetales",
  "Bloemkool": "la coliflor",
  "Rode linzen (droog)": "las lentejas rojas",
  "Groentebouillonblokje": "la pastilla de caldo de verduras",
  "Soepletters of sterretjes": "la pasta de letras o estrellitas",
  "Brood (pan de molde)": "el pan de molde",
  "Jonge kaas (plakken)": "el queso en lonchas",
  "Rode paprika": "el pimiento rojo",
  "Bloem": "la harina",
  "Appels": "las manzanas",
  "Stroop of suiker": "el sirope o el azúcar",
  "Kipschnitzels (escalopes de pollo)": "los filetes empanados de pollo",
  "Worteltjes": "las zanahorias baby",
  "Kippenvleugels": "las alitas de pollo",
  "Maiskolfjes": "las mazorcas de maíz",
  "Doperwten (diepvries)": "los guisantes congelados",
  "Honing": "la miel",
  "Paprikapoeder (zoet)": "el pimentón dulce",
  "Geraspte mozzarella": "la mozzarella rallada",
  "Ovenfriet of airfryerfriet": "las patatas fritas para horno",
  "Frikandellen (diepvries)": "las frikandellen congeladas",
  "Appelmoes": "el puré de manzana",
  "Fritessaus": "la salsa fritessaus o mayonesa",
  "Vegetarische schnitzel": "el filete empanado vegetal",
  "Kaassoufflés (diepvries)": "los soufflés de queso congelados",
  "Boter of olie om te bakken": "la mantequilla o el aceite para freír",
  "Oregano": "el orégano",
  "Spaghetti": "los espaguetis",
  "Macaroni": "los macarrones",
  "Pindakaas": "la crema de cacahuete",
  "Satéprikkers": "los palillos de brocheta",
  "Mozzarellabolletjes": "las bolitas de mozzarella",
  "Radijsjes": "los rábanos",
  "Magere kwark of skyr": "el queso batido 0% o el skyr",
  "Verse of gedroogde dille": "el eneldo",
  "Picos (soepstengeltjes)": "los picos",
  "Verse basilicum": "la albahaca fresca",
  "Balsamico-azijn": "el vinagre balsámico",
  "Gerookte zalm": "el salmón ahumado",
  "Gambas (gepeld, diepvries)": "las gambas peladas congeladas",
  "Rode peper (guindilla)": "la guindilla",
  "Pimientos de Padrón": "los pimientos de Padrón",
  "Grof zeezout": "la sal gorda",
  "Avocado": "el aguacate",
  "Tomaten": "los tomates",
  "Limoen": "la lima",
  "Meloen (piel de sapo of galia)": "el melón (piel de sapo o galia)",
  "Rijpe tomaten": "los tomates maduros",
  "Rucola": "la rúcula",
  "Chips (liefst al horno of ovengebakken)": "las patatas fritas (mejor al horno)",
  "Salsa uit een pot (tomaat)": "la salsa de tomate para nachos",
  "Zoete aardappel (boniato)": "el boniato",
  "Tortillachips (naturel)": "los nachos naturales",
  "Maiswafels (tortitas de maíz)": "las tortitas de maíz",
  "Gedroogde oregano of tijm": "el orégano o el tomillo seco"
};
export const byId = id => RECIPES.find(x => x.id === id);
// Ingrediënt als regel voor de boodschappenlijst (met de Spaanse naam erachter)
export const shopRow = (g, x) => ({ name: g[0] + (ES[g[0]] ? ' (' + ES[g[0]] + ')' : ''), qty: g[1] + ' · ' + x.n, category: g[2] });
// Boodschappen van een heel recept: alles behalve de basisspullen die je meestal al hebt, plus de vega-extra's
// Aantal personen: de recepten zijn voor 4 (BASIS). De keuze geldt voor het hele boekje en wordt per toestel onthouden.
export const BASIS = 4;
export const getPersonen = () => { const n = +localStorage.getItem('rb-personen'); return n >= 1 && n <= 50 ? Math.round(n) : BASIS; };
const setPersonen = n => localStorage.setItem('rb-personen', String(n));
// Hoeveelheid omrekenen, bijv. '700 g' voor 4 -> '350 g' voor 2. Elk getal telt mee, ook '(400 g)' achter een pak.
const FR = { '¼': .25, '½': .5, '¾': .75 };
const MV = { stuk: 'stuks', teentje: 'teentjes', pak: 'pakken', blik: 'blikken', pot: 'potten', potje: 'potjes', bakje: 'bakjes', zakje: 'zakjes', zak: 'zakken', blok: 'blokken', bosje: 'bosjes', bol: 'bollen', krop: 'kroppen', stronk: 'stronken', plantje: 'plantjes', fles: 'flessen', tros: 'trossen', handje: 'handjes', sneetje: 'sneetjes', plakje: 'plakjes', plak: 'plakken', liter: 'liter' };
const EV = Object.fromEntries(Object.entries(MV).filter(([a, b]) => a !== b).map(([a, b]) => [b, a]));
const frac = v => { const w = Math.floor(v), r = v - w, f = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[r] || ''; return (w || !f ? String(w) : '') + f; };
const kom = v => String(Math.round(v * 10) / 10).replace('.', ',');
function nice(v, unit) {
  if (unit === 'g' || unit === 'ml') {
    if (v >= 1000) return [kom(v / 1000), unit === 'g' ? 'kg' : 'liter'];
    const st = v >= 50 ? 10 : 5; return [String(Math.max(st, Math.round(v / st) * st)), unit];
  }
  if (unit === 'kg' || unit === 'liter') { if (v < 1) return nice(v * 1000, unit === 'kg' ? 'g' : 'ml'); return [kom(v), unit]; }
  if (/^teentje/.test(unit)) return [String(Math.max(1, Math.round(v))), unit];
  if (v < 3) return [frac(Math.max(.25, Math.round(v * 4) / 4)), unit];
  return [String(Math.round(v)), unit];
}
export function scaleQty(q, n) {
  if (n === BASIS) return q;
  if (/^voor \d+$/.test(q)) return 'voor ' + n;
  const f = n / BASIS;
  return q.replace(/(\d+(?:,\d+)?)?([¼½¾])?(\s+)(?:(hele|kleine?|grote)\s+)?([a-zA-Zé]+)|(\d+(?:,\d+)?)?([¼½¾])$/g, (m, a, b, sp, adj, unit, a2, b2) => {
    if (a == null && b == null && a2 == null && b2 == null) return m;
    if (a2 != null || b2 != null) { const v = (a2 ? +a2.replace(',', '.') : 0) + (b2 ? FR[b2] : 0); return nice(v * f, '')[0]; }
    const v = ((a ? +a.replace(',', '.') : 0) + (b ? FR[b] : 0)) * f;
    let [num, u] = nice(v, unit);
    const fr = num.match(/[¼½¾]/), val = (+num.replace(',', '.').replace(/[¼½¾]/, '') || 0) + (fr ? FR[fr[0]] : 0);
    if (val > 1 && MV[u]) u = MV[u]; else if (val <= 1 && EV[u]) u = EV[u];
    if (adj === 'klein' && val > 1) adj = 'kleine';
    return num + sp + (adj ? adj + ' ' : '') + u;
  });
}
const scaleRow = (g, n) => { const c = g.slice(); c[1] = scaleQty(g[1], n); return c; };
export const recipeShopping = (x, n = getPersonen()) => x.ingr.concat(x.vingr).filter(g => !g[3]).map(g => shopRow(scaleRow(g, n), x));

const DC = SLOTS.find(s => s.id === 'd').comps;
export const recipeKcal = rc => rc.borrel ? { k: rc.borrel[0], p: rc.borrel[1] } : DC.reduce((a, c) => { const o = c.opts[rc.k['d.' + c.id]] || [0, 0, 0, 0]; a.k += o[2]; a.p += o[3]; return a; }, { k: 0, p: 0 });
const foto = (id, w = 600) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
const nf = n => Math.round(n).toLocaleString('nl-NL');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayIdx = () => (new Date().getDay() + 6) % 7;
const soortVan = d => (SOORTEN.find(s => s.dagen.includes(d)) || SOORTEN[0]).id;
// Als een foto niet laadt: een tegeltje in azulejo-blauw met een bord
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><rect width="120" height="90" fill="#1d4e89"/><circle cx="60" cy="45" r="28" fill="#fff"/><circle cx="60" cy="45" r="18" fill="none" stroke="#c4502b" stroke-width="3"/></svg>');

// Filters: per groep één keuze, groepen tellen samen op (bijv. Vega + Pasta + Binnen 25 min).
// Vis/vlees en pasta/rijst/aardappel volgen uit de onderdelen van Avondeten (posities in menu.js).
const VIS = [4], AARDAPPEL = [0, 1, 4, 5, 10], BROOD = [6, 7, 8, 9];
export const FILTERS = [
  { g: 'tijd', id: 'kort', n: '⏱ Binnen 25 min', ok: x => x.min <= 25 },
  { g: 'hoofd', id: 'vega', n: '🌱 Vega', ok: x => !x.vega },
  { g: 'hoofd', id: 'vlees', n: '🍗 Vlees', ok: x => !!x.vega && !VIS.includes(x.k['d.eiwit']) },
  { g: 'hoofd', id: 'vis', n: '🐟 Vis', ok: x => !!x.vega && VIS.includes(x.k['d.eiwit']) },
  { g: 'basis', id: 'pasta', n: '🍝 Pasta', ok: x => x.k['d.koolh'] === 2 },
  { g: 'basis', id: 'rijst', n: '🍚 Rijst', ok: x => x.k['d.koolh'] === 3 },
  { g: 'basis', id: 'aardappel', n: '🥔 Aardappel', ok: x => AARDAPPEL.includes(x.k['d.koolh']) || /aardappel|krieltjes|patat|ovenpart/i.test(x.n) },
  { g: 'basis', id: 'brood', n: '🌮 Brood & wraps', ok: x => BROOD.includes(x.k['d.koolh']) },
  { g: 'oven', id: 'oven', n: '🔥 Oven / bakplaat', ok: x => !!x.oven },
  { g: 'kind', id: 'kind', n: '🧒 Kinderen lusten het', ok: x => x.id.startsWith('kind-') || KINDVRIENDELIJK.includes(x.id) }
];
// Bestaande recepten die kieskeurige kinderen meestal ook al eten. De recepten met id 'kind-…' tellen vanzelf mee.
const KINDVRIENDELIJK = ['nuggets-patat', 'pizza-avond', 'quesadillas', 'arroz-cubana', 'rijst-groente-ei', 'bakplaat-worstjes', 'gehaktballen-oven', 'hamburgers'];
// Tips die verschijnen zodra het filter Kinderen aan staat
const KIND_TIPS = [
  'Leg iets nieuws naast iets vertrouwds: altijd minstens één ding op het bord dat ze zeker lusten.',
  'Kleine stapjes: één hapje proberen is genoeg. Vaak moet een kind iets 10 tot 15 keer zien en proeven voordat het lekker wordt.',
  'Niet dwingen, niet belonen met toetje. Gewoon neerzetten, zelf lekker mee-eten en er verder weinig van zeggen.',
  'Laat ze meehelpen: raspen, balletjes draaien, pizza beleggen, de tafel dekken. Wat je zelf maakt, proef je eerder.',
  'Maak er een spelletje van: een proefbordje met staafjes, een kleur van de week, of een sticker voor elke nieuwe hap.'
];

export function mountRecepten(root, { getPlan, setPlan, getDishes, setDishes, addToShopping, toast }) {
  let soort = soortVan(todayIdx()), open = null, pick = null, pers = getPersonen(), anders = pers > 4;
  const fil = {}; // groep -> filter-id

  function shown() {
    const fs = Object.values(fil).map(id => FILTERS.find(f => f.id === id));
    return (soort === 'alle' ? RECIPES : RECIPES.filter(x => [].concat(x.soort).includes(soort))).filter(x => fs.every(f => f.ok(x)));
  }
  // Wat eten we vandaag? Kiest uit wat er nu getoond wordt, liefst iets wat deze week nog niet op het menu staat.
  function choose() {
    let pool = shown().filter(x => soort === 'borrel' || !x.borrel); if (!pool.length) pool = RECIPES.filter(x => !x.borrel);
    const planned = new Set(getPlan().map(p => p[REC]).filter(Boolean));
    let fresh = pool.filter(x => x.id !== pick && !planned.has(x.id));
    if (!fresh.length) fresh = pool.filter(x => x.id !== pick);
    if (!fresh.length) fresh = pool;
    pick = fresh[Math.floor(Math.random() * fresh.length)].id;
  }
  function pickCard() {
    const x = pick && byId(pick); if (!x) return '';
    const t = recipeKcal(x), on = getPlan()[todayIdx()][REC] === x.id;
    return `<div class="rb-pick" aria-live="polite">
      <img src="${foto(x.foto, 600)}" alt="">
      <div class="rb-pick-txt"><small>${x.borrel ? 'Lekker voor de borrel…' : 'Vandaag eten we…'}</small><b>${esc(x.n)}</b><i>${esc(x.es)}</i><small>⏱ ${x.min} min · ${nf(t.k)} kcal${x.borrel ? ' per portie' : ''}${x.vega ? '' : ' · 🌱 vegetarisch'}</small></div>
      <div class="rb-pick-btns">
        ${x.borrel ? '' : `<button class="btn primary" type="button" data-pickday${on ? ' disabled' : ''}>${on ? '✓ Staat op vandaag' : 'Zet op vandaag'}</button>`}
        <button class="btn" type="button" data-open="${x.id}">Bekijk recept</button>
        <button class="btn" type="button" data-pick>🎲 Nog eens</button>
      </div></div>`;
  }

  function list() {
    const items = shown();
    const s = SOORTEN.find(x => x.id === soort);
    const anyF = Object.keys(fil).length;
    return `<button class="btn rb-dice" type="button" data-pick>🎲 Wat eten we vandaag?</button>
    ${pickCard()}
    <div class="chips rb-chips" role="tablist" aria-label="Soort avond">${
      SOORTEN.map(x => `<button class="chip" role="tab" data-soort="${x.id}" aria-selected="${x.id === soort}">${x.n}</button>`).join('')
    }<button class="chip" role="tab" data-soort="alle" aria-selected="${soort === 'alle'}">Alles</button></div>
    <div class="chips rb-filter" aria-label="Filters">${FILTERS.map(f => `<button class="chip" type="button" data-fil="${f.id}" aria-pressed="${fil[f.g] === f.id}">${f.n}</button>`).join('')}</div>
    <p class="mut rb-sub">${s ? `${esc(s.n)}: ${esc(s.sub)}.` : 'Alle recepten.'} ${items.length} ${items.length === 1 ? 'recept' : 'recepten'}${anyF ? ' met deze filters · <button class="btn link rb-clear" type="button" data-clearfil>filters wissen</button>' : ''}. Tik op een recept voor ingrediënten en bereiding. Calorieën gelden voor jouw portie.</p>
    ${soort === 'borrel' ? `<div class="rb-tip rb-kidtips"><b>🫒 Borrelen terwijl je afvalt</b><ul>${BORREL_TIPS.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${fil.kind ? `<div class="rb-kids rb-kidtips"><b>🧒 Zo gaan ze stap voor stap meer eten</b><ul>${KIND_TIPS.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${items.length ? '' : `<p class="rb-empty">Geen recept dat hierbij past. Probeer <button class="btn link" type="button" data-soort="alle">Alles</button> of <button class="btn link" type="button" data-clearfil>wis de filters</button>.</p>`}
    <div class="rb-grid">${items.map(x => { const t = recipeKcal(x); return `<button class="rb-card" type="button" data-open="${x.id}">
      <img src="${foto(x.foto, 400)}" alt="" loading="lazy">
      <span class="rb-txt"><b>${esc(x.n)}</b>${x.vega ? '' : '<em class="rb-veg">🌱 vegetarisch</em>'}<i>${esc(x.es)}</i><small>⏱ ${x.min} min${x.oven ? ' · 🔥 oven' : ''} · ${nf(t.k)} kcal${x.borrel ? ' per portie' : ''} · ${nf(t.p)} g eiwit</small></span></button>`; }).join('')}</div>
    <p class="mut rb-credit">Foto’s: <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>, gratis te gebruiken. De gerechten zelf hoeven er natuurlijk niet precies zo uit te zien.</p>`;
  }

  const ingrRow = (g, i) => `<li><label class="check"><input type="checkbox" data-ingr="${i}"${g[3] ? '' : ' checked'}><span><b>${esc(g[0])}</b> ${esc(scaleQty(g[1], pers))}${g[3] ? ' <small>(heb je meestal al)</small>' : ''}${ES[g[0]] ? `<i class="rb-esn">🇪🇸 ${esc(ES[g[0]])}</i>` : ''}</span></label></li>`;
  // Keuzebalk boven het recept: 1, 2, 3, 4 of zelf een aantal (Anders)
  function persBar() {
    return `<div class="rb-pers" role="group" aria-label="Voor hoeveel personen">
      <b>Voor hoeveel personen?</b>
      <div class="rb-pers-btns">${[1, 2, 3, 4].map(n => `<button class="rb-pbtn" type="button" data-pers="${n}" aria-pressed="${!anders && pers === n}">${n}</button>`).join('')}<button class="rb-pbtn rb-panders" type="button" data-anders aria-pressed="${anders}">${anders ? pers + ' pers.' : 'Anders'}</button></div>
      ${anders ? `<div class="rb-pstep"><button class="rb-pbtn" type="button" data-pstep="-1" aria-label="Eén persoon minder">−</button><input type="number" inputmode="numeric" min="1" max="50" value="${pers}" data-pinput aria-label="Aantal personen"><button class="rb-pbtn" type="button" data-pstep="1" aria-label="Eén persoon meer">+</button><span>personen</span></div>` : ''}
    </div>`;
  }
  function setPers(n, keepAnders) {
    n = Math.min(50, Math.max(1, Math.round(+n) || BASIS));
    pers = n; anders = keepAnders ? true : false; setPersonen(n); render();
  }

  function detail(x) {
    const t = recipeKcal(x), plan = getPlan(), td = todayIdx();
    const ss = [].concat(x.soort).map(id => SOORTEN.find(q => q.id === id)), s = ss[0], fitDays = ss.flatMap(q => q.dagen);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => (td + i) % 7);
    const inList = getDishes().some(g => g.n.toLowerCase() === x.n.toLowerCase());
    return `<button class="btn link rb-back" type="button" data-back>‹ Terug naar het receptenboekje</button>
    <article class="rb-detail">
      <img class="rb-hero" src="${foto(x.foto, 900)}" alt="${esc(x.n)}">
      <h2>${esc(x.n)}</h2>
      <p class="rb-es">${esc(x.es)}</p>
      <p class="rb-meta"><span>⏱ ${x.min} min</span>${x.oven ? `<span>🔪 ${x.oven[0]} min snijden · 🔥 ${x.oven[1]} min oven</span>` : ''}${ss.map(q => `<span>${esc(q.n)} · ${esc(q.sub)}</span>`).join('')}</p>
      ${persBar()}
      <div class="rb-kcal"><b>${nf(t.k)} kcal</b> · ${nf(t.p)} g eiwit <small>${x.borrel ? 'per portie: ' + esc(x.borrel[2]) : 'jouw portie'}</small></div>
      <p class="rb-tip">💡 ${esc(x.tip)}</p>
      <p class="rb-kids">🧒 <b>Voor de kinderen:</b> ${esc(x.kids)}</p>
      <p class="rb-vega">🌱 <b>Vega-variant:</b> ${x.vega ? esc(x.vega) : 'dit recept is al vegetarisch.'}</p>
      ${x.borrel ? '' : `<h3>Zet op het menu</h3>
      <div class="rb-days">${days.map((d, i) => { const on = plan[d][REC] === x.id, fit = fitDays.includes(d); return `<button class="chip${fit ? ' fit' : ''}" type="button" data-day="${d}" aria-pressed="${on}">${on ? '✓ ' : ''}${i ? DAYS[d].slice(0, 2) : 'Vandaag'}</button>`; }).join('')}</div>
      <p class="mut rb-small">Blauw omrand = past bij die dag. Het avondeten in het weekmenu wordt dan ingesteld op dit recept.</p>`}
      <h3>Ingrediënten <small>voor ${pers} ${pers === 1 ? 'persoon' : 'personen'}</small></h3>
      ${pers === BASIS ? '' : `<p class="mut rb-small">Omgerekend van 4 naar ${pers}. De bereiding hieronder is geschreven voor 4, de stappen blijven hetzelfde.</p>`}
      <ul class="rb-ingr">${x.ingr.map((g, i) => ingrRow(g, i)).join('')}</ul>
      ${x.vingr.length ? `<h4 class="rb-vh">🌱 Erbij voor de vega-variant</h4><ul class="rb-ingr">${x.vingr.map((g, i) => ingrRow(g, 'v' + i)).join('')}</ul>` : ''}
      <button class="btn primary rb-shop" type="button" data-shop>Zet aangevinkte op de boodschappenlijst</button>
      <h3>Zo maak je het</h3>
      <ol class="rb-steps">${x.stap.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <div class="actions"><button class="btn" type="button" data-savedish${inList ? ' disabled' : ''}>${inList ? '✓ Staat bij vaste gerechten' : 'Bewaar bij vaste gerechten'}</button></div>
    </article>`;
  }

  function putOnDay(x, d) {
    const plan = getPlan().map(p => ({ ...p }));
    Object.entries(x.k).forEach(([key, v]) => { plan[d][key] = v; delete plan[d][key + '#q']; });
    plan[d][REC] = x.id; setPlan(plan); toast(x.n + ' staat op ' + DAYS[d].toLowerCase());
  }

  function render() {
    const x = open && byId(open);
    root.innerHTML = x ? detail(x) : list();
  }

  root.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.src !== FALLBACK) i.src = FALLBACK; }, true);
  root.addEventListener('click', async e => {
    const so = e.target.closest('[data-soort]');
    if (so) { soort = so.dataset.soort; render(); return; }
    const fi = e.target.closest('[data-fil]');
    if (fi) { const f = FILTERS.find(q => q.id === fi.dataset.fil); if (fil[f.g] === f.id) delete fil[f.g]; else fil[f.g] = f.id; render(); return; }
    if (e.target.closest('[data-clearfil]')) { Object.keys(fil).forEach(k => delete fil[k]); render(); return; }
    if (e.target.closest('[data-pick]')) { choose(); render(); root.querySelector('.rb-pick')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const pd = e.target.closest('[data-pickday]');
    if (pd) { const y = byId(pick); if (y) { putOnDay(y, todayIdx()); render(); } return; }
    const op = e.target.closest('[data-open]');
    if (op) { open = op.dataset.open; render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-back]')) { open = null; render(); window.scrollTo(0, 0); return; }
    const x = open && byId(open); if (!x) return;
    const pb = e.target.closest('[data-pers]');
    if (pb) { setPers(pb.dataset.pers, false); return; }
    if (e.target.closest('[data-anders]')) { if (anders) return; anders = true; render(); const inp = root.querySelector('[data-pinput]'); inp?.focus(); inp?.select(); return; }
    const st = e.target.closest('[data-pstep]');
    if (st) { setPers(pers + +st.dataset.pstep, true); return; }
    const dy = e.target.closest('[data-day]');
    if (dy) {
      const d = +dy.dataset.day;
      if (getPlan()[d][REC] === x.id) { const plan = getPlan().map(p => ({ ...p })); delete plan[d][REC]; setPlan(plan); render(); toast('Recept van ' + DAYS[d].toLowerCase() + ' gehaald'); return; }
      putOnDay(x, d); render(); return;
    }
    const sh = e.target.closest('[data-shop]');
    if (sh) {
      const picked = [...root.querySelectorAll('[data-ingr]:checked')].map(i => i.dataset.ingr[0] === 'v' ? x.vingr[+i.dataset.ingr.slice(1)] : x.ingr[+i.dataset.ingr]);
      if (!picked.length) { toast('Vink eerst iets aan'); return; }
      sh.disabled = true;
      const ok = await addToShopping(picked.map(g => shopRow(scaleRow(g, pers), x)));
      sh.disabled = false;
      if (ok) { sh.textContent = '✓ ' + picked.length + ' op de lijst gezet'; sh.classList.add('done'); }
      return;
    }
    const di = e.target.closest('[data-savedish]');
    if (di && !di.disabled) {
      const list = getDishes().slice();
      list.push({ n: x.n.slice(0, 60), k: { ...x.k }, q: {} });
      setDishes(list); render(); toast('Staat nu bij de vaste gerechten in het menu');
    }
  });

  // Zelf een aantal intikken: rekent mee zodra je klaar bent (Gereed of ergens anders tikken)
  root.addEventListener('change', e => { if (e.target.matches('[data-pinput]')) setPers(e.target.value, true); });
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-pinput]')) { e.preventDefault(); e.target.blur(); } });

  return {
    render,
    // Vanuit het menu: open een recept (of de lijst die past bij die dag)
    show(id, day) { open = id && byId(id) ? id : null; if (!open && day != null) soort = soortVan(day); }
  };
}
