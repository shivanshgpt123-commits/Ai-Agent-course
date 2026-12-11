import dotenv
dotenv.load_dotenv()
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from agents import Runner, SQLiteSession

from nutrition_agent import nutrition_agent, exa_search_mcp


@asynccontextmanager
async def lifespan(app: FastAPI):
    await exa_search_mcp.connect()
    yield


app = FastAPI(
    title="Breakfast Advisor API",
    description="AI-powered breakfast and nutrition assistant",
    version="1.0.0",
    lifespan=lifespan,
)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    session_id: str = Field(min_length=1, max_length=100)


@app.get("/")
async def home():
    return {"message": "Breakfast Advisor API is running!"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.post("/api/chat")
async def chat(request: ChatRequest):
    try:
        session = SQLiteSession(request.session_id)

        result = await Runner.run(
            nutrition_agent,
            request.message,
            session=session,
        )

        return {
            "session_id": request.session_id,
            "response": result.final_output,
        }

    except Exception as error:
        print(f"API error: {error}")
        raise HTTPException(
            status_code=500,
            detail="Something went wrong. Please try again.",
        )
