package com.redhope.app.domain.model

enum class BloodGroup(
    val label: String,
    val apiValue: String
) {
    A_POSITIVE("A+", "A_POS"),
    A_NEGATIVE("A-", "A_NEG"),
    B_POSITIVE("B+", "B_POS"),
    B_NEGATIVE("B-", "B_NEG"),
    AB_POSITIVE("AB+", "AB_POS"),
    AB_NEGATIVE("AB-", "AB_NEG"),
    O_POSITIVE("O+", "O_POS"),
    O_NEGATIVE("O-", "O_NEG");

    companion object {
        fun fromLabel(label: String): BloodGroup? =
            entries.firstOrNull { it.label.equals(label.trim(), ignoreCase = true) }

        fun fromApiValue(value: String): BloodGroup? =
            entries.firstOrNull { it.apiValue.equals(value.trim(), ignoreCase = true) }
    }
}
