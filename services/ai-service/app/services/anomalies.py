from typing import Any


def detect_operational_anomalies(metrics: dict[str, Any]) -> list[dict[str, Any]]:
    anomalies: list[dict[str, Any]] = []

    wastage_pct = float(metrics.get("wastage_pct", 0.0))
    if wastage_pct > 4.0:
        anomalies.append({
            "category": "WASTAGE",
            "severity": "HIGH" if wastage_pct > 7.0 else "MEDIUM",
            "title": "Elevated Production Wastage",
            "description": f"Observed wastage {wastage_pct:.1f}% exceeds the 4.0% plant threshold.",
            "metric_data": {"wastage_pct": wastage_pct},
        })

    yield_pct = float(metrics.get("yield_pct", 100.0))
    if yield_pct < 92.0:
        anomalies.append({
            "category": "YIELD",
            "severity": "MEDIUM",
            "title": "Low Production Yield",
            "description": f"Production yield dropped to {yield_pct:.1f}% (expected >= 92%).",
            "metric_data": {"yield_pct": yield_pct},
        })

    max_tank_temp_c = float(metrics.get("max_tank_temp_c", 4.0))
    if max_tank_temp_c > 6.0:
        anomalies.append({
            "category": "QUALITY",
            "severity": "HIGH",
            "title": "Abnormal Silo Temperature",
            "description": f"Silo temperature reached {max_tank_temp_c:.1f}°C (limit 6.0°C).",
            "metric_data": {"max_tank_temp_c": max_tank_temp_c},
        })

    return anomalies
