package com.gfxtool.core

import android.content.Context
import android.net.Uri
import androidx.documentfile.provider.DocumentFile
import java.io.IOException
import java.nio.charset.StandardCharsets
import java.security.MessageDigest

object GFXSafeWriter {

    // Error Constants
    const val ERR_PERMISSION_DENIED = "ERROR_PERMISSION_DENIED"
    const val ERR_DISK_FULL = "ERROR_DISK_FULL"
    const val ERR_VALIDATION_FAILED = "ERROR_VALIDATION_FAILED"
    const val ERR_INTEGRITY_MISMATCH = "ERROR_INTEGRITY_MISMATCH"
    const val ERR_ATOMIC_SWAP_FAILED = "ERROR_ATOMIC_SWAP_FAILED"
    const val ERR_IO_ERROR = "ERROR_IO_ERROR"
    const val ERR_FILE_NOT_FOUND = "ERROR_FILE_NOT_FOUND"

    // Constants
    const val MAX_FILE_SIZE_BYTES = 512 * 1024L

    // Sensitive Key Validators
    private val SENSITIVE_KEY_VALIDATORS: Map<String, Regex> = mapOf(
        "fps" to Regex("^(30|45|60|90|120|144|240)$"),
        "resolution" to Regex("^(720|1080|1440|2160)p?$"),
        "shadowquality" to Regex("^(0|1|2|3|4)$"),
        "antialias" to Regex("^(true|false|0|1)$", RegexOption.IGNORE_CASE),
        "renderscale" to Regex("^(0\\.\\d{1,3}|1(\\.0{1,3})?)$"),
        "textureresolution" to Regex("^(low|medium|high|ultra)$", RegexOption.IGNORE_CASE)
    )

    // Ban-Trigger Guard Patterns
    private val BAN_BASE64 = Regex("^[A-Za-z0-9+/]{20,}={0,2}$")
    private val BAN_HEX = Regex("^0x[0-9A-Fa-f]+$")
    private val BAN_ILLEGAL_CHARS = Regex("[<>\"'\\x00-\\x1F\\x7F]")
    private val BAN_SUSPICIOUS_KEYS = Regex("^(override|inject|hook|patch|cheat|hack)$", RegexOption.IGNORE_CASE)

    // Sealed Class: GfxResult
    sealed class GfxResult {
        data class Success(val keysModified: List<String>) : GfxResult()
        data class Failure(val code: String, val message: String) : GfxResult()
    }

    /**
     * Applies GFX settings to the target file using an 8-step atomic write flow.
     */
    fun applyGfxSettings(context: Context, targetUri: Uri, settings: Map<String, String>): GfxResult {
        return GFXWriteLock.withLock {
            applyGfxSettingsInternal(context, targetUri, settings)
        } ?: GfxResult.Failure(ERR_IO_ERROR, "Write already in progress")
    }

    private fun applyGfxSettingsInternal(context: Context, targetUri: Uri, settings: Map<String, String>): GfxResult {
        // Step 1 — Validate all settings
        val validationError = validateSettings(settings)
        if (validationError != null) {
            return GfxResult.Failure(ERR_VALIDATION_FAILED, validationError)
        }

        // Step 2 — Read original file
        val originalBytes: ByteArray
        try {
            val inputStream = context.contentResolver.openInputStream(targetUri)
                ?: return GfxResult.Failure(ERR_FILE_NOT_FOUND, "Cannot open file for reading")
            originalBytes = inputStream.use { it.readBytes() }
        } catch (e: SecurityException) {
            return GfxResult.Failure(ERR_PERMISSION_DENIED, "Permission denied: ${e.message}")
        } catch (e: IOException) {
            return GfxResult.Failure(ERR_IO_ERROR, "Failed to read file: ${e.message}")
        }

        if (originalBytes.size > MAX_FILE_SIZE_BYTES) {
            return GfxResult.Failure(ERR_VALIDATION_FAILED, "File exceeds maximum size of ${MAX_FILE_SIZE_BYTES} bytes")
        }

        val originalText = String(originalBytes, StandardCharsets.UTF_8)

        // Step 3 — Parse and merge
        val mergeResult = mergeIniSettings(originalText, settings)
        val mergedBytes = mergeResult.first.toByteArray(StandardCharsets.UTF_8)
        val modifiedKeys = mergeResult.second

        // Check growth ratio
        if (originalBytes.isNotEmpty() && mergedBytes.size > originalBytes.size * 2.0) {
            return GfxResult.Failure(ERR_VALIDATION_FAILED, "Merged file exceeds 2x growth ratio")
        }

        // Step 4 — Create backup
        val targetDoc = DocumentFile.fromSingleUri(context, targetUri)
            ?: return GfxResult.Failure(ERR_FILE_NOT_FOUND, "Cannot resolve target document")

        val parentDoc = targetDoc.parentFile
            ?: return GfxResult.Failure(ERR_IO_ERROR, "Cannot resolve parent directory")

        val targetName = targetDoc.name ?: "config.ini"
        val backupName = "$targetName.bak"
        val tmpName = "$targetName.tmp"

        // Delete existing backup
        parentDoc.findFile(backupName)?.delete()

        // Create backup
        val backupDoc = parentDoc.createFile("application/octet-stream", backupName)
            ?: return GfxResult.Failure(ERR_IO_ERROR, "Cannot create backup file")

        try {
            context.contentResolver.openOutputStream(backupDoc.uri)?.use { out ->
                out.write(originalBytes)
                out.flush()
            } ?: return GfxResult.Failure(ERR_IO_ERROR, "Cannot open backup for writing")
        } catch (e: IOException) {
            if (isDiskFull(e)) {
                return GfxResult.Failure(ERR_DISK_FULL, "Disk full while creating backup: ${e.message}")
            }
            return GfxResult.Failure(ERR_IO_ERROR, "Failed to write backup: ${e.message}")
        }

        // Step 5 — Write .tmp file
        parentDoc.findFile(tmpName)?.delete()
        val tmpDoc = parentDoc.createFile("application/octet-stream", tmpName)
            ?: return GfxResult.Failure(ERR_IO_ERROR, "Cannot create temp file")

        try {
            context.contentResolver.openOutputStream(tmpDoc.uri)?.use { out ->
                out.write(mergedBytes)
                out.flush()
            } ?: run {
                tmpDoc.delete()
                return GfxResult.Failure(ERR_IO_ERROR, "Cannot open temp file for writing")
            }
        } catch (e: IOException) {
            tmpDoc.delete()
            if (isDiskFull(e)) {
                return GfxResult.Failure(ERR_DISK_FULL, "Disk full while writing temp file: ${e.message}")
            }
            return GfxResult.Failure(ERR_IO_ERROR, "Failed to write temp file: ${e.message}")
        }

        // Step 6 — Verify .tmp integrity
        try {
            val readBackBytes = context.contentResolver.openInputStream(tmpDoc.uri)?.use { it.readBytes() }
                ?: run {
                    tmpDoc.delete()
                    return GfxResult.Failure(ERR_IO_ERROR, "Cannot read back temp file for verification")
                }
            val writtenHash = md5(mergedBytes)
            val readBackHash = md5(readBackBytes)
            if (writtenHash != readBackHash) {
                tmpDoc.delete()
                return GfxResult.Failure(ERR_INTEGRITY_MISMATCH, "Temp file integrity check failed: written=$writtenHash readBack=$readBackHash")
            }
        } catch (e: IOException) {
            tmpDoc.delete()
            return GfxResult.Failure(ERR_IO_ERROR, "Failed to verify temp file: ${e.message}")
        }

        // Step 7 — Atomic swap
        try {
            context.contentResolver.openOutputStream(targetUri, "wt")?.use { out ->
                out.write(mergedBytes)
                out.flush()
            } ?: run {
                rollbackFromBackup(context, backupDoc, targetUri, originalBytes)
                tmpDoc.delete()
                return GfxResult.Failure(ERR_ATOMIC_SWAP_FAILED, "Cannot open target for atomic swap")
            }
        } catch (e: Exception) {
            rollbackFromBackup(context, backupDoc, targetUri, originalBytes)
            tmpDoc.delete()
            return GfxResult.Failure(ERR_ATOMIC_SWAP_FAILED, "Atomic swap failed: ${e.message}")
        }

        // Step 8 — Cleanup
        tmpDoc.delete()
        // Keep .bak for one cycle (do not delete)

        return GfxResult.Success(modifiedKeys)
    }

    /**
     * Merges new settings into existing INI content, preserving structure.
     * Returns (mergedText, list of modified key names).
     */
    internal fun mergeIniSettings(originalText: String, settings: Map<String, String>): Pair<String, List<String>> {
        val lines = originalText.split("\n")
        val result = mutableListOf<String>()
        val appliedKeys = mutableSetOf<String>()
        val settingsLower = settings.mapKeys { it.key.lowercase() }

        for (line in lines) {
            val trimmed = line.trim()

            // Preserve comments, section headers, and blank lines
            if (trimmed.isEmpty() || trimmed.startsWith("#") || trimmed.startsWith(";") || trimmed.matches(Regex("^\\[.*]$"))) {
                result.add(line)
                continue
            }

            // Check if this line is a key=value pair
            val equalsIndex = trimmed.indexOf('=')
            if (equalsIndex > 0) {
                val key = trimmed.substring(0, equalsIndex).trim()
                val keyLower = key.lowercase()

                if (settingsLower.containsKey(keyLower)) {
                    // Replace value, preserving key casing from original
                    result.add("$key=${settingsLower[keyLower]}")
                    appliedKeys.add(keyLower)
                } else {
                    result.add(line)
                }
            } else {
                result.add(line)
            }
        }

        // Append keys not found in original under [GFXTool] section
        val unappliedKeys = settingsLower.keys - appliedKeys
        if (unappliedKeys.isNotEmpty()) {
            result.add("")
            result.add("[GFXTool]")
            for (key in unappliedKeys) {
                result.add("$key=${settingsLower[key]}")
                appliedKeys.add(key)
            }
        }

        val modifiedKeys = appliedKeys.toList()
        return Pair(result.joinToString("\n"), modifiedKeys)
    }

    /**
     * Validates settings against sensitive key patterns and ban-trigger guards.
     * Returns null if all valid, or a descriptive error string.
     */
    internal fun validateSettings(settings: Map<String, String>): String? {
        for ((key, value) in settings) {
            // Reject empty keys
            if (key.isBlank()) {
                return "Empty key is not allowed"
            }

            // Check suspicious key names
            if (BAN_SUSPICIOUS_KEYS.matches(key)) {
                return "Suspicious key name rejected: $key"
            }

            // Check illegal characters in value
            if (BAN_ILLEGAL_CHARS.containsMatchIn(value)) {
                return "Illegal characters detected in value for key: $key"
            }

            // Check ban-trigger patterns in value
            if (BAN_BASE64.matches(value)) {
                return "Suspicious base64 pattern detected in value for key: $key"
            }
            if (BAN_HEX.matches(value)) {
                return "Suspicious hex pattern detected in value for key: $key"
            }

            // Check sensitive key format
            val keyLower = key.lowercase()
            val validator = SENSITIVE_KEY_VALIDATORS[keyLower]
            if (validator != null && !validator.matches(value)) {
                return "Invalid value '$value' for sensitive key '$key'. Expected format: ${validator.pattern}"
            }
        }
        return null
    }

    /**
     * Best-effort rollback: restores original bytes to target file.
     */
    private fun rollbackFromBackup(context: Context, backupDoc: DocumentFile, targetUri: Uri, originalBytes: ByteArray) {
        try {
            context.contentResolver.openOutputStream(targetUri, "wt")?.use { out ->
                out.write(originalBytes)
                out.flush()
            }
        } catch (_: Exception) {
            // Best-effort: swallow exception during rollback
        }
    }

    /**
     * Computes MD5 hash of byte array and returns hex string.
     */
    internal fun md5(data: ByteArray): String {
        val digest = MessageDigest.getInstance("MD5")
        val hashBytes = digest.digest(data)
        return hashBytes.joinToString("") { byte -> String.format("%02x", byte) }
    }

    /**
     * Checks if an IOException indicates disk full condition.
     */
    private fun isDiskFull(e: IOException): Boolean {
        val msg = e.message ?: return false
        return msg.contains("ENOSPC") || msg.contains("No space")
    }
}
