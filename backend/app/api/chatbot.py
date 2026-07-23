from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse, ChatSource
from app.rag.engine import answer_question

router = APIRouter(prefix="/chatbot", tags=["chatbot"])


@router.post("/ask", response_model=ChatResponse)
def ask(payload: ChatRequest, current_user: User = Depends(get_current_user)):
    history = [{"role": m.role, "content": m.content} for m in payload.history]
    result = answer_question(payload.message, history)
    return ChatResponse(
        reply=result["reply"],
        sources=[ChatSource(**s) for s in result["sources"]],
        mode=result["mode"],
    )


@router.get("/suggested-questions")
def suggested_questions():
    return {
        "questions": [
            "How can I reduce my monthly expenses?",
            "What is an emergency fund?",
            "How do SIPs work?",
            "What's the difference between mutual funds and ETFs?",
            "What factors affect my credit score?",
            "How much should I keep in an emergency fund?",
        ]
    }
