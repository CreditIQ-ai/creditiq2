const https = require("https");

exports.handler = async function (event) {

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid request body" }) };
  }

  const {
    businessName, industry, years,
    revenue, expenses, loans,
    gst, rating, loanAmount
  } = body;

  if (!revenue || !industry) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Please fill in Industry and Monthly Revenue" })
    };
  }

  const margin = revenue > 0
    ? Math.round(((revenue - expenses) / revenue) * 100)
    : 0;

  const prompt = `You are a senior credit analyst AI for an Indian SME lending platform.
Return ONLY a valid JSON object. No markdown. No explanation. No extra text. Just the JSON.

Business: ${businessName || "Unknown"}
Industry: ${industry}
Years operating: ${years || 0}
Monthly revenue: ${revenue}
Monthly expenses: ${expenses || 0}
Profit margin: ${margin}%
Existing loans: ${loans || "none"}
GST compliance: ${gst || "unknown"}
Customer rating: ${rating || "unknown"}
Loan requested: ${loanAmount || 0}

Return exactly this structure:
{
  "score": 720,
  "grade": "AA",
  "verdict": "Approved",
  "cashflow_score": 78,
  "compliance_score": 85,
  "reputation_score": 80,
  "stability_score": 72,
  "strengths": ["strength one", "strength two", "strength three"],
  "risks": ["risk one", "risk two"],
  "max_recommended_loan": 2500000,
  "interest_rate_band": "12-14%",
  "summary": "Two to three sentences explaining the verdict to a lender."
}`;

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024
    }
  });

  const apiKey = process.env.GEMINI_API_KEY2;

  const options = {
    hostname: "generativelanguage.googleapis.com",
    path: `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(requestBody)
    }
  };

  try {
    const aiResponse = await new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = "";
        res.on("data", chunk => data += chunk);
        res.on("end", () => {
          try { resolve(JSON.parse(data)); }
          catch (e) { reject(new Error("Could not parse AI response")); }
        });
      });
      req.on("error", reject);
      req.write(requestBody);
      req.end();
    });

    const text = aiResponse?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!text) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "AI returned empty response. Check your API key." })
      };
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
if (!jsonMatch) {
  return {
    statusCode: 500,
    body: JSON.stringify({ error: "Could not extract JSON from AI response" })
  };
}
const scored = JSON.parse(jsonMatch[0]);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scored)
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Scoring failed: " + error.message })
    };
  }
};
