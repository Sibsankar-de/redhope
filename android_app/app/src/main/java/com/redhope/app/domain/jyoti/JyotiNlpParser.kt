package com.redhope.app.domain.jyoti

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.NaturalLanguageSearchQuery
import com.redhope.app.domain.model.RequestUrgency

object JyotiNlpParser {

    private val knownCities = listOf(
        "Bengaluru", "Bangalore", "Mumbai", "Delhi", "New Delhi", "Chennai",
        "Kolkata", "Hyderabad", "Pune", "Ahmedabad", "Jaipur", "Lucknow",
        "Kochi", "Chandigarh", "Bhopal", "Indore", "Patna", "Bhubaneswar",
        "Guwahati", "Nagpur", "Surat", "Visakhapatnam", "Thiruvananthapuram",
        "Coimbatore", "Mysuru", "Mysore", "Varanasi", "Noida", "Gurugram"
    )

    private val cityAliases = mapOf(
        "bangalore" to "Bengaluru",
        "mysore" to "Mysuru"
    )

    private val bloodGroupPatterns: List<Pair<Regex, BloodGroup>> = listOf(
        Regex("""\bab\s*(?:\+|pos(?:itive)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.AB_POSITIVE,
        Regex("""\bab\s*(?:-|neg(?:ative)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.AB_NEGATIVE,
        Regex("""(?<![a-z])ab\+(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.AB_POSITIVE,
        Regex("""(?<![a-z])ab-(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.AB_NEGATIVE,
        Regex("""\ba\s*(?:\+|pos(?:itive)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.A_POSITIVE,
        Regex("""\ba\s*(?:-|neg(?:ative)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.A_NEGATIVE,
        Regex("""(?<![a-z])a\+(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.A_POSITIVE,
        Regex("""(?<![a-z])a-(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.A_NEGATIVE,
        Regex("""\bb\s*(?:\+|pos(?:itive)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.B_POSITIVE,
        Regex("""\bb\s*(?:-|neg(?:ative)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.B_NEGATIVE,
        Regex("""(?<![a-z])b\+(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.B_POSITIVE,
        Regex("""(?<![a-z])b-(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.B_NEGATIVE,
        Regex("""\bo\s*(?:\+|pos(?:itive)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.O_POSITIVE,
        Regex("""\bo\s*(?:-|neg(?:ative)?)\b""", RegexOption.IGNORE_CASE) to BloodGroup.O_NEGATIVE,
        Regex("""(?<![a-z])o\+(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.O_POSITIVE,
        Regex("""(?<![a-z])o-(?![a-z0-9])""", RegexOption.IGNORE_CASE) to BloodGroup.O_NEGATIVE
    )

    private val unitsRegex = Regex(
        """\b(\d{1,2})\s*(?:units?|bags?|pints?|bottles?|यूनिट|ইউনিট)\b""",
        RegexOption.IGNORE_CASE
    )
    private val phoneRegex = Regex("""(?<!\d)(?:\+91[\s-]?)?([6-9]\d{9})(?!\d)""")
    private val hospitalRegex = Regex(
        """(?:(?:at|in|near)\s+)?([A-Z][A-Za-z.&'-]+(?:\s+[A-Z][A-Za-z.&'-]+){0,2}\s+(?:Hospital|Medical\s+Center|Medical\s+College|Clinic|Blood\s+Bank|Institute|Trust))\b"""
    )
    private val patientRegex = Regex(
        """(?:patient(?:\s+name)?\s*(?::|is)?\s*|for\s+)([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)"""
    )
    private val cityPrepositionRegex = Regex(
        """\b(?:in|at|near|around|from)\s+([A-Z][a-z]{2,20}(?:\s+[A-Z][a-z]{2,15})?)"""
    )

    fun extractBloodGroup(text: String): BloodGroup? {
        for ((regex, group) in bloodGroupPatterns) {
            if (regex.containsMatchIn(text)) {
                return group
            }
        }
        return null
    }

    fun extractCity(text: String): String {
        val lower = text.lowercase()
        knownCities.firstOrNull { city ->
            Regex("""\b${Regex.escape(city.lowercase())}\b""").containsMatchIn(lower)
        }?.let { matched ->
            return cityAliases[matched.lowercase()] ?: matched
        }

        val prepMatch = cityPrepositionRegex.find(text)?.groupValues?.getOrNull(1)?.trim()
        if (!prepMatch.isNullOrBlank() && !prepMatch.contains("Hospital", ignoreCase = true)) {
            return cityAliases[prepMatch.lowercase()] ?: prepMatch
        }
        return ""
    }

    fun extractUrgency(text: String): RequestUrgency? {
        val lower = text.lowercase()
        return when {
            containsAny(
                lower,
                "critical", "emergency", "icu", "immediate", "stat", "life threatening",
                "आपातकाल", "तुरंत", "अत्यंत", "জরুরি", "অবিলম্বে", "அவசரம்", "తక్షణ", "तातडी"
            ) -> RequestUrgency.CRITICAL
            containsAny(
                lower,
                "urgent", "asap", "today", "soon", "high", "जल्दी", "আজই", "अर्जंट"
            ) -> RequestUrgency.HIGH
            containsAny(lower, "normal", "routine", "scheduled", "planned") -> RequestUrgency.NORMAL
            else -> null
        }
    }

    fun parseSearchQuery(query: String): NaturalLanguageSearchQuery {
        val trimmed = query.trim()
        val bloodGroup = extractBloodGroup(trimmed)
        val city = extractCity(trimmed)
        val urgency = extractUrgency(trimmed)

        val fallbackLocation = if (city.isNotBlank()) {
            city
        } else {
            stripSearchNoise(trimmed, bloodGroup)
        }

        val parts = buildList {
            bloodGroup?.let { add(it.label) }
            if (fallbackLocation.isNotBlank()) add(fallbackLocation)
            urgency?.let { add(it.displayName) }
        }
        val summary = if (parts.isEmpty()) {
            "Showing verified blood banks"
        } else {
            "Jyoti understood: ${parts.joinToString(" • ")}"
        }

        return NaturalLanguageSearchQuery(
            bloodGroup = bloodGroup,
            locationQuery = fallbackLocation,
            urgency = urgency,
            rawQuery = trimmed,
            interpretationSummary = summary
        )
    }

    fun extractBloodRequest(
        text: String,
        fallbackCity: String = "",
        fallbackPhone: String = ""
    ): ExtractedBloodRequest {
        val trimmed = text.trim()
        val bloodGroup = extractBloodGroup(trimmed)
        val units = unitsRegex.find(trimmed)?.groupValues?.getOrNull(1)?.toIntOrNull()?.coerceIn(1, 20) ?: 1
        val city = extractCity(trimmed).ifBlank { fallbackCity.trim() }
        val phone = phoneRegex.find(trimmed)?.groupValues?.getOrNull(1) ?: fallbackPhone.trim()
        val hospital = hospitalRegex.find(trimmed)?.groupValues?.getOrNull(1)?.trim().orEmpty()
        val rawPatient = patientRegex.find(trimmed)?.groupValues?.getOrNull(1)?.trim().orEmpty()
        val patientName = if (rawPatient.equals(city, ignoreCase = true) ||
            hospital.contains(rawPatient, ignoreCase = true)
        ) {
            ""
        } else {
            rawPatient
        }
        val urgency = extractUrgency(trimmed) ?: RequestUrgency.HIGH

        val detectedParts = buildList {
            bloodGroup?.let { add(it.label) }
            add("$units unit${if (units == 1) "" else "s"}")
            add(urgency.displayName)
            if (hospital.isNotBlank()) add(hospital)
            if (city.isNotBlank()) add(city)
            if (phone.isNotBlank()) add(phone)
        }

        return ExtractedBloodRequest(
            patientName = patientName,
            bloodGroup = bloodGroup,
            unitsNeeded = units,
            hospitalName = hospital,
            address = hospital,
            city = city,
            contactPhone = phone,
            urgency = urgency,
            notes = if (trimmed.length > 12) trimmed else "",
            confidenceSummary = "Extracted: ${detectedParts.joinToString(" • ")}"
        )
    }

    fun detectIntent(query: String): JyotiIntent {
        val lower = query.lowercase()
        val hasBloodGroup = extractBloodGroup(query) != null

        return when {
            containsAny(
                lower,
                "create request", "need blood", "emergency request", "raise request", "patient",
                "units", "bags", "icu", "hospital", "रक्त चाहिए", "खून चाहिए", "आपातकाल",
                "রক্ত দরকার", "রক্ত চাই", "இரத்தம் தேவை", "రక్తం కావాలి", "रक्त हवे"
            ) && (hasBloodGroup || containsAny(lower, "request", "patient", "units", "hospital", "urgent", "emergency")) ->
                JyotiIntent.EMERGENCY_REQUEST

            containsAny(
                lower,
                "camp", "camps", "drive", "event", "शिविर", "कैंप", "ক্যাম্প", "শিবির", "முகாம்", "క్యాంప్"
            ) -> JyotiIntent.CAMP_DISCOVERY

            containsAny(
                lower,
                "eligible", "eligibility", "can i donate", "who can donate", "age", "weight",
                "90 days", "cooldown", "tattoo", "hemoglobin", "पात्र", "योग्य", "যোগ্যতা", "தகுதி",
                "রক্তদান করতে পারি", "रक्तदान कर सकता", "रक्तदान कर सकती",
                "இரத்ததானம் செய்யலாமா", "రక్తదానం చేయవచ్చా", "रक्तदान करू शकतो"
            ) -> JyotiIntent.ELIGIBILITY_CHECK

            containsAny(
                lower,
                "compatible", "compatibility", "universal donor", "universal recipient",
                "which blood", "donate to", "receive from"
            ) -> JyotiIntent.BLOOD_COMPATIBILITY

            containsAny(
                lower,
                "how to donate", "faq", "procedure", "process", "side effect", "after donation",
                "before donation", "guidance", "safe", "रक्तदान", "রক্তদান", "இரத்த தானம்"
            ) -> JyotiIntent.DONATION_FAQ

            containsAny(
                lower,
                "navigate", "where is", "open ", "go to", "how do i use", "screen", "tab", "profile",
                "donor hub", "notifications", "alerts"
            ) -> JyotiIntent.PLATFORM_NAVIGATION

            containsAny(
                lower,
                "blood bank", "organization", "hospital", "clinic", "nearby", "center", "centre",
                "ब्लड बैंक", "ব্লাড ব্যাংক"
            ) && !hasBloodGroup -> JyotiIntent.ORGANIZATION_DISCOVERY

            hasBloodGroup || containsAny(
                lower,
                "find", "search", "available", "availability", "stock", "blood", "खोज", "খুঁজুন"
            ) -> JyotiIntent.BLOOD_SEARCH

            else -> JyotiIntent.GENERAL_HELP
        }
    }

    private fun stripSearchNoise(query: String, bloodGroup: BloodGroup?): String {
        var cleaned = query
        if (bloodGroup != null) {
            bloodGroupPatterns.forEach { (regex, _) ->
                cleaned = cleaned.replace(regex, " ")
            }
        }
        val noiseWords = listOf(
            "find", "search", "need", "blood", "bank", "banks", "hospital", "hospitals",
            "available", "availability", "near", "in", "at", "around", "for", "urgent",
            "emergency", "critical", "please", "me", "units", "unit", "group"
        )
        noiseWords.forEach { word ->
            cleaned = cleaned.replace(Regex("""\b$word\b""", RegexOption.IGNORE_CASE), " ")
        }
        return cleaned.replace(Regex("""\s+"""), " ").trim()
    }

    private fun containsAny(text: String, vararg keywords: String): Boolean =
        keywords.any { text.contains(it, ignoreCase = true) }
}
