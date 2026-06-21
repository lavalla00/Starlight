"""Tests for the v3 features: user address, /api/me/nearby, /api/genres, /api/compare, celeb genres."""
import os
import time
import subprocess
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://profile-stars.preview.emergentagent.com").rstrip("/")
ADMIN_TOKEN = "sess_test_1781810555498"
ADMIN_USER_ID = "admin_test_1781810555498"
ARIA_ID = "cel_fa0f4bf8408c"
JAXON_ID = "cel_8078305c3e18"
GENRES = ["Pop", "Rock", "Hip-Hop", "R&B", "Country", "Jazz", "Electronic", "Classical"]


@pytest.fixture(scope="session")
def admin_client():
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {ADMIN_TOKEN}"})
    return s


@pytest.fixture(scope="session")
def addressless_user():
    """A non-admin user with no address set (for AddressGate tests)."""
    ts = int(time.time() * 1000)
    uid = f"noaddr_test_{ts}"
    tok = f"sess_noaddr_{ts}"
    cmd = (
        f"mongosh --quiet --eval \"use('test_database');"
        f"db.users.insertOne({{user_id:'{uid}',email:'noaddr+{ts}@starlight.test',name:'NoAddress',picture:null,is_admin:false,bio:'',headline:'',avatar_path:null,banner_path:null,created_at:new Date().toISOString()}});"
        f"db.user_sessions.insertOne({{user_id:'{uid}',session_token:'{tok}',expires_at:new Date(Date.now()+86400000),created_at:new Date()}});\""
    )
    subprocess.run(cmd, shell=True, capture_output=True, check=True)
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {tok}"})
    yield s, uid, tok
    subprocess.run(
        f"mongosh --quiet --eval \"use('test_database'); db.users.deleteOne({{user_id:'{uid}'}}); db.user_sessions.deleteOne({{session_token:'{tok}'}});\"",
        shell=True, capture_output=True,
    )


# -------------- /api/users/me address persistence --------------------------
class TestUserAddress:
    def test_admin_already_has_london_address(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        addr = r.json().get("address") or {}
        assert addr.get("city", "").lower() == "london"
        assert addr.get("country", "").upper() == "UK"

    def test_patch_address_persists(self, admin_client):
        original = admin_client.get(f"{BASE_URL}/api/auth/me").json().get("address") or {}
        try:
            payload = {"address": {"city": "Manchester", "region": "Greater Manchester", "country": "UK"}}
            r = admin_client.patch(f"{BASE_URL}/api/users/me", json=payload)
            assert r.status_code == 200
            assert r.json()["address"] == {"city": "Manchester", "region": "Greater Manchester", "country": "UK"}
            # GET reflects
            r2 = admin_client.get(f"{BASE_URL}/api/auth/me")
            assert r2.json()["address"]["city"] == "Manchester"
        finally:
            # restore
            admin_client.patch(f"{BASE_URL}/api/users/me", json={"address": original or {"city": "London", "region": "England", "country": "UK"}})

    def test_patch_other_fields_does_not_wipe_address(self, admin_client):
        admin_client.patch(f"{BASE_URL}/api/users/me", json={"address": {"city": "London", "region": "England", "country": "UK"}})
        r = admin_client.patch(f"{BASE_URL}/api/users/me", json={"headline": "Editor in chief"})
        assert r.status_code == 200
        body = r.json()
        assert body.get("address", {}).get("country", "").upper() == "UK"

    def test_addressless_user_has_no_address(self, addressless_user):
        client, _, _ = addressless_user
        r = client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        body = r.json()
        addr = body.get("address") or {}
        assert (addr.get("country") or "") == ""


# -------------- /api/me/nearby --------------------------------------------
class TestNearby:
    def test_nearby_for_admin_returns_aria_concert(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/me/nearby")
        assert r.status_code == 200, r.text
        body = r.json()
        assert "address" in body and "nationality_matches" in body and "concert_matches" in body
        # The seeded Royal Albert Hall concert for Aria Vance (city London / country UK) must show up.
        venues = [c.get("venue") for c in body["concert_matches"]]
        assert "Royal Albert Hall" in venues, f"got concert_matches={body['concert_matches']}"
        names = [c.get("celebrity_name") for c in body["concert_matches"]]
        assert "Aria Vance" in names

    def test_nearby_empty_when_user_has_no_address(self, addressless_user):
        client, _, _ = addressless_user
        r = client.get(f"{BASE_URL}/api/me/nearby")
        assert r.status_code == 200
        body = r.json()
        assert body["nationality_matches"] == []
        assert body["concert_matches"] == []

    def test_nearby_requires_auth(self):
        r = requests.get(f"{BASE_URL}/api/me/nearby")
        assert r.status_code == 401

    def test_nearby_not_shadowed_by_celebrity_route(self, admin_client):
        # Regression: /api/me/nearby must not be parsed as /api/celebrities/{cid}
        r = admin_client.get(f"{BASE_URL}/api/me/nearby")
        assert r.status_code == 200
        body = r.json()
        # If it were shadowed it would have "Celebrity not found" or {detail: ...}
        assert "concert_matches" in body and "nationality_matches" in body


# -------------- /api/genres -----------------------------------------------
class TestGenres:
    def test_genres_list(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/genres")
        assert r.status_code == 200
        assert r.json() == GENRES

    def test_genres_requires_no_auth_or_returns_list(self):
        # Endpoint has no auth dependency in code
        r = requests.get(f"{BASE_URL}/api/genres")
        assert r.status_code == 200


# -------------- Celebrity genres persistence ------------------------------
class TestCelebrityGenres:
    def test_seeded_aria_has_genres(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/celebrities/{ARIA_ID}")
        assert r.status_code == 200
        g = r.json().get("genres") or {}
        assert isinstance(g, dict) and len(g) >= 1
        # at least one of the canonical genre keys is present
        assert any(k in GENRES for k in g.keys())

    def test_seeded_jaxon_has_genres(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/celebrities/{JAXON_ID}")
        assert r.status_code == 200
        g = r.json().get("genres") or {}
        assert isinstance(g, dict) and len(g) >= 1

    def test_create_and_patch_genres(self, admin_client):
        payload = {
            "name": "TEST_GenreCeleb",
            "headline": "x",
            "category": "Musician",
            "genres": {"Pop": 80, "Rock": 40, "Jazz": 15},
        }
        r = admin_client.post(f"{BASE_URL}/api/celebrities", json=payload)
        assert r.status_code == 200
        c = r.json()
        cid = c["id"]
        try:
            assert c["genres"] == {"Pop": 80, "Rock": 40, "Jazz": 15}
            # GET back to verify persistence
            r2 = admin_client.get(f"{BASE_URL}/api/celebrities/{cid}")
            assert r2.json()["genres"]["Pop"] == 80
            # PATCH genres update
            r3 = admin_client.patch(f"{BASE_URL}/api/celebrities/{cid}", json={"genres": {"Pop": 50, "Hip-Hop": 75}})
            assert r3.status_code == 200
            assert r3.json()["genres"] == {"Pop": 50, "Hip-Hop": 75}
            r4 = admin_client.get(f"{BASE_URL}/api/celebrities/{cid}")
            assert r4.json()["genres"]["Hip-Hop"] == 75
        finally:
            admin_client.delete(f"{BASE_URL}/api/celebrities/{cid}")


# -------------- /api/compare ----------------------------------------------
class TestCompare:
    def test_compare_two_celebs(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/compare", params={"ids": f"{ARIA_ID},{JAXON_ID}"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert set(body.keys()) >= {"celebrities", "chart", "genres"}
        assert body["genres"] == GENRES
        assert len(body["celebrities"]) == 2
        ids_returned = [c["id"] for c in body["celebrities"]]
        assert ids_returned == [ARIA_ID, JAXON_ID]
        # chart has 8 rows, one per genre, with both celeb id keys
        assert len(body["chart"]) == 8
        for row in body["chart"]:
            assert "genre" in row and row["genre"] in GENRES
            assert ARIA_ID in row and JAXON_ID in row
            assert isinstance(row[ARIA_ID], int)
            assert isinstance(row[JAXON_ID], int)

    def test_compare_fewer_than_two_ids_400(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/compare", params={"ids": ARIA_ID})
        assert r.status_code == 400

    def test_compare_empty_ids_400(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/compare")
        assert r.status_code == 400

    def test_compare_more_than_four_ids_400(self, admin_client):
        ids = ",".join([ARIA_ID, JAXON_ID, ARIA_ID, JAXON_ID, ARIA_ID])
        r = admin_client.get(f"{BASE_URL}/api/compare", params={"ids": ids})
        assert r.status_code == 400

    def test_compare_missing_id_404(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/compare", params={"ids": f"{ARIA_ID},cel_does_not_exist"})
        assert r.status_code == 404

    def test_compare_requires_auth(self):
        r = requests.get(f"{BASE_URL}/api/compare", params={"ids": f"{ARIA_ID},{JAXON_ID}"})
        assert r.status_code == 401
