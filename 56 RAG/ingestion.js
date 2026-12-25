import { PDFParse } from "pdf-parse";
import fs from "fs/promises";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { CohereEmbeddings } from "@langchain/cohere";
import dotenv from "dotenv";
import { Pinecone } from "@pinecone-database/pinecone";
dotenv.config();

// extract all the text from pdf

const parser = new PDFParse({
  data: await fs.readFile("./story.pdf"),
});
const text = (await parser.getText({ pageJoiner: "" })).text;

// split the text into chunks

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 100,
});
const chunks = await textSplitter.splitText(text);

// generate dense vectors for the index's embedding field
const embeddings = new CohereEmbeddings({
  model: "embed-v5.0-fast",
  apiKey: process.env.COHERE_API_KEY,
});
const vectors = await embeddings.embedDocuments(chunks);

// initialize pinecone client
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pc.Index({
  name: "rag-cohort3",
  host: "https://rag-cohort3-bse8olx.svc.aped-4627-b74a.pinecone.io",
});
await index.documents.upsert({
  documents: chunks.map((content, i) => ({
    _id: `chunk-${i}`,
    embedding: vectors[i],
    content,
  })),
});
