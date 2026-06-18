"""End-to-end backend tests for the Starlight celebrity directory app."""
import io
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://profile-stars.preview.emergentagent.com").rstrip("/")
ADMIN_TOKEN = "sess_test_1781810555498"
ADMIN_USER_ID = "admin_test_1781810555498"

# --- Fixtures -----------------------------------------------------------------

@pytest.fixture(scope="session")
def admin_client():
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {ADMIN_TOKEN}"})
    return s

@pytest.fixture(scope="session")
def anon_client():
    return requests.Session()

@pytest.fixture(scope="session")
def non_admin_session():
    """Seed a non-admin user + session directly via MongoDB."""
    import subprocess, json
    ts = int(time.time() * 1000)
    user_id = f"nonadmin_test_{ts}"
    token = f"sess_nonadmin_{ts}"
    cmd = f'''mongosh --quiet --eval "
use('test_database');
db.users.insertOne({{user_id:'{user_id}',email:'nonadmin.test+{ts}@starlight.test',name:'Regular User',picture:null,is_admin:false,bio:'',headline:'',avatar_path:null,banner_path:null,created_at:new Date().toISOString()}});
db.user_sessions.insertOne({{user_id:'{user_id}',session_token:'{token}',expires_at:new Date(Date.now()+7*24*60*60*1000),created_at:new Date()}});
"'''
    subprocess.run(cmd, shell=True, capture_output=True, check=True)
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {token}"})
    yield s, user_id, token
    # cleanup
    subprocess.run(
        f'''mongosh --quiet --eval "use('test_database'); db.users.deleteOne({{user_id:'{user_id}'}}); db.user_sessions.deleteOne({{session_token:'{token}'}});"''',
        shell=True, capture_output=True,
    )


# --- Auth ---------------------------------------------------------------------
class TestAuth:
    def test_auth_me_with_bearer(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        data = r.json()
        assert data["user_id"] == ADMIN_USER_ID
        assert data["is_admin"] is True
        assert data["email"].endswith("@starlight.test")

    def test_auth_me_unauthenticated(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_auth_me_invalid_token(self):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": "Bearer bogus_xxx"})
        assert r.status_code == 401


# --- Celebrities --------------------------------------------------------------
class TestCelebrities:
    seed_id = "cel_fa0f4bf8408c"

    def test_list_celebrities_requires_auth(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/celebrities")
        assert r.status_code == 401

    def test_list_celebrities(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/celebrities")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert any(c["id"] == self.seed_id for c in data)

    def test_get_celebrity(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/celebrities/{self.seed_id}")
        assert r.status_code == 200
        data = r.json()
        assert data["name"] == "Aria Vance"
        assert "_id" not in data
        assert any(con["venue"] == "Royal Albert Hall" for con in data.get("concerts", []))

    def test_get_celebrity_404(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/celebrities/cel_does_not_exist")
        assert r.status_code == 404

    def test_create_celebrity_admin(self, admin_client):
        payload = {
            "name": "TEST_Celeb",
            "headline": "Test headline",
            "category": "Musician",
            "biography": "A test bio.",
        }
        r = admin_client.post(f"{BASE_URL}/api/celebrities", json=payload)
        assert r.status_code == 200
        c = r.json()
        assert c["name"] == "TEST_Celeb"
        assert c["id"].startswith("cel_")
        cid = c["id"]
        # verify persistence
        r2 = admin_client.get(f"{BASE_URL}/api/celebrities/{cid}")
        assert r2.status_code == 200
        # patch
        r3 = admin_client.patch(f"{BASE_URL}/api/celebrities/{cid}", json={"headline": "Updated"})
        assert r3.status_code == 200
        assert r3.json()["headline"] == "Updated"
        # delete
        r4 = admin_client.delete(f"{BASE_URL}/api/celebrities/{cid}")
        assert r4.status_code == 200
        # verify gone
        r5 = admin_client.get(f"{BASE_URL}/api/celebrities/{cid}")
        assert r5.status_code == 404

    def test_create_celebrity_forbidden_for_non_admin(self, non_admin_session):
        client, _, _ = non_admin_session
        r = client.post(f"{BASE_URL}/api/celebrities", json={
            "name": "TEST_x", "headline": "x", "category": "Musician"
        })
        assert r.status_code == 403

    def test_create_celebrity_unauthenticated(self, anon_client):
        r = anon_client.post(f"{BASE_URL}/api/celebrities", json={
            "name": "TEST_x", "headline": "x", "category": "Musician"
        })
        assert r.status_code == 401


# --- Concerts -----------------------------------------------------------------
class TestConcerts:
    seed_id = "cel_fa0f4bf8408c"

    def test_list_all_concerts(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/concerts")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert any(c.get("venue") == "Royal Albert Hall" for c in data)

    def test_add_and_delete_concert_admin(self, admin_client):
        payload = {"date": "2027-01-01", "venue": "TEST_Venue", "city": "Paris", "country": "FR"}
        r = admin_client.post(f"{BASE_URL}/api/celebrities/{self.seed_id}/concerts", json=payload)
        assert r.status_code == 200
        con = r.json()
        assert con["venue"] == "TEST_Venue"
        con_id = con["id"]
        # verify persistence on celeb
        r2 = admin_client.get(f"{BASE_URL}/api/celebrities/{self.seed_id}")
        assert any(c["id"] == con_id for c in r2.json()["concerts"])
        # delete
        r3 = admin_client.delete(f"{BASE_URL}/api/celebrities/{self.seed_id}/concerts/{con_id}")
        assert r3.status_code == 200
        r4 = admin_client.get(f"{BASE_URL}/api/celebrities/{self.seed_id}")
        assert not any(c["id"] == con_id for c in r4.json()["concerts"])

    def test_add_concert_forbidden_non_admin(self, non_admin_session):
        client, _, _ = non_admin_session
        r = client.post(f"{BASE_URL}/api/celebrities/{self.seed_id}/concerts", json={
            "date": "2027-02-02", "venue": "x", "city": "x", "country": "x"
        })
        assert r.status_code == 403

    def test_delete_concert_forbidden_non_admin(self, non_admin_session):
        client, _, _ = non_admin_session
        r = client.delete(f"{BASE_URL}/api/celebrities/{self.seed_id}/concerts/con_fake")
        assert r.status_code == 403


# --- Updates ------------------------------------------------------------------
class TestUpdates:
    def test_list_updates(self, admin_client):
        r = admin_client.get(f"{BASE_URL}/api/updates")
        assert r.status_code == 200
        assert any(u["title"] == "Welcome to Starlight" for u in r.json())

    def test_create_and_delete_update_admin(self, admin_client):
        r = admin_client.post(f"{BASE_URL}/api/updates", json={"title": "TEST_Update", "body": "test body"})
        assert r.status_code == 200
        uid = r.json()["id"]
        assert r.json()["author_name"]  # populated from admin
        # delete
        r2 = admin_client.delete(f"{BASE_URL}/api/updates/{uid}")
        assert r2.status_code == 200
        # verify gone
        r3 = admin_client.get(f"{BASE_URL}/api/updates")
        assert not any(u["id"] == uid for u in r3.json())

    def test_create_update_forbidden_non_admin(self, non_admin_session):
        client, _, _ = non_admin_session
        r = client.post(f"{BASE_URL}/api/updates", json={"title": "x", "body": "x"})
        assert r.status_code == 403

    def test_list_updates_unauth(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/updates")
        assert r.status_code == 401


# --- User profile -------------------------------------------------------------
class TestUserProfile:
    def test_patch_me(self, admin_client):
        r = admin_client.patch(f"{BASE_URL}/api/users/me", json={"headline": "Editor in chief", "bio": "Lover of music."})
        assert r.status_code == 200
        data = r.json()
        assert data["headline"] == "Editor in chief"
        assert data["bio"] == "Lover of music."
        # verify via auth/me
        r2 = admin_client.get(f"{BASE_URL}/api/auth/me")
        assert r2.json()["headline"] == "Editor in chief"

    def test_patch_me_unauth(self, anon_client):
        r = anon_client.patch(f"{BASE_URL}/api/users/me", json={"headline": "x"})
        assert r.status_code == 401


# --- Uploads & file serving ---------------------------------------------------
PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    b"\x00\x00\x00\rIDATx\x9cc\xf8\xcf\xc0\x00\x00\x00\x03\x00\x01\x5b\xb3\x9f\xfa\x00\x00\x00\x00IEND\xaeB`\x82"
)

class TestUploads:
    uploaded_path = None

    def test_upload_image(self, admin_client):
        files = {"file": ("test.png", io.BytesIO(PNG_BYTES), "image/png")}
        r = admin_client.post(f"{BASE_URL}/api/upload", files=files)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "path" in data and "url" in data
        TestUploads.uploaded_path = data["path"]

    def test_serve_file_authenticated(self, admin_client):
        assert TestUploads.uploaded_path, "upload must run first"
        r = admin_client.get(f"{BASE_URL}/api/files/{TestUploads.uploaded_path}")
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("image/")

    def test_serve_file_unauth(self, anon_client):
        assert TestUploads.uploaded_path
        r = anon_client.get(f"{BASE_URL}/api/files/{TestUploads.uploaded_path}")
        assert r.status_code == 401

    def test_upload_unauth(self, anon_client):
        files = {"file": ("test.png", io.BytesIO(PNG_BYTES), "image/png")}
        r = anon_client.post(f"{BASE_URL}/api/upload", files=files)
        assert r.status_code == 401


# --- Logout -------------------------------------------------------------------
class TestLogout:
    def test_logout_revokes_token(self):
        # seed a one-off session
        import subprocess
        ts = int(time.time() * 1000)
        uid = f"logout_test_{ts}"
        tok = f"sess_logout_{ts}"
        subprocess.run(
            f'''mongosh --quiet --eval "use('test_database'); db.users.insertOne({{user_id:'{uid}',email:'l+{ts}@x.test',name:'L',is_admin:false,created_at:new Date().toISOString()}}); db.user_sessions.insertOne({{user_id:'{uid}',session_token:'{tok}',expires_at:new Date(Date.now()+86400000),created_at:new Date()}});"''',
            shell=True, capture_output=True, check=True,
        )
        h = {"Authorization": f"Bearer {tok}"}
        r1 = requests.get(f"{BASE_URL}/api/auth/me", headers=h)
        assert r1.status_code == 200
        r2 = requests.post(f"{BASE_URL}/api/auth/logout", headers=h)
        assert r2.status_code == 200
        r3 = requests.get(f"{BASE_URL}/api/auth/me", headers=h)
        assert r3.status_code == 401
        # cleanup
        subprocess.run(
            f'''mongosh --quiet --eval "use('test_database'); db.users.deleteOne({{user_id:'{uid}'}});"''',
            shell=True, capture_output=True,
        )
