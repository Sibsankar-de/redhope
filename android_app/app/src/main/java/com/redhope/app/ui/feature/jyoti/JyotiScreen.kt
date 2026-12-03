package com.redhope.app.ui.feature.jyoti

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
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
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Translate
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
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
import kotlinx.coroutines.launch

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
    modifier: Modifier = Modifier
) {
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
        Column(modifier = Modifier.fillMaxSize()) {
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
                contentPadding = PaddingValues(RedHopeSpacing.lg),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                item {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                    ) {
                        JyotiAiLogo(size = 52.dp)
                        Text(
                            text = "How can I help today?",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = "Conversational blood bank & coordination assistant",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                if (state.contextualInsights.isNotEmpty()) {
                    item {
                        ContextualInsightsStrip(
                            insights = state.contextualInsights,
                            onNavigate = onNavigate
                        )
                    }
                }

                items(state.quickPrompts, key = { it }) { prompt ->
                    RedHopeCard(
                        onClick = { onQuickPromptClick(prompt) },
                        modifier = Modifier.fillMaxWidth(),
                        contentPadding = PaddingValues(horizontal = RedHopeSpacing.md, vertical = 12.dp)
                    ) {
                        Text(
                            text = prompt,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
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

                if (state.isProcessing) {
                    item(key = "typing_indicator") {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                            modifier = Modifier.padding(vertical = RedHopeSpacing.xs)
                        ) {
                            JyotiAiLogo(size = 20.dp)
                            Text(
                                text = "Jyoti is analyzing live records...",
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
                    .neumorphicSurface(cornerRadius = 14.dp),
                shape = RoundedCornerShape(14.dp),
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
                    val canSend = state.inputText.isNotBlank() && !state.isProcessing
                    FilledIconButton(
                        onClick = onSendMessage,
                        enabled = canSend,
                        shape = CircleShape,
                        colors = IconButtonDefaults.filledIconButtonColors(
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary,
                            disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
                            disabledContentColor = MaterialTheme.colorScheme.onSurfaceVariant
                        ),
                        modifier = Modifier.size(36.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.ArrowUpward,
                            contentDescription = "Send message",
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
            Text(
                text = JyotiKnowledgeBase.disclaimer(state.language),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth()
            )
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

    val context = LocalContext.current
    var copied by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = RedHopeSpacing.xs),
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
                JyotiAiLogo(size = 20.dp)
                Text(
                    text = "Jyoti",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = message.timestampLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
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
            MarkdownText(
                markdown = message.text,
                color = MaterialTheme.colorScheme.onBackground
            )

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
