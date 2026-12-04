package org.songloft.lynx.plugin

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentResolver
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Process
import android.webkit.MimeTypeMap
import android.webkit.ValueCallback
import android.webkit.WebChromeClient.FileChooserParams
import android.webkit.WebView
import java.util.Locale

internal class PluginFileChooser(private val activity: Activity, private val requestCode: Int) {
    private class Request(val view: WebView, val callback: ValueCallback<Array<Uri>>, val multiple: Boolean)

    private var request: Request? = null
    private var pickerActive = false

    @Suppress("DEPRECATION")
    fun open(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams) {
        val multiple = params.mode == FileChooserParams.MODE_OPEN_MULTIPLE
        if (pickerActive || activity.isFinishing || activity.isDestroyed ||
            (params.mode != FileChooserParams.MODE_OPEN && !multiple)
        ) {
            callback.onReceiveValue(null)
            return
        }

        val types = params.acceptTypes.flatMap { it.split(',') }.mapNotNull { accept ->
            val value = accept.trim().lowercase(Locale.ROOT)
            if (value.startsWith('.')) {
                // Android filters by MIME type, so an unmapped extension needs the full list.
                MimeTypeMap.getSingleton().getMimeTypeFromExtension(value.drop(1)) ?: "*/*"
            } else {
                value.takeIf { '/' in it }
            }
        }.distinct()
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = types.singleOrNull() ?: "*/*"
            if (types.size > 1 && "*/*" !in types) putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple)
        }
        pickerActive = true
        request = Request(view, callback, multiple)
        try {
            activity.startActivityForResult(intent, requestCode)
        } catch (_: ActivityNotFoundException) {
            onResult(Activity.RESULT_CANCELED, null)
        } catch (_: SecurityException) {
            onResult(Activity.RESULT_CANCELED, null)
        }
    }

    fun onResult(resultCode: Int, data: Intent?) {
        pickerActive = false
        val finished = request ?: return
        request = null
        val selected = if (resultCode != Activity.RESULT_OK || data == null) {
            emptyList()
        } else {
            val items = data.clipData
            if (items != null) {
                val count = if (finished.multiple) items.itemCount else minOf(1, items.itemCount)
                (0 until count).mapNotNull { items.getItemAt(it).uri }
            } else {
                listOfNotNull(data.data)
            }
        }
        // Only hand the page document URIs with a read grant from Android.
        val readable = selected.filter { uri ->
            uri.scheme == ContentResolver.SCHEME_CONTENT &&
                activity.checkUriPermission(uri, Process.myPid(), Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION) ==
                PackageManager.PERMISSION_GRANTED
        }
        finished.callback.onReceiveValue(readable.takeIf { it.isNotEmpty() }?.toTypedArray())
    }

    fun cancel(view: WebView? = null) {
        val cancelled = request ?: return
        if (view != null && cancelled.view !== view) return
        request = null
        // Keep the slot until Android returns so a late result cannot reach another WebView.
        cancelled.callback.onReceiveValue(null)
    }
}
