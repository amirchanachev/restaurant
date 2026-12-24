#!/usr/bin/env python3
"""Собирает русскую, французскую и испанскую главные из английской.

    python3 perevod.py

Берёт index.html, заменяет в нём каждую английскую фразу переводом и пишет
ru/index.html, fr/index.html, es/index.html. Если какой-то английской фразы
в index.html больше нет (её поменяли), скрипт останавливается и называет её:
тогда поправь фразу и переводы здесь и запусти снова.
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
        '<a href="../legal.html" hreflang="en">Конфиденциальность и условия (на английском)</a>',
        '<a href="../legal.html" hreflang="en">Confidentialité et conditions (en anglais)</a>',
        '<a href="../legal.html" hreflang="en">Privacidad y condiciones (en inglés)</a>'),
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

LANG_NAV_EN = """  <nav class="lang" aria-label="Language">
    <a href="./" hreflang="en" lang="en" aria-current="page">EN</a>
    <a href="ru/" hreflang="ru" lang="ru">RU</a>
    <a href="fr/" hreflang="fr" lang="fr">FR</a>
    <a href="es/" hreflang="es" lang="es">ES</a>
  </nav>"""


def lang_nav(cur):
    """Переключатель для страницы в папке cur/: свой язык тёмный, остальные - ссылки"""
    rows = []
    for code in LANGS:
        href = "./" if code == cur else ("../" if code == "en" else f"../{code}/")
        mark = ' aria-current="page"' if code == cur else ""
        rows.append(f'    <a href="{href}" hreflang="{code}" lang="{code}"{mark}>{code.upper()}</a>')
    return '  <nav class="lang" aria-label="Language">\n' + "\n".join(rows) + "\n  </nav>"


def build(src, i, code):
    out = src
    # Сначала служебное: язык страницы, переключатель, адреса файлов
    fixed = [
        ('<html lang="en">', f'<html lang="{code}">'),
        (LANG_NAV_EN, lang_nav(code)),
        (f'<meta property="og:url" content="{SITE}">', f'<meta property="og:url" content="{SITE}{code}/">'),
        ('href="images/', 'href="../images/'),
        ('src="images/', 'src="../images/'),
        ('srcset="images/', 'srcset="../images/'),
    ]
    for en, tr in fixed:
        if en not in out:
            sys.exit(f"в index.html нет: {en}")
        out = out.replace(en, tr)
    # Потом текст: длинные фразы раньше коротких, чтобы короткая не испортила длинную
    for en in sorted(T, key=len, reverse=True):
        if en not in out:
            sys.exit(f"в index.html нет фразы: {en}\nпоправь её в perevod.py и запусти снова")
        out = out.replace(en, T[en][i])
    return out


def main():
    src = (ROOT / "index.html").read_text(encoding="utf-8")
    for i, code in enumerate(["ru", "fr", "es"]):
        (ROOT / code).mkdir(exist_ok=True)
        (ROOT / code / "index.html").write_text(build(src, i, code), encoding="utf-8")
        print(f"готово: {code}/index.html")


if __name__ == "__main__":
    main()
