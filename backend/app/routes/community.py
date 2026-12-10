# EduSync - Community routes
# Everyone logged in can read and post. Teacher can delete any post or comment.
# Student can delete only their own.

from datetime import datetime, timedelta
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User, UserRole
from app.models.community import Post, PostVote, PostComment

router = APIRouter(prefix="/community", tags=["Community"])


# ---------- shapes ----------
class PostIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    temp: bool = False            # True = disappears in 24h


class CommentIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class VoteIn(BaseModel):
    value: int = Field(ge=-1, le=1)   # 1 like, -1 dislike, 0 remove


def _is_teacher(user: User) -> bool:
    return user.role == UserRole.TEACHER


def _role_name(user: User) -> str:
    return "Teacher" if _is_teacher(user) else "Student"


def _build(db: Session, posts: List[Post], me: User) -> list:
    if not posts:
        return []
    ids = [p.id for p in posts]

    authors = {u.id: u for u in db.query(User).filter(User.id.in_({p.author_id for p in posts})).all()}

    likes = dict(db.query(PostVote.post_id, func.count(PostVote.id))
                 .filter(PostVote.post_id.in_(ids), PostVote.value == 1).group_by(PostVote.post_id).all())
    dislikes = dict(db.query(PostVote.post_id, func.count(PostVote.id))
                    .filter(PostVote.post_id.in_(ids), PostVote.value == -1).group_by(PostVote.post_id).all())
    mine = {v.post_id: v.value for v in db.query(PostVote).filter(PostVote.post_id.in_(ids), PostVote.user_id == me.id).all()}

    comments = db.query(PostComment).filter(PostComment.post_id.in_(ids)).order_by(PostComment.created_at.asc()).all()
    c_authors = {u.id: u for u in db.query(User).filter(User.id.in_({c.author_id for c in comments})).all()} if comments else {}
    by_post = {}
    for c in comments:
        a = c_authors.get(c.author_id)
        by_post.setdefault(c.post_id, []).append({
            "id": str(c.id),
            "author": a.full_name if a else "Unknown",
            "role": _role_name(a) if a else "Student",
            "text": c.text,
            "created_at": c.created_at.isoformat() + "Z",
            "can_delete": _is_teacher(me) or c.author_id == me.id,
        })

    out = []
    for p in posts:
        a = authors.get(p.author_id)
        out.append({
            "id": str(p.id),
            "author": a.full_name if a else "Unknown",
            "role": _role_name(a) if a else "Student",
            "text": p.text,
            "created_at": p.created_at.isoformat() + "Z",
            "expires_at": (p.expires_at.isoformat() + "Z") if p.expires_at else None,
            "likes": likes.get(p.id, 0),
            "dislikes": dislikes.get(p.id, 0),
            "my_vote": mine.get(p.id, 0),
            "comments": by_post.get(p.id, []),
            "can_delete": _is_teacher(me) or p.author_id == me.id,
        })
    return out


def _get_post(db: Session, post_id: UUID) -> Post:
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    return post


# ---------- routes ----------
@router.get("/posts")
def list_posts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    now = datetime.utcnow()
    posts = (
        db.query(Post)
        .filter((Post.expires_at.is_(None)) | (Post.expires_at > now))
        .order_by(Post.created_at.desc())
        .limit(100)
        .all()
    )
    return _build(db, posts, user)


@router.post("/posts", status_code=status.HTTP_201_CREATED)
def create_post(data: PostIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    text = data.text.strip()
    if not text:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Write something first")
    post = Post(
        author_id=user.id,
        text=text,
        expires_at=(datetime.utcnow() + timedelta(hours=24)) if data.temp else None,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _build(db, [post], user)[0]


@router.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(post_id: UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = _get_post(db, post_id)
    if not (_is_teacher(user) or post.author_id == user.id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can delete only your own posts")
    db.query(PostVote).filter(PostVote.post_id == post.id).delete()
    db.query(PostComment).filter(PostComment.post_id == post.id).delete()
    db.delete(post)
    db.commit()


@router.post("/posts/{post_id}/vote")
def vote_post(post_id: UUID, data: VoteIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = _get_post(db, post_id)
    row = db.query(PostVote).filter(PostVote.post_id == post.id, PostVote.user_id == user.id).first()
    if data.value == 0:
        if row:
            db.delete(row)
    elif row:
        row.value = data.value
    else:
        db.add(PostVote(post_id=post.id, user_id=user.id, value=data.value))
    db.commit()
    return _build(db, [post], user)[0]


@router.post("/posts/{post_id}/comments", status_code=status.HTTP_201_CREATED)
def add_comment(post_id: UUID, data: CommentIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = _get_post(db, post_id)
    text = data.text.strip()
    if not text:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Write a comment first")
    db.add(PostComment(post_id=post.id, author_id=user.id, text=text))
    db.commit()
    return _build(db, [post], user)[0]


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(comment_id: UUID, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = db.query(PostComment).filter(PostComment.id == comment_id).first()
    if not c:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    if not (_is_teacher(user) or c.author_id == user.id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can delete only your own comments")
    db.delete(c)
    db.commit()
