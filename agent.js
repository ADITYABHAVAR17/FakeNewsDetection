import "dotenv/config";
import axios from "axios";
import * as cheerio from "cheerio";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StateGraph } from "@langchain/langgraph";


// Helper logger
function log(title, content) {
  console.log(`\n===== ${title} =====`);
  console.log(content);
}

/* ============================================================
   1️⃣ PREPROCESS NODE
============================================================ */
async function preprocessNode(state) {
  const cleaned = state.user_input
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  log("PREPROCESS", cleaned);
  return { cleaned };                                                                                           
}

/* ============================================================
   2️⃣ TAVILY SEARCH NODE
============================================================ */
async function searchNode(state) {
  const q = state.cleaned;
  log("SEARCH QUERY", q);

  const res = await axios.post(
    "https://api.tavily.com/search",
    {
      api_key: process.env.TAVILY_API_KEY,
      query: q,
      search_depth: "advanced",
      include_domains: [],
    },
    { headers: { "Content-Type": "application/json" } }
  );
    log("Tavily All Results", res.data);
  const urls = res.data.results.slice(0, 5).map(r => r.url);

  log("TAVILY RESULTS", urls);

  return { search_results: urls };
}

/* ============================================================
   3️⃣ SCRAPE NODE
============================================================ */
async function scrapeNode(state) {
  const scraped = {};

  for (const url of state.search_results) {
    try {
      const html = await axios.get(url).then(r => r.data);
      const $ = cheerio.load(html);
      const text = $("body").text().replace(/\s+/g, " ").trim();
      scraped[url] = text.substring(0, 3000);
    } catch (e) {
      scraped[url] = "SCRAPE_FAILED";
    }
  }

  log("SCRAPED TEXT", scraped);

  return { scraped };
}

/* ============================================================
   4️⃣ EXTRACT FACTS NODE
============================================================ */
async function extractNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-pro",
  });

  const prompt = `
Extract factual claims from this input:

"${state.cleaned}"

Return bullet points.
`;

  const resp = await llm.invoke(prompt);

  log("EXTRACTED FACTS", resp.content);

  return { facts: resp.content };
}

/* ============================================================
   5️⃣ VERIFY FACTS NODE
============================================================ */
async function verifyNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-pro",
  });

  const prompt = `
Given the following facts:

${state.facts}

And the following scraped evidence:

${JSON.stringify(state.scraped).substring(0, 5000)}

Verify each fact as TRUE / FALSE / MISLEADING.
`;

  const resp = await llm.invoke(prompt);

  log("VERIFICATION", resp.content);

  return { verification: resp.content };
}

/* ============================================================
   6️⃣ JUDGMENT NODE
============================================================ */
async function judgmentNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.5-pro",
  });

  const prompt = `
Based on the verification below:

${state.verification}

Classify the original text as:
- REAL
- FAKE
- MIXED

Include reasoning and confidence (0-100).
`;

  const resp = await llm.invoke(prompt);

  log("JUDGMENT", resp.content);

  return { judgment: resp.content };
}

/* ============================================================
   7️⃣ FINAL REPORT NODE
============================================================ */
async function reportNode(state) {
  const report = {
    input: state.cleaned,
    facts: state.facts,
    verification: state.verification,
    judgment: state.judgment,
  };

  log("FINAL REPORT", report);

  return { final_report: report };
}

/* ============================================================
   BUILD GRAPH  (LangGraph v1.0.2 COMPLIANT)
============================================================ */
const graph = new StateGraph({
  channels: {
    user_input: null,
    cleaned: null,
    search_results: null,
    scraped: null,
    facts: null,
    verification: null,
    judgment: null,
    final_report: null,
  },
});

// Register nodes
graph.addNode("preprocess", preprocessNode);
graph.addNode("search", searchNode);
graph.addNode("scrape", scrapeNode);
graph.addNode("extract_facts", extractNode);
graph.addNode("verify_facts", verifyNode);
graph.addNode("llm_judgment", judgmentNode);
graph.addNode("report", reportNode);

// Add connections
graph.addEdge("__start__", "preprocess");
graph.addEdge("preprocess", "search");
graph.addEdge("search", "scrape");
graph.addEdge("scrape", "extract_facts");
graph.addEdge("extract_facts", "verify_facts");
graph.addEdge("verify_facts", "llm_judgment");
graph.addEdge("llm_judgment", "report");
graph.addEdge("report", "__end__");

// Compile pipeline
const app = graph.compile();




/* ============================================================
   RUN PIPELINE
============================================================ */
(async () => {
  const input = `
Government will give 1 lakh rupees to every citizen this month.
  `;

  console.log("\n🔥 Starting Fake News Pipeline...\n");

  const result = await app.invoke({ user_input: input });

  console.log("\n========== FINAL OUTPUT ==========");
  console.log(JSON.stringify(result.final_report, null, 2));
})();
