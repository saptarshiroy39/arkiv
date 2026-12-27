import pandas as pd
from langchain_community.document_loaders import (
    CSVLoader,
    Docx2txtLoader,
    TextLoader,
    UnstructuredPowerPointLoader,
)
from langchain_core.documents import Document
from langchain_pymupdf4llm import PyMuPDF4LLMLoader


# https://docs.langchain.com/oss/python/integrations/document_loaders/pymupdf4llm
def read_pdf(path: str) -> list[Document]:
    return PyMuPDF4LLMLoader(path, mode="page").load()

# https://python.langchain.com/docs/integrations/document_loaders/csv
def read_csv(path: str) -> list[Document]:
    return CSVLoader(path, encoding="utf-8-sig", autodetect_encoding=True).load()

# https://python.langchain.com/api_reference/community/document_loaders/langchain_community.document_loaders.text.TextLoader
def read_txt(path: str) -> list[Document]:
    return TextLoader(path, encoding="utf-8", autodetect_encoding=True).load()

# https://python.langchain.com/api_reference/community/document_loaders/langchain_community.document_loaders.text.TextLoader
def read_md(path: str) -> list[Document]:
    return TextLoader(path, encoding="utf-8", autodetect_encoding=True).load()

# https://python.langchain.com/api_reference/community/document_loaders/langchain_community.document_loaders.text.TextLoader
def read_tex(path: str) -> list[Document]:
    return TextLoader(path, encoding="utf-8", autodetect_encoding=True).load()

# https://python.langchain.com/docs/integrations/document_loaders/microsoft_word
def read_docx(path: str) -> list[Document]:
    return Docx2txtLoader(path).load()

# https://python.langchain.com/docs/integrations/document_loaders/microsoft_excel
def read_xlsx(path: str) -> list[Document]:
    df = pd.read_excel(path).fillna("")
    return [Document(page_content=df.to_markdown(index=False), metadata={"source": path})]

# https://python.langchain.com/docs/integrations/document_loaders/microsoft_powerpoint
def read_pptx(path: str) -> list[Document]:
    return UnstructuredPowerPointLoader(path, mode="elements").load()


LOADERS = {
    "pdf": read_pdf,
    "csv": read_csv,
    "txt": read_txt,
    "md": read_md,
    "tex": read_tex,
    "docx": read_docx,
    "xlsx": read_xlsx,
    "pptx": read_pptx,
}
