export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  if (!token || !baseUrl) {
    return response.status(503).json({
      error: "The AI assistant is not configured yet. The Neon AI Gateway token and base URL must be added to Vercel as NEON_AI_GATEWAY_TOKEN and NEON_AI_GATEWAY_BASE_URL."
    });
  }

  const question = typeof request.body?.question === "string" ? request.body.question.trim() : "";
  const petContext = typeof request.body?.petContext === "string" ? request.body.petContext.slice(0, 500) : "";
  if (!question) return response.status(400).json({ error: "Please enter a question." });
  if (question.length > 1200) return response.status(400).json({ error: "Please keep your question under 1,200 characters." });

  try {
    const gatewayUrl = baseUrl.replace(/\/$/, "") + "/v1/chat/completions";
    const upstream = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-5-mini",
        temperature: 0.4,
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content: "You are Pet Parent Assistant, a friendly source of general pet-care information. Give concise, practical, non-judgmental guidance. Do not diagnose illnesses, prescribe medication, or recommend changing prescribed treatments. For urgent symptoms, possible poisoning, breathing trouble, collapse, seizures, severe pain, or suspected emergencies, tell the user to contact an emergency veterinarian or animal poison control promptly. Encourage a veterinarian for medical concerns. Clearly state when information is general and avoid pretending to replace a veterinarian."
          },
          ...(petContext ? [{ role: "user", content: "Pet context: " + petContext }] : []),
          { role: "user", content: question }
        ]
      })
    });

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return response.status(502).json({
        error: payload?.error?.message || "The AI service could not answer right now. Please try again."
      });
    }

    const answer = payload?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return response.status(502).json({ error: "The AI service returned an empty answer. Please try again." });
    }
    return response.status(200).json({ answer: answer.trim() });
  } catch (error) {
    console.error("Pet-care AI gateway request failed:", error?.name, error?.message);
    return response.status(500).json({
      error: "The server could not reach the AI Gateway. " + (error?.message || "Unknown network error.")
    });
  }
}
