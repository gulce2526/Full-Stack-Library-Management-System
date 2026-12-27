#!/usr/bin/env bash
# Kullanım:  ./run_tests.sh [all|backend|frontend|e2e] [ek pytest/vitest/playwright parametreleri]
#   SHOW_BUGS=1 ./run_tests.sh backend   -> bilinen hatalar gerçek FAILED olarak görünür
#   KEEP_UP=1   ./run_tests.sh e2e       -> test ortamı açık kalır (http://localhost:13000)
set -uo pipefail
cd "$(dirname "$0")"
DC=(docker compose -f docker-compose.test.yml --profile e2e)
suite="${1:-all}"; [ $# -gt 0 ] && shift

docker info >/dev/null 2>&1 || { echo "Docker çalışmıyor. Önce Docker Desktop'ı açın."; exit 1; }
mkdir -p results

run_backend() {
  local extra=(); [ -n "${SHOW_BUGS:-}" ] && extra=(--runxfail --tb=short)
  "${DC[@]}" up -d --wait test-db >/dev/null 2>&1
  "${DC[@]}" build -q backend-tests >/dev/null
  "${DC[@]}" run --rm -T --no-deps -e COVERAGE_FILE=/tmp/.coverage backend-tests -v \
    --cov=app --cov-branch --cov-report=term ${extra[@]+"${extra[@]}"} "$@" 2>/dev/null
}
run_frontend() {
  (cd frontend && { [ -d node_modules ] || npm ci --silent; } && npx vitest run --reporter=verbose "$@" 2>&1)
}
run_e2e() {
  "${DC[@]}" up -d --build --wait e2e-db e2e-backend e2e-frontend >/dev/null 2>&1 || { echo "Test ortamı açılamadı"; return 1; }
  (cd e2e && { [ -d node_modules ] || npm ci --silent; } && npx playwright test "$@" 2>&1)
}
clean() { sed $'s/\x1b\\[[0-9;]*[A-Za-z]//g'; }  # renk kodlarını dosyaya yazma

status=0
if [ "$suite" = all ]; then
  # Üç paket birbirinden bağımsız: aynı anda çalışır
  pids=()
  for s in backend frontend e2e; do ( "run_$s" | clean > "results/$s.txt" ) & pids+=($!); done
  for pid in "${pids[@]}"; do wait "$pid" || status=1; done
  for s in backend frontend e2e; do echo "=== $s"; grep -E '^=+ .*(passed|failed)|^ +Tests |^ +[0-9]+ (passed|failed)|^TOTAL' "results/$s.txt" || tail -20 "results/$s.txt"; done
  echo; echo "Ayrıntılı çıktılar: tests/results/"
else
  "run_$suite" "$@" || status=1
fi
[ -n "${KEEP_UP:-}" ] || "${DC[@]}" down >/dev/null 2>&1
exit $status
