# scripts/wms_shell.sh — канон shell-функций WMS (docs-system)
#
# Зачем: определения живут в репозитории, а не копипастой в ~/.bashrc.
# Установка — одна строка в ~/.bashrc (COMMANDS.md §13.2 / §13.3):
#   🏢  source /d/Dev/projects/WMS-Geology/scripts/wms_shell.sh
#   🏠  source /c/Projert/WMS-Geology/scripts/wms_shell.sh
# Проверка: bash -n scripts/wms_shell.sh && type wms_report
#
# Состав: wms_clear, wms_report, wms-docs, wms-run.
# Буфер: base64 → stdin powershell (не clip.exe, не аргументом — лимит 32767).

# --- Очистка сводки перед блоком ---
wms_clear() {
  > /tmp/wms_summary.txt
}

# --- Итог блока: экран + буфер обмена ---
wms_report() {
  local msg="$1"
  local file=/tmp/wms_summary.txt
  [ -f "$file" ] || touch "$file"
  echo "" >> "$file"
  echo "===== ИТОГ =====" >> "$file"
  echo "$msg" >> "$file"
  cat "$file"
  if command -v powershell.exe &> /dev/null; then
    base64 -w0 "$file" | powershell.exe -NoProfile -Command "[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String([Console]::In.ReadToEnd())) | Set-Clipboard" > /dev/null 2>&1
    echo "📋 Скопировано — Ctrl+V в чат"
  fi
  > "$file"
}

# --- Блочные операции над доками: вывод + буфер + ИТОГ ---
wms-docs() {
  local root out rc
  root="$(git rev-parse --show-toplevel)" || return 1
  out=/tmp/wms_docs_out.txt
  python "$root/scripts/wms_docs.py" "$@" > "$out" 2>&1
  rc=$?
  echo "" >> "$out"
  echo "===== ИТОГ =====" >> "$out"
  if [ "$rc" -eq 0 ]; then
    echo "✅ WMS-DOCS ОК" >> "$out"
  else
    echo "❌ WMS-DOCS ОШИБКА" >> "$out"
  fi
  cat "$out"
  if command -v powershell.exe &> /dev/null; then
    base64 -w0 "$out" | powershell.exe -NoProfile -Command "[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String([Console]::In.ReadToEnd())) | Set-Clipboard" > /dev/null 2>&1
    echo "📋 Скопировано — Ctrl+V в чат"
  fi
  > "$out"
}

# --- Универсальная обёртка: любая команда/алиас → экран + буфер + ИТОГ ---
wms-run() {
  if [ $# -eq 0 ]; then
    echo "Использование: wms-run <команда>"
    echo "Примеры: wms-run pgstatus | wms-run wms-check | wms-run git status"
    return 1
  fi
  local rc
  wms_clear
  eval "$@" > /tmp/wms_summary.txt 2>&1
  rc=$?
  if [ "$rc" -eq 0 ]; then
    wms_report "✅ WMS-RUN ОК"
  else
    wms_report "❌ WMS-RUN ОШИБКА (код $rc)"
  fi
  return "$rc"
}