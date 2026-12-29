import asyncio
import re

from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
from qdrant_client import AsyncQdrantClient, QdrantClient, models
from app.config import EMBED_DIMENSION, QDRANT_API_KEY, QDRANT_COLLECTION_NAME, QDRANT_URL, SCORE_THRESHOLD, TOP_K
from app.rag.embedder import embeddings


# https://python.langchain.com/docs/integrations/vectorstores/qdrant/
client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, check_compatibility=False)
async_client = AsyncQdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, check_compatibility=False)

if not client.collection_exists(QDRANT_COLLECTION_NAME):
    client.create_collection(
        collection_name=QDRANT_COLLECTION_NAME,
        vectors_config=models.VectorParams(size=EMBED_DIMENSION, distance=models.Distance.COSINE),
    )
    client.create_payload_index(
        collection_name=QDRANT_COLLECTION_NAME,
        field_name="metadata.session_id",
        field_schema=models.PayloadSchemaType.KEYWORD,
    )


vectorstore = QdrantVectorStore(
    client=client,
    collection_name=QDRANT_COLLECTION_NAME,
    embedding=embeddings,
)


BATCH_SIZE = 50
MAX_RETRIES = 5
RE_RETRY_DELAY = re.compile(r"retry in (\d+(?:\.\d+)?)s", re.IGNORECASE)


def _rate_limit_delay(exc: Exception, attempt: int) -> float | None:
    msg = str(exc)
    if ("429" not in msg and "RESOURCE_EXHAUSTED" not in msg.upper()) or "PerDay" in msg:
        return None
    if match := RE_RETRY_DELAY.search(msg):
        return min(float(match.group(1)) + 1.0, 65.0)
    return min(15.0 * (2**attempt), 65.0)


# https://python.langchain.com/docs/integrations/vectorstores/qdrant/#query-vector-store
async def add_docs(chunks: list[Document], session_id: str) -> None:
    if not chunks:
        raise ValueError("No text could be extracted.")
    for chunk in chunks:
        chunk.metadata["session_id"] = session_id

    for i in range(0, len(chunks), BATCH_SIZE):
        batch = chunks[i : i + BATCH_SIZE]
        for attempt in range(MAX_RETRIES + 1):
            try:
                await vectorstore.aadd_documents(batch)
                break
            except Exception as exc:
                delay = _rate_limit_delay(exc, attempt)
                if delay is None or attempt == MAX_RETRIES:
                    raise
                await asyncio.sleep(delay)


# https://python.langchain.com/docs/integrations/vectorstores/qdrant/#query-vector-store
async def search_docs(question: str, session_id: str, k: int = TOP_K, score_threshold: float = SCORE_THRESHOLD) -> list[Document]:
    search_filter = models.Filter(
        must=[
            models.FieldCondition(
                key="metadata.session_id",
                match=models.MatchValue(value=session_id),
            )
        ]
    )
    return await vectorstore.asimilarity_search(question, k=k, filter=search_filter, score_threshold=score_threshold)


# https://qdrant.tech/documentation/concepts/points/#delete-points
async def delete_vs(session_id: str) -> None:
    await async_client.delete(
        collection_name=QDRANT_COLLECTION_NAME,
        points_selector=models.FilterSelector(
            filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="metadata.session_id",
                        match=models.MatchValue(value=session_id),
                    )
                ]
            )
        ),
    )


# https://qdrant.tech/documentation/concepts/points/#delete-points
async def clear_all_vs() -> None:
    await async_client.delete(
        collection_name=QDRANT_COLLECTION_NAME,
        points_selector=models.FilterSelector(filter=models.Filter()),
    )
