"""
AI Tax Assistant powered by Gemini API (via google-genai SDK) with graceful
multilingual fallback when GEMINI_API_KEY is not configured.
"""

from typing import Any, Dict, List
from config import Config

try:
    from google import genai
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False


LANGUAGE_NAMES = {
    "en": "English",
    "te": "Telugu (తెలుగు)",
    "hi": "Hindi (हिन्दी)",
}


def _fallback_response(message: str, language: str, context_summary: Dict[str, Any]) -> Dict[str, Any]:
    msg_lower = message.lower()
    rec_regime = context_summary.get("recommended_regime", "new").upper()
    savings = context_summary.get("potential_savings", 0)
    gross = context_summary.get("gross_income", 0)
    new_tax = context_summary.get("new_tax", 0)
    old_tax = context_summary.get("old_tax", 0)

    if language == "te":
        notice = "గమనిక: Gemini API కీ కాన్ఫిగర్ చేయబడలేదు. పరిమిత ఆఫ్‌లైన్ పన్ను సహాయం చూపబడుతోంది."
        if "regime" in msg_lower or "old" in msg_lower or "new" in msg_lower or "విధానం" in msg_lower:
            reply = (
                f"మీ మొత్తం వార్షిక ఆదాయం ₹{gross:,.0f} ఆధారంగా, పాత పన్ను విధానంలో అంచనా పన్ను ₹{old_tax:,.0f} "
                f"మరియు కొత్త పన్ను విధానంలో ₹{new_tax:,.0f}. మీకు సిఫార్సు చేయబడిన విధానం: {rec_regime} "
                f"(అంచనా పొదుపు: ₹{savings:,.0f})."
            )
        else:
            reply = (
                f"నమస్కారం! TAXGUIDE AI ఆఫ్‌లైన్ సహాయకుడు ఇక్కడ ఉన్నారు. మీ ప్రస్తుత డేటా ప్రకారం {rec_regime} పన్ను విధానం "
                f"మీకు ₹{savings:,.0f} వరకు పన్ను ఆదా చేయగలదు. Section 80C (పాత విధానంలో ₹1.5 లక్షల వరకు), "
                f"Section 80D ఆరోగ్య బీమా, మరియు Section 80CCD(2) ఎంప్లాయర్ NPS వంటి మినహాయింపులను పరిశీలించండి."
            )
        return {"reply": reply, "ai_configured": False, "notice": notice}

    if language == "hi":
        notice = "नोट: Gemini API कुंजी कॉन्फ़िगर नहीं की गई है। सीमित ऑफ़लाइन कर सहायता प्रदान की जा रही है।"
        if "regime" in msg_lower or "old" in msg_lower or "new" in msg_lower or "व्यवस्था" in msg_lower:
            reply = (
                f"आपकी कुल वार्षिक आय ₹{gross:,.0f} के आधार पर, पुरानी कर व्यवस्था में अनुमानित कर ₹{old_tax:,.0f} "
                f"और नई व्यवस्था में ₹{new_tax:,.0f} है। अनुशंसित व्यवस्था: {rec_regime} "
                f"(अनुमानित बचत: ₹{savings:,.0f})।"
            )
        else:
            reply = (
                f"नमस्ते! TAXGUIDE AI ऑफ़लाइन सहायक यहाँ है। आपके वित्तीय विवरण के अनुसार {rec_regime} कर व्यवस्था "
                f"से आप ₹{savings:,.0f} तक बचा सकते हैं। पुरानी व्यवस्था में Section 80C (₹1.5 लाख), 80D (स्वास्थ्य बीमा), "
                f"और दोनों व्यवस्थाओं में 80CCD(2) (नियोक्ता NPS) का लाभ देखें।"
            )
        return {"reply": reply, "ai_configured": False, "notice": notice}

    notice = "Gemini API key is not configured on the server. Running in limited offline tax-guidance mode."
    if "regime" in msg_lower or "old" in msg_lower or "new" in msg_lower or "compare" in msg_lower:
        reply = (
            f"Based on your gross annual income of ₹{gross:,.0f}, your estimated tax under the Old Regime is "
            f"₹{old_tax:,.0f} versus ₹{new_tax:,.0f} under the New Regime. "
            f"The {rec_regime} Regime is currently optimal for you, saving ₹{savings:,.0f}."
        )
    elif "80c" in msg_lower or "deduction" in msg_lower or "save" in msg_lower:
        reply = (
            f"Under the Old Regime, you can claim up to ₹1,50,000 under Section 80C (PPF, ELSS, EPF), "
            f"₹50,000 under 80CCD(1B) NPS, and health insurance under Section 80D. "
            f"Under the New Regime, Standard Deduction (₹75,000 for salaried) and Employer NPS u/s 80CCD(2) are available."
        )
    else:
        reply = (
            f"Hello! Here is a quick snapshot from your TAXGUIDE AI profile: Gross Income is ₹{gross:,.0f}, "
            f"and the {rec_regime} Regime is recommended (estimated savings of ₹{savings:,.0f}). "
            f"Ask me about Old vs New Regime, Section 80C/80D/80CCD(2), or how to optimize your deductions."
        )
    return {"reply": reply, "ai_configured": False, "notice": notice}


def ask_tax_assistant(
    message: str,
    language: str,
    context_summary: Dict[str, Any],
    recent_history: List[Dict[str, str]],
) -> Dict[str, Any]:
    api_key = (Config.GEMINI_API_KEY or "").strip()
    if not api_key or api_key == "your-gemini-api-key-here" or not HAS_GENAI:
        return _fallback_response(message, language, context_summary)

    lang_label = LANGUAGE_NAMES.get(language, "English")
    system_prompt = (
        f"You are TAXGUIDE AI, an expert Indian Income Tax planning assistant. "
        f"Always respond strictly in {lang_label} using clear, accurate, respectful language. "
        f"Use the taxpayer's live financial summary below to give personalized, regime-aware Indian tax guidance. "
        f"Never recommend Old-Regime-only deductions (like 80C, 80D, HRA, 24B) as claimable under the New Regime. "
        f"Keep answers structured, concise, and actionable.\n\n"
        f"Taxpayer Context:\n"
        f"- Financial Year: FY {context_summary.get('financial_year', '2025-26')}\n"
        f"- Age Group: {context_summary.get('age_group', 'below_60')}\n"
        f"- Employment Type: {context_summary.get('employment_type', 'salaried')}\n"
        f"- Gross Annual Income: ₹{context_summary.get('gross_income', 0):,.2f}\n"
        f"- Old Regime Tax: ₹{context_summary.get('old_tax', 0):,.2f}\n"
        f"- New Regime Tax: ₹{context_summary.get('new_tax', 0):,.2f}\n"
        f"- Recommended Regime: {context_summary.get('recommended_regime', 'new').upper()}\n"
        f"- Potential Savings: ₹{context_summary.get('potential_savings', 0):,.2f}\n"
    )

    history_text = ""
    for item in recent_history[-6:]:
        role_label = "User" if item["role"] == "user" else "Assistant"
        history_text += f"{role_label}: {item['message']}\n"

    full_prompt = f"{system_prompt}\nRecent Conversation:\n{history_text}User: {message}\nAssistant:"

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=Config.GEMINI_MODEL,
            contents=full_prompt,
        )
        reply_text = (response.text or "").strip()
        if not reply_text:
            return _fallback_response(message, language, context_summary)
        return {"reply": reply_text, "ai_configured": True, "notice": None}
    except Exception as exc:
        fallback = _fallback_response(message, language, context_summary)
        fallback["notice"] = f"AI service fallback active ({type(exc).__name__})."
        return fallback
