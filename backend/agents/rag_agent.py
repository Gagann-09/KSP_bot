"""
rag_agent.py
Queries unstructured case-diary data from ChromaDB using RAG
with Groq LLM and HuggingFace embeddings.
"""

import os

from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

# Paths
CHROMA_DB_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "chroma_db")

# Embedding model
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

# LLM
llm = ChatOpenAI(base_url="https://openrouter.ai/api/v1", api_key=os.getenv("OPENROUTER_API_KEY"), model="openrouter/free", temperature=0)


def query_unstructured_data(user_input: str) -> str:
    """
    Performs similarity search on case diaries in ChromaDB,
    retrieves the top 3 results, and generates a summarized LLM response
    with FIR number citations.
    """
    try:
        # Connect to the persisted ChromaDB
        vectorstore = Chroma(
            collection_name="case_diaries",
            persist_directory=os.path.abspath(CHROMA_DB_DIR),
            embedding_function=embeddings,
        )

        # Retrieve top 3 most relevant case diaries
        results = vectorstore.similarity_search(user_input, k=3)

        if not results:
            return "No relevant case diaries found for your query."

        # Build context with FIR citations
        context_parts = []
        for doc in results:
            fir_number = doc.metadata.get("FIR_Number", "Unknown")
            context_parts.append(f"[{fir_number}]: {doc.page_content}")

        context = "\n\n".join(context_parts)

        # Generate response with LLM
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are a Karnataka State Police intelligence analyst. "
                "Given the retrieved case diary excerpts below, provide a clear and "
                "professional summary that directly answers the user's question. "
                "IMPORTANT: Always cite the FIR number (e.g., FIR-2026-001) from the "
                "source documents in your response.",
            ),
            (
                "human",
                "User question: {question}\n\n"
                "Retrieved case diaries:\n{context}\n\n"
                "Provide a detailed, cited response:",
            ),
        ])

        chain = prompt | llm
        response = chain.invoke({
            "question": user_input,
            "context": context,
        })
        return response.content

    except Exception as e:
        return f"⚠️ An error occurred during case diary search: {e}"
