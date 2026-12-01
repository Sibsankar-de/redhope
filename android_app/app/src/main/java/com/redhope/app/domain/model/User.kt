package com.redhope.app.domain.model

data class DonorRegistration(
    val isRegistered: Boolean,
    val isAvailable: Boolean,
    val lastDonationDate: String,
    val medicalNotes: String
)

data class UserProfile(
    val id: String,
    val fullName: String,
    val email: String,
    val phone: String,
    val city: String,
    val bloodGroup: BloodGroup?,
    val donorRegistration: DonorRegistration?
) {
    val isDonor: Boolean
        get() = donorRegistration?.isRegistered == true
}
