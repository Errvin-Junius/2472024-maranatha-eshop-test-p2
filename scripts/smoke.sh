#!/usr/bin/env bash
# E2E smoke: health -> order -> admin approve -> status paid.
# Jalankan saat dev servers hidup: api di :8787 (atau lewat web proxy :5173).
set -euo pipefail

BASE="${1:-http://localhost:5173}"
PW="${ADMIN_PASSWORD:-admin123}"
CODE=$(curl -sf -X POST "$BASE/api/orders" -H 'content-type: application/json' -d '{"customerName":"Smoke","customerEmail":"smoke@x.co","customerPhone":"081234567890","shippingAddress":"Jl. Smoke 1","items":[{"productId":1,"qty":1}]}' | python3 -c "import sys,json;print(json.load(sys.stdin)['code'])")
echo "order created: $CODE"

COOKIES=$(mktemp)
curl -sf -c "$COOKIES" -X POST "$BASE/api/admin/login" -H 'content-type: application/json' -d "{\"password\":\"$PW\"}" > /dev/null
ID=$(curl -sf -b "$COOKIES" "$BASE/api/admin/orders?status=pending" | python3 -c "import sys,json;d=json.load(sys.stdin);print([o['id'] for o in d['items'] if o['code']=='$CODE'][0])")
curl -sf -b "$COOKIES" -X POST "$BASE/api/admin/orders/$ID/approve" > /dev/null
STATUS=$(curl -sf "$BASE/api/orders/$CODE" | python3 -c "import sys,json;print(json.load(sys.stdin)['status'])")
echo "status: $STATUS"
[ "$STATUS" = "paid" ] && echo "SMOKE OK" || { echo "SMOKE FAILED"; exit 1; }
