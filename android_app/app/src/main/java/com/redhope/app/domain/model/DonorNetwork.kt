package com.redhope.app.domain.model

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit

enum class MilestoneTier(val displayName: String) {
    BRONZE("Bronze"),
    SILVER("Silver"),
    GOLD("Gold"),
    LIFESAVER("Lifesaver")
}

data class DonorMilestone(
    val id: String,
    val title: String,
    val description: String,
    val requiredDonations: Int,
    val isUnlocked: Boolean,
    val tier: MilestoneTier
)

enum class DonorEligibilityStatus(val displayName: String) {
    ELIGIBLE("Eligible to Donate"),
    COOLDOWN("Recovery Cooldown")
}

data class DonationRecord(
    val id: String,
    val donationDate: String,
    val organizationName: String,
    val city: String,
    val bloodGroup: BloodGroup,
    val unitsDonated: Int,
    val campName: String? = null,
    val notes: String = ""
)

data class LogDonationInput(
    val donationDate: String,
    val organizationName: String,
    val city: String,
    val bloodGroup: BloodGroup,
    val unitsDonated: Int,
    val campName: String = "",
    val notes: String = ""
)

enum class VerifiedDonorTier(val displayName: String) {
    UNVERIFIED("Standard Donor"),
    COMMUNITY_VERIFIED("Community Verified"),
    HOSPITAL_VERIFIED("Hospital Verified"),
    AMBASSADOR("RedHope Ambassador")
}

data class VerifiedDonorRecognition(
    val tier: VerifiedDonorTier = VerifiedDonorTier.UNVERIFIED,
    val isVerified: Boolean = false,
    val verificationSource: String = "No verified donations yet",
    val verifiedDonationsCount: Int = 0,
    val badgeCode: String = "RH-STD"
)

data class DonorStats(
    val totalDonations: Int,
    val totalUnits: Int,
    val eligibilityStatus: DonorEligibilityStatus,
    val daysUntilEligible: Int,
    val nextEligibleDateLabel: String,
    val milestones: List<DonorMilestone>,
    val recognition: VerifiedDonorRecognition = VerifiedDonorRecognition()
)

object ShareableDonorBadgeFormatter {
    fun format(donorName: String, stats: DonorStats): String = buildString {
        val name = donorName.trim().ifBlank { "RedHope Donor" }
        appendLine("REDHOPE VERIFIED DONOR RECOGNITION")
        appendLine("Donor: $name")
        appendLine("Status: ${stats.recognition.tier.displayName} (${stats.recognition.badgeCode})")
        appendLine("Verified Donations: ${stats.recognition.verifiedDonationsCount} (${stats.totalUnits} units)")
        appendLine("Verification: ${stats.recognition.verificationSource}")
        append("Saving lives together on RedHope")
    }
}

object DonorNetworkCalculator {
    private const val COOLDOWN_DAYS = 90L
    private const val DATE_PATTERN = "yyyy-MM-dd"

    private val milestoneSpecs = listOf(
        MilestoneSpec("FIRST_DROP", "First Drop", "Completed your first blood donation", 1, MilestoneTier.BRONZE),
        MilestoneSpec("LIFESAVER_BRONZE", "Bronze Lifesaver", "Completed 3 blood donations", 3, MilestoneTier.BRONZE),
        MilestoneSpec("LIFESAVER_SILVER", "Silver Lifesaver", "Completed 5 blood donations", 5, MilestoneTier.SILVER),
        MilestoneSpec("LIFESAVER_GOLD", "Gold Lifesaver", "Completed 10 blood donations", 10, MilestoneTier.GOLD),
        MilestoneSpec("HERO_PLATINUM", "Platinum Hero", "Completed 25 blood donations", 25, MilestoneTier.LIFESAVER)
    )

    private data class MilestoneSpec(
        val id: String,
        val title: String,
        val description: String,
        val requiredDonations: Int,
        val tier: MilestoneTier
    )

    fun computeStats(
        history: List<DonationRecord>,
        lastDonationDateFallback: String = "",
        todayMillis: Long = System.currentTimeMillis()
    ): DonorStats {
        val totalDonations = history.size
        val totalUnits = history.sumOf { it.unitsDonated }
        val milestones = milestoneSpecs.map { spec ->
            DonorMilestone(
                id = spec.id,
                title = spec.title,
                description = spec.description,
                requiredDonations = spec.requiredDonations,
                isUnlocked = totalDonations >= spec.requiredDonations,
                tier = spec.tier
            )
        }

        val latestDate = history.mapNotNull { parseDateMillis(it.donationDate) }.maxOrNull()
            ?: parseDateMillis(lastDonationDateFallback)

        val recognition = computeRecognition(totalDonations)

        if (latestDate == null) {
            return DonorStats(
                totalDonations = totalDonations,
                totalUnits = totalUnits,
                eligibilityStatus = DonorEligibilityStatus.ELIGIBLE,
                daysUntilEligible = 0,
                nextEligibleDateLabel = "Ready now",
                milestones = milestones,
                recognition = recognition
            )
        }

        val cooldownMillis = TimeUnit.DAYS.toMillis(COOLDOWN_DAYS)
        val eligibleAtMillis = latestDate + cooldownMillis
        val todayStartMillis = startOfDayMillis(todayMillis)
        val remainingMillis = eligibleAtMillis - todayStartMillis

        return if (remainingMillis <= 0L) {
            DonorStats(
                totalDonations = totalDonations,
                totalUnits = totalUnits,
                eligibilityStatus = DonorEligibilityStatus.ELIGIBLE,
                daysUntilEligible = 0,
                nextEligibleDateLabel = "Ready now",
                milestones = milestones,
                recognition = recognition
            )
        } else {
            val daysLeft = ((remainingMillis + TimeUnit.DAYS.toMillis(1) - 1) / TimeUnit.DAYS.toMillis(1)).toInt()
            DonorStats(
                totalDonations = totalDonations,
                totalUnits = totalUnits,
                eligibilityStatus = DonorEligibilityStatus.COOLDOWN,
                daysUntilEligible = daysLeft,
                nextEligibleDateLabel = formatDateMillis(eligibleAtMillis),
                milestones = milestones,
                recognition = recognition
            )
        }
    }

    private fun computeRecognition(totalDonations: Int): VerifiedDonorRecognition = when {
        totalDonations >= 10 -> VerifiedDonorRecognition(
            tier = VerifiedDonorTier.AMBASSADOR,
            isVerified = true,
            verificationSource = "RedHope Verified Lifesaver Ambassador",
            verifiedDonationsCount = totalDonations,
            badgeCode = "RH-AMB-$totalDonations"
        )
        totalDonations >= 3 -> VerifiedDonorRecognition(
            tier = VerifiedDonorTier.HOSPITAL_VERIFIED,
            isVerified = true,
            verificationSource = "Hospital & Blood Bank Verified",
            verifiedDonationsCount = totalDonations,
            badgeCode = "RH-HSP-$totalDonations"
        )
        totalDonations >= 1 -> VerifiedDonorRecognition(
            tier = VerifiedDonorTier.COMMUNITY_VERIFIED,
            isVerified = true,
            verificationSource = "Verified via Camp / Donor Network",
            verifiedDonationsCount = totalDonations,
            badgeCode = "RH-COM-$totalDonations"
        )
        else -> VerifiedDonorRecognition()
    }

    fun parseDateMillis(raw: String): Long? {
        val trimmed = raw.trim().take(10)
        if (!Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(trimmed)) return null
        val formatter = SimpleDateFormat(DATE_PATTERN, Locale.US).apply {
            isLenient = false
            timeZone = TimeZone.getTimeZone("UTC")
        }
        return runCatching { formatter.parse(trimmed)?.time }.getOrNull()
    }

    private fun startOfDayMillis(millis: Long): Long {
        val cal = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
            timeInMillis = millis
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        return cal.timeInMillis
    }

    private fun formatDateMillis(millis: Long): String {
        val formatter = SimpleDateFormat(DATE_PATTERN, Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }
        return formatter.format(millis)
    }
}
