"""Backend tests for the follow/unfollow feature."""
import os
import time
import subprocess
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://profile-stars.preview.emergentagent.com").rstrip("/")
ADMIN_TOKEN = "sess_test_1781810555498"
ADMIN_USER_ID = "admin_test_1781810555498"
SEED_CELEB = "cel_fa0f4bf8408c"


@pytest.fixture(scope="module")
def admin_client():
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {ADMIN_TOKEN}"})
    return s


@pytest.fixture(scope="module")
def anon_client():
    return requests.Session()


@pytest.fixture(scope="module")
def fresh_user():
    """Seed a fresh non-admin user (no follows yet) for clean follow tests."""
    ts = int(time.time() * 1000)
    user_id = f"follow_test_{ts}"
    token = f"sess_follow_{ts}"
    cmd = f'''mongosh --quiet --eval "
use('test_database');
db.users.insertOne({{user_id:'{user_id}',email:'follow.test+{ts}@starlight.test',name:'Follow Tester',picture:null,is_admin:false,bio:'',headline:'',avatar_path:null,banner_path:null,created_at:new Date().toISOString()}});
db.user_sessions.insertOne({{user_id:'{user_id}',session_token:'{token}',expires_at:new Date(Date.now()+7*24*60*60*1000),created_at:new Date()}});
"'''
    subprocess.run(cmd, shell=True, capture_output=True, check=True)
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {token}"})
    yield s, user_id, token
    subprocess.run(
        f'''mongosh --quiet --eval "use('test_database'); db.users.deleteOne({{user_id:'{user_id}'}}); db.user_sessions.deleteOne({{session_token:'{token}'}}); db.follows.deleteMany({{user_id:'{user_id}'}});"''',
        shell=True, capture_output=True,
    )


@pytest.fixture(autouse=True)
def clean_admin_follows():
    """Ensure admin user has no leftover follows before/after each test."""
    subprocess.run(
        f'''mongosh --quiet --eval "use('test_database'); db.follows.deleteMany({{user_id:'{ADMIN_USER_ID}'}});"''',
        shell=True, capture_output=True,
    )
    yield
    subprocess.run(
        f'''mongosh --quiet --eval "use('test_database'); db.follows.deleteMany({{user_id:'{ADMIN_USER_ID}'}});"''',
        shell=True, capture_output=True,
    )


class TestFollowEndpoints:
    def test_follow_requires_auth(self, anon_client):
        r = anon_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r.status_code == 401

    def test_unfollow_requires_auth(self, anon_client):
        r = anon_client.delete(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r.status_code == 401

    def test_my_follows_requires_auth(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/me/follows")
        assert r.status_code == 401

    def test_follow_nonexistent_celebrity(self, admin_client):
        r = admin_client.post(f"{BASE_URL}/api/celebrities/cel_does_not_exist/follow")
        assert r.status_code == 404

    def test_follow_returns_state_and_count(self, admin_client):
        # baseline
        base = admin_client.get(f"{BASE_URL}/api/celebrities/{SEED_CELEB}").json()
        baseline = base["followers_count"]

        r = admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r.status_code == 200
        data = r.json()
        assert data["is_following"] is True
        assert isinstance(data["followers_count"], int)
        assert data["followers_count"] == baseline + 1

    def test_follow_is_idempotent(self, admin_client):
        r1 = admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        c1 = r1.json()["followers_count"]
        r2 = admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r2.status_code == 200
        c2 = r2.json()["followers_count"]
        assert c1 == c2, f"follow not idempotent: {c1} -> {c2}"
        assert r2.json()["is_following"] is True

    def test_unfollow_decrements_and_state(self, admin_client):
        admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        before = admin_client.get(f"{BASE_URL}/api/celebrities/{SEED_CELEB}").json()["followers_count"]
        r = admin_client.delete(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r.status_code == 200
        data = r.json()
        assert data["is_following"] is False
        assert data["followers_count"] == before - 1

    def test_unfollow_idempotent_when_not_following(self, admin_client):
        # not currently following thanks to autouse cleanup
        r = admin_client.delete(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        assert r.status_code == 200
        assert r.json()["is_following"] is False

    def test_get_celebrity_includes_follow_fields(self, admin_client):
        # not following
        d1 = admin_client.get(f"{BASE_URL}/api/celebrities/{SEED_CELEB}").json()
        assert "followers_count" in d1
        assert "is_following" in d1
        assert d1["is_following"] is False
        # after follow
        admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        d2 = admin_client.get(f"{BASE_URL}/api/celebrities/{SEED_CELEB}").json()
        assert d2["is_following"] is True
        assert d2["followers_count"] == d1["followers_count"] + 1

    def test_list_celebrities_includes_follow_fields(self, admin_client):
        admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        items = admin_client.get(f"{BASE_URL}/api/celebrities").json()
        seed = next((c for c in items if c["id"] == SEED_CELEB), None)
        assert seed is not None
        assert "followers_count" in seed and isinstance(seed["followers_count"], int)
        assert "is_following" in seed
        assert seed["is_following"] is True

    def test_my_follows_returns_followed_in_recent_order(self, admin_client):
        # Create two TEST celebs, follow both, ensure most recent first
        c1 = admin_client.post(f"{BASE_URL}/api/celebrities", json={
            "name": "TEST_Follow_A", "headline": "A", "category": "Musician"
        }).json()
        c2 = admin_client.post(f"{BASE_URL}/api/celebrities", json={
            "name": "TEST_Follow_B", "headline": "B", "category": "Actor"
        }).json()
        try:
            admin_client.post(f"{BASE_URL}/api/celebrities/{c1['id']}/follow")
            time.sleep(1.1)  # ensure distinct created_at timestamps
            admin_client.post(f"{BASE_URL}/api/celebrities/{c2['id']}/follow")
            r = admin_client.get(f"{BASE_URL}/api/me/follows")
            assert r.status_code == 200
            ids = [c["id"] for c in r.json()]
            assert c2["id"] in ids and c1["id"] in ids
            # most-recent first
            assert ids.index(c2["id"]) < ids.index(c1["id"])
            # entries are full celeb docs with no _id
            for c in r.json():
                assert "_id" not in c
                assert "name" in c and "category" in c
        finally:
            admin_client.delete(f"{BASE_URL}/api/celebrities/{c1['id']}")
            admin_client.delete(f"{BASE_URL}/api/celebrities/{c2['id']}")

    def test_my_follows_empty(self, fresh_user):
        client, _, _ = fresh_user
        r = client.get(f"{BASE_URL}/api/me/follows")
        assert r.status_code == 200
        assert r.json() == []

    def test_delete_celebrity_cleans_up_follow_records(self, admin_client):
        # create celeb, follow it, delete, ensure follow record gone
        c = admin_client.post(f"{BASE_URL}/api/celebrities", json={
            "name": "TEST_Orphan", "headline": "x", "category": "Author"
        }).json()
        admin_client.post(f"{BASE_URL}/api/celebrities/{c['id']}/follow")
        # confirm follow exists in my_follows
        ids = [x["id"] for x in admin_client.get(f"{BASE_URL}/api/me/follows").json()]
        assert c["id"] in ids
        # delete celebrity
        r = admin_client.delete(f"{BASE_URL}/api/celebrities/{c['id']}")
        assert r.status_code == 200
        # query mongo directly to ensure no orphans
        proc = subprocess.run(
            f'''mongosh --quiet --eval "use('test_database'); print(db.follows.countDocuments({{celebrity_id:'{c['id']}'}}));"''',
            shell=True, capture_output=True, text=True,
        )
        assert "0" in proc.stdout.strip().splitlines()[-1]
        # also gone from my_follows
        ids_after = [x["id"] for x in admin_client.get(f"{BASE_URL}/api/me/follows").json()]
        assert c["id"] not in ids_after

    def test_follow_state_is_per_user(self, admin_client, fresh_user):
        client, _, _ = fresh_user
        # admin follows
        admin_client.post(f"{BASE_URL}/api/celebrities/{SEED_CELEB}/follow")
        # fresh user should NOT be marked as following
        d = client.get(f"{BASE_URL}/api/celebrities/{SEED_CELEB}").json()
        assert d["is_following"] is False
        assert d["followers_count"] >= 1
