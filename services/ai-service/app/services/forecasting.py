from typing import Any


def forecast_product_demand(
    historical_daily_units: list[int],
    day_of_week_multiplier: float = 1.0,
) -> dict[str, Any]:
    """Computes moving-average demand forecast with seasonality multiplier and confidence."""
    if not historical_daily_units:
        return {"predicted_units": 0, "confidence_score": 0.5}

    avg = sum(historical_daily_units) / len(historical_daily_units)
    predicted = max(0, round(avg * day_of_week_multiplier))
    variance = sum((x - avg) ** 2 for x in historical_daily_units) / len(historical_daily_units)
    rel_std = (variance ** 0.5) / avg if avg > 0 else 1.0
    confidence = round(max(0.55, min(0.96, 1.0 - rel_std * 0.4)), 3)

    return {
        "predicted_units": predicted,
        "confidence_score": confidence,
    }


def generate_production_plan(
    available_milk_l: float,
    pending_orders_units: dict[str, int],
    forecast_units: dict[str, int],
) -> dict[str, Any]:
    """
    Generates a DRAFT daily production plan for Milk, Curd, and Paneer.
    Requires explicit human approval before execution.
    """
    milk_needed_for_milk = max(pending_orders_units.get("Milk", 0), forecast_units.get("Milk", 200)) * 1.0
    milk_needed_for_curd = max(pending_orders_units.get("Curd", 0), forecast_units.get("Curd", 80)) * 1.05
    milk_needed_for_paneer = max(pending_orders_units.get("Paneer", 0), forecast_units.get("Paneer", 30)) * 5.0

    total_req = milk_needed_for_milk + milk_needed_for_curd + milk_needed_for_paneer
    scale = min(1.0, available_milk_l / total_req) if total_req > 0 else 0.0

    recommendations = {
        "Milk": round(milk_needed_for_milk * scale, 1),
        "Curd": round(milk_needed_for_curd * scale, 1),
        "Paneer": round((milk_needed_for_paneer * scale) / 5.0, 1),
    }

    return {
        "status": "DRAFT",
        "requires_human_approval": True,
        "available_milk_l": available_milk_l,
        "recommendations": recommendations,
        "rationale": f"Allocated {available_milk_l:.1f} L across Milk, Curd, and Paneer based on pending orders and demand forecast.",
    }
