import re
from typing import Any


def parse_document_text(raw_text: str, document_type: str = "SUPPLIER_INVOICE") -> dict[str, Any]:
    """
    Extracts structured fields from OCR text.
    Always marked is_verified=False so a human verifies before financial posting.
    """
    amount_match = re.search(r"(?:total|amount|rs\.?|₹)\s*[:\-]?\s*([0-9,]+\.?\d*)", raw_text, re.IGNORECASE)
    inv_match = re.search(r"(?:inv|invoice|bill)\s*(?:no|#)?\s*[:\-]?\s*([A-Z0-9\-\/]+)", raw_text, re.IGNORECASE)

    parsed_amount = float(amount_match.group(1).replace(",", "")) if amount_match else 0.0
    parsed_invoice = inv_match.group(1) if inv_match else "UNKNOWN"

    return {
        "document_type": document_type,
        "is_verified": False,
        "requires_human_verification": True,
        "extracted_json": {
            "invoice_number": parsed_invoice,
            "total_amount": parsed_amount,
        },
    }
