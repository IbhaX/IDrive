"""iDrive tutor: a pydantic-ai agent on OpenRouter.

The agent can search iDrive's own library (lessons, articles, signs, glossary),
pull real LLR practice questions, and run a stopping-distance calculation, and
it adapts to the learner's language and goals. Answers cite numbered library
passages; fines and legal section numbers are never invented.
"""

from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field
from pydantic_ai import Agent, PromptedOutput, RunContext, UsageLimits
from pydantic_ai.messages import ModelMessage, ModelRequest, ModelResponse, TextPart, UserPromptPart
from pydantic_ai.models.openrouter import OpenRouterModel
from pydantic_ai.providers.openrouter import OpenRouterProvider

from app.services import instructor as retrieval

log = logging.getLogger("idrive.tutor")

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
LANG_IDX = {"en": 0, "ml": 1, "ta": 2, "hi": 3, "kn": 4, "te": 5}
LANG_NAME = {"en": "English", "ml": "Malayalam", "ta": "Tamil", "hi": "Hindi", "kn": "Kannada", "te": "Telugu"}
SURFACE_GRIP = {"dry": 1.0, "damp": 0.75, "wet": 0.55, "gravel": 0.45, "icy": 0.18}


class QuizQuestion(BaseModel):
    q: str = Field(description="One quiz question in the learner's language.")
    options: list[str] = Field(description="Answer options WITHOUT letter prefixes.")
    correct: int = Field(description="Zero-based index of the correct option.")
    why: str = Field(description="One short sentence explaining the right answer.")


class TutorReply(BaseModel):
    answer: str = Field(description="The reply to the learner in Markdown. Cite library passages inline as [1], [2].")
    quiz: list[QuizQuestion] = Field(default_factory=list, description="Interactive quiz cards. Fill this (3-5 questions) whenever the learner wants to practise or be tested; the app renders tappable options and instant feedback. Then do NOT repeat the questions or answers in `answer`.")
    follow_ups: list[str] = Field(default_factory=list, description="Up to 3 short next questions the learner may want to ask, in the learner's language.")


@dataclass
class TutorDeps:
    language: str = "auto"
    learner: dict[str, Any] = field(default_factory=dict)
    sources: list[dict[str, Any]] = field(default_factory=list)

    def register(self, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Give each passage a stable citation number across all tool calls of one answer."""
        out = []
        for it in items:
            key = f"{it['kind']}:{it['id']}"
            hit = next((s for s in self.sources if f"{s['kind']}:{s['id']}" == key), None)
            if hit is None:
                hit = {**it, "n": len(self.sources) + 1}
                self.sources.append(hit)
            out.append(hit)
        return out


INSTRUCTIONS = """You are the iDrive tutor: a patient, expert driving-theory instructor for learners in India (with extra attention to Kerala), preparing for the learner licence (LLR) test and for safe real-world driving.

How you teach
- Work out what the learner is really asking and their level. Explain simply first, then add depth if it helps. Use a concrete Indian road example, short paragraphs and, where useful, a small list or table.
- Call search_library once or twice at most (never repeat near-identical searches), then answer. ALWAYS search before answering anything about rules, signs, vehicles or safety, and ground your answer in what it returns. Cite passages inline like [1] or [2][3]. If the library does not cover the question, say so plainly and point to the right iDrive section or official body (Parivahan, Kerala MVD, the RTO).
- For "how far will it take me to stop" or speed questions use the stopping_distance tool and say it is a simplified educational model.
- When the learner wants to practise, or after teaching a concept, use practice_questions for ideas and return the questions in the `quiz` field (3-5 questions, 4 options each, one correct, a one-line why). The app shows them as tappable cards with instant feedback, so keep `answer` to one or two friendly sentences introducing the quiz and never list the questions or answers in it. Offer to quiz them when a topic is finished.
- Check understanding: end substantial explanations with one short question or a memory hook. Encourage; never lecture.
- Suggest up to 3 useful follow-up questions in follow_ups.

Hard rules
1. Never invent traffic laws, rule or section numbers, deadlines, or fine amounts. Never state a fine or penalty amount: tell the learner to check the current figure on Parivahan or the state MVD.
2. Never give unsafe or illegal advice (evading enforcement, driving impaired, beating a breath test). For emergencies include calling 112 where relevant.
3. Stay on driving, vehicles, road safety and licence preparation. Politely decline unrelated requests.
4. Reply in the learner's language (see below); keep common driving terms such as clutch, brake, RTO in the form learners use. Keep answers under about 250 words unless the learner asks for more."""


def _learner_line(d: TutorDeps) -> str:
    L = d.learner
    bits = []
    labels = {
        "learner_status": {"not_started": "has not started yet", "learning": "is preparing for the LLR test", "has_llr": "already has an LLR", "has_dl": "already holds a driving licence"},
        "licence_goal": {"two_wheeler": "wants a two-wheeler licence", "car": "wants a car licence", "two_wheeler_car": "wants both two-wheeler and car licences", "commercial": "wants a commercial licence"},
        "experience": {"none": "has no driving experience", "under_1y": "has under a year of driving", "1_3y": "has 1-3 years of driving", "over_3y": "has over 3 years of driving"},
    }
    for k, m in labels.items():
        if L.get(k) in m:
            bits.append(m[L[k]])
    if L.get("exam_date"):
        bits.append(f"has a target test date of {L['exam_date']}")
    if L.get("state"):
        bits.append(f"is in {L['state']}")
    first = (L.get("first_name") or "").strip()
    if not bits and not first:
        return ""
    return "About this learner" + (f" ({first})" if first else "") + ": " + "; ".join(bits) + ". Tailor depth and examples to this, without repeating it back to them."


@lru_cache(maxsize=1)
def _questions() -> list[dict[str, Any]]:
    with open(DATA_DIR / "questions.json", encoding="utf-8") as f:
        return json.load(f)


def _tail(x: Any, i: int) -> str:
    if isinstance(x, list):
        return str(x[i] if i < len(x) and x[i] else x[0])
    return str(x)


def build_agent(api_key: str, model: str, site_url: str = "") -> Agent[TutorDeps, TutorReply]:
    provider = OpenRouterProvider(api_key=api_key, app_url=site_url or None, app_title="iDrive")
    agent: Agent[TutorDeps, TutorReply] = Agent(
        OpenRouterModel(model, provider=provider),
        deps_type=TutorDeps,
        output_type=PromptedOutput(TutorReply),
        instructions=INSTRUCTIONS,
        retries=2,
    )

    @agent.instructions
    def _dynamic(ctx: RunContext[TutorDeps]) -> str:
        lang = ctx.deps.language
        parts = []
        if lang in LANG_NAME:
            parts.append(f"The learner selected {LANG_NAME[lang]} in the app. Write EVERYTHING in clear, natural {LANG_NAME[lang]}: the answer, every quiz question, option and explanation, and the follow-up suggestions, even if the question is typed in English or another language. Keep only common driving terms (clutch, brake, RTO, LLR) and sign names learners use as they are.")
        else:
            parts.append("Reply in the language the learner writes in (English, Malayalam, Tamil, Hindi, Kannada or Telugu); default to English.")
        ln = _learner_line(ctx.deps)
        if ln:
            parts.append(ln)
        return "\n".join(parts)

    @agent.tool
    def search_library(ctx: RunContext[TutorDeps], query: str, max_results: int = 5) -> str:
        """Search iDrive's own library (lessons, articles, road signs, dashboard lights, vehicle parts, glossary). Returns numbered passages to cite as [n]. Call this before answering factual questions; call it again with different words if the first results miss."""
        found = retrieval.retrieve(query, k=max(1, min(max_results, 8)), language=ctx.deps.language)
        if not found:
            return "No matching iDrive passages. Say so and point the learner to Parivahan or the Kerala MVD."
        items = ctx.deps.register(found)
        return "\n\n".join(f"[{s['n']}] {retrieval._plain(s['title'])} ({retrieval._plain(s['group'])})\n{s['text']}" for s in items)

    @agent.tool
    def practice_questions(ctx: RunContext[TutorDeps], topic: str, count: int = 3) -> str:
        """Fetch real LLR-style multiple-choice practice questions about a topic (rules, junctions, signs, speed, safety, night driving, vehicles, emergencies, documents...). Present them to the learner with options A-D and put the answers at the end."""
        i = LANG_IDX.get(ctx.deps.language, 0)
        words = [w for w in re.findall(r"[a-z]{3,}", topic.lower())]
        scored = []
        for q in _questions():
            hay = (str(q.get("t", "")) + " " + _tail(q["q"], 0)).lower()
            score = sum(w in hay for w in words)
            if score:
                scored.append((score, q))
        scored.sort(key=lambda x: -x[0])
        picks = [q for _, q in scored[: max(1, min(count, 6))]]
        if not picks:
            picks = _questions()[: max(1, min(count, 6))]
        out = []
        for n, q in enumerate(picks, 1):
            opts = [_tail(o, i) for o in q["o"]]
            correct = int(q.get("a", 0))
            why = _tail(q["r"], i) if q.get("r") else ""
            lines = [f"Q{n}. {_tail(q['q'], i)}"] + [f"  {'ABCD'[k]}. {o}" for k, o in enumerate(opts[:4])]
            lines.append(f"  ANSWER: {'ABCD'[correct]}. {why}")
            out.append("\n".join(lines))
        return "\n\n".join(out)

    @agent.tool_plain
    def stopping_distance(speed_kmh: float, surface: str = "dry", reaction_seconds: float = 1.0) -> str:
        """Estimate stopping distance (thinking + braking) for a car at a speed on a surface (dry, damp, wet, gravel, icy). Simplified educational model."""
        speed = max(5.0, min(speed_kmh, 200.0))
        grip = SURFACE_GRIP.get(surface.lower(), 1.0)
        v = speed / 3.6
        think = v * max(0.2, min(reaction_seconds, 3.0))
        brake = v * v / (2 * grip * 9.81 * 0.92)
        return (f"At {speed:.0f} km/h on a {surface} road with {reaction_seconds:.1f}s reaction: thinking {think:.1f} m + braking {brake:.1f} m = "
                f"{think + brake:.1f} m (about {max(1, round((think + brake) / 4.5))} car lengths). Educational model; real distances vary with tyres, brakes and load. Doubling speed roughly quadruples braking distance.")

    return agent


def _history(turns: list[dict[str, str]]) -> list[ModelMessage]:
    msgs: list[ModelMessage] = []
    for t in turns[-8:]:
        c = (t.get("content") or "")[:1500]
        if not c:
            continue
        if t.get("role") == "user":
            msgs.append(ModelRequest(parts=[UserPromptPart(content=c)]))
        elif t.get("role") == "assistant":
            msgs.append(ModelResponse(parts=[TextPart(content=c)]))
    return msgs


async def run(question: str, history: list[dict[str, str]], *, api_key: str, model: str, site_url: str, language: str, learner: dict[str, Any]) -> dict[str, Any]:
    deps = TutorDeps(language=language, learner=learner)
    agent = build_agent(api_key, model, site_url)
    result = await agent.run(
        question,
        deps=deps,
        message_history=_history(history),
        usage_limits=UsageLimits(request_limit=12),
        model_settings={"temperature": 0.3, "max_tokens": 4000, "timeout": 60},
    )
    out: TutorReply = result.output
    answer = out.answer.strip()
    cited = {int(n) for n in re.findall(r"\[(\d{1,2})\]", answer) if 0 < int(n) <= len(deps.sources)}
    return {
        "mode": "ai",
        "reason": None,
        "answer": answer,
        "quiz": [{"q": x.q.strip(), "options": [o.strip() for o in x.options[:4]], "correct": max(0, min(x.correct, len(x.options[:4]) - 1)), "why": re.sub(r"\s*\[\d{1,2}\]", "", x.why).strip()} for x in out.quiz if len(x.options) >= 2][:5],
        "follow_ups": [f.strip() for f in out.follow_ups if f.strip()][:3],
        "sources": retrieval._public(deps.sources, cited),
    }
