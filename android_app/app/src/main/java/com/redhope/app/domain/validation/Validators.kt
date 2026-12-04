package com.redhope.app.domain.validation

object Validators {
    private val emailRegex = Regex("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")
    private val phoneRegex = Regex("^[+]?[0-9\\s-]{6,20}$")

    fun validateRequired(value: String, fieldName: String): String? =
        if (value.isBlank()) "$fieldName is required." else null

    fun validateMinLength(value: String, minLength: Int, fieldName: String): String? {
        val trimmed = value.trim()
        return when {
            trimmed.isEmpty() -> "$fieldName is required."
            trimmed.length < minLength -> "$fieldName must be at least $minLength characters."
            else -> null
        }
    }

    fun validateEmail(email: String): String? {
        val trimmed = email.trim()
        return when {
            trimmed.isEmpty() -> "Email is required."
            !emailRegex.matches(trimmed) -> "Enter a valid email address."
            else -> null
        }
    }

    fun validateOptionalEmail(email: String): String? {
        val trimmed = email.trim()
        if (trimmed.isEmpty()) return null
        return if (!emailRegex.matches(trimmed)) "Enter a valid email address." else null
    }

    fun validateLoginIdentifier(identifier: String): String? {
        val trimmed = identifier.trim()
        if (trimmed.isEmpty()) return "Email or phone number is required."
        return if (trimmed.contains("@")) {
            validateEmail(trimmed)
        } else {
            validatePhone(trimmed)
        }
    }

    fun validateAge(ageText: String): String? {
        val trimmed = ageText.trim()
        if (trimmed.isEmpty()) return "Age is required."
        val parsed = trimmed.toIntOrNull()
        return if (parsed == null || parsed < 13 || parsed > 120) {
            "Enter a valid age (13-120)."
        } else {
            null
        }
    }

    fun validatePassword(password: String, minLength: Int = 8): String? =
        when {
            password.isEmpty() -> "Password is required."
            password.length < minLength -> "Password must be at least $minLength characters."
            else -> null
        }

    fun validatePhone(phone: String): String? {
        val trimmed = phone.trim()
        return when {
            trimmed.isEmpty() -> "Phone number is required."
            !phoneRegex.matches(trimmed) -> "Enter a valid phone number."
            else -> null
        }
    }

    fun validateUnits(unitsText: String): String? {
        val parsed = unitsText.trim().toIntOrNull()
        return when {
            parsed == null -> "Enter a valid number of units."
            parsed < 1 || parsed > 50 -> "Units must be between 1 and 50."
            else -> null
        }
    }

    fun validateDonationUnits(unitsText: String): String? {
        val parsed = unitsText.trim().toIntOrNull()
        return when {
            parsed == null -> "Enter a valid number of units."
            parsed < 1 || parsed > 5 -> "Units donated must be between 1 and 5."
            else -> null
        }
    }

    fun validateIsoDate(value: String, fieldName: String = "Date"): String? {
        val trimmed = value.trim()
        if (trimmed.isEmpty()) return "$fieldName is required."
        if (!Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(trimmed)) {
            return "Use YYYY-MM-DD format."
        }
        return null
    }
}
