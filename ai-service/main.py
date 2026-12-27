from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException
from google import genai
from pydantic import BaseModel, Field

app = FastAPI(title="FinStream AI Service", version="1.0.0")

DEFAULT_MODELS = ("gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash")


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)
    geminiApiKey: str = Field(..., min_length=10)
    accountSummary: Dict[str, Any]
    recentTransactions: List[Dict[str, Any]] = []


class ChatResponse(BaseModel):
    reply: str
    model: str


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest) -> ChatResponse:
    api_key = req.geminiApiKey.strip()
    if not api_key:
        raise HTTPException(status_code=400, detail="Gemini API key is required.")

    tx_lines = []
    for t in req.recentTransactions[:30]:
        tx_lines.append(
            f"- {t.get('createdAt', '')} | {t.get('direction', '')} | "
            f"INR {t.get('amount', 0)} | {t.get('category', '')} | "
            f"{t.get('status', '')} | {t.get('description', '')}"
        )

    tx_block = "\n".join(tx_lines) if tx_lines else "No recent transactions recorded."

    prompt = f"""You are FinStream AI, a helpful and concise personal netbanking assistant.
Answer the customer's question using ONLY the verified account data below.
Do not invent transactions or balances. Format Indian Rupee amounts clearly with ₹.
Keep responses concise (3-6 sentences or short bullet points).

ACCOUNT SUMMARY:
- Holder: {req.accountSummary.get('customerName', 'Customer')}
- Account Number: {req.accountSummary.get('accountNumber', 'N/A')}
- Balance: ₹{req.accountSummary.get('balance', 0)} ({req.accountSummary.get('currency', 'INR')})
- Account Status: {req.accountSummary.get('status', 'N/A')}
- KYC Status: {req.accountSummary.get('kycStatus', 'N/A')}
- Monthly Budget: ₹{req.accountSummary.get('monthlyBudget', 0)}
- Per-Transaction Limit: ₹{req.accountSummary.get('perTxnLimit', 0)}
- Daily Transfer Limit: ₹{req.accountSummary.get('dailyTransferLimit', 0)}

RECENT TRANSACTIONS (most recent first):
{tx_block}

CUSTOMER QUESTION:
{req.question.strip()}
"""

    last_error = None
    client = genai.Client(api_key=api_key)

    candidate_models = list(DEFAULT_MODELS)
    try:
        available = [
            m.name.removeprefix("models/")
            for m in client.models.list()
            if getattr(m, "name", None) and "gemini" in m.name.lower()
            and "flash" in m.name.lower()
            and "embedding" not in m.name.lower()
            and "image" not in m.name.lower()
            and "tts" not in m.name.lower()
        ]
        for m_name in available:
            if m_name not in candidate_models:
                candidate_models.append(m_name)
    except Exception as list_exc:
        print(f"[FinStream AI] list_models warning: {list_exc}", flush=True)

    for model_name in candidate_models:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
            )
            text: Optional[str] = getattr(response, "text", None)
            if not text:
                raise HTTPException(status_code=502, detail="Empty response from Gemini.")
            return ChatResponse(reply=text.strip(), model=model_name)
        except HTTPException:
            raise
        except Exception as exc:
            last_error = exc
            msg = str(exc)
            print(f"[FinStream AI] model={model_name} error: {msg}", flush=True)
            lowered = msg.lower()
            if "api_key_invalid" in lowered or "api key not valid" in lowered or "401" in lowered or "403" in lowered:
                raise HTTPException(status_code=401, detail="Invalid Gemini API key. Please check your key and try again.")
            if "quota" in lowered or "429" in lowered or "resource_exhausted" in lowered:
                raise HTTPException(status_code=429, detail="Gemini API quota exceeded for this key.")
            if "404" in lowered or "not found" in lowered or "not supported" in lowered:
                continue
            raise HTTPException(status_code=502, detail=f"Gemini request failed: {msg}")

    raise HTTPException(status_code=502, detail=f"Gemini request failed: {last_error}")
