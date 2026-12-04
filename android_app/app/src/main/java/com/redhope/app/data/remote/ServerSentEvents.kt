package com.redhope.app.data.remote

data class ServerSentEvent(
    val event: String,
    val data: String,
    val id: String?
)

/** Incremental `text/event-stream` parser: feed it one line at a time. */
class ServerSentEventParser {
    private var event: String? = null
    private var id: String? = null
    private val dataLines = mutableListOf<String>()

    /** Returns a complete event when [line] ends one (a blank line), otherwise null. */
    fun feed(line: String): ServerSentEvent? {
        if (line.isEmpty()) return dispatch()
        if (line.startsWith(":")) return null

        val separator = line.indexOf(':')
        val field = if (separator == -1) line else line.substring(0, separator)
        val value = if (separator == -1) "" else line.substring(separator + 1).removePrefix(" ")
        when (field) {
            "event" -> event = value
            "data" -> dataLines += value
            "id" -> id = value
        }
        return null
    }

    private fun dispatch(): ServerSentEvent? {
        val result = if (dataLines.isEmpty()) {
            null
        } else {
            ServerSentEvent(
                event = event ?: "message",
                data = dataLines.joinToString("\n"),
                id = id
            )
        }
        event = null
        dataLines.clear()
        return result
    }
}
