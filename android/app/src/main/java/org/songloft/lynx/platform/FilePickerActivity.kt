package org.songloft.lynx.platform

import android.app.Activity
import android.content.Intent
import android.os.Bundle

/**
 * Transparent trampoline Activity that launches the system file picker and forwards
 * the result back to [FilePicker]. Declared in the manifest with
 * `android:theme="@android:style/Theme.Translucent.NoTitleBar"` so it's invisible.
 */
class FilePickerActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (!FilePicker.hasPendingRequest) {
            finish()
            return
        }
        if (savedInstanceState != null) return
        val mimeType = intent.getStringExtra(FilePicker.EXTRA_MIME_TYPE) ?: "*/*"
        val fileName = intent.getStringExtra(Intent.EXTRA_TITLE)
        val picker = Intent(if (fileName == null) Intent.ACTION_GET_CONTENT else Intent.ACTION_CREATE_DOCUMENT).apply {
            type = mimeType
            addCategory(Intent.CATEGORY_OPENABLE)
            if (fileName != null) putExtra(Intent.EXTRA_TITLE, fileName)
        }
        if (runCatching { startActivityForResult(picker, FilePicker.REQUEST_CODE) }.isFailure) {
            FilePicker.deliver(null, "file picker unavailable")
            finish()
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == FilePicker.REQUEST_CODE) {
            val uri = if (resultCode == RESULT_OK) data?.data else null
            FilePicker.deliver(uri)
        } else {
            FilePicker.deliver(null)
        }
        finish()
    }
}
