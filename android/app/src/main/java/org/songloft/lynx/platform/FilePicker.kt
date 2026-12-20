package org.songloft.lynx.platform

import android.content.Context
import android.content.Intent
import android.net.Uri

/**
 * Minimal file picker that leverages the system document picker.
 * Since the host Activity is a plain `android.app.Activity` (not ComponentActivity),
 * we register a result callback via a transparent trampoline Activity.
 */
object FilePicker {
    private var pendingCallback: ((Uri?, String?) -> Unit)? = null
    internal val hasPendingRequest: Boolean get() = pendingCallback != null

    fun pick(context: Context, mimeType: String, callback: (Uri?) -> Unit) {
        if (!launch(context, mimeType, null) { uri, _ -> callback(uri) }) callback(null)
    }

    fun create(context: Context, mimeType: String, fileName: String, callback: (Uri?, String?) -> Unit): Boolean =
        launch(context, mimeType, fileName, callback)

    private fun launch(context: Context, mimeType: String, fileName: String?, callback: (Uri?, String?) -> Unit): Boolean {
        if (hasPendingRequest) return false
        val intent = Intent(context, FilePickerActivity::class.java)
        intent.putExtra(EXTRA_MIME_TYPE, mimeType)
        intent.putExtra(Intent.EXTRA_TITLE, fileName)
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        pendingCallback = callback
        return runCatching { context.startActivity(intent) }.isSuccess.also { started ->
            if (!started) pendingCallback = null
        }
    }

    internal fun deliver(uri: Uri?, error: String? = null) {
        val callback = pendingCallback
        pendingCallback = null
        callback?.invoke(uri, error)
    }

    const val EXTRA_MIME_TYPE = "mime_type"
    const val REQUEST_CODE = 9001
}
