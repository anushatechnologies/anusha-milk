import os
import re
from fastapi import Header, HTTPException

SENSITIVE_PATTERNS = [
    re.compile(r"(password|secret|token|ifsc|account_number|upi_id)\s*[:=]\s*\S+", re.IGNORECASE),
    re.compile(r"\b\d{9,18}\b"),  # Long bank account / card numbers
]


def verify_service_secret(x_service_secret: str | None = Header(default=None)) -> None:
    expected = os.getenv("AI_SERVICE_SHARED_SECRET", "replace-with-service-hmac-secret")
    if not x_service_secret or x_service_secret != expected:
        raise HTTPException(status_code=401, detail="Invalid service authentication header")


def sanitize_for_llm(text: str) -> str:
    """Strip credentials, tokens, and long numeric account identifiers before LLM calls."""
    cleaned = text
    for pattern in SENSITIVE_PATTERNS:
        cleaned = pattern.sub("[REDACTED]", cleaned)
    return cleaned
