package org.songloft.lynx

import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Loads plugin templates without account credentials; defaults to the ZIP upload's 50 MiB limit. */
internal class PluginTemplateLoader(
    private val client: OkHttpClient,
    private val maxBytes: Long = 50L * 1024 * 1024,
) {
    fun load(url: String): ByteArray = load(url, null)

    fun loadFile(url: String, authorization: String): ByteArray = load(url, authorization)

    private fun load(url: String, fileAuthorization: String?): ByteArray {
        val isFile = fileAuthorization != null
        val label = if (isFile) "Download" else "Plugin template"
        val request = Request.Builder().url(url).apply {
            if (!fileAuthorization.isNullOrEmpty()) header("Authorization", fileAuthorization)
        }.build()
        val clientBuilder = client.newBuilder().callTimeout(if (isFile) 60 else 30, TimeUnit.SECONDS)
        if (!fileAuthorization.isNullOrEmpty()) {
            var initialRequest = true
            clientBuilder.addNetworkInterceptor { chain ->
                val next = chain.request()
                val outgoing = if (initialRequest) next else next.newBuilder().removeHeader("Authorization").build()
                initialRequest = false
                chain.proceed(outgoing)
            }
        }
        clientBuilder.build().newCall(request).execute().use { response ->
            if (!response.isSuccessful) throw IOException("$label HTTP ${response.code}")
            val body = response.body ?: if (isFile) return byteArrayOf() else throw IOException("Empty plugin template")
            if (body.contentLength() > maxBytes) throw IOException("$label too large")
            body.byteStream().use { input ->
                val output = ByteArrayOutputStream()
                val buffer = ByteArray(8192)
                while (true) {
                    val count = input.read(buffer)
                    if (count == -1) break
                    if (output.size().toLong() + count > maxBytes) throw IOException("$label too large")
                    output.write(buffer, 0, count)
                }
                if (!isFile && output.size() == 0) throw IOException("Empty plugin template")
                return output.toByteArray()
            }
        }
    }
}
