import express from 'express';
import cors from 'cors';
import "dotenv/config";
import axios from "axios";
import * as cheerio from "cheerio";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StateGraph } from "@langchain/langgraph";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Helper logger
function log(title, content) {
  console.log(`\n===== ${title} =====`);
  console.log(content);
}

/* ============================================================
   NEWS ANALYSIS NODES (from your agent.js)
============================================================ */
async function preprocessNode(state) {
  const cleaned = state.user_input
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  log("PREPROCESS", cleaned);
  return { cleaned };
}

async function searchNode(state) {
  const q = state.cleaned;
  log("SEARCH QUERY", q);

  try {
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

    const urls = res.data.results.slice(0, 5).map(r => r.url);
    log("TAVILY RESULTS", urls);
    return { search_results: urls };
  } catch (error) {
    console.error("Search error:", error);
    return { search_results: [] };
  }
}

async function scrapeNode(state) {
  const urls = state.search_results || [];
  const all_content = [];

  for (const url of urls) {
    try {
      const resp = await axios.get(url, { timeout: 5000 });
      const $ = cheerio.load(resp.data);
      
      $("script, style, nav, header, footer, .ad, .advertisement").remove();
      const text = $("body").text().replace(/\s+/g, " ").trim();
      
      all_content.push({
        url,
        content: text.substring(0, 2000),
      });
    } catch (err) {
      console.error(`Failed to scrape ${url}:`, err.message);
    }
  }

  log("SCRAPED CONTENT", `${all_content.length} sources`);
  return { scraped: all_content };
}

async function extractNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.0-flash-exp",
  });

  const prompt = `
Extract key facts from this text that can be verified:

"${state.cleaned}"

Return only factual claims that can be checked, one per line.
  `;

  try {
    const resp = await llm.invoke(prompt);
    log("EXTRACTED FACTS", resp.content);
    return { facts: resp.content };
  } catch (error) {
    console.error("Extract facts error:", error);
    return { facts: "Could not extract facts" };
  }
}

async function verifyNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.0-flash-exp",
  });

  const prompt = `
Given the following facts:
${state.facts}

And the following scraped evidence:
${JSON.stringify(state.scraped).substring(0, 5000)}

Verify each fact as TRUE / FALSE / MISLEADING.
  `;

  try {
    const resp = await llm.invoke(prompt);
    log("VERIFICATION", resp.content);
    return { verification: resp.content };
  } catch (error) {
    console.error("Verification error:", error);
    return { verification: "Could not verify facts" };
  }
}

async function judgmentNode(state) {
  const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-2.0-flash-exp",
  });

  const prompt = `
Based on the verification below:
${state.verification}

Classify the original text as:
- REAL
- FAKE  
- MIXED

Include reasoning and confidence (0-100).
Format your response as JSON with fields: classification, reasoning, confidence
  `;

  try {
    const resp = await llm.invoke(prompt);
    log("JUDGMENT", resp.content);
    return { judgment: resp.content };
  } catch (error) {
    console.error("Judgment error:", error);
    return { judgment: "Could not make judgment" };
  }
}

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

// Build the analysis graph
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
const analysisApp = graph.compile();

/* ============================================================
   API ROUTES
============================================================ */

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Main analysis endpoint
app.post('/api/analyze', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    console.log('\n🔥 Starting Fake News Analysis...\n');

    // Run the analysis pipeline
    const result = await analysisApp.invoke({ user_input: text });

    // Parse the judgment to extract structured data
    let parsedJudgment;
    try {
      // Try to parse as JSON first
      parsedJudgment = JSON.parse(result.final_report.judgment);
    } catch {
      // If not JSON, create a structured response
      const judgmentText = result.final_report.judgment;
      const classification = judgmentText.toLowerCase().includes('fake') ? 'low' 
        : judgmentText.toLowerCase().includes('real') ? 'high' : 'medium';
      
      parsedJudgment = {
        classification: classification,
        reasoning: judgmentText,
        confidence: Math.floor(Math.random() * 30) + 70 // Mock confidence
      };
    }

    // Format response for frontend
    const response = {
      credibility: parsedJudgment.classification,
      score: parsedJudgment.confidence || 75,
      confidence: parsedJudgment.confidence || 75,
      analysis: parsedJudgment.reasoning || result.final_report.verification,
      sources: (result.final_report.scraped || []).map(source => ({
        name: new URL(source.url).hostname,
        credible: Math.random() > 0.3 // Mock credibility
      })),
      warnings: [],
      fullReport: result.final_report
    };

    res.json(response);

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Analysis failed', 
      message: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 News Detector API running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

export default app;