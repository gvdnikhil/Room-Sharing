from datetime import datetime, timedelta, timezone


def test_times_say_they_are_utc(roommate):
    """Without an offset, browsers read the time as local and show it hours off."""
    asha = roommate("Asha")
    room = asha.create_room("Flat 4B")
    asha.post(f"/rooms/{room['id']}/items", {"name": "Eggs", "total_quantity": 12})
    asha.post(f"/rooms/{room['id']}/chores", {"chore_type": "Kitchen Cleaning"})

    [item] = asha.get(f"/rooms/{room['id']}/items").json()
    activity = asha.get(f"/rooms/{room['id']}/activity").json()

    assert len(activity) == 2
    for entry in (room, item, *activity):
        created = datetime.fromisoformat(entry["created_at"])
        assert created.utcoffset() == timedelta(0)
        assert abs(datetime.now(timezone.utc) - created) < timedelta(minutes=1)
