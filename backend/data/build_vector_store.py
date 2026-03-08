"""
build_vector_store.py
Initializes a local ChromaDB collection with case-diary embeddings
using the all-MiniLM-L6-v2 sentence-transformer model.
"""

import os
import chromadb
from chromadb.utils import embedding_functions

CHROMA_DB_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")

case_diaries = {
    "FIR-2026-001": "Complainant reported theft of Royal Enfield Classic 350 (KA-01-AB-1234) parked outside the cafe. CCTV shows two suspects on a black Pulsar. One wore a red helmet. MO matches recent thefts in Halasuru.",
    "FIR-2026-002": "Victim received a WhatsApp call from +92 posing as FedEx customs. Coerced into transferring Rs. 4,50,000 via RTGS. Nodal officers contacted to freeze the mule account. IP logs requested.",
    "FIR-2026-003": "Chain snatching incident reported by a 45-year-old woman. Two men on a scooter approached from behind and snatched a 20g gold chain. Case closed after suspects were apprehended in a related checkpoint stop.",
    "FIR-2026-004": "Body found near Domlur bridge with blunt force trauma. Forensics estimate time of death between 23:00 and 01:00. No identification on the victim. Missing persons database is being cross-referenced.",
    "FIR-2026-005": "Suspect broke into a ground-floor apartment by forcing the kitchen window. Stole laptops and cash. Fingerprints lifted from the window pane match a known offender in the KSP database.",
}


def main():
    # Use sentence-transformers embedding function
    ef = embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name="all-MiniLM-L6-v2"
    )

    # Create persistent ChromaDB client
    client = chromadb.PersistentClient(path=CHROMA_DB_DIR)

    # Delete collection if it already exists, then recreate
    try:
        client.delete_collection("case_diaries")
    except Exception:
        pass

    collection = client.get_or_create_collection(
        name="case_diaries",
        embedding_function=ef,
    )

    # Insert case diaries with FIR_Number metadata
    ids = []
    documents = []
    metadatas = []

    for fir_number, diary_text in case_diaries.items():
        ids.append(fir_number)
        documents.append(diary_text)
        metadatas.append({"FIR_Number": fir_number})

    collection.add(ids=ids, documents=documents, metadatas=metadatas)

    print(f"✅ ChromaDB vector store created at {CHROMA_DB_DIR}")
    print(f"   - Collection: case_diaries")
    print(f"   - Documents inserted: {len(ids)}")


if __name__ == "__main__":
    main()
