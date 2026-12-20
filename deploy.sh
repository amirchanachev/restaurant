#!/usr/bin/env bash
# Ворота выпуска: сайт уходит в интернет, только если ./check.sh зелёный.
#
#     ./deploy.sh
#
# Работаешь в ветке dev. GitHub Pages публикует ветку main. Скрипт сам
# проверяет dev и, если всё зелёное, переносит его в main и отправляет на
# GitHub. Сообщения git не показываются — только фразы этого скрипта.
# Нужны только git и ./check.sh.

set -u

# Работаем из корня репозитория, откуда бы скрипт ни запустили
cd "$(git rev-parse --show-toplevel)" || exit 1

# Шаг 5: не получилось опубликовать — вернуться в dev и выйти с ошибкой
fail_publish() {
  git switch -q dev >/dev/null 2>&1
  echo "сайт не опубликован: main на GitHub ушёл вперёд или нет связи"
  exit 1
}

# Шаг 1: всё закоммичено? Иначе проверка смотрела бы на файлы на диске,
# а в интернет ушёл бы коммит — и зелёное было бы не про него
changes=$(git status --porcelain)
if [ -n "$changes" ]; then
  echo "сначала закоммить. Не закоммичены файлы:"
  printf '%s\n' "$changes"
  exit 1
fi

# Шаг 2: выпускать можно только из ветки dev
branch=$(git branch --show-current)
if [ "$branch" != "dev" ]; then
  echo "перейди в ветку dev (сейчас ты в ветке «$branch»)"
  exit 1
fi

# Шаг 3: проверка целиком; решает её код выхода (0 — ЗЕЛЁНОЕ)
./check.sh
if [ $? -ne 0 ]; then
  echo "КРАСНОЕ - сайт не опубликован"
  exit 1
fi

# Шаг 4: свежий main с GitHub -> перейти в main -> догнать его перемоткой ->
# влить dev только перемоткой -> отправить на GitHub -> вернуться в dev
git fetch -q origin main               >/dev/null 2>&1 || fail_publish
git switch -q main                     >/dev/null 2>&1 || fail_publish
git merge -q --ff-only origin/main     >/dev/null 2>&1 || fail_publish
git merge -q --ff-only dev             >/dev/null 2>&1 || fail_publish
git push -q origin main                >/dev/null 2>&1 || fail_publish
git switch -q dev                      >/dev/null 2>&1

echo "ЗЕЛЁНОЕ - сайт опубликован"
