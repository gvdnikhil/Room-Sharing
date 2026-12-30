def test_rooms_are_listed_after_logging_in_again(roommate):
    asha = roommate("Asha")
    room = asha.create_room("Flat 4B")

    asha.log_in_again()
    response = asha.get("/rooms")

    assert response.status_code == 200
    assert response.json() == [room]


def test_new_user_has_no_rooms(roommate):
    assert roommate("Asha").get("/rooms").json() == []


def test_only_own_rooms_are_listed_most_recently_joined_first(roommate):
    asha, ben = roommate("Asha"), roommate("Ben")
    asha_room = asha.create_room("Asha's flat")
    ben_room = ben.create_room("Ben's flat")
    asha.create_room("Asha's other flat")

    assert ben.join(asha_room).status_code == 200

    assert [r["id"] for r in ben.get("/rooms").json()] == [asha_room["id"], ben_room["id"]]


def test_listed_room_shows_roommates_who_joined_later(roommate):
    asha, ben = roommate("Asha"), roommate("Ben")
    room = asha.create_room("Flat 4B")
    ben.join(room)

    [listed] = asha.get("/rooms").json()

    assert {m["user"]["name"] for m in listed["members"]} == {"Asha", "Ben"}


def test_listing_rooms_requires_login(client):
    assert client.get("/rooms").status_code == 403


def test_joining_twice_and_unknown_codes_explain_the_problem(roommate):
    asha = roommate("Asha")
    room = asha.create_room("Flat 4B")

    again = asha.join(room)
    unknown = asha.join({"invite_code": "nope"})

    assert (again.status_code, again.json()["detail"]) == (
        400, "You are already a member of this room")
    assert (unknown.status_code, unknown.json()["detail"]) == (
        404, "Room not found with that invite code")


def test_outsiders_cannot_open_a_room(roommate):
    room = roommate("Asha").create_room("Flat 4B")
    outsider = roommate("Eve")

    for path in ("", "/items", "/activity", "/summary"):
        assert outsider.get(f"/rooms/{room['id']}{path}").status_code == 403
