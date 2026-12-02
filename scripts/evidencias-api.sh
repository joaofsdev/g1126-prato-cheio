#!/usr/bin/env bash
# Executa os cenários de integração (C1, C2, ERRO-01, ERRO-02) com curl contra o
# sistema NO AR e grava cada requisição e resposta real em um arquivo de evidência.
# Cada passo confere o status HTTP esperado: se algum divergir, o script termina com
# código 1 (o arquivo mostra onde).
#
#   docker compose up -d --build
#   bash scripts/evidencias-api.sh                       # padrão: http://localhost:3000
#   BASE_URL=http://localhost:3000 SAIDA=outro-arquivo.txt bash scripts/evidencias-api.sh
#
# Por padrão grava em docs/evidencias/api-cenarios-AAAAMMDD-HHMMSS.txt (data e hora da
# execução), para cada rodada ficar guardada sem sobrescrever a anterior.
#
# Os corpos JSON vão por stdin (--data-binary @-) para os acentos chegarem em UTF-8
# também no Git Bash do Windows.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
SAIDA="${SAIDA:-docs/evidencias/api-cenarios-$(date +%Y%m%d-%H%M%S).txt}"
mkdir -p "$(dirname "$SAIDA")"

# Datas relativas, como nos testes automatizados (o script não envelhece).
data_daqui() { date -d "+$1 days" +%F 2>/dev/null || date -v "+$1d" +%F; }

# Sufixo único: o banco de desenvolvimento pode já ter outras doações.
SUFIXO="$(date +%H%M%S)"
FALHAS=0
CORPO=""

# Uma linha por argumento.
registrar() { printf '%s\n' "$@" >> "$SAIDA"; }

# passo <descrição> <status esperado> <MÉTODO> <caminho> [json]
passo() {
  local descricao="$1" esperado="$2" metodo="$3" caminho="$4" json="${5:-}"
  local resposta status
  registrar "" "### $descricao" "\$ curl -X $metodo $BASE_URL$caminho${json:+ -d '$json'}"
  if [ -n "$json" ]; then
    resposta="$(printf '%s' "$json" | curl -sS -X "$metodo" "$BASE_URL$caminho" \
      -H 'Content-Type: application/json; charset=utf-8' --data-binary @- -w '\n%{http_code}')"
  else
    resposta="$(curl -sS -X "$metodo" "$BASE_URL$caminho" -w '\n%{http_code}')"
  fi
  status="${resposta##*$'\n'}"
  CORPO="${resposta%$'\n'*}"
  registrar "HTTP $status" "$CORPO"
  if [ "$status" = "$esperado" ]; then
    registrar "-> esperado $esperado: OK"
  else
    registrar "-> esperado $esperado: FALHOU"
    FALHAS=$((FALHAS + 1))
  fi
}

# Extrai o "id" do último corpo JSON (sem depender de jq).
ultimo_id() { printf '%s' "$CORPO" | sed -n 's/.*"id":\([0-9]*\).*/\1/p'; }

: > "$SAIDA"
registrar "Evidência: cenários de integração executados com curl contra o sistema no ar" \
  "Gerado por scripts/evidencias-api.sh em $(date '+%Y-%m-%d %H:%M:%S %z')" \
  "BASE_URL=$BASE_URL"

passo "Saúde da aplicação" 200 GET /api/saude

registrar "" "================ C1 — publicar → listar → aceitar → sai da lista → rastreio ================"
passo "C1.1 Doador publica (H1)" 201 POST /api/doacoes \
  "{\"tipo\":\"Pão francês C1-$SUFIXO\",\"quantidade\":\"30 unidades\",\"validade\":\"$(data_daqui 2)\"}"
C1_ID="$(ultimo_id)"
passo "C1.2 ONG lista as disponíveis (H2) — a doação #$C1_ID aparece" 200 GET /api/doacoes
printf '%s' "$CORPO" | grep -q "\"id\":$C1_ID," && registrar "-> #$C1_ID está na lista: OK" \
  || { registrar "-> #$C1_ID está na lista: FALHOU"; FALHAS=$((FALHAS + 1)); }
passo "C1.3 ONG aceita (H0)" 200 POST "/api/doacoes/$C1_ID/aceitar" '{"ong":"ONG Esperança"}'
passo "C1.4 Lista de novo — #$C1_ID não aparece mais (Regra 2)" 200 GET /api/doacoes
printf '%s' "$CORPO" | grep -q "\"id\":$C1_ID," && { registrar "-> #$C1_ID saiu da lista: FALHOU"; FALHAS=$((FALHAS + 1)); } \
  || registrar "-> #$C1_ID saiu da lista: OK"
passo "C1.5 Vigilância consulta o rastreio (H5) — status aceita e ONG" 200 GET "/api/doacoes/$C1_ID"

registrar "" "================ C2 — publicar → aceitar → confirmar retirada → rastreio ================"
passo "C2.1 Doador publica (H1)" 201 POST /api/doacoes \
  "{\"tipo\":\"Frutas C2-$SUFIXO\",\"quantidade\":\"8 kg\",\"validade\":\"$(data_daqui 3)\"}"
C2_ID="$(ultimo_id)"
passo "C2.2 ONG aceita (H0)" 200 POST "/api/doacoes/$C2_ID/aceitar" '{"ong":"Cozinha Comunitária Vila Nova"}'
passo "C2.3 Motorista confirma a retirada (H8)" 200 POST "/api/doacoes/$C2_ID/retirar" '{"motorista":"Maria Souza"}'
passo "C2.4 Rastreio (H5) — status retirada, motorista e retirada_em" 200 GET "/api/doacoes/$C2_ID"

registrar "" "================ ERRO-01 — segunda ONG tenta aceitar a mesma doação ================"
passo "ERRO-01.1 Doador publica" 201 POST /api/doacoes \
  "{\"tipo\":\"Arroz E1-$SUFIXO\",\"quantidade\":\"20 kg\",\"validade\":\"$(data_daqui 5)\"}"
E1_ID="$(ultimo_id)"
passo "ERRO-01.2 Primeira ONG aceita" 200 POST "/api/doacoes/$E1_ID/aceitar" '{"ong":"ONG Esperança"}'
passo "ERRO-01.3 Segunda ONG tenta aceitar — 409" 409 POST "/api/doacoes/$E1_ID/aceitar" '{"ong":"ONG Recomeço"}'
passo "ERRO-01.4 Rastreio — continua com a primeira ONG" 200 GET "/api/doacoes/$E1_ID"

registrar "" "================ ERRO-02 — retirada de doação ainda não aceita ================"
passo "ERRO-02.1 Doador publica" 201 POST /api/doacoes \
  "{\"tipo\":\"Leite E2-$SUFIXO\",\"quantidade\":\"15 litros\",\"validade\":\"$(data_daqui 4)\"}"
E2_ID="$(ultimo_id)"
passo "ERRO-02.2 Motorista tenta confirmar a retirada — 409" 409 POST "/api/doacoes/$E2_ID/retirar" '{"motorista":"Maria Souza"}'
passo "ERRO-02.3 Rastreio — continua disponivel, sem motorista" 200 GET "/api/doacoes/$E2_ID"

registrar "" "================ Resultado ================"
if [ "$FALHAS" -eq 0 ]; then
  registrar "Todos os passos com o resultado esperado."
  echo "OK: evidência gravada em $SAIDA"
else
  registrar "$FALHAS passo(s) com resultado diferente do esperado."
  echo "FALHOU: $FALHAS passo(s) — veja $SAIDA" >&2
  exit 1
fi
