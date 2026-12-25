import { ChatCohere, CohereEmbeddings } from "@langchain/cohere";
import "dotenv/config";
import { HumanMessage } from "@langchain/core/messages";
import { Pinecone } from "@pinecone-database/pinecone";

const userInput = "tell me about aarav internship";

//initialize cohere embeddings
const embeddings = new CohereEmbeddings({
  model: "embed-v5.0-fast",
  apiKey: process.env.COHERE_API_KEY,
});

// create vector representation of user input
const vector = await embeddings.embedQuery(userInput);
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pc.Index({
  name: "rag-cohort3",
  host: "https://rag-cohort3-bse8olx.svc.aped-4627-b74a.pinecone.io",
});

//  query Pinecone index with vector
const results = await index.documents.search({
  topK: 3,
  scoreBy: [
    {
      type: "dense_vector",
      fields: ["embedding"],
      values: vector,
    },
  ],
  includeFields: ["content"],
});

const context = results.matches
  .map((match) => match.content)
  .filter((content) => typeof content === "string")
  .join("\n\n");

// initialize chat model
const model = new ChatCohere({
  model: "command-a-03-2025",
  apiKey: process.env.COHERE_API_KEY,
});
const messages = [
  new HumanMessage({
    content: `Answer the question using only the context below. If the context does not contain the answer, say you don't know.\n\nContext:\n${context}\n\nQuestion: ${userInput}`,
  }),
];
const aiResponse = await model.stream(messages);
for await (const chunk of aiResponse) {
  process.stdout.write(chunk.text);
}
