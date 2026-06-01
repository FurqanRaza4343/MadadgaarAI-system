import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException

from app.models.schemas import BookingCreate, BookingOut
from app.services.supabase_client import get_supabase

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post("/simulate", response_model=BookingOut)
def simulate_booking(body: BookingCreate):
    booking_id = f"MG-{uuid.uuid4().hex[:8].upper()}"
    eta_minutes = 25 if body.urgency == "Standard" else (15 if body.urgency == "Critical" else 40)
    eta = (datetime.now(timezone.utc) + timedelta(minutes=eta_minutes)).strftime("%I:%M %p")

    record = {
        "booking_id": booking_id,
        "provider_id": body.provider_id,
        "provider_name": body.provider_name,
        "service": body.service,
        "city": body.city,
        "location": body.location,
        "scheduled_time": body.scheduled_time,
        "urgency": body.urgency,
        "status": "confirmed",
        "price": body.price,
        "user_lat": body.user_lat,
        "user_lng": body.user_lng,
        "metadata": {"simulated": True},
    }

    try:
        client = get_supabase()
        res = client.table("bookings").insert(record).select().execute()
        booking_uuid = res.data[0]["id"] if res.data else None

        steps = [
            "provider_notified",
            "provider_en_route",
            "service_in_progress",
            "completion_feedback",
        ]
        if booking_uuid:
            for i, step in enumerate(steps):
                client.table("follow_up_workflows").insert(
                    {
                        "booking_id": booking_uuid,
                        "step": step,
                        "status": "pending" if i > 0 else "completed",
                        "scheduled_at": (
                            datetime.now(timezone.utc) + timedelta(minutes=15 * i)
                        ).isoformat(),
                        "payload": {"eta": eta},
                    }
                ).execute()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return BookingOut(
        booking_id=booking_id,
        status="confirmed",
        provider_name=body.provider_name,
        estimated_arrival=eta,
        follow_up_steps=["SMS/WhatsApp confirmation", "Live ETA updates", "Post-service rating"],
    )
