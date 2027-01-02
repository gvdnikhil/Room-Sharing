import pytest

KITCHEN = "Kitchen Cleaning"


@pytest.fixture
def flat(roommate):
    """Asha, Ben and Chen share a room, and joined in that order."""
    asha, ben, chen = roommate("Asha"), roommate("Ben"), roommate("Chen")
    room = asha.create_room("Flat 4B")
    ben.join(room)
    chen.join(room)
    return asha, ben, chen, room


def log(person, room, chore_type=KITCHEN):
    response = person.post(f"/rooms/{room['id']}/chores", {"chore_type": chore_type})
    assert response.status_code == 201, response.text


def turns(person, room):
    response = person.get(f"/rooms/{room['id']}/chores/turns")
    assert response.status_code == 200, response.text
    return {turn["chore_type"]: turn for turn in response.json()}


def test_no_turns_before_anything_is_logged(flat):
    asha, _, _, room = flat
    assert turns(asha, room) == {}


def test_roommates_who_never_did_the_chore_go_first_in_joining_order(flat):
    asha, ben, chen, room = flat

    log(asha, room)
    turn = turns(chen, room)[KITCHEN]
    assert (turn["last_done_by"]["id"], turn["next_up"]["id"]) == (asha.id, ben.id)

    log(ben, room)
    turn = turns(chen, room)[KITCHEN]
    assert (turn["last_done_by"]["id"], turn["next_up"]["id"]) == (ben.id, chen.id)


def test_then_whoever_did_it_longest_ago_is_next(flat):
    asha, ben, chen, room = flat
    for person in (asha, ben, chen, asha):
        log(person, room)

    turn = turns(asha, room)[KITCHEN]

    assert (turn["last_done_by"]["id"], turn["next_up"]["id"]) == (asha.id, ben.id)


def test_each_chore_has_its_own_turn(flat):
    asha, ben, _, room = flat
    log(asha, room)
    log(ben, room, "Bathroom Cleaning")

    by_type = turns(asha, room)

    assert by_type[KITCHEN]["next_up"]["id"] == ben.id
    assert by_type["Bathroom Cleaning"]["next_up"]["id"] == asha.id


def test_other_rooms_do_not_count(flat):
    asha, ben, _, room = flat
    other = ben.create_room("Ben's parents")
    log(ben, other)
    log(asha, room)

    assert turns(asha, room)[KITCHEN]["next_up"]["id"] == ben.id


def test_nobody_else_is_next_when_living_alone(roommate):
    asha = roommate("Asha")
    room = asha.create_room("Studio")
    log(asha, room)

    assert turns(asha, room)[KITCHEN]["next_up"]["id"] == asha.id


def test_outsiders_cannot_see_turns(flat, roommate):
    room = flat[3]
    assert roommate("Eve").get(f"/rooms/{room['id']}/chores/turns").status_code == 403
