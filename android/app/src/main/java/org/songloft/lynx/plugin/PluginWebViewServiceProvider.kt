package org.songloft.lynx.plugin

import android.content.Context
import android.net.Uri
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import com.lynx.xelement.webview.DefaultWebViewServiceImpl
import com.lynx.xelement.webview.LynxUIWebView
import com.lynx.xelement.webview.LynxWebViewServiceProviderImpl
import com.lynx.xelement.webview.service.ILynxWebViewService

internal class PluginWebViewServiceProvider(private val chooser: PluginFileChooser) : LynxWebViewServiceProviderImpl() {
    override fun getLynxWebViewService(type: String, context: Context): ILynxWebViewService? {
        if (type != LynxUIWebView.DEFAULT) return super.getLynxWebViewService(type, context)

        return object : DefaultWebViewServiceImpl(context) {
            override fun initWebView() {
                super.initWebView()
                webView.webChromeClient = object : WebChromeClient() {
                    override fun onShowFileChooser(
                        view: WebView,
                        callback: ValueCallback<Array<Uri>>,
                        params: FileChooserParams,
                    ): Boolean {
                        chooser.open(view, callback, params)
                        return true
                    }
                }
            }

            override fun destroy() {
                webView?.let(chooser::cancel)
                super.destroy()
            }
        }
    }
}
