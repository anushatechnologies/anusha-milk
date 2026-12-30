#!/usr/bin/env bash
set -euo pipefail

WEB_URL="${1:-http://localhost:3000/api/v1/health}"
AI_URL="${2:-http://localhost:8000/health}"

echo "Checking Web API: ${WEB_URL}"
curl -fsS "${WEB_URL}" | grep -q "dairyflow-ai-web-api"

echo "Checking AI Service: ${AI_URL}"
curl -fsS "${AI_URL}" | grep -q "healthy"

echo "All DairyFlow AI services healthy."
