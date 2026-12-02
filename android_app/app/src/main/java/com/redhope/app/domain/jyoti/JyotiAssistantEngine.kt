package com.redhope.app.domain.jyoti

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CampRecommendation
import com.redhope.app.domain.model.ContextualInsight
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.JyotiActionChip
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.RequestStatus
import java.util.UUID

object JyotiAssistantEngine {

    fun generateReply(
        query: String,
        language: JyotiLanguage,
        userContext: JyotiUserContext,
        organizations: List<Organization>,
        camps: List<DonationCamp>,
        timestampLabel: String = "Just now"
    ): JyotiMessage {
        val intent = JyotiNlpParser.detectIntent(query)

        return when (intent) {
            JyotiIntent.BLOOD_SEARCH, JyotiIntent.ORGANIZATION_DISCOVERY ->
                buildSearchReply(query, intent, language, userContext, organizations, timestampLabel)

            JyotiIntent.EMERGENCY_REQUEST ->
                buildEmergencyRequestReply(query, language, userContext, timestampLabel)

            JyotiIntent.CAMP_DISCOVERY ->
                buildCampReply(query, language, userContext, camps, timestampLabel)

            JyotiIntent.ELIGIBILITY_CHECK ->
                JyotiMessage(
                    id = UUID.randomUUID().toString(),
                    isFromUser = false,
                    text = JyotiKnowledgeBase.eligibilityGuidance(language, userContext.daysUntilEligible),
                    timestampLabel = timestampLabel,
                    language = language,
                    intent = intent,
                    actions = listOf(
                        JyotiActionChip("Open Donor Hub", JyotiNavigationTarget.DonorHub),
                        JyotiActionChip("Update Profile", JyotiNavigationTarget.Profile)
                    ),
                    isDisclaimerVisible = true
                )

            JyotiIntent.DONATION_FAQ ->
                JyotiMessage(
                    id = UUID.randomUUID().toString(),
                    isFromUser = false,
                    text = JyotiKnowledgeBase.donationFaq(language),
                    timestampLabel = timestampLabel,
                    language = language,
                    intent = intent,
                    actions = listOf(
                        JyotiActionChip("Find Camps", JyotiNavigationTarget.Community(userContext.userCity)),
                        JyotiActionChip("Donor Hub", JyotiNavigationTarget.DonorHub)
                    ),
                    isDisclaimerVisible = true
                )

            JyotiIntent.BLOOD_COMPATIBILITY ->
                JyotiMessage(
                    id = UUID.randomUUID().toString(),
                    isFromUser = false,
                    text = JyotiKnowledgeBase.bloodCompatibilityGuide(language),
                    timestampLabel = timestampLabel,
                    language = language,
                    intent = intent,
                    actions = listOf(
                        JyotiActionChip("Search Blood", JyotiNavigationTarget.Search()),
                        JyotiActionChip("Create Request", JyotiNavigationTarget.CreateRequest())
                    ),
                    isDisclaimerVisible = true
                )

            JyotiIntent.PLATFORM_NAVIGATION, JyotiIntent.GENERAL_HELP ->
                JyotiMessage(
                    id = UUID.randomUUID().toString(),
                    isFromUser = false,
                    text = JyotiKnowledgeBase.navigationHelp(language),
                    timestampLabel = timestampLabel,
                    language = language,
                    intent = intent,
                    actions = listOf(
                        JyotiActionChip("Find Blood", JyotiNavigationTarget.Search(userContext.userBloodGroup, userContext.userCity)),
                        JyotiActionChip("Emergency Request", JyotiNavigationTarget.CreateRequest()),
                        JyotiActionChip("Donation Camps", JyotiNavigationTarget.Community(userContext.userCity))
                    ),
                    isDisclaimerVisible = false
                )
        }
    }

    fun recommendCamps(
        camps: List<DonationCamp>,
        userContext: JyotiUserContext
    ): List<CampRecommendation> {
        val city = userContext.userCity.trim()
        val group = userContext.userBloodGroup

        return camps.mapNotNull { camp ->
            if (camp.registeredCount >= camp.capacity && !camp.isRegistered) {
                return@mapNotNull null
            }
            var score = 0
            val reasons = mutableListOf<String>()

            if (city.isNotBlank() && camp.city.equals(city, ignoreCase = true)) {
                score += 50
                reasons.add("In your city (${camp.city})")
            } else if (camp.distanceKm != null && camp.distanceKm <= 15.0) {
                score += 30
                reasons.add("${camp.distanceKm.toInt()} km away")
            }

            if (group != null && (camp.targetBloodGroups.isEmpty() || group in camp.targetBloodGroups)) {
                score += 30
                if (group in camp.targetBloodGroups) {
                    reasons.add("Needs ${group.label}")
                }
            }

            val spotsLeft = (camp.capacity - camp.registeredCount).coerceAtLeast(0)
            if (spotsLeft > 0) {
                score += 10
                reasons.add("$spotsLeft spots open")
            }

            CampRecommendation(
                camp = camp,
                reason = reasons.joinToString(" • ").ifBlank { "Upcoming community drive" },
                matchScore = score
            )
        }.sortedByDescending { it.matchScore }
    }

    fun buildContextualInsights(
        userContext: JyotiUserContext,
        camps: List<DonationCamp>,
        requests: List<BloodRequest>
    ): List<ContextualInsight> {
        val insights = mutableListOf<ContextualInsight>()

        val matchingOpenRequests = requests.count { req ->
            req.status == RequestStatus.OPEN &&
                (userContext.userBloodGroup == null || req.bloodGroup == userContext.userBloodGroup)
        }
        if (userContext.isDonorAvailable && userContext.daysUntilEligible == 0 && matchingOpenRequests > 0) {
            val groupLabel = userContext.userBloodGroup?.label ?: "matching"
            insights.add(
                ContextualInsight(
                    title = "You can help nearby",
                    message = "$matchingOpenRequests open $groupLabel request(s) match your donor profile.",
                    actionLabel = "View Requests",
                    target = JyotiNavigationTarget.Requests
                )
            )
        }

        val topCamp = recommendCamps(camps, userContext).firstOrNull()
        if (topCamp != null) {
            insights.add(
                ContextualInsight(
                    title = "Recommended Camp",
                    message = "${topCamp.camp.title} (${topCamp.reason})",
                    actionLabel = "Explore Camps",
                    target = JyotiNavigationTarget.Community(userContext.userCity)
                )
            )
        }

        if (userContext.unreadNotificationsCount > 0) {
            insights.add(
                ContextualInsight(
                    title = "Unread Alerts",
                    message = "You have ${userContext.unreadNotificationsCount} unread alert(s) waiting.",
                    actionLabel = "Open Alerts",
                    target = JyotiNavigationTarget.Notifications
                )
            )
        }

        return insights
    }

    private fun buildSearchReply(
        query: String,
        intent: JyotiIntent,
        language: JyotiLanguage,
        userContext: JyotiUserContext,
        organizations: List<Organization>,
        timestampLabel: String
    ): JyotiMessage {
        val parsed = JyotiNlpParser.parseSearchQuery(query)
        val effectiveLocation = parsed.locationQuery.ifBlank { userContext.userCity }
        val effectiveGroup = parsed.bloodGroup

        val filtered = organizations.filter { org ->
            val locationMatches = effectiveLocation.isBlank() ||
                org.city.contains(effectiveLocation, ignoreCase = true) ||
                org.state.contains(effectiveLocation, ignoreCase = true) ||
                org.name.contains(effectiveLocation, ignoreCase = true)
            val groupMatches = effectiveGroup == null ||
                (org.availabilityFor(effectiveGroup)?.unitsAvailable ?: 0) > 0
            locationMatches && groupMatches
        }.take(4)

        val text = buildSearchSummaryText(language, effectiveGroup, effectiveLocation, filtered)
        val actionLabel = buildString {
            append("Search ")
            effectiveGroup?.let { append("${it.label} ") }
            if (effectiveLocation.isNotBlank()) append("in $effectiveLocation")
        }.trim().ifBlank { "Open Search" }

        return JyotiMessage(
            id = UUID.randomUUID().toString(),
            isFromUser = false,
            text = text,
            timestampLabel = timestampLabel,
            language = language,
            intent = intent,
            matchedOrganizations = filtered,
            actions = listOf(
                JyotiActionChip(
                    label = actionLabel,
                    target = JyotiNavigationTarget.Search(effectiveGroup, effectiveLocation)
                ),
                JyotiActionChip(
                    label = "Create Request",
                    target = JyotiNavigationTarget.CreateRequest(
                        JyotiNlpParser.extractBloodRequest(query, fallbackCity = effectiveLocation)
                    )
                )
            ),
            isDisclaimerVisible = false
        )
    }

    private fun buildEmergencyRequestReply(
        query: String,
        language: JyotiLanguage,
        userContext: JyotiUserContext,
        timestampLabel: String
    ): JyotiMessage {
        val extracted = JyotiNlpParser.extractBloodRequest(
            text = query,
            fallbackCity = userContext.userCity
        )
        val text = when (language) {
            JyotiLanguage.HINDI ->
                "मैंने आपके संदेश से रक्त अनुरोध का विवरण निकाल लिया है। नीचे दिए गए कार्ड की जांच करें और प्री-फ़िल्ड फॉर्म खोलें।"
            JyotiLanguage.BENGALI ->
                "আমি আপনার বার্তা থেকে রক্তের অনুরোধের তথ্য সংগ্রহ করেছি। নিচের প্রি-ফিল্ড ফর্মটি খুলে যাচাই করে জমা দিন।"
            else ->
                "I extracted the emergency request details from your message. Review the summary below and open the pre-filled form to submit."
        }

        return JyotiMessage(
            id = UUID.randomUUID().toString(),
            isFromUser = false,
            text = text,
            timestampLabel = timestampLabel,
            language = language,
            intent = JyotiIntent.EMERGENCY_REQUEST,
            extractedRequest = extracted,
            actions = listOf(
                JyotiActionChip(
                    label = "Open Pre-filled Request",
                    target = JyotiNavigationTarget.CreateRequest(extracted)
                ),
                JyotiActionChip(
                    label = "Search Blood Banks",
                    target = JyotiNavigationTarget.Search(extracted.bloodGroup, extracted.city)
                )
            ),
            isDisclaimerVisible = true
        )
    }

    private fun buildCampReply(
        query: String,
        language: JyotiLanguage,
        userContext: JyotiUserContext,
        camps: List<DonationCamp>,
        timestampLabel: String
    ): JyotiMessage {
        val parsedCity = JyotiNlpParser.extractCity(query).ifBlank { userContext.userCity }
        val contextWithCity = userContext.copy(userCity = parsedCity)
        val recommendations = recommendCamps(camps, contextWithCity).take(3)

        val text = if (recommendations.isEmpty()) {
            when (language) {
                JyotiLanguage.HINDI -> "अभी कोई सक्रिय रक्तदान शिविर नहीं मिला। आप Community टैब में जाकर जांच सकते हैं।"
                JyotiLanguage.BENGALI -> "এই মুহূর্তে কোনো সক্রিয় রক্তদান শিবির পাওয়া যায়নি। Community ট্যাবে দেখতে পারেন।"
                else -> "No matching upcoming donation camps were found right now. Open the Community tab to browse all camps."
            }
        } else {
            when (language) {
                JyotiLanguage.HINDI -> "आपके लिए ${recommendations.size} उपयुक्त रक्तदान शिविर मिले हैं:"
                JyotiLanguage.BENGALI -> "আপনার জন্য ${recommendations.size}টি উপযুক্ত রক্তদান শিবির পাওয়া গেছে:"
                else -> "Here are ${recommendations.size} recommended donation camp(s) for you:"
            }
        }

        return JyotiMessage(
            id = UUID.randomUUID().toString(),
            isFromUser = false,
            text = text,
            timestampLabel = timestampLabel,
            language = language,
            intent = JyotiIntent.CAMP_DISCOVERY,
            recommendedCamps = recommendations,
            actions = listOf(
                JyotiActionChip(
                    label = "Browse All Camps",
                    target = JyotiNavigationTarget.Community(parsedCity)
                )
            ),
            isDisclaimerVisible = false
        )
    }

    private fun buildSearchSummaryText(
        language: JyotiLanguage,
        bloodGroup: BloodGroup?,
        location: String,
        matches: List<Organization>
    ): String {
        val groupLabel = bloodGroup?.label ?: "blood"
        val locLabel = if (location.isBlank()) "your area" else location
        return if (matches.isEmpty()) {
            when (language) {
                JyotiLanguage.HINDI ->
                    "$locLabel में $groupLabel के लिए कोई सीधा मिलान नहीं मिला। आप Search टैब में फ़िल्टर बदलकर देख सकते हैं या आपातकालीन अनुरोध बना सकते हैं।"
                JyotiLanguage.BENGALI ->
                    "$locLabel-এ $groupLabel-এর জন্য সরাসরি কোনো মিল পাওয়া যায়নি। Search ট্যাবে ফিল্টার পরিবর্তন করুন বা জরুরি অনুরোধ তৈরি করুন।"
                else ->
                    "No verified organizations matched $groupLabel in $locLabel right now. Try broadening your search or creating an emergency request."
            }
        } else {
            when (language) {
                JyotiLanguage.HINDI ->
                    "$locLabel में $groupLabel के लिए ${matches.size} सत्यापित केंद्र मिले:"
                JyotiLanguage.BENGALI ->
                    "$locLabel-এ $groupLabel-এর জন্য ${matches.size}টি যাচাইকৃত কেন্দ্র পাওয়া গেছে:"
                else ->
                    "Found ${matches.size} verified organization(s) for $groupLabel in $locLabel:"
            }
        }
    }
}
