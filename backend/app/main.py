from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from app.core.database import Base, engine, test_connection
from app.core.migrate import ensure_assignment_columns
from app.routes import auth
from app.routes import announcements
from app.routes import timetable
from app.routes import assignments
from app.routes import ai_tutor
from app.routes import events
from app.routes import teacher
from app.routes import results
from app.routes import teacher_ai
from app.routes import community
from app.routes import updates
import app.models.campus_update
from app.models import community as community_models
import app.models.result

load_dotenv()

print("Testing database connection...")
test_connection()

# Make new tables (events, flags, marksheets...). Old tables stay untouched.
Base.metadata.create_all(bind=engine)
# Add new columns to old assignment tables (safe, runs every start).
ensure_assignment_columns(engine)

app = FastAPI(
    title="EduSync API",
    description="AI-Powered Student Education System Backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(announcements.router)
app.include_router(timetable.router)
app.include_router(assignments.router)
app.include_router(ai_tutor.router)
app.include_router(events.router)
app.include_router(teacher.router)
app.include_router(results.router)
app.include_router(teacher_ai.router)
app.include_router(community.router)
app.include_router(updates.router)
UPLOADS = Path(__file__).resolve().parents[1] / 'uploads'
UPLOADS.mkdir(exist_ok=True)
app.mount('/uploads', StaticFiles(directory=str(UPLOADS)), name='uploads')

@app.get("/")
def root():
    return {"message": "Welcome to EduSync API", "status": "running", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}
