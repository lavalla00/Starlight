from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Form, Query, Header, Cookie
from fastapi.responses import Response as FastResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import requests as http_requests
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = os.environ.get("APP_NAME", "starlight")
ADMIN_EMAILS = [e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()]

STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
AUTH_SESSION_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

storage_key = None

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = http_requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key

def put_object(path: str, data: bytes, content_type: str):
    key = init_storage()
    resp = http_requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = http_requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60,
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============= MODELS =============
def now_iso():
    return datetime.now(timezone.utc).isoformat()

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    is_admin: bool = False
    bio: Optional[str] = ""
    headline: Optional[str] = ""
    avatar_path: Optional[str] = None
    banner_path: Optional[str] = None
    created_at: str

class Concert(BaseModel):
    id: str
    date: str  # ISO date
    venue: str
    city: str
    country: str
    ticket_url: Optional[str] = None

class CareerItem(BaseModel):
    id: str
    title: str
    year: Optional[str] = None
    description: Optional[str] = ""

class Celebrity(BaseModel):
    id: str
    name: str
    headline: str
    category: str  # Musician, Actor, Athlete, etc.
    nationality: Optional[str] = ""
    born: Optional[str] = ""
    debut_year: Optional[str] = ""
    biography: str = ""
    avatar_path: Optional[str] = None
    banner_path: Optional[str] = None
    works: List[dict] = []        # discography/filmography {title, year, type, cover_path}
    career: List[dict] = []        # career highlights
    awards: List[str] = []
    concerts: List[dict] = []      # concert dates
    created_by: str
    created_at: str
    updated_at: str

class ModeratorUpdate(BaseModel):
    id: str
    title: str
    body: str
    image_path: Optional[str] = None
    author_id: str
    author_name: str
    created_at: str


# ============= AUTH HELPER =============
async def get_current_user(request: Request) -> Optional[dict]:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization") or request.headers.get("authorization")
        if auth and auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if not token:
        return None
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        return None
    expires_at = session.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at and expires_at < datetime.now(timezone.utc):
        return None
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    return user

async def require_user(request: Request) -> dict:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

async def require_admin(request: Request) -> dict:
    user = await require_user(request)
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin only")
    return user


# ============= AUTH ROUTES =============
class SessionExchange(BaseModel):
    session_id: str

@api_router.post("/auth/session")
async def auth_session(payload: SessionExchange, response: Response):
    try:
        r = http_requests.get(
            AUTH_SESSION_URL,
            headers={"X-Session-ID": payload.session_id},
            timeout=20,
        )
        r.raise_for_status()
        data = r.json()
    except Exception as e:
        logger.error(f"Auth session exchange failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid session_id")

    email = data["email"].lower()
    name = data["name"]
    picture = data.get("picture")
    session_token = data["session_token"]

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    user_count = await db.users.count_documents({})
    if existing:
        user_id = existing["user_id"]
        # promote if matches admin list
        if email in ADMIN_EMAILS and not existing.get("is_admin"):
            await db.users.update_one({"user_id": user_id}, {"$set": {"is_admin": True}})
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        is_admin = (email in ADMIN_EMAILS) or (user_count == 0)  # first ever user is admin
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "is_admin": is_admin,
            "bio": "",
            "headline": "",
            "avatar_path": None,
            "banner_path": None,
            "created_at": now_iso(),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user_id,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": user, "session_token": session_token}

@api_router.get("/auth/me")
async def auth_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ============= USER PROFILE =============
class Address(BaseModel):
    city: Optional[str] = ""
    region: Optional[str] = ""
    country: Optional[str] = ""

class UserUpdate(BaseModel):
    headline: Optional[str] = None
    bio: Optional[str] = None
    avatar_path: Optional[str] = None
    banner_path: Optional[str] = None
    address: Optional[Address] = None

@api_router.patch("/users/me")
async def update_me(payload: UserUpdate, request: Request):
    user = await require_user(request)
    raw = payload.model_dump()
    updates = {}
    for k, v in raw.items():
        if v is None:
            continue
        if k == "address":
            # Drop empty subfields so we don't overwrite with blanks
            updates["address"] = {
                "city": v.get("city") or "",
                "region": v.get("region") or "",
                "country": v.get("country") or "",
            }
        else:
            updates[k] = v
    if updates:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": updates})
    fresh = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return fresh


# ============= CELEBRITIES =============
GENRES = ["Pop", "Rock", "Hip-Hop", "R&B", "Country", "Jazz", "Electronic", "Classical"]

class CelebrityCreate(BaseModel):
    name: str
    headline: str
    category: str
    nationality: Optional[str] = ""
    born: Optional[str] = ""
    debut_year: Optional[str] = ""
    biography: Optional[str] = ""
    avatar_path: Optional[str] = None
    banner_path: Optional[str] = None
    awards: Optional[List[str]] = []
    works: Optional[List[dict]] = []
    career: Optional[List[dict]] = []
    genres: Optional[dict] = {}  # {"Pop": 80, "Rock": 30, ...} values 0..100
    gender: Optional[str] = ""    # "male" | "female" | "non-binary" | "" (unspecified)

class CelebrityUpdate(BaseModel):
    name: Optional[str] = None
    headline: Optional[str] = None
    category: Optional[str] = None
    nationality: Optional[str] = None
    born: Optional[str] = None
    debut_year: Optional[str] = None
    biography: Optional[str] = None
    avatar_path: Optional[str] = None
    banner_path: Optional[str] = None
    awards: Optional[List[str]] = None
    works: Optional[List[dict]] = None
    career: Optional[List[dict]] = None
    genres: Optional[dict] = None
    gender: Optional[str] = None

@api_router.get("/celebrities")
async def list_celebrities(
    request: Request,
    q: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
):
    user = await require_user(request)
    query = {}
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    if category:
        query["category"] = category
    if gender and gender.lower() in ("male", "female", "non-binary"):
        query["gender"] = gender.lower()
    cursor = db.celebrities.find(query, {"_id": 0}).sort("created_at", -1)
    items = await cursor.to_list(500)
    my_follows = {
        f["celebrity_id"]
        async for f in db.follows.find({"user_id": user["user_id"]}, {"_id": 0, "celebrity_id": 1})
    }
    for c in items:
        c["followers_count"] = await db.follows.count_documents({"celebrity_id": c["id"]})
        c["is_following"] = c["id"] in my_follows
    return items

@api_router.get("/celebrities/{cid}")
async def get_celebrity(cid: str, request: Request):
    user = await require_user(request)
    doc = await db.celebrities.find_one({"id": cid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Celebrity not found")
    doc["followers_count"] = await db.follows.count_documents({"celebrity_id": cid})
    doc["is_following"] = (
        await db.follows.count_documents({"celebrity_id": cid, "user_id": user["user_id"]}) > 0
    )
    return doc

@api_router.post("/celebrities")
async def create_celebrity(payload: CelebrityCreate, request: Request):
    admin = await require_admin(request)
    cid = f"cel_{uuid.uuid4().hex[:12]}"
    doc = {
        "id": cid,
        **payload.model_dump(),
        "concerts": [],
        "created_by": admin["user_id"],
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    await db.celebrities.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.patch("/celebrities/{cid}")
async def update_celebrity(cid: str, payload: CelebrityUpdate, request: Request):
    await require_admin(request)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = now_iso()
    result = await db.celebrities.update_one({"id": cid}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.celebrities.find_one({"id": cid}, {"_id": 0})

@api_router.delete("/celebrities/{cid}")
async def delete_celebrity(cid: str, request: Request):
    await require_admin(request)
    await db.celebrities.delete_one({"id": cid})
    await db.follows.delete_many({"celebrity_id": cid})
    return {"ok": True}


# ============= FOLLOWS =============
@api_router.post("/celebrities/{cid}/follow")
async def follow_celebrity(cid: str, request: Request):
    user = await require_user(request)
    celeb = await db.celebrities.find_one({"id": cid}, {"_id": 0, "id": 1})
    if not celeb:
        raise HTTPException(404, "Celebrity not found")
    await db.follows.update_one(
        {"user_id": user["user_id"], "celebrity_id": cid},
        {"$setOnInsert": {
            "user_id": user["user_id"],
            "celebrity_id": cid,
            "created_at": now_iso(),
        }},
        upsert=True,
    )
    count = await db.follows.count_documents({"celebrity_id": cid})
    return {"is_following": True, "followers_count": count}

@api_router.delete("/celebrities/{cid}/follow")
async def unfollow_celebrity(cid: str, request: Request):
    user = await require_user(request)
    await db.follows.delete_one({"user_id": user["user_id"], "celebrity_id": cid})
    count = await db.follows.count_documents({"celebrity_id": cid})
    return {"is_following": False, "followers_count": count}

@api_router.get("/me/follows")
async def my_follows(request: Request):
    user = await require_user(request)
    follow_docs = await db.follows.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    cids = [f["celebrity_id"] for f in follow_docs]
    if not cids:
        return []
    celebs = await db.celebrities.find({"id": {"$in": cids}}, {"_id": 0}).to_list(500)
    # preserve follow order
    by_id = {c["id"]: c for c in celebs}
    return [by_id[cid] for cid in cids if cid in by_id]


# ============= META =============
@api_router.get("/genres")
async def genres():
    return GENRES


# ============= NEAR ME =============
COUNTRY_GROUPS = [
    {"us", "usa", "u.s.", "u.s.a.", "united states", "united states of america", "america", "american"},
    {"uk", "gb", "u.k.", "united kingdom", "britain", "great britain", "british", "england", "english", "scotland", "scottish", "wales", "welsh", "northern ireland"},
    {"canada", "ca", "canadian"},
    {"france", "fr", "french"},
    {"germany", "de", "german"},
    {"spain", "es", "spanish"},
    {"italy", "it", "italian"},
    {"japan", "jp", "japanese"},
    {"china", "cn", "chinese"},
    {"india", "in", "indian"},
    {"australia", "au", "australian"},
    {"brazil", "br", "brazilian"},
    {"mexico", "mx", "mexican"},
    {"south korea", "korea", "kr", "korean"},
    {"netherlands", "nl", "dutch", "holland"},
    {"ireland", "ie", "irish"},
    {"sweden", "se", "swedish"},
    {"norway", "no", "norwegian"},
]

def _country_token(s: Optional[str]) -> Optional[str]:
    s = (s or "").strip().lower()
    if not s:
        return None
    for group in COUNTRY_GROUPS:
        if s in group:
            return sorted(group)[0]
        for tok in group:
            if tok and (tok in s or s in tok):
                return sorted(group)[0]
    return s

@api_router.get("/me/nearby")
async def celebrities_near_me(request: Request):
    user = await require_user(request)
    addr = (user.get("address") or {})
    user_country_token = _country_token(addr.get("country"))
    user_city = (addr.get("city") or "").strip().lower()
    if not user_country_token and not user_city:
        return {"address": addr, "nationality_matches": [], "concert_matches": []}

    cursor = db.celebrities.find({}, {"_id": 0})
    nationality_matches = []
    concert_matches = []
    async for c in cursor:
        nat_token = _country_token(c.get("nationality"))
        born_token = _country_token(c.get("born"))
        if user_country_token and (nat_token == user_country_token or born_token == user_country_token):
            nationality_matches.append(c)
        for concert in (c.get("concerts") or []):
            con_city = (concert.get("city") or "").strip().lower()
            con_country_token = _country_token(concert.get("country"))
            city_match = bool(user_city and con_city and (user_city == con_city or user_city in con_city or con_city in user_city))
            country_match = bool(user_country_token and con_country_token and user_country_token == con_country_token)
            if city_match or country_match:
                concert_matches.append({
                    "celebrity_id": c["id"],
                    "celebrity_name": c["name"],
                    "celebrity_avatar": c.get("avatar_path"),
                    **concert,
                })
                break  # one row per celebrity is enough
    concert_matches.sort(key=lambda x: x.get("date", ""))
    return {
        "address": addr,
        "nationality_matches": nationality_matches[:12],
        "concert_matches": concert_matches[:12],
    }


# ============= COMPARE =============
@api_router.get("/compare")
async def compare(request: Request, ids: str = ""):
    await require_user(request)
    id_list = [i.strip() for i in (ids or "").split(",") if i.strip()]
    if len(id_list) < 2:
        raise HTTPException(400, "Provide at least 2 ids in ?ids=a,b")
    if len(id_list) > 4:
        raise HTTPException(400, "Compare up to 4 celebrities at a time")
    celebs = await db.celebrities.find({"id": {"$in": id_list}}, {"_id": 0}).to_list(10)
    by_id = {c["id"]: c for c in celebs}
    ordered = [by_id[i] for i in id_list if i in by_id]
    if len(ordered) != len(id_list):
        raise HTTPException(404, "One or more celebrities not found")
    # Build chart-ready data: [{genre, "<celeb_id>": value, ...}]
    chart = []
    for g in GENRES:
        row = {"genre": g}
        for c in ordered:
            row[c["id"]] = int((c.get("genres") or {}).get(g, 0) or 0)
        chart.append(row)
    return {"celebrities": ordered, "chart": chart, "genres": GENRES}


# ============= CONCERTS =============
class ConcertCreate(BaseModel):
    date: str
    venue: str
    city: str
    country: str
    ticket_url: Optional[str] = ""

@api_router.post("/celebrities/{cid}/concerts")
async def add_concert(cid: str, payload: ConcertCreate, request: Request):
    await require_admin(request)
    celeb = await db.celebrities.find_one({"id": cid}, {"_id": 0})
    if not celeb:
        raise HTTPException(404, "Celebrity not found")
    concert = {"id": f"con_{uuid.uuid4().hex[:10]}", **payload.model_dump()}
    await db.celebrities.update_one({"id": cid}, {"$push": {"concerts": concert}})
    return concert

class ConcertUpdate(BaseModel):
    date: Optional[str] = None
    venue: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    ticket_url: Optional[str] = None

@api_router.patch("/celebrities/{cid}/concerts/{con_id}")
async def update_concert(cid: str, con_id: str, payload: ConcertUpdate, request: Request):
    await require_admin(request)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update")
    set_fields = {f"concerts.$.{k}": v for k, v in updates.items()}
    result = await db.celebrities.update_one(
        {"id": cid, "concerts.id": con_id},
        {"$set": set_fields},
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Concert not found")
    celeb = await db.celebrities.find_one({"id": cid}, {"_id": 0})
    concert = next((c for c in celeb.get("concerts", []) if c["id"] == con_id), None)
    return concert

@api_router.delete("/celebrities/{cid}/concerts/{con_id}")
async def delete_concert(cid: str, con_id: str, request: Request):
    await require_admin(request)
    await db.celebrities.update_one({"id": cid}, {"$pull": {"concerts": {"id": con_id}}})
    return {"ok": True}

@api_router.get("/concerts")
async def all_concerts(request: Request):
    await require_user(request)
    cursor = db.celebrities.find({}, {"_id": 0, "id": 1, "name": 1, "concerts": 1, "avatar_path": 1})
    all_items = []
    async for c in cursor:
        for concert in c.get("concerts", []):
            all_items.append({
                **concert,
                "celebrity_id": c["id"],
                "celebrity_name": c["name"],
                "celebrity_avatar": c.get("avatar_path"),
            })
    all_items.sort(key=lambda x: x.get("date", ""))
    return all_items


# ============= MODERATOR UPDATES =============
class UpdateCreate(BaseModel):
    title: str
    body: str
    image_path: Optional[str] = None

@api_router.get("/updates")
async def list_updates(request: Request):
    await require_user(request)
    cursor = db.moderator_updates.find({}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(100)

@api_router.post("/updates")
async def create_update(payload: UpdateCreate, request: Request):
    admin = await require_admin(request)
    doc = {
        "id": f"upd_{uuid.uuid4().hex[:10]}",
        **payload.model_dump(),
        "author_id": admin["user_id"],
        "author_name": admin["name"],
        "created_at": now_iso(),
    }
    await db.moderator_updates.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.delete("/updates/{uid}")
async def delete_update(uid: str, request: Request):
    await require_admin(request)
    await db.moderator_updates.delete_one({"id": uid})
    return {"ok": True}


# ============= UPLOADS =============
MIME = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp",
}

@api_router.post("/upload")
async def upload_file(request: Request, file: UploadFile = File(...)):
    user = await require_user(request)
    ext = (file.filename or "bin").rsplit(".", 1)[-1].lower()
    content_type = MIME.get(ext, file.content_type or "application/octet-stream")
    path = f"{APP_NAME}/uploads/{user['user_id']}/{uuid.uuid4().hex}.{ext}"
    data = await file.read()
    result = put_object(path, data, content_type)
    await db.files.insert_one({
        "id": str(uuid.uuid4()),
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "uploaded_by": user["user_id"],
        "created_at": now_iso(),
    })
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}

@api_router.get("/files/{path:path}")
async def serve_file(path: str, request: Request, auth: Optional[str] = Query(None)):
    # Allow auth via cookie, Authorization header, or ?auth= query param
    if not (request.cookies.get("session_token") or request.headers.get("Authorization") or auth):
        raise HTTPException(401, "Not authenticated")
    # If auth query provided, bypass header check by treating it as bearer
    token = request.cookies.get("session_token")
    if not token:
        ah = request.headers.get("Authorization", "")
        if ah.lower().startswith("bearer "):
            token = ah.split(" ", 1)[1].strip()
    if not token:
        token = auth
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(401, "Not authenticated")
    record = await db.files.find_one({"storage_path": path, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(404, "File not found")
    data, ct = get_object(path)
    return FastResponse(content=data, media_type=record.get("content_type", ct))


# ============= STARTUP =============
@app.on_event("startup")
async def on_startup():
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
