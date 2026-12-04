package com.redhope.app.data.remote

import com.redhope.app.data.local.TokenStore
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

class ApiException(
    val statusCode: Int,
    override val message: String
) : Exception(message)

private const val STREAM_READ_TIMEOUT_SECONDS = 60L

class ApiClient(
    private val baseUrl: String,
    private val tokenStore: TokenStore,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .build()
) {
    val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    /** The server sends a heartbeat every 25s, so a minute of silence means the stream is dead. */
    private val streamingClient: OkHttpClient by lazy {
        client.newBuilder().readTimeout(STREAM_READ_TIMEOUT_SECONDS, TimeUnit.SECONDS).build()
    }

    /**
     * Opens a server-sent event stream (a POST when [bodyJson] is given). The
     * flow completes when the server ends the stream and fails with
     * [IOException] when the connection drops.
     */
    fun eventStream(path: String, bodyJson: String? = null): Flow<ServerSentEvent> = flow {
        val url = "${baseUrl.trimEnd('/')}/${path.trimStart('/')}"
        val builder = Request.Builder().url(url).header("Accept", "text/event-stream")
        if (bodyJson != null) {
            builder.post(bodyJson.toRequestBody(jsonMediaType))
        }
        tokenStore.getToken()?.let { token ->
            builder.addHeader("Authorization", "Bearer $token")
        }
        val call = streamingClient.newCall(builder.build())
        currentCoroutineContext()[Job]?.invokeOnCompletion { call.cancel() }

        call.execute().use { response ->
            if (!response.isSuccessful) {
                throw ApiException(
                    statusCode = response.code,
                    message = extractErrorMessage(response.body?.string().orEmpty(), response.code)
                )
            }
            val source = response.body?.source() ?: return@use
            val parser = ServerSentEventParser()
            while (true) {
                val line = source.readUtf8Line() ?: break
                parser.feed(line)?.let { emit(it) }
            }
        }
    }.flowOn(ioDispatcher)

    suspend fun get(path: String): String = execute("GET", path, null)

    suspend fun post(path: String, bodyJson: String? = null): String =
        execute("POST", path, bodyJson ?: "{}")

    suspend fun patch(path: String, bodyJson: String? = null): String =
        execute("PATCH", path, bodyJson ?: "{}")

    suspend fun put(path: String, bodyJson: String): String =
        execute("PUT", path, bodyJson)

    suspend fun delete(path: String): String =
        execute("DELETE", path, null)

    data class BinaryResponse(
        val statusCode: Int,
        val bytes: ByteArray,
        val contentType: String?,
        val headers: Map<String, String>
    )

    suspend fun postBinary(
        path: String,
        bodyJson: String
    ): BinaryResponse = withContext(ioDispatcher) {
        val url = "${baseUrl.trimEnd('/')}/${path.trimStart('/')}"
        val builder = Request.Builder().url(url)
        tokenStore.getToken()?.let { token ->
            builder.addHeader("Authorization", "Bearer $token")
        }
        builder.post(bodyJson.toRequestBody(jsonMediaType))

        try {
            client.newCall(builder.build()).execute().use { response ->
                val bytes = response.body?.bytes() ?: ByteArray(0)
                if (!response.isSuccessful) {
                    val rawError = bytes.decodeToString()
                    throw ApiException(
                        statusCode = response.code,
                        message = extractErrorMessage(rawError, response.code)
                    )
                }
                val headerMap = mutableMapOf<String, String>()
                for (i in 0 until response.headers.size) {
                    headerMap[response.headers.name(i).lowercase()] = response.headers.value(i)
                }
                BinaryResponse(
                    statusCode = response.code,
                    bytes = bytes,
                    contentType = response.header("Content-Type"),
                    headers = headerMap
                )
            }
        } catch (ex: ApiException) {
            throw ex
        } catch (ex: IOException) {
            throw IOException("Network error: unable to reach server.", ex)
        }
    }

    private suspend fun execute(
        method: String,
        path: String,
        bodyJson: String?
    ): String = withContext(ioDispatcher) {
        val url = "${baseUrl.trimEnd('/')}/${path.trimStart('/')}"
        val builder = Request.Builder().url(url)

        tokenStore.getToken()?.let { token ->
            builder.addHeader("Authorization", "Bearer $token")
        }

        val requestBody = bodyJson?.toRequestBody(jsonMediaType)
        when (method) {
            "GET" -> builder.get()
            "POST" -> builder.post(requestBody ?: "".toRequestBody(jsonMediaType))
            "PATCH" -> builder.patch(requestBody ?: "".toRequestBody(jsonMediaType))
            "PUT" -> builder.put(requestBody ?: "".toRequestBody(jsonMediaType))
            "DELETE" -> builder.delete()
            else -> throw IllegalArgumentException("Unsupported HTTP method: $method")
        }

        try {
            client.newCall(builder.build()).execute().use { response ->
                val rawBody = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    throw ApiException(
                        statusCode = response.code,
                        message = extractErrorMessage(rawBody, response.code)
                    )
                }
                rawBody
            }
        } catch (ex: ApiException) {
            throw ex
        } catch (ex: IOException) {
            throw IOException("Network error: unable to reach server.", ex)
        }
    }

    private fun extractErrorMessage(rawBody: String, statusCode: Int): String {
        if (rawBody.isBlank()) return "Request failed ($statusCode)."
        return runCatching {
            val obj = json.parseToJsonElement(rawBody) as? JsonObject ?: return "Request failed ($statusCode)."
            when (val messageEl = obj["message"]) {
                is JsonPrimitive -> messageEl.contentOrNull ?: "Request failed ($statusCode)."
                is JsonArray -> messageEl.mapNotNull { (it as? JsonPrimitive)?.contentOrNull }.joinToString("; ")
                else -> "Request failed ($statusCode)."
            }
        }.getOrDefault("Request failed ($statusCode).")
    }
}
