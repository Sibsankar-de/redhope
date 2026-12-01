package com.redhope.app.domain.model

enum class BloodGroup(val label: String) {
    A_POSITIVE("A+"),
    A_NEGATIVE("A-"),
    B_POSITIVE("B+"),
    B_NEGATIVE("B-"),
    AB_POSITIVE("AB+"),
    AB_NEGATIVE("AB-"),
    O_POSITIVE("O+"),
    O_NEGATIVE("O-");

    companion object {
        fun fromLabel(label: String): BloodGroup? =
            entries.firstOrNull { it.label.equals(label.trim(), ignoreCase = true) }
    }
}
