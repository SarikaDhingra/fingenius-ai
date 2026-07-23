from typing import List, Optional

from pydantic import BaseModel


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []


class ChatSource(BaseModel):
    title: str
    snippet: str


class ChatResponse(BaseModel):
    reply: str
    sources: List[ChatSource] = []
    mode: str  # "llm" | "retrieval_only"
