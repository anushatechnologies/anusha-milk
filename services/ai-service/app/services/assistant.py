from typing import Any
from app.security import sanitize_for_llm


def build_assistant_response(
    question: str,
    can_query_financials: bool,
    plant_snapshot: dict[str, Any],
) -> dict[str, Any]:
    """
    Permission-aware Dairy Assistant answer builder.
    Never exposes financial outstandings or employee payroll unless can_query_financials=True.
    """
    q = sanitize_for_llm(question.lower())

    if "outstanding" in q or "payment" in q or "revenue" in q:
        if not can_query_financials:
            return {
                "answer": "You do not have permission (`ai:query_financials`) to access distributor outstandings or financial records.",
                "authorized": False,
                "sources": [],
            }
        top_dist = plant_snapshot.get("top_outstanding_distributor")
        if top_dist:
            return {
                "answer": f"The distributor with the highest outstanding balance is {top_dist['business_name']} at ₹{top_dist['outstanding_balance']:,.2f}.",
                "authorized": True,
                "sources": ["distributors"],
            }
        return {
            "answer": "There are currently no distributors with an outstanding balance.",
            "authorized": True,
            "sources": ["distributors"],
        }

    if "milk" in q and ("collect" in q or "today" in q):
        liters = plant_snapshot.get("milk_collected_today_l", 0.0)
        return {
            "answer": f"Total raw milk collected today is {liters:,.2f} liters.",
            "authorized": True,
            "sources": ["milk_collections"],
        }

    if "tank" in q or "silo" in q:
        tank_liters = plant_snapshot.get("tank_available_l", 0.0)
        return {
            "answer": f"Total raw milk currently available in plant silos is {tank_liters:,.2f} liters.",
            "authorized": True,
            "sources": ["milk_tanks"],
        }

    if "expir" in q:
        exp_count = plant_snapshot.get("expiring_lots_count", 0)
        return {
            "answer": f"There are {exp_count} inventory lot(s) expiring within the next 3 days prioritized for FEFO dispatch.",
            "authorized": True,
            "sources": ["inventory_lots"],
        }

    if "wastage" in q:
        top_waste = plant_snapshot.get("highest_wastage_product", "Paneer")
        return {
            "answer": f"The product line with the highest recent wastage is {top_waste}.",
            "authorized": True,
            "sources": ["production_batches"],
        }

    return {
        "answer": (
            f"Plant Summary: {plant_snapshot.get('milk_collected_today_l', 0):,.1f} L collected today, "
            f"{plant_snapshot.get('tank_available_l', 0):,.1f} L in tanks, "
            f"and {plant_snapshot.get('expiring_lots_count', 0)} lot(s) expiring soon."
        ),
        "authorized": True,
        "sources": ["dashboard_summary"],
    }
