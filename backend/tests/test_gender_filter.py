"""Tests for the global gender filter feature - iteration 4."""
import os
import pytest
import requests
from pathlib import Path


def _load_backend_url():
    url = os.environ.get("REACT_APP_BACKEND_URL")
    if url:
        return url.rstrip("/")
    env_path = Path("/app/frontend/.env")
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            if line.startswith("REACT_APP_BACKEND_URL="):
                return line.split("=", 1)[1].strip().rstrip("/")
    raise RuntimeError("REACT_APP_BACKEND_URL not found")


BASE_URL = _load_backend_url()
TOKEN = "sess_test_1781810555498"

ARIA_ID = "cel_fa0f4bf8408c"   # female / Pop 85
JAXON_ID = "cel_8078305c3e18"  # male / Hip-Hop 95


@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {TOKEN}",
    })
    return s


class TestListGenderFilter:
    def test_list_all_includes_both(self, client):
        r = client.get(f"{BASE_URL}/api/celebrities")
        assert r.status_code == 200
        data = r.json()
        ids = [c["id"] for c in data]
        assert ARIA_ID in ids
        assert JAXON_ID in ids

    def test_filter_female_returns_only_female(self, client):
        r = client.get(f"{BASE_URL}/api/celebrities", params={"gender": "female"})
        assert r.status_code == 200
        data = r.json()
        assert all(c.get("gender", "").lower() == "female" for c in data), \
            f"Got non-female: {[(c['name'], c.get('gender')) for c in data]}"
        ids = [c["id"] for c in data]
        assert ARIA_ID in ids
        assert JAXON_ID not in ids

    def test_filter_male_returns_only_male(self, client):
        r = client.get(f"{BASE_URL}/api/celebrities", params={"gender": "male"})
        assert r.status_code == 200
        data = r.json()
        assert all(c.get("gender", "").lower() == "male" for c in data)
        ids = [c["id"] for c in data]
        assert JAXON_ID in ids
        assert ARIA_ID not in ids

    def test_filter_invalid_value_ignored(self, client):
        # An invalid gender param should be ignored, returning the full list.
        r_all = client.get(f"{BASE_URL}/api/celebrities")
        r_inv = client.get(f"{BASE_URL}/api/celebrities", params={"gender": "robot"})
        assert r_inv.status_code == 200
        assert len(r_inv.json()) == len(r_all.json())


class TestSeededGenderValues:
    def test_aria_is_female(self, client):
        r = client.get(f"{BASE_URL}/api/celebrities/{ARIA_ID}")
        assert r.status_code == 200
        c = r.json()
        assert c["name"] == "Aria Vance"
        assert c.get("gender", "").lower() == "female"

    def test_jaxon_is_male(self, client):
        r = client.get(f"{BASE_URL}/api/celebrities/{JAXON_ID}")
        assert r.status_code == 200
        c = r.json()
        assert c["name"] == "Jaxon Rook"
        assert c.get("gender", "").lower() == "male"


class TestGenderOnCreateUpdate:
    """Verify POST/PATCH /api/celebrities accepts gender."""
    created_id = None

    def test_create_with_gender(self, client):
        payload = {
            "name": "TEST_GenderCeleb",
            "headline": "Test celeb for gender filter",
            "category": "Singer",
            "gender": "female",
        }
        r = client.post(f"{BASE_URL}/api/celebrities", json=payload)
        assert r.status_code in (200, 201), r.text
        body = r.json()
        assert body.get("gender", "").lower() == "female"
        TestGenderOnCreateUpdate.created_id = body["id"]

        # Verify persisted via GET
        r2 = client.get(f"{BASE_URL}/api/celebrities/{body['id']}")
        assert r2.status_code == 200
        assert r2.json().get("gender", "").lower() == "female"

    def test_patch_gender(self, client):
        cid = TestGenderOnCreateUpdate.created_id
        assert cid, "create test must run first"
        r = client.patch(
            f"{BASE_URL}/api/celebrities/{cid}",
            json={"gender": "male"},
        )
        assert r.status_code == 200, r.text
        assert r.json().get("gender", "").lower() == "male"
        # Persistence check
        r2 = client.get(f"{BASE_URL}/api/celebrities/{cid}")
        assert r2.json().get("gender", "").lower() == "male"

    def test_cleanup(self, client):
        cid = TestGenderOnCreateUpdate.created_id
        if cid:
            client.delete(f"{BASE_URL}/api/celebrities/{cid}")


class TestGenresEndpoint:
    def test_list_genres_returns_eight(self, client):
        r = client.get(f"{BASE_URL}/api/genres")
        assert r.status_code == 200
        genres = r.json()
        assert isinstance(genres, list)
        assert len(genres) == 8
        for g in ["Pop", "Rock", "Hip-Hop", "R&B", "Country", "Jazz", "Electronic", "Classical"]:
            assert g in genres, f"Missing genre {g} in {genres}"
