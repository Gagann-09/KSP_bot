"""
router_agent.py
Classifies user intent and dispatches to the appropriate agent
(SQL for structured data, RAG for unstructured case diaries).
"""

import os
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

from backend.agents.sql_agent import query_structured_data
from backend.agents.rag_agent import query_unstructured_data

# LLM for routing
llm = ChatOpenAI(base_url="https://openrouter.ai/api/v1", api_key=os.getenv("OPENROUTER_API_KEY"), model="openrouter/free", temperature=0)

ROUTER_PROMPT = ChatPromptTemplate.from_messages([
    (
        "system",
        "You are a police dispatch router. "
        "If the user asks for exact counts, officer names, specific FIR statuses, "
        "or dates, output STRUCTURED. "
        "If the user asks for summaries, modus operandi, physical descriptions, "
        "or case narratives, output UNSTRUCTURED. "
        "Output ONLY the single word: STRUCTURED or UNSTRUCTURED. Nothing else.",
    ),
    (
        "human",
        "{user_input}",
    ),
])


def route_and_execute(user_input: str) -> str:
    """
    Uses the LLM to classify user intent and dispatches to the
    appropriate agent (SQL or RAG).
    """
    try:
        chain = ROUTER_PROMPT | llm
        response = chain.invoke({"user_input": user_input})
        classification = response.content.strip().upper()

        # Extract the classification keyword
        if "STRUCTURED" in classification and "UNSTRUCTURED" not in classification:
            route = "STRUCTURED"
        elif "UNSTRUCTURED" in classification:
            route = "UNSTRUCTURED"
        else:
            # Default fallback: try structured first
            route = "STRUCTURED"

        print(f"[ROUTER] Router classified as: {route}")

        if route == "STRUCTURED":
            return query_structured_data(user_input)
        else:
            return query_unstructured_data(user_input)

    except Exception as e:
        return f"⚠️ Routing failed: {e}"
