package com.gfxtool.core

import android.content.Context
import android.net.Uri
import androidx.documentfile.provider.DocumentFile

object GFXRecoveryManager {

    sealed class RecoveryResult {
        object Clean : RecoveryResult()
        data class BackupAvailable(val backupUri: Uri) : RecoveryResult()
        data class NeedsRestore(val backupUri: Uri) : RecoveryResult()
    }

    /**
     * Checks for interrupted write artifacts (.tmp, .bak) and determines recovery action.
     *
     * @param context Application context
     * @param parentUri Tree URI of the directory containing the config file
     * @param fileName Name of the original config file (e.g., "UserCustom.ini")
     * @return RecoveryResult indicating the state found
     */
    fun checkAndRecover(context: Context, parentUri: Uri, fileName: String): RecoveryResult {
        val parentDoc = DocumentFile.fromTreeUri(context, parentUri)
            ?: return RecoveryResult.Clean

        val bakName = "$fileName.bak"
        val tmpName = "$fileName.tmp"

        val bakFile = parentDoc.findFile(bakName)
        val tmpFile = parentDoc.findFile(tmpName)

        val tmpExists = tmpFile != null && tmpFile.exists()
        val bakExists = bakFile != null && bakFile.exists()

        if (tmpExists) {
            // Interrupted write detected — delete the incomplete temp file
            tmpFile?.delete()

            if (bakExists) {
                // Backup exists, offer to restore
                return RecoveryResult.NeedsRestore(bakFile!!.uri) // bakFile confirmed non-null above
            }
            // No backup available, just cleaned up .tmp
            return RecoveryResult.Clean
        }

        if (bakExists) {
            return RecoveryResult.BackupAvailable(bakFile!!.uri) // bakFile confirmed non-null above
        }

        return RecoveryResult.Clean
    }
}
