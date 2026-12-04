package com.redhope.app.ui.feature.jyoti

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.pm.PackageManager
import android.speech.SpeechRecognizer
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.Translate
import androidx.compose.material.icons.outlined.VolumeUp
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import com.redhope.app.domain.jyoti.JyotiKnowledgeBase
import com.redhope.app.domain.model.CampRecommendation
import com.redhope.app.domain.model.ContextualInsight
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.Organization
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.JyotiAiLogo
import com.redhope.app.ui.components.MarkdownText
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.neumorphicSurface
import com.redhope.app.ui.theme.RedHopeShapes
import com.redhope.app.ui.theme.RedHopeSpacing
import com.redhope.app.ui.theme.RedHopeStroke
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.sin

@Composable
fun JyotiScreen(
    state: JyotiUiState,
    onBack: () -> Unit,
    onLanguageSelected: (JyotiLanguage) -> Unit,
    onInputChange: (String) -> Unit,
    onSendMessage: () -> Unit,
    onQuickPromptClick: (String) -> Unit,
    onClearChat: () -> Unit,
    onSelectConversation: (String) -> Unit = {},
    onDeleteConversation: (String) -> Unit = {},
    onRefreshConversations: () -> Unit = {},
    onNavigate: (JyotiNavigationTarget) -> Unit,
    voiceState: JyotiVoiceUiState = JyotiVoiceUiState(),
    onOpenVoiceChat: () -> Unit = {},
    onCloseVoiceChat: () -> Unit = {},
    onVoicePhaseChange: (JyotiVoicePhase) -> Unit = {},
    onVoiceLiveTranscript: (String) -> Unit = {},
    onVoiceError: (String) -> Unit = {},
    onSendVoiceTranscript: (String, (ByteArray?, String?, String?) -> Unit) -> Unit = { _, _ -> },
    modifier: Modifier = Modifier
) {
    val keyboardController = LocalSoftwareKeyboardController.current
    val focusManager = LocalFocusManager.current
    val dismissKeyboard = {
        keyboardController?.hide()
        focusManager.clearFocus()
    }
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val drawerScope = rememberCoroutineScope()
    val listState = rememberLazyListState()
    val visibleMessages = remember(state.messages) {
        state.messages.filterNot { msg ->
            !msg.isFromUser &&
                msg.intent == JyotiIntent.GENERAL_HELP &&
                msg.isDisclaimerVisible &&
                msg.timestampLabel == "Now" &&
                msg.text.contains("Jyoti")
        }
    }
    val hasConversation = visibleMessages.any { it.isFromUser }

    LaunchedEffect(visibleMessages.size) {
        if (visibleMessages.isNotEmpty() && hasConversation) {
            listState.animateScrollToItem(visibleMessages.lastIndex)
        }
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        modifier = modifier,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = MaterialTheme.colorScheme.surface
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(RedHopeSpacing.md),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                        ) {
                            JyotiAiLogo(size = 24.dp)
                            Text(
                                text = "Previous Chats",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                        RedHopeTextButton(
                            text = "New Chat",
                            onClick = {
                                onClearChat()
                                drawerScope.launch { drawerState.close() }
                            }
                        )
                    }
                    RedHopeDivider()
                    if (state.conversations.isEmpty()) {
                        Text(
                            text = "No previous chats yet. Start a conversation to see history here.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = RedHopeSpacing.md)
                        )
                    } else {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                            modifier = Modifier.weight(1f)
                        ) {
                            items(state.conversations, key = { it.id }) { conv ->
                                val selected = state.activeConversationId == conv.id
                                NavigationDrawerItem(
                                    label = {
                                        Column {
                                            Text(
                                                text = conv.title,
                                                style = MaterialTheme.typography.bodyMedium,
                                                maxLines = 1
                                            )
                                            if (conv.updatedAtLabel.isNotBlank()) {
                                                Text(
                                                    text = "${conv.updatedAtLabel} • ${conv.messageCount} msgs",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                        }
                                    },
                                    selected = selected,
                                    onClick = {
                                        onSelectConversation(conv.id)
                                        drawerScope.launch { drawerState.close() }
                                    },
                                    badge = {
                                        IconButton(
                                            onClick = { onDeleteConversation(conv.id) },
                                            modifier = Modifier.size(32.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Outlined.DeleteOutline,
                                                contentDescription = "Delete chat",
                                                modifier = Modifier.size(18.dp),
                                                tint = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    },
                                    colors = NavigationDrawerItemDefaults.colors(
                                        selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                                        selectedTextColor = MaterialTheme.colorScheme.onPrimaryContainer
                                    ),
                                    shape = RedHopeShapes.small
                                )
                            }
                        }
                    }
                }
            }
        }
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .imePadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = RedHopeSpacing.sm, vertical = RedHopeSpacing.sm),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                modifier = Modifier.weight(1f)
            ) {
                IconButton(onClick = onBack) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Back"
                    )
                }
                JyotiAiLogo(size = 24.dp)
                Spacer(modifier = Modifier.width(RedHopeSpacing.xs))
                Text(
                    text = "Jyoti",
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                Surface(
                    onClick = onClearChat,
                    shape = RedHopeShapes.small,
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(RedHopeStroke.hairline, MaterialTheme.colorScheme.outline)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = RedHopeSpacing.sm, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Add,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = "New Chat",
                            style = MaterialTheme.typography.labelMedium
                        )
                    }
                }
                IconButton(
                    onClick = {
                        onRefreshConversations()
                        drawerScope.launch { drawerState.open() }
                    }
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Menu,
                        contentDescription = "Previous chats",
                        tint = MaterialTheme.colorScheme.onBackground
                    )
                }
            }
        }
        RedHopeDivider()

        if (state.errorMessage != null) {
            RedHopeErrorBanner(
                message = state.errorMessage,
                modifier = Modifier.padding(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm)
            )
        }

        if (!hasConversation) {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(
                    horizontal = RedHopeSpacing.lg,
                    vertical = RedHopeSpacing.md
                ),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                item {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.lg))
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                        modifier = Modifier.padding(horizontal = RedHopeSpacing.sm)
                    ) {
                        JyotiAiLogo(size = 56.dp)
                        Text(
                            text = "Hi, I'm Jyoti",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = "Ask about blood availability, urgent requests, donor eligibility, camps, or general health guidance.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )
                    }
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                }

                if (state.contextualInsights.isNotEmpty()) {
                    item {
                        ContextualInsightsStrip(
                            insights = state.contextualInsights,
                            onNavigate = onNavigate
                        )
                    }
                }

                if (state.quickPrompts.isNotEmpty()) {
                    item {
                        Text(
                            text = "Try asking",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = RedHopeSpacing.xs)
                        )
                    }
                }

                items(state.quickPrompts, key = { it }) { prompt ->
                    Surface(
                        onClick = {
                            dismissKeyboard()
                            onQuickPromptClick(prompt)
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.42f),
                        border = BorderStroke(
                            RedHopeStroke.hairline,
                            MaterialTheme.colorScheme.outlineVariant
                        )
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = RedHopeSpacing.md, vertical = 11.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = prompt,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.width(RedHopeSpacing.sm))
                            Icon(
                                imageVector = Icons.AutoMirrored.Outlined.ArrowForward,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(RedHopeSpacing.md),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
            ) {
                items(visibleMessages, key = { it.id }) { message ->
                    JyotiMessageItem(
                        message = message,
                        onNavigate = onNavigate
                    )
                }

                val streamingReply = visibleMessages.lastOrNull()?.takeIf { it.isStreaming }
                val replyHasContent = streamingReply != null &&
                    (streamingReply.text.isNotBlank() || streamingReply.agentActions.isNotEmpty())
                if (state.isProcessing && !replyHasContent) {
                    item(key = "typing_indicator") {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                            modifier = Modifier.padding(vertical = RedHopeSpacing.xs)
                        ) {
                            JyotiAiLogo(size = 20.dp)
                            Text(
                                text = "Thinking...",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
        ) {
            var languageMenuExpanded by remember { mutableStateOf(false) }

            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .neumorphicSurface(cornerRadius = 24.dp),
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(RedHopeStroke.hairline, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = RedHopeSpacing.xs, end = RedHopeSpacing.xs, top = 6.dp, bottom = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    Box {
                        IconButton(
                            onClick = { languageMenuExpanded = true },
                            modifier = Modifier.size(36.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Translate,
                                contentDescription = "Select language (${state.language.nativeName})",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        DropdownMenu(
                            expanded = languageMenuExpanded,
                            onDismissRequest = { languageMenuExpanded = false }
                        ) {
                            JyotiLanguage.entries.forEach { lang ->
                                val isSelected = state.language == lang
                                DropdownMenuItem(
                                    text = {
                                        Text(
                                            text = "${lang.nativeName} (${lang.displayName})",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = if (isSelected) {
                                                MaterialTheme.colorScheme.primary
                                            } else {
                                                MaterialTheme.colorScheme.onSurface
                                            }
                                        )
                                    },
                                    trailingIcon = if (isSelected) {
                                        {
                                            Icon(
                                                imageVector = Icons.Outlined.Check,
                                                contentDescription = "Selected",
                                                tint = MaterialTheme.colorScheme.primary,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                    } else {
                                        null
                                    },
                                    onClick = {
                                        onLanguageSelected(lang)
                                        languageMenuExpanded = false
                                    }
                                )
                            }
                        }
                    }
                    Box(modifier = Modifier.weight(1f)) {
                        if (state.inputText.isEmpty()) {
                            Text(
                                text = "Message Jyoti...",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        BasicTextField(
                            value = state.inputText,
                            onValueChange = onInputChange,
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                color = MaterialTheme.colorScheme.onSurface
                            ),
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            maxLines = 4,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    val showSendOrLoader = state.inputText.isNotBlank() || state.isProcessing
                    if (showSendOrLoader) {
                        FilledIconButton(
                            onClick = {
                                dismissKeyboard()
                                onSendMessage()
                            },
                            enabled = !state.isProcessing,
                            shape = CircleShape,
                            colors = IconButtonDefaults.filledIconButtonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary,
                                disabledContainerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.75f),
                                disabledContentColor = MaterialTheme.colorScheme.onPrimary
                            ),
                            modifier = Modifier.size(36.dp)
                        ) {
                            if (state.isProcessing) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(18.dp),
                                    strokeWidth = 2.dp,
                                    color = MaterialTheme.colorScheme.onPrimary
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Outlined.ArrowUpward,
                                    contentDescription = "Send message",
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    } else {
                        FilledIconButton(
                            onClick = onOpenVoiceChat,
                            shape = CircleShape,
                            colors = IconButtonDefaults.filledIconButtonColors(
                                containerColor = MaterialTheme.colorScheme.primaryContainer,
                                contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                            ),
                            modifier = Modifier.size(36.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Mic,
                                contentDescription = "Start voice chat",
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
            Text(
                text = "Jyoti can make mistakes!",
                style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                maxLines = 1,
                modifier = Modifier.fillMaxWidth()
            )
        }
        }
    }

    if (voiceState.isSessionOpen) {
        JyotiVoiceSessionDialog(
            language = state.language,
            voiceState = voiceState,
            onPhaseChange = onVoicePhaseChange,
            onLiveTranscript = onVoiceLiveTranscript,
            onError = onVoiceError,
            onSendTranscript = onSendVoiceTranscript,
            onClose = onCloseVoiceChat
        )
    }
}

@Composable
private fun JyotiVoiceSessionDialog(
    language: JyotiLanguage,
    voiceState: JyotiVoiceUiState,
    onPhaseChange: (JyotiVoicePhase) -> Unit,
    onLiveTranscript: (String) -> Unit,
    onError: (String) -> Unit,
    onSendTranscript: (String, (ByteArray?, String?, String?) -> Unit) -> Unit,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    val currentLanguage by rememberUpdatedState(language)
    val coroutineScope = rememberCoroutineScope()
    var isSessionActive by remember { mutableStateOf(true) }
    var pendingSendJob by remember { mutableStateOf<Job?>(null) }

    val voiceController = remember(context) {
        lateinit var controllerRef: JyotiVoiceController
        controllerRef = JyotiVoiceController(
            context = context,
            onPartialTranscript = onLiveTranscript,
            onFinalTranscript = { transcript ->
                pendingSendJob?.cancel()
                pendingSendJob = coroutineScope.launch {
                    delay(1200L)
                    if (!isSessionActive) return@launch
                    onSendTranscript(transcript) { audioBytes, audioBase64, mimeType ->
                        if (audioBytes != null && audioBytes.isNotEmpty()) {
                            controllerRef.playAudioBytes(audioBytes, mimeType)
                        } else if (!audioBase64.isNullOrBlank()) {
                            controllerRef.playBase64Audio(audioBase64, mimeType)
                        } else if (isSessionActive) {
                            onPhaseChange(JyotiVoicePhase.LISTENING)
                            controllerRef.startListening(currentLanguage)
                        }
                    }
                }
            },
            onSpeechError = { errorCode, message ->
                if (!isSessionActive) return@JyotiVoiceController
                if (errorCode == SpeechRecognizer.ERROR_NO_MATCH ||
                    errorCode == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                ) {
                    coroutineScope.launch {
                        delay(350L)
                        if (isSessionActive) {
                            onPhaseChange(JyotiVoicePhase.LISTENING)
                            controllerRef.startListening(currentLanguage)
                        }
                    }
                } else {
                    onError(message)
                }
            },
            onPlaybackCompleted = {
                if (isSessionActive) {
                    onPhaseChange(JyotiVoicePhase.LISTENING)
                    controllerRef.startListening(currentLanguage)
                } else {
                    onPhaseChange(JyotiVoicePhase.IDLE)
                }
            }
        )
        controllerRef
    }

    DisposableEffect(voiceController) {
        onDispose {
            isSessionActive = false
            pendingSendJob?.cancel()
            voiceController.release()
        }
    }

    val startListeningWithLanguage: () -> Unit = {
        onPhaseChange(JyotiVoicePhase.LISTENING)
        voiceController.startListening(currentLanguage)
    }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            startListeningWithLanguage()
        } else {
            onError("Microphone permission denied.")
        }
    }

    LaunchedEffect(Unit) {
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) {
            startListeningWithLanguage()
        } else {
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    val infiniteTransition = rememberInfiniteTransition(label = "voice_wave")
    val wavePhase by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1600, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "wave_phase"
    )
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 1f,
        targetValue = if (voiceState.phase == JyotiVoicePhase.LISTENING || voiceState.phase == JyotiVoicePhase.SPEAKING) 1.18f else 1.04f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse_scale"
    )

    Dialog(
        onDismissRequest = {
            isSessionActive = false
            voiceController.release()
            onClose()
        },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false
        )
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding()
                    .navigationBarsPadding()
                    .padding(horizontal = RedHopeSpacing.lg, vertical = RedHopeSpacing.md),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        JyotiAiLogo(size = 26.dp)
                        Text(
                            text = "Jyoti Voice",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                        RedHopeStatusBadge(
                            text = language.nativeName,
                            tone = BadgeTone.PRIMARY
                        )
                    }
                    IconButton(
                        onClick = {
                            isSessionActive = false
                            voiceController.release()
                            onClose()
                        }
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Close,
                            contentDescription = "Close voice mode"
                        )
                    }
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xl)
                ) {
                    val primaryColor = MaterialTheme.colorScheme.primary
                    val secondaryColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)
                    val isActiveWave = voiceState.phase == JyotiVoicePhase.LISTENING ||
                        voiceState.phase == JyotiVoicePhase.SPEAKING

                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(220.dp)
                            .clip(CircleShape)
                            .clickable(enabled = voiceState.phase != JyotiVoicePhase.THINKING) {
                                when (voiceState.phase) {
                                    JyotiVoicePhase.SPEAKING -> {
                                        voiceController.stopPlayback()
                                        startListeningWithLanguage()
                                    }
                                    JyotiVoicePhase.IDLE -> {
                                        val granted = ContextCompat.checkSelfPermission(
                                            context,
                                            Manifest.permission.RECORD_AUDIO
                                        ) == PackageManager.PERMISSION_GRANTED
                                        if (granted) {
                                            startListeningWithLanguage()
                                        } else {
                                            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                        }
                                    }
                                    else -> Unit
                                }
                            }
                    ) {
                        Box(
                            modifier = Modifier
                                .size(196.dp)
                                .scale(pulseScale)
                                .clip(CircleShape)
                                .background(primaryColor.copy(alpha = 0.12f))
                        )
                        Surface(
                            modifier = Modifier.size(144.dp),
                            shape = CircleShape,
                            color = primaryColor.copy(alpha = 0.16f)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                if (voiceState.phase == JyotiVoicePhase.THINKING) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(42.dp),
                                        strokeWidth = 3.dp,
                                        color = primaryColor
                                    )
                                } else {
                                    Canvas(modifier = Modifier.size(112.dp)) {
                                        val w = size.width
                                        val h = size.height
                                        val centerY = h / 2f
                                        val amplitude1 = if (isActiveWave) h * 0.24f else h * 0.08f
                                        val amplitude2 = if (isActiveWave) h * 0.16f else h * 0.05f

                                        val path1 = Path()
                                        val path2 = Path()
                                        val steps = 48
                                        for (i in 0..steps) {
                                            val x = (i.toFloat() / steps) * w
                                            val t = (i.toFloat() / steps) * (2f * PI.toFloat())
                                            val envelope = sin((i.toFloat() / steps) * PI.toFloat())
                                            val y1 = centerY + sin(t * 2f + wavePhase) * amplitude1 * envelope
                                            val y2 = centerY + sin(t * 2.5f - wavePhase * 1.2f) * amplitude2 * envelope
                                            if (i == 0) {
                                                path1.moveTo(x, y1)
                                                path2.moveTo(x, y2)
                                            } else {
                                                path1.lineTo(x, y1)
                                                path2.lineTo(x, y2)
                                            }
                                        }
                                        drawPath(
                                            path = path2,
                                            color = secondaryColor,
                                            style = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round)
                                        )
                                        drawPath(
                                            path = path1,
                                            color = primaryColor,
                                            style = Stroke(width = 5.dp.toPx(), cap = StrokeCap.Round)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Text(
                        text = when (voiceState.phase) {
                            JyotiVoicePhase.LISTENING -> "Listening..."
                            JyotiVoicePhase.THINKING -> "Thinking..."
                            JyotiVoicePhase.SPEAKING -> "Speaking..."
                            JyotiVoicePhase.IDLE -> "Tap wave to speak"
                        },
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )

                    if (voiceState.errorMessage != null) {
                        RedHopeErrorBanner(message = voiceState.errorMessage)
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.lg))
            }
        }
    }
}

@Composable
private fun ContextualInsightsStrip(
    insights: List<ContextualInsight>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
        insights.take(2).forEach { insight ->
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        RedHopeStatusBadge(text = insight.title, tone = BadgeTone.INFO)
                        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                        Text(
                            text = insight.message,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    Spacer(modifier = Modifier.width(RedHopeSpacing.sm))
                    RedHopeTextButton(
                        text = insight.actionLabel,
                        onClick = { onNavigate(insight.target) }
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun JyotiMessageItem(
    message: JyotiMessage,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    if (message.isFromUser) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.End
        ) {
            Surface(
                modifier = Modifier.widthIn(max = 300.dp),
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.onBackground,
                contentColor = MaterialTheme.colorScheme.background
            ) {
                Text(
                    text = message.text,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(horizontal = RedHopeSpacing.md, vertical = 10.dp)
                )
            }
        }
        return
    }

    if (message.isStreaming && message.text.isBlank() && message.agentActions.isEmpty()) return

    val context = LocalContext.current
    var copied by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = RedHopeSpacing.xs),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                JyotiAiLogo(size = 20.dp)
                Text(
                    text = "Jyoti",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
            }
            IconButton(
                onClick = {
                    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                    clipboard?.setPrimaryClip(ClipData.newPlainText("Jyoti", message.text))
                    copied = true
                },
                modifier = Modifier.size(28.dp)
            ) {
                Icon(
                    imageVector = if (copied) Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                    contentDescription = "Copy response",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(15.dp)
                )
            }
        }

        Column(
            modifier = Modifier.padding(start = 28.dp),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                if (message.agentActions.isNotEmpty()) {
                    JyotiAgentActionList(
                        actions = message.agentActions,
                        durationMillis = message.actionsDurationMillis,
                        isResponding = message.isStreaming
                    )
                }

                if (message.text.isNotBlank()) {
                    MarkdownText(
                        markdown = message.text,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                }
            }

            message.extractedRequest?.let { extracted ->
                ExtractedRequestPreviewCard(
                    extracted = extracted,
                    onOpenPrefilled = { onNavigate(JyotiNavigationTarget.CreateRequest(extracted)) }
                )
            }

            if (message.matchedOrganizations.isNotEmpty()) {
                MatchedOrganizationsList(
                    organizations = message.matchedOrganizations,
                    onNavigate = onNavigate
                )
            }

            if (message.recommendedCamps.isNotEmpty()) {
                RecommendedCampsList(
                    camps = message.recommendedCamps,
                    onNavigate = onNavigate
                )
            }

            if (message.actions.isNotEmpty()) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    message.actions.forEach { action ->
                        RedHopeOutlinedButton(
                            text = action.label,
                            onClick = { onNavigate(action.target) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ExtractedRequestPreviewCard(
    extracted: ExtractedBloodRequest,
    onOpenPrefilled: () -> Unit
) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            RedHopeStatusBadge(text = "Extracted Request", tone = BadgeTone.WARNING)
            extracted.bloodGroup?.let { group ->
                RedHopeStatusBadge(text = group.label, tone = BadgeTone.PRIMARY)
            }
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = extracted.confidenceSummary,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface
        )
        if (extracted.patientName.isNotBlank()) {
            Text(
                text = "Patient: ${extracted.patientName}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (extracted.hospitalName.isNotBlank()) {
            Text(
                text = "Hospital: ${extracted.hospitalName}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        RedHopePrimaryButton(
            text = "Open Pre-filled Request",
            onClick = onOpenPrefilled,
            modifier = Modifier.fillMaxWidth()
        )
    }
}

@Composable
private fun MatchedOrganizationsList(
    organizations: List<Organization>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
        organizations.forEach { org ->
            RedHopeCard(
                onClick = { onNavigate(JyotiNavigationTarget.Search(locationQuery = org.city)) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = org.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "${org.city}, ${org.state} • ${org.availableGroupsCount()} groups available",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    if (org.isVerified) {
                        RedHopeStatusBadge(text = "Verified", tone = BadgeTone.SUCCESS)
                    }
                }
            }
        }
    }
}

@Composable
private fun RecommendedCampsList(
    camps: List<CampRecommendation>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
        camps.forEach { rec ->
            RedHopeCard(
                onClick = { onNavigate(JyotiNavigationTarget.Community(rec.camp.city)) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = rec.camp.title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Text(
                    text = "${rec.camp.dateLabel} • ${rec.camp.city}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                RedHopeStatusBadge(text = rec.reason, tone = BadgeTone.INFO)
            }
        }
    }
}
