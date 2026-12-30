import pytest


@pytest.fixture
def flat(roommate):
    """Asha and Ben share a room that has 12 eggs."""
    asha, ben = roommate("Asha"), roommate("Ben")
    room = asha.create_room("Flat 4B")
    ben.join(room)
    item = asha.post(
        f"/rooms/{room['id']}/items", {"name": "Eggs", "total_quantity": 12}
    ).json()
    return asha, ben, room, item


def test_usage_can_be_logged_for_a_roommate(flat):
    asha, ben, room, item = flat

    response = asha.post(f"/items/{item['id']}/consume", {"quantity": 2, "user_id": ben.id})

    assert response.status_code == 200
    assert response.json()["remaining_quantity"] == 10
    [entry] = asha.get(f"/items/{item['id']}/usage-summary").json()
    assert (entry["user_name"], entry["total_consumed"]) == ("Ben", 2)


def test_usage_cannot_be_logged_for_someone_outside_the_room(flat, roommate):
    asha, _, room, item = flat
    outsider = roommate("Eve")

    response = asha.post(f"/items/{item['id']}/consume", {"quantity": 2, "user_id": outsider.id})

    assert response.status_code == 400
    [unchanged] = asha.get(f"/rooms/{room['id']}/items").json()
    assert unchanged["remaining_quantity"] == 12
    assert asha.get(f"/items/{item['id']}/usage-summary").json() == []


def test_more_than_the_stock_cannot_be_used(flat):
    asha, _, _, item = flat

    response = asha.post(f"/items/{item['id']}/consume", {"quantity": 13})

    assert response.status_code == 400
    assert "Only 12.0 pieces remaining" in response.json()["detail"]
