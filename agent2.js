import "dotenv/config";
import fs from "fs";
import path from "path";
import axios from "axios";
import * as cheerio from "cheerio";
import puppeteer from "puppeteer";
import { htmlToText } from "html-to-text";

import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { StateGraph } from "@langchain/langgraph";

// OPTIONAL vector DB clients
import Chroma from "chromadb"; // chromadb npm package
import { PineconeClient } from "@pinecone-database/pinecone";

// -------------------- config --------------------
const OUTPUT_DIR = process.env.OUTPUT_DIR || "./outputs";
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const USE_VECTOR_DB = true;                 // toggle RAG on/off
const VECTOR_DB_BACKEND = process.env.VECTOR_BACKEND || "chroma"; // "chroma" or "pinecone"

// -------------------- LLM and embeddings --------------------
const llm = new ChatGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY,
  model: "gemini-2.5-pro",
});

const embeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GOOGLE_API_KEY,
  model: "embed-gecko-001" // example embedding model name; change if your SDK/version uses different name
});

// -------------------- Vector DB helpers --------------------
let chromaClient = null;
let chromaCollection = null;
let pineconeClient = null;
let pineconeIndex = null;

async function initVectorDB() {
  if (!USE_VECTOR_DB) return;

  if (VECTOR_DB_BACKEND === "chroma") {
    // Chroma local: configure persistent directory
    const chromaDir = process.env.CHROMA_DB_DIR || "./chroma_db";
    // initialize client and collection
    chromaClient = new Chroma.ChromaClient({ path: chromaDir }); // chromadb usage
    // create or get a collection
    chromaCollection = await chromaClient.createCollection({ name: "fake_news" }).catch(async () => {
      return await chromaClient.getCollection({ name: "fake_news" });
    });
    console.log("✅ Chroma initialized:", chromaDir);
  } else {
    // Pinecone
    pineconeClient = new PineconeClient();
    await pineconeClient.init({
      apiKey: process.env.PINECONE_API_KEY,
      environment: process.env.PINECONE_ENV,
    });
    const indexName = process.env.PINECONE_INDEX || "fake-news";
    pineconeIndex = pineconeClient.Index(indexName);
    console.log("✅ Pinecone initialized:", indexName);
  }
}

// helper: compute embedding (returns float[])
async function embedText(text) {
  const resp = await embeddings.embed([text]); // returns array
  return resp[0];
}

// upsert one document into vector DB
async function upsertDocument(id, text, metadata = {}) {
  if (!USE_VECTOR_DB) return;
  const emb = await embedText(text);

  if (VECTOR_DB_BACKEND === "chroma") {
    // Chroma expects: ids, embeddings, metadatas, documents
    await chromaCollection.upsert({
      ids: [id],
      embeddings: [emb],
      documents: [text],
      metadatas: [metadata],
    });
  } else {
    // Pinecone upsert
    await pineconeIndex.upsert({
      upsertRequest: {
        vectors: [
          {
            id,
            values: emb,
            metadata,
          },
        ],
      },
    });
  }
}

// similarity search
async function similaritySearch(query, k = 4) {
  if (!USE_VECTOR_DB) return [];

  const qEmb = await embedText(query);

  if (VECTOR_DB_BACKEND === "chroma") {
    const results = await chromaCollection.query({
      query_embeddings: [qEmb],
      n_results: k,
      include: ["metadatas", "documents", "distances"],
    });
    // results structure: results[0].documents etc
    const docs = results.results?.[0]?.documents || results.documents || [];
    const metadatas = results.results?.[0]?.metadatas || results.metadatas || [];
    return docs.map((doc, i) => ({ text: doc, metadata: metadatas[i] }));
  } else {
    const queryResponse = await pineconeIndex.query({
      queryRequest: {
        topK: k,
        vector: qEmb,
        includeMetadata: true,
      },
    });
    return (queryResponse.matches || []).map(m => ({ text: m.metadata?.text || "", metadata: m.metadata }));
  }
}

// -------------------- LLM helper --------------------
async function askLLM(prompt, system = null) {
  // ChatGoogleGenerativeAI.invoke expects chat format; many wrappers accept string; adjust if needed.
  const input = system ? [{ role: "system", content: system }, { role: "user", content: prompt }] : [{ role: "user", content: prompt }];
  const resp = await llm.invoke(input);
  // consume .content or .content[0].text depending on SDK version
  if (resp?.content && Array.isArray(resp.content) && resp.content[0]?.text) return resp.content[0].text;
  if (resp?.content && typeof resp.content === "string") return resp.content;
  if (resp?.text) return resp.text;
  return String(resp);
}

// -------------------- Pipeline nodes --------------------

// 1) preprocess
async function preprocessNode(state) {
  const cleaned = (state.user_input || "").replace(/\s+/g, " ").trim();
  return { cleaned };
}

// 2) search (Tavily)
async function searchNode(state) {
  const q = state.cleaned;
  try {
    const res = await axios.post(
      "https://api.tavily.com/search",
      { api_key: process.env.TAVILY_API_KEY, query: q, search_depth: "advanced" },
      { headers: { "Content-Type": "application/json" }, timeout: 15000 }
    );
    const urls = (res.data?.results || []).slice(0, 6).map(r => r.url).filter(Boolean);
    return { search_results: urls };
  } catch (err) {
    console.warn("Tavily search failed:", err.message);
    return { search_results: [] };
  }
}

// 3) scrape — store passages into vector DB (split long text to passages)
async function scrapeNode(state) {
  const scraped = {};
  let docIdCounter = 0;

  for (const url of state.search_results || []) {
    try {
      const html = await axios.get(url, { timeout: 15000 }).then(r => r.data);
      const $ = cheerio.load(html);
      // get paragraphs as passages
      const paragraphs = $("p")
        .map((i, el) => $(el).text().trim())
        .get()
        .filter(p => p && p.length > 20);

      // keep top N passages and upsert them to vector DB
      const passages = paragraphs.slice(0, 10);
      for (const p of passages) {
        docIdCounter += 1;
        const id = `${encodeURIComponent(url)}::${docIdCounter}`;
        await upsertDocument(id, p, { url, text: p });
      }
      scraped[url] = passages;
    } catch (err) {
      scraped[url] = ["SCRAPE_FAILED"];
    }
  }
  return { scraped };
}

// 4) extract_facts
async function extractNode(state) {
  const prompt = `Extract short factual claims (bullet points) from the input text:\n\n"${state.cleaned}"\n\nReturn bullets.`;
  const text = await askLLM(prompt);
  return { facts: text };
}

// 5) verify_facts — here we perform RAG: fetch supporting passages and include them
async function verifyNode(state) {
  const factsText = state.facts || state.cleaned || "";
  // for each fact line (split on newlines), run similarity search and ask the LLM to verify using retrieved passages
  const facts = factsText.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const verifications = [];

  for (const f of facts) {
    const retrieved = await similaritySearch(f, 4); // returns array of passages
    const evidenceText = retrieved.map((r, i) => `(${i + 1}) ${r.text}`).join("\n\n");
    const prompt = `Claim:\n${f}\n\nEvidence:\n${evidenceText}\n\nUsing the evidence above, is the claim TRUE / FALSE / MISLEADING? Provide one-line verdict and a short reason.`;
    const verdict = await askLLM(prompt);
    verifications.push({ claim: f, verdict, evidence: retrieved.slice(0, 3) });
  }

  // Also create a combined verification summary for the judgment node
  const verificationSummary = verifications.map(v => `- Claim: ${v.claim}\n  Verdict: ${v.verdict}\n`).join("\n");

  return { verification: verificationSummary, verifications };
}

// 6) llm_judgment
async function judgmentNode(state) {
  const prompt = `Verification summary:\n\n${state.verification}\n\nBased on the verification, classify the original input as REAL / FAKE / MIXED. Provide reasoning and a confidence score (0-100).`;
  const judgement = await askLLM(prompt);
  return { judgment: judgement };
}

// 7) report node — generate JSON + HTML and export PDF
async function reportNode(state) {
  const report = {
    input: state.user_input,
    cleaned: state.cleaned,
    facts: state.facts,
    verification: state.verification,
    judgment: state.judgment,
    timestamp: new Date().toISOString(),
  };

  // HTML report
  const html = `
  <html>
  <head>
    <meta charset="utf-8"/>
    <title>Fake News Report</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 28px; color: #111 }
      pre { background:#f6f6f6; padding:12px; overflow:auto }
      h1 { color:#222 }
      .meta { color:#666; font-size:0.9rem }
      .section { margin-top:20px }
      .verdict { padding:10px; border-radius:6px; background:#fffbe6; display:inline-block }
    </style>
  </head>
  <body>
    <h1>Fake News Detection Report</h1>
    <div class="meta">Generated: ${new Date().toLocaleString()}</div>

    <div class="section"><h2>Original Input</h2><pre>${escapeHtml(report.input)}</pre></div>

    <div class="section"><h2>Cleaned Input</h2><pre>${escapeHtml(report.cleaned)}</pre></div>

    <div class="section"><h2>Extracted Facts</h2><pre>${escapeHtml(report.facts)}</pre></div>

    <div class="section"><h2>Verification Summary</h2><pre>${escapeHtml(report.verification)}</pre></div>

    <div class="section"><h2>Final Judgment</h2><div class="verdict">${escapeHtml(report.judgment)}</div></div>

    <div class="section"><h2>Raw JSON</h2><pre>${escapeHtml(JSON.stringify(report, null, 2))}</pre></div>
  </body>
  </html>
  `;

  const filenameBase = `report-${Date.now()}`;
  const htmlPath = path.join(OUTPUT_DIR, `${filenameBase}.html`);
  const pdfPath = path.join(OUTPUT_DIR, `${filenameBase}.pdf`);

  fs.writeFileSync(htmlPath, html, "utf-8");

  // render PDF with puppeteer
  const browser = await puppeteer.launch({ args: ["--no-sandbox","--disable-setuid-sandbox"] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.pdf({ path: pdfPath, format: "A4", printBackground: true });
  await browser.close();

  return { final_report: report, pdf_path: pdfPath, html_path: htmlPath };
}

// -------------------- Utility --------------------
function escapeHtml(unsafe) {
  return String(unsafe || "").replace(/[&<>"'`]/g, (s) => {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" })[s];
  });
}

// -------------------- LangGraph wiring (channels style like your setup) --------------------
const graph = new StateGraph({
  channels: {
    user_input: null,
    cleaned: null,
    search_results: null,
    scraped: null,
    facts: null,
    verification: null,
    verifications: null,
    judgment: null,
    final_report: null,
    pdf_path: null,
    html_path: null,
  },
});

graph.addNode("preprocess", preprocessNode);
graph.addNode("search", searchNode);
graph.addNode("scrape", scrapeNode);
graph.addNode("extract_facts", extractNode);
graph.addNode("verify_facts", verifyNode);
graph.addNode("llm_judgment", judgmentNode);
graph.addNode("report", reportNode);

graph.addEdge("__start__", "preprocess");
graph.addEdge("preprocess", "search");
graph.addEdge("search", "scrape");
graph.addEdge("scrape", "extract_facts");
graph.addEdge("extract_facts", "verify_facts");
graph.addEdge("verify_facts", "llm_judgment");
graph.addEdge("llm_judgment", "report");
graph.addEdge("report", "__end__");

const app = graph.compile();

// -------------------- Main: init vector DB, run pipeline --------------------
(async () => {
  await initVectorDB(); // must call before any upserts/queries

  const inputText = `Government will give 1 lakh rupees to every citizen this month.`;
  console.log("Starting pipeline...");
  const result = await app.invoke({ user_input: inputText });

  console.log("Pipeline finished. Report saved at:", result.pdf_path || result.final_report);
})();
