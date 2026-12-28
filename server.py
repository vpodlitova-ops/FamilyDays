import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import sys
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "family_days_2027_bot"))

from db import (  # type: ignore
    BIG_MONTHS,
    add_wishlist_item,
    get_album_photos,
    get_big_options,
    get_plan,
    get_voters_for_option,
    get_wishlist,
    init_db,
    set_plan,
    toggle_big_vote,
)

load_dotenv(ROOT / "family_days_2027_bot" / ".env")

ADMIN_IDS = {int(x) for x in os.getenv("ADMIN_IDS", "").split(",") if x.strip().isdigit()}
ALLOWED_IDS = {int(x) for x in os.getenv("ALLOWED_IDS", "").split(",") if x.strip().isdigit()} | ADMIN_IDS

app = FastAPI(title="Family Days 2027 API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # На проде укажи свой https://<user>.github.io
    allow_methods=["*"],
    allow_headers=["*"],
)


class VoteIn(BaseModel):
    option_id: int
    user_id: int = 0


class WishIn(BaseModel):
    category: str
    title: str
    note: str | None = None
    user_id: int = 0


class PlanIn(BaseModel):
    month: int
    title: str
    datetime_str: str = ""
    user_id: int = 0


@app.on_event("startup")
def _startup() -> None:
    init_db()


def _check_user(user_id: int) -> None:
    if ALLOWED_IDS and user_id not in ALLOWED_IDS:
        raise HTTPException(status_code=403, detail="Forbidden")


@app.get("/api/state")
def get_state(x_telegram_init_data: str = Header(default="")):
    options_by_month = {}
    for m in BIG_MONTHS:
        opts = []
        for row in get_big_options(m):
            opts.append({
                "id": row["id"],
                "title": row["title"],
                "description": row["description"],
                "votes": len(get_voters_for_option(row["id"])),
            })
        options_by_month[m] = opts

    plans = {}
    for m in range(1, 13):
        p = get_plan(m)
        if p and p["title"]:
            plans[m] = {
                "title": p["title"],
                "datetime_str": p["datetime_str"],
                "has_ticket": bool(p["ticket_file_id"]),
            }

    return {
        "options_by_month": options_by_month,
        "plans": plans,
        "wishlist": {
            "movie": [dict(r) for r in get_wishlist("movie")],
            "restaurant": [dict(r) for r in get_wishlist("restaurant")],
        },
        "album": [dict(r) for r in get_album_photos(1)],
    }


@app.post("/api/vote")
def vote(payload: VoteIn):
    _check_user(payload.user_id)
    added = toggle_big_vote(payload.option_id, payload.user_id)
    return {"added": added}


@app.post("/api/wishlist")
def create_wish(payload: WishIn):
    _check_user(payload.user_id)
    add_wishlist_item(payload.category, payload.title, payload.note, None, payload.user_id)
    return {"ok": True}


@app.post("/api/admin/plan")
def admin_plan(payload: PlanIn):
    if ADMIN_IDS and payload.user_id not in ADMIN_IDS:
        raise HTTPException(status_code=403, detail="Admin only")
    set_plan(payload.month, payload.title, payload.datetime_str)
    return {"ok": True}
