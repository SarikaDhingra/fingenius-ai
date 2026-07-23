"""
RAG-based financial education chatbot.

Two modes, chosen automatically:

1. "llm" mode - if OPENAI_API_KEY is set and langchain/chromadb are
   installed, chunks the knowledge base with LangChain's text splitter,
   embeds and retrieves the most relevant chunks from a persistent Chroma
   vector store, and asks the LLM to answer *grounded in those chunks only*.

2. "retrieval_only" mode - zero-config fallback. Uses a plain TF-IDF search
   over the same knowledge base (scikit-learn, already a hard dependency)
   and returns the most relevant document's content directly, so the
   chatbot is useful even without any API key or vector DB running.

This means the feature is demoable immediately after `pip install -r
requirements.txt` in retrieval-only mode, and upgrades itself to full
LangChain + ChromaDB RAG once an API key is added - no code changes
required from the user.
"""
from __future__ import annotations

import glob
import os
from typing import List, Dict

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import settings

_KB_DIR = os.path.join(os.path.dirname(__file__), "knowledge_base")

# ---- Shared: load knowledge base docs ----
_docs_cache: List[Dict[str, str]] | None = None


def _load_docs() -> List[Dict[str, str]]:
    global _docs_cache
    if _docs_cache is not None:
        return _docs_cache

    docs = []
    for path in sorted(glob.glob(os.path.join(_KB_DIR, "*.md"))):
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        title = content.splitlines()[0].lstrip("#").strip() if content else os.path.basename(path)
        docs.append({"title": title, "content": content, "source": os.path.basename(path)})
    _docs_cache = docs
    return docs


# ---- Retrieval-only fallback (TF-IDF, no external deps) ----
_vectorizer: TfidfVectorizer | None = None
_doc_vectors = None


def _ensure_tfidf_index():
    global _vectorizer, _doc_vectors
    if _vectorizer is not None:
        return
    docs = _load_docs()
    _vectorizer = TfidfVectorizer(stop_words="english", max_features=4000)
    _doc_vectors = _vectorizer.fit_transform([d["content"] for d in docs])


def _retrieve(query: str, k: int = 2) -> List[Dict[str, str]]:
    _ensure_tfidf_index()
    docs = _load_docs()
    q_vec = _vectorizer.transform([query])
    sims = cosine_similarity(q_vec, _doc_vectors)[0]
    ranked_idx = sims.argsort()[::-1][:k]
    return [docs[i] for i in ranked_idx if sims[i] > 0.03]


def _snippet(content: str, length: int = 260) -> str:
    body = " ".join(content.splitlines()[1:]).strip()
    return (body[:length] + "...") if len(body) > length else body


def _snippet_chunk(content: str, length: int = 260) -> str:
    """Like _snippet, but for arbitrary text chunks (e.g. from Chroma) that
    don't necessarily start with a markdown header line."""
    body = " ".join(content.splitlines()).strip()
    return (body[:length] + "...") if len(body) > length else body


# ---- Public API ----

def is_llm_mode_available() -> bool:
    if not settings.OPENAI_API_KEY:
        return False
    try:
        import langchain_openai  # noqa: F401
        import chromadb  # noqa: F401
        return True
    except ImportError:
        return False


# ---- Chroma-backed retrieval, used only in LLM mode (needs an API key for
# embeddings anyway, so it's not part of the zero-config path) ----
_chroma_store = None


def _get_chroma_retriever():
    global _chroma_store
    if _chroma_store is not None:
        return _chroma_store

    from langchain_text_splitters import MarkdownTextSplitter
    from langchain_openai import OpenAIEmbeddings
    from langchain_community.vectorstores import Chroma
    from langchain_core.documents import Document

    docs = _load_docs()
    splitter = MarkdownTextSplitter(chunk_size=600, chunk_overlap=80)
    chunks: List[Document] = []
    for d in docs:
        for piece in splitter.split_text(d["content"]):
            chunks.append(Document(page_content=piece, metadata={"title": d["title"], "source": d["source"]}))

    embeddings = OpenAIEmbeddings(api_key=settings.OPENAI_API_KEY)
    _chroma_store = Chroma.from_documents(
        chunks, embeddings, persist_directory=settings.CHROMA_PERSIST_DIR,
        collection_name="fingenius_knowledge_base",
    )
    return _chroma_store


def _retrieve_chroma(query: str, k: int = 3) -> List[Dict[str, str]]:
    store = _get_chroma_retriever()
    results = store.similarity_search(query, k=k)
    seen_titles = set()
    out = []
    for r in results:
        title = r.metadata.get("title", "Untitled")
        out.append({"title": title, "content": r.page_content, "source": r.metadata.get("source", "")})
        seen_titles.add(title)
    return out


def answer_question(message: str, history: List[Dict[str, str]] | None = None) -> Dict:
    if is_llm_mode_available():
        try:
            return _answer_with_llm(message, history or [])
        except Exception:
            pass  # graceful degrade to retrieval-only on any runtime failure

    return _answer_retrieval_only(message)


def _answer_retrieval_only(message: str) -> Dict:
    matches = _retrieve(message, k=2)
    if not matches:
        return {
            "reply": (
                "I couldn't find anything specific to that in the financial "
                "education library yet. Try asking about budgeting, emergency "
                "funds, SIPs, mutual funds vs ETFs, fixed deposits, or credit "
                "score factors."
            ),
            "sources": [],
            "mode": "retrieval_only",
        }

    lead = matches[0]
    reply = f"Based on \"{lead['title']}\" in the financial education library:\n\n{_snippet(lead['content'], 500)}"
    if len(matches) > 1:
        reply += f"\n\nRelated topic you might find useful: \"{matches[1]['title']}\"."
    reply += "\n\nThis is general financial education, not personalized financial advice."

    sources = [{"title": d["title"], "snippet": _snippet(d["content"])} for d in matches]
    return {"reply": reply, "sources": sources, "mode": "retrieval_only"}


def _answer_with_llm(message: str, history: List[Dict[str, str]]) -> Dict:
    from langchain_openai import ChatOpenAI

    matches = _retrieve_chroma(message, k=4)
    context = "\n\n---\n\n".join(f"# {d['title']}\n{d['content']}" for d in matches) or "No matching documents found."

    system_prompt = (
        "You are FinGenius, a financial education assistant. Answer the "
        "user's question using ONLY the CONTEXT documents below. If the "
        "context doesn't cover it, say so plainly instead of guessing. "
        "Keep answers concise and practical. Always make clear this is "
        "general education, not personalized financial, investment, tax, "
        "or legal advice.\n\nCONTEXT:\n" + context
    )

    llm = ChatOpenAI(model=settings.LLM_MODEL, api_key=settings.OPENAI_API_KEY, temperature=0.3)
    messages = [{"role": "system", "content": system_prompt}]
    for turn in history[-6:]:
        messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": message})

    result = llm.invoke(messages)
    seen = set()
    sources = []
    for d in matches:
        if d["title"] not in seen:
            sources.append({"title": d["title"], "snippet": _snippet_chunk(d["content"])})
            seen.add(d["title"])
    return {"reply": result.content, "sources": sources, "mode": "llm"}
