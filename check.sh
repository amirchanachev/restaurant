#!/usr/bin/env bash
# Проверка сайта: можно ли его выкладывать.
#
#     ./check.sh
#
# Проверяет все пункты до конца и печатает, что не так.
# Последняя строка - ЗЕЛЁНОЕ или КРАСНОЕ.
# Код выхода: 0 - можно выкладывать, 1 - нельзя. На него смотрит deploy.sh.

set -u

# Работаем из корня репозитория, откуда бы скрипт ни запустили
cd "$(dirname "$0")" || exit 1

oshibki=0

ok()     { echo "ок:     $1"; }
oshibka() { echo "ОШИБКА: $1"; oshibki=$((oshibki + 1)); }

# 1. Страница есть
if [ -f index.html ]; then
  ok "index.html есть"
else
  oshibka "нет файла index.html - проверять нечего"
fi

# 2. Есть заголовок H1, и в нём есть текст.
#    Комментарии <!-- --> и теги внутри H1 не считаются.
if [ -f index.html ]; then
  perl -0777 -ne '
    s/<!--.*?-->//gs;
    if (m{<h1\b[^>]*>(.*?)</h1>}is) {
      $t = $1; $t =~ s/<[^>]*>//g; $t =~ s/\s+//g;
      exit($t ne "" ? 0 : 2);
    }
    exit 1;
  ' index.html
  case $? in
    0) ok "есть заголовок H1 с текстом" ;;
    2) oshibka "заголовок H1 пустой - напиши в нём название организации" ;;
    *) oshibka "нет заголовка H1 - добавь <h1> с названием организации" ;;
  esac
fi

# 3. На телефоне ничего не вылезает за край (смотрит glaza.mjs)
if [ -f index.html ]; then
  node glaza.mjs index.html
  case $? in
    0) ok "на телефоне ничего не вылезает за край" ;;
    1) oshibka "на телефоне что-то вылезает за край - список выше, снимок в telefon.png" ;;
    *) oshibka "не удалось проверить страницу на телефоне - причина выше" ;;
  esac
fi

# 4. Задание 1: три предиката из zadanie-1.md (смотрит zadanie-1.mjs)
if [ -f index.html ]; then
  node zadanie-1.mjs index.html
  case $? in
    0) ok "задание 1: все три предиката ДА" ;;
    1) oshibka "задание 1: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 1: не удалось проверить - причина выше" ;;
  esac
fi

# 5. Задание 2: три предиката из zadanie-2.md (смотрит zadanie-2.mjs)
if [ -f index.html ]; then
  node zadanie-2.mjs index.html
  case $? in
    0) ok "задание 2: все три предиката ДА" ;;
    1) oshibka "задание 2: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 2: не удалось проверить - причина выше" ;;
  esac
fi

# 6. Задание 3: три предиката из zadanie-3.md (смотрит zadanie-3.mjs)
if [ -f index.html ]; then
  node zadanie-3.mjs index.html
  case $? in
    0) ok "задание 3: все три предиката ДА" ;;
    1) oshibka "задание 3: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 3: не удалось проверить - причина выше" ;;
  esac
fi

# 7. Задание 4: три предиката из zadanie-4.md (смотрит zadanie-4.mjs)
if [ -f index.html ]; then
  node zadanie-4.mjs index.html
  case $? in
    0) ok "задание 4: все три предиката ДА" ;;
    1) oshibka "задание 4: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 4: не удалось проверить - причина выше" ;;
  esac
fi

# 8. Задание 5: три предиката из zadanie-5.md (смотрит zadanie-5.mjs)
if [ -f index.html ]; then
  node zadanie-5.mjs index.html
  case $? in
    0) ok "задание 5: все три предиката ДА" ;;
    1) oshibka "задание 5: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 5: не удалось проверить - причина выше" ;;
  esac
fi

# 9. Задание 6: три предиката из zadanie-6.md (смотрит zadanie-6.mjs)
if [ -f index.html ]; then
  node zadanie-6.mjs index.html
  case $? in
    0) ok "задание 6: все три предиката ДА" ;;
    1) oshibka "задание 6: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 6: не удалось проверить - причина выше" ;;
  esac
fi

# 10. Задание 7: три предиката из zadanie-7.md (смотрит zadanie-7.mjs)
if [ -f index.html ]; then
  node zadanie-7.mjs index.html
  case $? in
    0) ok "задание 7: все три предиката ДА" ;;
    1) oshibka "задание 7: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 7: не удалось проверить - причина выше" ;;
  esac
fi

# 11. Ни одна ссылка и картинка на 9 страницах не ведёт в никуда (смотрит ssylki.mjs)
if [ -f index.html ]; then
  node ssylki.mjs
  case $? in
    0) ok "все ссылки и картинки ведут куда надо" ;;
    1) oshibka "есть битые ссылки или картинки - список выше" ;;
    *) oshibka "не удалось проверить ссылки - причина выше" ;;
  esac
fi

# 12. Задание 8: три предиката из zadanie-8.md (смотрит zadanie-8.mjs)
if [ -f index.html ]; then
  node zadanie-8.mjs index.html
  case $? in
    0) ok "задание 8: все три предиката ДА" ;;
    1) oshibka "задание 8: есть предикат НЕТ - список выше" ;;
    *) oshibka "задание 8: не удалось проверить - причина выше" ;;
  esac
fi

echo
if [ "$oshibki" -eq 0 ]; then
  echo "ЗЕЛЁНОЕ"
  exit 0
else
  echo "ошибок: $oshibki"
  echo "КРАСНОЕ"
  exit 1
fi
