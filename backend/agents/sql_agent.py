"""
sql_agent.py
Queries structured data (Officers, FIR_Records) from ksp_records.db
using LangChain's SQLDatabase utility with Groq LLM.
"""

import os
import sqlite3

from langchain_community.utilities import SQLDatabase
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

# Paths
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "ksp_records.db")

# LLM
llm = ChatOpenAI(base_url="https://openrouter.ai/api/v1", api_key=os.getenv("OPENROUTER_API_KEY"), model="openrouter/free", temperature=0)

# Prompt to generate SQL from natural language
SQL_GEN_PROMPT = ChatPromptTemplate.from_messages([
    (
        "system",
        "You are a SQL expert for a Karnataka State Police database.\n"
        "Given the database schema below, write a syntactically correct SQLite query "
        "that answers the user's question. Return ONLY the raw SQL query, nothing else.\n\n"
        "Schema:\n{schema}\n\n"
        "Rules:\n"
        "- Use only the tables and columns that exist in the schema.\n"
        "- Do NOT use markdown formatting or code blocks.\n"
        "- Return ONLY the SQL query as plain text.",
    ),
    (
        "human",
        "{question}",
    ),
])

# Prompt to format the SQL result into English
FORMAT_PROMPT = ChatPromptTemplate.from_messages([
    (
        "system",
        "You are a professional police records assistant for Karnataka State Police. "
        "Given a user question, the SQL query that was run, and its result, "
        "compose a clear, professional English response. Be concise.",
    ),
    (
        "human",
        "User question: {question}\n"
        "SQL query: {sql_query}\n"
        "Query result: {result}\n\n"
        "Provide a clear answer:",
    ),
])


def query_structured_data(user_input: str) -> str:
    """
    Translates user input into a SQL query, executes it against ksp_records.db,
    and returns a professional English response.
    """
    try:
        db = SQLDatabase.from_uri(f"sqlite:///{os.path.abspath(DB_PATH)}")
        schema = db.get_table_info()

        # --- Step 1: Generate the SQL query via LLM ---
        sql_chain = SQL_GEN_PROMPT | llm
        raw_response = sql_chain.invoke({
            "schema": schema,
            "question": user_input,
        })
        sql_query = raw_response.content.strip()

        # Clean markdown fences if present
        if "```" in sql_query:
            lines = sql_query.split("\n")
            sql_lines = []
            inside_block = False
            for line in lines:
                if line.strip().startswith("```"):
                    inside_block = not inside_block
                    continue
                if inside_block:
                    sql_lines.append(line)
            sql_query = "\n".join(sql_lines).strip()

        # Strip "SQLQuery:" prefix if present
        if sql_query.upper().startswith("SQLQUERY:"):
            sql_query = sql_query[len("SQLQUERY:"):].strip()

        print(f"   [SQL] Generated SQL: {sql_query}")

        # --- Step 2: Execute the query ---
        result = db.run(sql_query)

        # --- Step 3: Format result with LLM ---
        format_chain = FORMAT_PROMPT | llm
        response = format_chain.invoke({
            "question": user_input,
            "sql_query": sql_query,
            "result": result,
        })
        return response.content

    except sqlite3.OperationalError as e:
        return f"⚠️ Database query failed: {e}. Please rephrase your question."
    except Exception as e:
        return f"⚠️ An error occurred while processing your request: {e}"
