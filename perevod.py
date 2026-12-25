#!/usr/bin/env python3
"""Собирает русские, французские и испанские страницы из английских.

    python3 perevod.py

Берёт index.html и legal.html, заменяет в них каждую английскую фразу
переводом и пишет ru/, fr/, es/ (index.html и legal.html в каждой папке).
Если какой-то английской фразы больше нет (её поменяли), скрипт
останавливается и называет её: тогда поправь фразу и переводы здесь
и запусти снова.
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = "https://amirchanachev.github.io/thursdaycafe/"
LANGS = ["en", "ru", "fr", "es"]

# Английская фраза -> (русский, французский, испанский)
T = {
    # Заголовок вкладки, описание, превью
    "Thursday — cafe in Portland (demo site)": (
        "Thursday — кафе в Портленде (демо-сайт)",
        "Thursday — café à Portland (site de démonstration)",
        "Thursday — café en Portland (sitio de demostración)"),
    "Demo website of Thursday, a fictional cafe made for a portfolio. Breakfast, mains and coffee, every day.": (
        "Демо-сайт Thursday — вымышленного кафе, сделанного для портфолио. Завтраки, горячее и кофе каждый день.",
        "Site de démonstration de Thursday, un café fictif créé pour un portfolio. Petits-déjeuners, plats et café, tous les jours.",
        "Sitio de demostración de Thursday, un café ficticio creado para un portafolio. Desayunos, platos principales y café, todos los días."),
    'content="Thursday (demo site)"': (
        'content="Thursday (демо-сайт)"',
        'content="Thursday (site de démonstration)"',
        'content="Thursday (sitio de demostración)"'),
    "Demo website of a fictional cafe made for a portfolio. Breakfast, mains and coffee, every day.": (
        "Демо-сайт вымышленного кафе, сделанный для портфолио. Завтраки, горячее и кофе каждый день.",
        "Site de démonstration d’un café fictif créé pour un portfolio. Petits-déjeuners, plats et café, tous les jours.",
        "Sitio de demostración de un café ficticio creado para un portafolio. Desayunos, platos principales y café, todos los días."),
    "Thursday, a demo cafe website: food on a wooden table": (
        "Thursday, демо-сайт кафе: еда на деревянном столе",
        "Thursday, site de démonstration d’un café : plats sur une table en bois",
        "Thursday, sitio de demostración de un café: platos sobre una mesa de madera"),

    # Полоса о демо-сайте и подписи для экранного чтеца
    "Demo website for a portfolio. Thursday is a fictional cafe: the address and phone number are made up.": (
        "Демо-сайт для портфолио. Thursday — вымышленное кафе: адрес и номер телефона придуманы.",
        "Site de démonstration pour un portfolio. Thursday est un café fictif : l’adresse et le numéro de téléphone sont inventés.",
        "Sitio de demostración para un portafolio. Thursday es un café ficticio: la dirección y el número de teléfono son inventados."),
    'aria-label="Language"': ('aria-label="Язык"', 'aria-label="Langue"', 'aria-label="Idioma"'),
    'aria-label="Menu sections"': ('aria-label="Разделы меню"', 'aria-label="Rubriques du menu"', 'aria-label="Secciones del menú"'),

    # Первый экран
    "Plates of food on a wooden table, seen from above": (
        "Тарелки с едой на деревянном столе, вид сверху",
        "Assiettes sur une table en bois, vues d’en haut",
        "Platos de comida sobre una mesa de madera, vistos desde arriba"),
    "Breakfast, mains and coffee, every day": (
        "Завтраки, горячее и кофе каждый день",
        "Petits-déjeuners, plats et café, tous les jours",
        "Desayunos, platos principales y café, todos los días"),
    "Every day, 9 AM – 9 PM": (
        "Каждый день, 9:00–21:00",
        "Tous les jours, de 9 h à 21 h",
        "Todos los días, de 9:00 a 21:00"),
    ">Menu<": (">Меню<", ">Menu<", ">Menú<"),
    ">Call<": (">Позвонить<", ">Appeler<", ">Llamar<"),

    # Фирменные блюда
    "Four signature dishes": ("Четыре фирменных блюда", "Quatre plats signature", "Cuatro platos de la casa"),
    "Omelette with salad and toast on a plate": (
        "Омлет с салатом и тостом на тарелке",
        "Omelette avec salade et pain grillé dans une assiette",
        "Tortilla con ensalada y pan tostado en un plato"),
    "Bowl of pumpkin soup with feta and pumpkin seeds": (
        "Тарелка тыквенного супа с фетой и тыквенными семечками",
        "Bol de soupe de potiron avec feta et graines de courge",
        "Cuenco de sopa de calabaza con feta y pipas de calabaza"),
    "Tagliatelle with mushrooms and herbs": (
        "Тальятелле с грибами и зеленью",
        "Tagliatelles aux champignons et aux herbes",
        "Tallarines con champiñones y hierbas"),
    "Slice of apple pie next to an apple": (
        "Кусок яблочного пирога рядом с яблоком",
        "Part de tarte aux pommes à côté d’une pomme",
        "Porción de tarta de manzana junto a una manzana"),

    # Разделы меню: в кнопках и в заголовках
    ">Breakfast<": (">Завтраки<", ">Petit-déjeuner<", ">Desayunos<"),
    ">Starters<": (">Закуски<", ">Entrées<", ">Entrantes<"),
    ">Mains<": (">Горячее<", ">Plats<", ">Platos principales<"),
    ">Desserts<": (">Десерты<", ">Desserts<", ">Postres<"),
    ">Drinks<": (">Напитки<", ">Boissons<", ">Bebidas<"),
    "★ — signature dish": ("★ — фирменное блюдо", "★ — plat signature", "★ — plato de la casa"),

    # Названия блюд (в карточках и в меню)
    "Cheese &amp; Herb Omelette</span>": ("Омлет с сыром и зеленью</span>", "Omelette au fromage et aux herbes</span>", "Tortilla de queso y hierbas</span>"),
    "Pumpkin Soup</span>": ("Тыквенный суп</span>", "Soupe de potiron</span>", "Sopa de calabaza</span>"),
    "Mushroom Pasta</span>": ("Паста с грибами</span>", "Pâtes aux champignons</span>", "Pasta con champiñones</span>"),
    "Apple Pie</span>": ("Яблочный пирог</span>", "Tarte aux pommes</span>", "Tarta de manzana</span>"),
    "Oatmeal with Berries</span>": ("Овсянка с ягодами</span>", "Porridge aux fruits rouges</span>", "Avena con frutos rojos</span>"),
    "Avocado Toast</span>": ("Тост с авокадо</span>", "Tartine à l’avocat</span>", "Tostada de aguacate</span>"),
    "<span>Pancakes</span>": ("<span>Панкейки</span>", "<span>Pancakes</span>", "<span>Tortitas</span>"),
    "Tomato Bruschetta</span>": ("Брускетта с помидорами</span>", "Bruschetta à la tomate</span>", "Bruschetta de tomate</span>"),
    "Hummus &amp; Flatbread</span>": ("Хумус с лепёшкой</span>", "Houmous et pain plat</span>", "Hummus con pan plano</span>"),
    "Roasted Potatoes</span>": ("Запечённый картофель</span>", "Pommes de terre rôties</span>", "Patatas asadas</span>"),
    "Roast Chicken</span>": ("Запечённая курица</span>", "Poulet rôti</span>", "Pollo asado</span>"),
    "Grilled Salmon</span>": ("Лосось на гриле</span>", "Saumon grillé</span>", "Salmón a la parrilla</span>"),
    "Thursday Burger</span>": ("Бургер Thursday</span>", "Burger Thursday</span>", "Hamburguesa Thursday</span>"),
    "<span>Cheesecake</span>": ("<span>Чизкейк</span>", "<span>Cheesecake</span>", "<span>Tarta de queso</span>"),
    "Chocolate Brownie</span>": ("Шоколадный брауни</span>", "Brownie au chocolat</span>", "Brownie de chocolate</span>"),
    "Cinnamon Roll</span>": ("Булочка с корицей</span>", "Roulé à la cannelle</span>", "Rollo de canela</span>"),
    "<span>Espresso</span>": ("<span>Эспрессо</span>", "<span>Expresso</span>", "<span>Café expreso</span>"),
    "Filter Coffee</span>": ("Фильтр-кофе</span>", "Café filtre</span>", "Café de filtro</span>"),
    "<span>Cappuccino</span>": ("<span>Капучино</span>", "<span>Cappuccino</span>", "<span>Capuchino</span>"),
    "Hot Chocolate</span>": ("Горячий шоколад</span>", "Chocolat chaud</span>", "Chocolate caliente</span>"),
    "Black or Green Tea</span>": ("Чёрный или зелёный чай</span>", "Thé noir ou vert</span>", "Té negro o verde</span>"),
    "Homemade Lemonade</span>": ("Домашний лимонад</span>", "Limonade maison</span>", "Limonada casera</span>"),

    # Состав: в карточках с большой буквы, в меню с маленькой (см. SOSTAV ниже)

    # Как нас найти
    "Cafe room with a long wooden table by a large window": (
        "Зал кафе с длинным деревянным столом у большого окна",
        "Salle du café avec une longue table en bois près d’une grande fenêtre",
        "Sala del café con una mesa larga de madera junto a un gran ventanal"),
    ">Visit us<": (">Приходите к нам<", ">Venez nous voir<", ">Visítanos<"),
    "<dt>Address</dt>": ("<dt>Адрес</dt>", "<dt>Adresse</dt>", "<dt>Dirección</dt>"),
    "<dt>Hours</dt>": ("<dt>Часы работы</dt>", "<dt>Horaires</dt>", "<dt>Horario</dt>"),
    "<dt>Phone</dt>": ("<dt>Телефон</dt>", "<dt>Téléphone</dt>", "<dt>Teléfono</dt>"),
    "<dt>Email</dt>": ("<dt>Почта</dt>", "<dt>E-mail</dt>", "<dt>Correo</dt>"),
    "OR 97205, USA": ("OR 97205, США", "OR 97205, États-Unis", "OR 97205, EE. UU."),

    # Подвал
    "<strong>This is a demo website made for a portfolio.</strong> Thursday is a fictional cafe. The address and phone number are made up and do not belong to a real business. Any match with a real place is accidental.": (
        "<strong>Это демо-сайт, сделанный для портфолио.</strong> Thursday — вымышленное кафе. Адрес и номер телефона придуманы и не принадлежат настоящему заведению. Любое совпадение с реальным местом случайно.",
        "<strong>Ceci est un site de démonstration créé pour un portfolio.</strong> Thursday est un café fictif. L’adresse et le numéro de téléphone sont inventés et n’appartiennent à aucun établissement réel. Toute ressemblance avec un lieu existant est fortuite.",
        "<strong>Este es un sitio de demostración creado para un portafolio.</strong> Thursday es un café ficticio. La dirección y el número de teléfono son inventados y no pertenecen a ningún negocio real. Cualquier parecido con un lugar real es pura coincidencia."),
    "Photos from Unsplash:": ("Фото с Unsplash:", "Photos d’Unsplash :", "Fotos de Unsplash:"),
    '<a href="legal.html">Privacy &amp; Terms</a>': (
        '<a href="legal.html">Конфиденциальность и условия</a>',
        '<a href="legal.html">Confidentialité et conditions</a>',
        '<a href="legal.html">Privacidad y condiciones</a>'),

    # О кафе
    ">About us<": (">О нас<", ">Notre histoire<", ">Sobre nosotros<"),
    "Thursday began as a supper club. Every Thursday a few friends cooked dinner for the neighbours in a tiny kitchen on Linden Street, and every week the table got longer.": (
        "Thursday по-английски значит «четверг». Всё началось с ужинов: каждый четверг несколько друзей готовили для соседей на крошечной кухне на Linden Street, и с каждой неделей стол становился всё длиннее.",
        "Thursday veut dire « jeudi » en anglais. Tout a commencé par des dîners : chaque jeudi, quelques amis cuisinaient pour les voisins dans une minuscule cuisine de Linden Street, et chaque semaine la table s’allongeait.",
        "Thursday significa «jueves» en inglés. Todo empezó con unas cenas: cada jueves, unos amigos cocinaban para los vecinos en una cocina diminuta de Linden Street, y cada semana la mesa se hacía más larga."),
    "Soon people started asking when the next Thursday was. So we opened a cafe where every day feels like one: the hardest part of the week is behind you, and the weekend is almost here.": (
        "Скоро люди начали спрашивать, когда следующий четверг. Тогда мы открыли кафе, где каждый день похож на четверг: самая трудная часть недели позади, а выходные уже совсем близко.",
        "Bientôt, les gens ont commencé à demander quand aurait lieu le prochain jeudi. Alors nous avons ouvert un café où chaque jour ressemble à un jeudi : le plus dur de la semaine est derrière vous, et le week-end est presque là.",
        "Pronto la gente empezó a preguntar cuándo sería el próximo jueves. Así que abrimos un café donde cada día se parece a un jueves: lo más difícil de la semana ya ha pasado y el fin de semana está a la vuelta de la esquina."),
    "We cook simple food, bake every morning and keep the coffee coming from 9 AM to 9 PM.": (
        "Мы готовим простую еду, каждое утро печём и варим кофе с 9:00 до 21:00.",
        "Nous cuisinons simplement, nous faisons de la pâtisserie chaque matin et nous servons du café de 9 h à 21 h.",
        "Cocinamos comida sencilla, horneamos cada mañana y servimos café de 9:00 a 21:00."),
    "Barista behind a counter with fresh pastries in a glass case": (
        "Бариста за стойкой со свежей выпечкой в витрине",
        "Barista derrière un comptoir avec des viennoiseries dans une vitrine",
        "Barista detrás de una barra con bollería recién hecha en una vitrina"),

    # Галерея
    ">A day at Thursday<": (">Один день в Thursday<", ">Une journée chez Thursday<", ">Un día en Thursday<"),
    'aria-label="Photos of the cafe"': (
        'aria-label="Фото кафе"', 'aria-label="Photos du café"', 'aria-label="Fotos del café"'),
    "Cappuccino with a leaf drawn in the foam on a round wooden table": (
        "Капучино с листиком на пенке на круглом деревянном столе",
        "Cappuccino avec une feuille dessinée dans la mousse sur une table ronde en bois",
        "Capuchino con una hoja dibujada en la espuma sobre una mesa redonda de madera"),
    "Fresh croissants piled on a tray at the counter": (
        "Свежие круассаны горкой на подносе у прилавка",
        "Croissants frais empilés sur un plateau au comptoir",
        "Cruasanes recién hechos apilados en una bandeja en el mostrador"),
    "Coffee pouring into a white cup on a tray": (
        "Кофе льётся в белую чашку на подносе",
        "Du café coule dans une tasse blanche sur un plateau",
        "Café cayendo en una taza blanca sobre una bandeja"),
    "Stack of pancakes with blueberries next to a glass of orange juice": (
        "Стопка панкейков с черникой рядом со стаканом апельсинового сока",
        "Pile de pancakes aux myrtilles à côté d’un verre de jus d’orange",
        "Pila de tortitas con arándanos junto a un vaso de zumo de naranja"),
    "Cafe counter with hanging light bulbs and wooden tables": (
        "Стойка кафе с лампочками под потолком и деревянными столами",
        "Comptoir du café avec des ampoules suspendues et des tables en bois",
        "Barra del café con bombillas colgantes y mesas de madera"),
    "Long table set with candles and shared plates for dinner": (
        "Длинный стол, накрытый к ужину, со свечами и общими блюдами",
        "Longue table dressée pour le dîner avec des bougies et des plats à partager",
        "Mesa larga preparada para la cena con velas y platos para compartir"),
}

# Состав блюд: в меню с маленькой буквы, в карточках фирменных блюд с большой
SOSTAV = {
    "three eggs, feta, dill, toast": ("три яйца, фета, укроп, тост", "trois œufs, feta, aneth, pain grillé", "tres huevos, feta, eneldo, pan tostado"),
    "pumpkin, cream, seeds, croutons": ("тыква, сливки, семечки, гренки", "potiron, crème, graines, croûtons", "calabaza, nata, semillas, picatostes"),
    "tagliatelle, mushrooms, cream, parmesan": ("тальятелле, грибы, сливки, пармезан", "tagliatelles, champignons, crème, parmesan", "tallarines, champiñones, nata, parmesano"),
    "apples, cinnamon, vanilla ice cream": ("яблоки, корица, ванильное мороженое", "pommes, cannelle, glace à la vanille", "manzanas, canela, helado de vainilla"),
    "oats, milk, berries, honey": ("овсяные хлопья, молоко, ягоды, мёд", "flocons d’avoine, lait, fruits rouges, miel", "copos de avena, leche, frutos rojos, miel"),
    "sourdough, avocado, poached egg": ("хлеб на закваске, авокадо, яйцо пашот", "pain au levain, avocat, œuf poché", "pan de masa madre, aguacate, huevo pochado"),
    "maple syrup, butter, berries": ("кленовый сироп, сливочное масло, ягоды", "sirop d’érable, beurre, fruits rouges", "sirope de arce, mantequilla, frutos rojos"),
    "toasted bread, tomatoes, basil": ("поджаренный хлеб, помидоры, базилик", "pain grillé, tomates, basilic", "pan tostado, tomates, albahaca"),
    "chickpeas, tahini, olive oil": ("нут, тахини, оливковое масло", "pois chiches, tahini, huile d’olive", "garbanzos, tahini, aceite de oliva"),
    "potatoes, rosemary, garlic sauce": ("картофель, розмарин, чесночный соус", "pommes de terre, romarin, sauce à l’ail", "patatas, romero, salsa de ajo"),
    "half chicken, potatoes, lemon": ("половина курицы, картофель, лимон", "demi-poulet, pommes de terre, citron", "medio pollo, patatas, limón"),
    "salmon, green beans, dill sauce": ("лосось, стручковая фасоль, соус с укропом", "saumon, haricots verts, sauce à l’aneth", "salmón, judías verdes, salsa de eneldo"),
    "beef, cheddar, pickles, fries": ("говядина, чеддер, маринованные огурцы, картофель фри", "bœuf, cheddar, cornichons, frites", "ternera, cheddar, pepinillos, patatas fritas"),
    "cream cheese, berry sauce": ("сливочный сыр, ягодный соус", "fromage frais, coulis de fruits rouges", "queso crema, salsa de frutos rojos"),
    "dark chocolate, walnuts": ("тёмный шоколад, грецкие орехи", "chocolat noir, noix", "chocolate negro, nueces"),
    "cinnamon, cream cheese icing": ("корица, глазурь из сливочного сыра", "cannelle, glaçage au fromage frais", "canela, glaseado de queso crema"),
}
# Фирменные блюда: у них состав есть ещё и в карточке, там с большой буквы
FIRMENNYE = ["three eggs, feta, dill, toast", "pumpkin, cream, seeds, croutons",
             "tagliatelle, mushrooms, cream, parmesan", "apples, cinnamon, vanilla ice cream"]
for en, tr in SOSTAV.items():
    T[">" + en + "<"] = tuple(">" + t + "<" for t in tr)
    if en in FIRMENNYE:
        T[">" + en[0].upper() + en[1:] + "<"] = tuple(">" + t[0].upper() + t[1:] + "<" for t in tr)

# Страница «Privacy & Terms»: общие с главной фразы берём из T
OBSHCHIE = [
    "Demo website for a portfolio. Thursday is a fictional cafe: the address and phone number are made up.",
    'content="Thursday (demo site)"',
    "Thursday, a demo cafe website: food on a wooden table",
    'aria-label="Language"',
]
TL = {k: T[k] for k in OBSHCHIE}
TL.update({
    "Privacy &amp; Terms — Thursday (demo site)": (
        "Конфиденциальность и условия — Thursday (демо-сайт)",
        "Confidentialité et conditions — Thursday (site de démonstration)",
        "Privacidad y condiciones — Thursday (sitio de demostración)"),
    "Privacy and terms of the Thursday demo website: it collects no data, uses no cookies and sells nothing.": (
        "Конфиденциальность и условия демо-сайта Thursday: он не собирает данных, не использует cookies и ничего не продаёт.",
        "Confidentialité et conditions du site de démonstration Thursday : il ne collecte aucune donnée, n’utilise pas de cookies et ne vend rien.",
        "Privacidad y condiciones del sitio de demostración Thursday: no recopila datos, no usa cookies y no vende nada."),
    "The Thursday demo website collects no data, uses no cookies and sells nothing.": (
        "Демо-сайт Thursday не собирает данных, не использует cookies и ничего не продаёт.",
        "Le site de démonstration Thursday ne collecte aucune donnée, n’utilise pas de cookies et ne vend rien.",
        "El sitio de demostración Thursday no recopila datos, no usa cookies y no vende nada."),
    "← Back to Thursday": ("← Назад к Thursday", "← Retour à Thursday", "← Volver a Thursday"),
    # &shy; - мягкий перенос: длинное слово переносится с дефисом, только если не влезает
    "<h1>Privacy &amp; Terms</h1>": ("<h1>Конфиденци&shy;альность и условия</h1>", "<h1>Confidentialité et conditions</h1>", "<h1>Privacidad y condiciones</h1>"),
    ">About this website<": (">Об этом сайте<", ">À propos de ce site<", ">Sobre este sitio<"),
    "This is a demo website made for a portfolio. Thursday is a fictional cafe. The address, phone number, email, menu and prices are made up and do not belong to a real business. Any match with a real place or person is accidental.": (
        "Это демо-сайт, сделанный для портфолио. Thursday — вымышленное кафе. Адрес, номер телефона, почта, меню и цены придуманы и не принадлежат настоящему заведению. Любое совпадение с реальным местом или человеком случайно.",
        "Ceci est un site de démonstration créé pour un portfolio. Thursday est un café fictif. L’adresse, le numéro de téléphone, l’e-mail, le menu et les prix sont inventés et n’appartiennent à aucun établissement réel. Toute ressemblance avec un lieu ou une personne existants est fortuite.",
        "Este es un sitio de demostración creado para un portafolio. Thursday es un café ficticio. La dirección, el número de teléfono, el correo, el menú y los precios son inventados y no pertenecen a ningún negocio real. Cualquier parecido con un lugar o una persona reales es pura coincidencia."),
    "<h2>Privacy</h2>": ("<h2>Конфиденци&shy;альность</h2>", "<h2>Confidentialité</h2>", "<h2>Privacidad</h2>"),
    "This website does not collect any personal data. In particular, it:": (
        "Этот сайт не собирает никаких личных данных. В частности, на нём:",
        "Ce site ne collecte aucune donnée personnelle. En particulier, il :",
        "Este sitio no recopila ningún dato personal. En concreto:"),
    "has no forms, sign-up or login, so you never type in anything;": (
        "нет форм, регистрации и входа, поэтому вы ничего не вводите;",
        "n’a ni formulaire, ni inscription, ni connexion : vous ne saisissez jamais rien ;",
        "no tiene formularios, registro ni inicio de sesión, así que nunca escribes nada;"),
    "sets no cookies and does not store anything in your browser;": (
        "нет cookies, и в вашем браузере ничего не сохраняется;",
        "ne dépose aucun cookie et ne stocke rien dans votre navigateur ;",
        "no usa cookies ni guarda nada en tu navegador;"),
    "uses no analytics, tracking, ads or social media buttons;": (
        "нет аналитики, слежки, рекламы и кнопок соцсетей;",
        "n’utilise ni outils d’analyse, ni suivi, ni publicité, ni boutons de réseaux sociaux ;",
        "no usa analítica, seguimiento, anuncios ni botones de redes sociales;"),
    "loads nothing from other websites: all text, pictures and styles come from this site.": (
        "ничего не загружается с других сайтов: все тексты, картинки и стили — с этого сайта.",
        "ne charge rien depuis d’autres sites : tous les textes, images et styles viennent de ce site.",
        "no carga nada de otros sitios: todos los textos, imágenes y estilos vienen de este sitio."),
    "Because there are no cookies, no cookie banner or cookie consent is needed.": (
        "Раз cookies нет, баннер о cookies и согласие на них не нужны.",
        "Comme il n’y a pas de cookies, aucun bandeau ni consentement aux cookies n’est nécessaire.",
        "Como no hay cookies, no hace falta ningún aviso ni consentimiento de cookies."),
    "<h2>Hosting</h2>": ("<h2>Хостинг</h2>", "<h2>Hébergement</h2>", "<h2>Alojamiento</h2>"),
    "The website is hosted on GitHub Pages. Like any web server, GitHub may keep technical logs of visits, such as your IP address, for security. This is described in the ": (
        "Сайт размещён на GitHub Pages. Как и любой веб-сервер, GitHub может хранить технические записи о посещениях, например ваш IP-адрес, ради безопасности. Об этом написано в ",
        "Le site est hébergé sur GitHub Pages. Comme tout serveur web, GitHub peut conserver des journaux techniques des visites, par exemple votre adresse IP, pour des raisons de sécurité. C’est expliqué dans la ",
        "El sitio está alojado en GitHub Pages. Como cualquier servidor web, GitHub puede guardar registros técnicos de las visitas, como tu dirección IP, por seguridad. Se explica en la "),
    ">GitHub Privacy Statement</a>. The author of this website does not see or use those logs.": (
        ">Заявлении GitHub о конфиденциальности</a> (на английском). Автор сайта эти записи не видит и не использует.",
        ">Déclaration de confidentialité de GitHub</a> (en anglais). L’auteur de ce site ne voit ni n’utilise ces journaux.",
        ">Declaración de privacidad de GitHub</a> (en inglés). El autor de este sitio no ve ni usa esos registros."),
    "<h2>Terms</h2>": ("<h2>Условия</h2>", "<h2>Conditions</h2>", "<h2>Condiciones</h2>"),
    "Nothing is sold on this website. You cannot order, pay or book a table here, so there are no payments and no refunds.": (
        "На сайте ничего не продаётся. Здесь нельзя заказать, оплатить или забронировать столик, поэтому нет ни оплаты, ни возврата денег.",
        "Rien n’est vendu sur ce site. On ne peut ni commander, ni payer, ni réserver une table ici : il n’y a donc ni paiement ni remboursement.",
        "En este sitio no se vende nada. Aquí no puedes pedir, pagar ni reservar mesa, así que no hay pagos ni reembolsos."),
    "The menu and prices are examples. They are not an offer.": (
        "Меню и цены — это примеры, а не предложение.",
        "Le menu et les prix sont des exemples, pas une offre.",
        "El menú y los precios son ejemplos, no una oferta."),
    "The phone link opens your phone app. The number is reserved for examples and does not reach a real cafe.": (
        "Ссылка с телефоном открывает приложение для звонков. Номер зарезервирован для примеров и не ведёт в настоящее кафе.",
        "Le lien du téléphone ouvre votre application d’appel. Le numéro est réservé aux exemples et ne mène à aucun vrai café.",
        "El enlace del teléfono abre tu aplicación de llamadas. El número está reservado para ejemplos y no llega a ninguna cafetería real."),
    "<h2>Photos</h2>": ("<h2>Фото</h2>", "<h2>Photos</h2>", "<h2>Fotos</h2>"),
    "All photos come from Unsplash and are used under the ": (
        "Все фото взяты с Unsplash и используются по лицензии ",
        "Toutes les photos viennent d’Unsplash et sont utilisées sous la ",
        "Todas las fotos vienen de Unsplash y se usan bajo la "),
    ">Unsplash License</a>, which allows free use. Authors:": (
        ">Unsplash License</a>, она разрешает свободное использование. Авторы:",
        ">Unsplash License</a>, qui en permet l’usage libre. Auteurs :",
        ">Unsplash License</a>, que permite usarlas libremente. Autores:"),
    "This page explains how this demo website works. It is not legal advice.": (
        "Эта страница объясняет, как устроен этот демо-сайт. Это не юридическая консультация.",
        "Cette page explique le fonctionnement de ce site de démonstration. Ce n’est pas un conseil juridique.",
        "Esta página explica cómo funciona este sitio de demostración. No es asesoramiento legal."),
})

LANG_NAV_EN = """  <nav class="lang" aria-label="Language">
    <a href="./" hreflang="en" lang="en" aria-current="page">EN</a>
    <a href="ru/" hreflang="ru" lang="ru">RU</a>
    <a href="fr/" hreflang="fr" lang="fr">FR</a>
    <a href="es/" hreflang="es" lang="es">ES</a>
  </nav>"""


LANG_NAV_LEGAL_EN = """  <nav class="lang" aria-label="Language">
    <a href="legal.html" hreflang="en" lang="en" aria-current="page">EN</a>
    <a href="ru/legal.html" hreflang="ru" lang="ru">RU</a>
    <a href="fr/legal.html" hreflang="fr" lang="fr">FR</a>
    <a href="es/legal.html" hreflang="es" lang="es">ES</a>
  </nav>"""


def lang_nav(cur, page=""):
    """Переключатель для страницы в папке cur/: свой язык тёмный, остальные - ссылки.
    page - имя файла ("" для главной, "legal.html" для правил)"""
    rows = []
    for code in LANGS:
        folder = "./" if code == cur else ("../" if code == "en" else f"../{code}/")
        href = page if (code == cur and page) else folder + page
        mark = ' aria-current="page"' if code == cur else ""
        rows.append(f'    <a href="{href}" hreflang="{code}" lang="{code}"{mark}>{code.upper()}</a>')
    return '  <nav class="lang" aria-label="Language">\n' + "\n".join(rows) + "\n  </nav>"


def build(src, i, code, name, table, nav_en, page):
    out = src
    url_en = SITE + page
    # Сначала служебное: язык страницы, переключатель, адреса файлов
    fixed = [
        ('<html lang="en">', f'<html lang="{code}">'),
        (nav_en, lang_nav(code, page)),
        (f'<meta property="og:url" content="{url_en}">', f'<meta property="og:url" content="{SITE}{code}/{page}">'),
        ('href="images/', 'href="../images/'),
    ]
    if name == "index.html":
        fixed += [('src="images/', 'src="../images/'), ('srcset="images/', 'srcset="../images/')]
    for en, tr in fixed:
        if en not in out:
            sys.exit(f"в {name} нет: {en}")
        out = out.replace(en, tr)
    # Потом текст: длинные фразы раньше коротких, чтобы короткая не испортила длинную
    for en in sorted(table, key=len, reverse=True):
        if en not in out:
            sys.exit(f"в {name} нет фразы: {en}\nпоправь её в perevod.py и запусти снова")
        out = out.replace(en, table[en][i])
    return out


def main():
    pages = [("index.html", T, LANG_NAV_EN, ""), ("legal.html", TL, LANG_NAV_LEGAL_EN, "legal.html")]
    for name, table, nav_en, page in pages:
        src = (ROOT / name).read_text(encoding="utf-8")
        for i, code in enumerate(["ru", "fr", "es"]):
            (ROOT / code).mkdir(exist_ok=True)
            (ROOT / code / name).write_text(build(src, i, code, name, table, nav_en, page), encoding="utf-8")
            print(f"готово: {code}/{name}")


if __name__ == "__main__":
    main()
