package com.gfxtool

import com.gfxtool.core.GFXSafeWriter
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Order
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.TestMethodOrder
import org.junit.jupiter.api.MethodOrderer
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource
import org.junit.jupiter.params.provider.ValueSource

@DisplayName("GFXSafeWriter Tests")
@TestMethodOrder(MethodOrderer.OrderAnnotation::class)
class GFXSafeWriterTest {

    @Nested
    @DisplayName("Test Case A — Successful Injection")
    @TestMethodOrder(MethodOrderer.OrderAnnotation::class)
    inner class SuccessInjection {

        @Test
        @Order(1)
        @DisplayName("A1: mergeIniSettings replaces existing key and appends new key")
        fun testMergeReplaceAndAppend() {
            val original = """
                shadowquality=2
                brightness=70
                antialias=true
                volume=80
            """.trimIndent()

            val settings = mapOf("shadowquality" to "0", "fps" to "60")
            val (merged, modifiedKeys) = GFXSafeWriter.mergeIniSettings(original, settings)

            assertTrue(merged.contains("shadowquality=0"), "shadowquality should be 0")
            assertTrue(merged.contains("brightness=70"), "brightness should be preserved")
            assertTrue(merged.contains("antialias=true"), "antialias should be preserved")
            assertTrue(merged.contains("volume=80"), "volume should be preserved")
            assertTrue(merged.contains("fps=60"), "fps should be appended")
            assertTrue(!merged.contains("shadowquality=2"), "old shadowquality=2 should be absent")
            assertTrue(modifiedKeys.contains("shadowquality"))
            assertTrue(modifiedKeys.contains("fps"))
        }

        @Test
        @Order(2)
        @DisplayName("A2: mergeIniSettings preserves comments and section headers")
        fun testMergePreservesCommentsAndSections() {
            val original = """
                ; This is a comment
                [Graphics]
                shadowquality=2
                # Another comment
                brightness=70
            """.trimIndent()

            val settings = mapOf("shadowquality" to "0")
            val (merged, _) = GFXSafeWriter.mergeIniSettings(original, settings)

            assertTrue(merged.contains("; This is a comment"), "Comment with ; should be preserved")
            assertTrue(merged.contains("[Graphics]"), "Section header should be preserved")
            assertTrue(merged.contains("# Another comment"), "Comment with # should be preserved")
            assertTrue(merged.contains("shadowquality=0"), "shadowquality should be updated")
            assertTrue(merged.contains("brightness=70"), "brightness should be preserved")
        }

        @Test
        @Order(3)
        @DisplayName("A3: MD5 produces same hash for same input")
        fun testMd5Consistency() {
            val data = "hello world".toByteArray()
            val hash1 = GFXSafeWriter.md5(data)
            val hash2 = GFXSafeWriter.md5(data)
            assertEquals(hash1, hash2, "MD5 should produce consistent results")
        }

        @Test
        @Order(4)
        @DisplayName("A4: MD5 produces different hashes for different inputs")
        fun testMd5Uniqueness() {
            val hashA = GFXSafeWriter.md5("a".toByteArray())
            val hashB = GFXSafeWriter.md5("b".toByteArray())
            assertNotEquals(hashA, hashB, "Different inputs should produce different MD5 hashes")
        }
    }

    @Nested
    @DisplayName("Test Case C — Regex Validation")
    @TestMethodOrder(MethodOrderer.OrderAnnotation::class)
    inner class RegexValidation {

        @ParameterizedTest
        @Order(1)
        @DisplayName("C1: Valid FPS values should pass validation")
        @ValueSource(strings = ["30", "45", "60", "90", "120", "144", "240"])
        fun testValidFps(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("fps" to value))
            assertNull(result, "FPS value '$value' should be valid, but got: $result")
        }

        @ParameterizedTest
        @Order(2)
        @DisplayName("C2: Invalid FPS values should fail validation")
        @ValueSource(strings = ["0", "15", "61", "200", "999", "-60", "fps60", "", "60.5"])
        fun testInvalidFps(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("fps" to value))
            assertNotNull(result, "FPS value '$value' should be invalid")
        }

        @ParameterizedTest
        @Order(3)
        @DisplayName("C3: Valid resolution values should pass validation")
        @ValueSource(strings = ["720p", "1080p", "1440p", "2160p", "720", "1080"])
        fun testValidResolution(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("resolution" to value))
            assertNull(result, "Resolution value '$value' should be valid, but got: $result")
        }

        @ParameterizedTest
        @Order(4)
        @DisplayName("C4: Invalid resolution values should fail validation")
        @ValueSource(strings = ["480p", "4k", "1920x1080", "1080i", "HD", "0"])
        fun testInvalidResolution(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("resolution" to value))
            assertNotNull(result, "Resolution value '$value' should be invalid")
        }

        @ParameterizedTest
        @Order(5)
        @DisplayName("C5: Illegal characters should fail validation")
        @CsvSource(value = ["<script>,fps", ">alert,fps", "val\"ue,resolution"], delimiter = ',')
        fun testIllegalChars(value: String, key: String) {
            val result = GFXSafeWriter.validateSettings(mapOf(key to value))
            assertNotNull(result, "Value '$value' for key '$key' should be rejected due to illegal chars")
        }

        @ParameterizedTest
        @Order(6)
        @DisplayName("C6: Valid antialias values should pass validation")
        @ValueSource(strings = ["true", "false", "True", "FALSE", "0", "1"])
        fun testValidAntialias(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("antialias" to value))
            assertNull(result, "Antialias value '$value' should be valid, but got: $result")
        }

        @ParameterizedTest
        @Order(7)
        @DisplayName("C7: Invalid antialias values should fail validation")
        @ValueSource(strings = ["yes", "no", "2", "on", "off", "enabled"])
        fun testInvalidAntialias(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("antialias" to value))
            assertNotNull(result, "Antialias value '$value' should be invalid")
        }

        @ParameterizedTest
        @Order(8)
        @DisplayName("C8: Valid renderscale values should pass validation")
        @ValueSource(strings = ["0.5", "0.75", "1.0", "1.000", "0.100"])
        fun testValidRenderscale(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("renderscale" to value))
            assertNull(result, "Renderscale value '$value' should be valid, but got: $result")
        }

        @ParameterizedTest
        @Order(9)
        @DisplayName("C9: Invalid renderscale values should fail validation")
        @ValueSource(strings = ["1.5", "2.0", "-0.5", "100%", "high", "0"])
        fun testInvalidRenderscale(value: String) {
            val result = GFXSafeWriter.validateSettings(mapOf("renderscale" to value))
            assertNotNull(result, "Renderscale value '$value' should be invalid")
        }

        @Test
        @Order(10)
        @DisplayName("C10: Empty key should fail validation")
        fun testEmptyKey() {
            val result = GFXSafeWriter.validateSettings(mapOf("" to "60"))
            assertNotNull(result, "Empty key should be rejected")
        }

        @Test
        @Order(11)
        @DisplayName("C11: Ban-trigger base64 value should fail validation")
        fun testBanTriggerBase64() {
            // 24+ character base64 string
            val base64Value = "ABCDEFGHIJKLMNOPQRSTUVWXyz=="
            val result = GFXSafeWriter.validateSettings(mapOf("somekey" to base64Value))
            assertNotNull(result, "Base64 pattern should be rejected as ban trigger")
        }

        @Test
        @Order(12)
        @DisplayName("C12: Ban-trigger hex value should fail validation")
        fun testBanTriggerHex() {
            val result = GFXSafeWriter.validateSettings(mapOf("somekey" to "0xFF00AA"))
            assertNotNull(result, "Hex pattern should be rejected as ban trigger")
        }
    }
}
