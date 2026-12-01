package com.redhope.app

import com.redhope.app.domain.validation.Validators
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class ValidatorsTest {

    @Test
    fun `validateEmail accepts valid email and rejects invalid`() {
        assertNull(Validators.validateEmail("user@redhope.org"))
        assertNotNull(Validators.validateEmail(""))
        assertNotNull(Validators.validateEmail("invalid-email"))
    }

    @Test
    fun `validatePassword enforces minimum length`() {
        assertNull(Validators.validatePassword("password123", minLength = 8))
        assertNotNull(Validators.validatePassword("", minLength = 1))
        assertNotNull(Validators.validatePassword("short", minLength = 8))
    }

    @Test
    fun `validatePhone validates format`() {
        assertNull(Validators.validatePhone("+91 98765 43210"))
        assertNotNull(Validators.validatePhone("123"))
        assertNotNull(Validators.validatePhone(""))
    }

    @Test
    fun `validateUnits enforces range 1 to 50`() {
        assertNull(Validators.validateUnits("1"))
        assertNull(Validators.validateUnits("50"))
        assertNotNull(Validators.validateUnits("0"))
        assertNotNull(Validators.validateUnits("51"))
        assertNotNull(Validators.validateUnits("abc"))
    }
}
