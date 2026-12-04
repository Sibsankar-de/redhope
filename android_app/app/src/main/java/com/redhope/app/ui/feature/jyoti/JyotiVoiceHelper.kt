package com.redhope.app.ui.feature.jyoti

import android.content.Context
import android.content.Intent
import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Base64
import com.redhope.app.domain.model.JyotiLanguage
import java.io.File

class JyotiVoiceController(
    private val context: Context,
    private val onPartialTranscript: (String) -> Unit,
    private val onFinalTranscript: (String) -> Unit,
    private val onSpeechError: (errorCode: Int, message: String) -> Unit,
    private val onPlaybackCompleted: () -> Unit
) {
    private var speechRecognizer: SpeechRecognizer? = null
    private var mediaPlayer: MediaPlayer? = null
    private var tempAudioFile: File? = null

    fun startListening(language: JyotiLanguage) {
        stopPlayback()
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            onSpeechError(-1, "Speech recognition is not available on this device.")
            return
        }

        stopListening()
        val recognizer = SpeechRecognizer.createSpeechRecognizer(context)
        speechRecognizer = recognizer
        recognizer.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) = Unit
            override fun onBeginningOfSpeech() = Unit
            override fun onRmsChanged(rmsdB: Float) = Unit
            override fun onBufferReceived(buffer: ByteArray?) = Unit
            override fun onEndOfSpeech() = Unit

            override fun onError(error: Int) {
                val message = when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH,
                    SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "Listening..."
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Microphone permission is required for voice chat."
                    SpeechRecognizer.ERROR_NETWORK,
                    SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network error during speech recognition."
                    else -> "Voice recognition failed. Please try again."
                }
                onSpeechError(error, message)
            }

            override fun onPartialResults(partialResults: Bundle?) {
                val text = partialResults
                    ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    ?.firstOrNull()
                    ?.trim()
                    .orEmpty()
                if (text.isNotEmpty()) {
                    onPartialTranscript(text)
                }
            }

            override fun onResults(results: Bundle?) {
                val text = results
                    ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    ?.firstOrNull()
                    ?.trim()
                    .orEmpty()
                if (text.isNotEmpty()) {
                    onFinalTranscript(text)
                } else {
                    onSpeechError(SpeechRecognizer.ERROR_NO_MATCH, "Listening...")
                }
            }

            override fun onEvent(eventType: Int, params: Bundle?) = Unit
        })

        val localeTag = when (language) {
            JyotiLanguage.ENGLISH -> "en-IN"
            else -> "${language.code}-IN"
        }
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, localeTag)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, localeTag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200L)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1500L)
        }
        runCatching { recognizer.startListening(intent) }.onFailure {
            onSpeechError(-1, "Unable to start microphone.")
        }
    }

    fun stopListening() {
        runCatching {
            speechRecognizer?.stopListening()
            speechRecognizer?.destroy()
        }
        speechRecognizer = null
    }

    fun playAudioBytes(bytes: ByteArray, mimeType: String?) {
        stopPlayback()
        runCatching {
            val ext = when {
                mimeType?.contains("wav", ignoreCase = true) == true -> "wav"
                mimeType?.contains("ogg", ignoreCase = true) == true -> "ogg"
                else -> "mp3"
            }
            val file = File.createTempFile("jyoti_tts_", ".$ext", context.cacheDir)
            file.writeBytes(bytes)
            tempAudioFile = file

            val player = MediaPlayer().apply {
                setDataSource(file.absolutePath)
                setOnCompletionListener {
                    stopPlayback()
                    onPlaybackCompleted()
                }
                setOnErrorListener { _, _, _ ->
                    stopPlayback()
                    onPlaybackCompleted()
                    true
                }
                prepare()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    runCatching {
                        playbackParams = playbackParams.setSpeed(1.1f)
                    }
                }
                start()
            }
            mediaPlayer = player
        }.onFailure {
            stopPlayback()
            onPlaybackCompleted()
        }
    }

    fun playBase64Audio(audioBase64: String, mimeType: String?) {
        val bytes = runCatching { Base64.decode(audioBase64, Base64.DEFAULT) }.getOrNull()
        if (bytes != null && bytes.isNotEmpty()) {
            playAudioBytes(bytes, mimeType)
        } else {
            onPlaybackCompleted()
        }
    }

    fun stopPlayback() {
        runCatching {
            mediaPlayer?.stop()
            mediaPlayer?.release()
        }
        mediaPlayer = null
        tempAudioFile?.delete()
        tempAudioFile = null
    }

    fun release() {
        stopListening()
        stopPlayback()
    }
}
