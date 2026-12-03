package com.redhope.app.ui.feature.auth

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Bloodtype
import androidx.compose.material.icons.outlined.LocationSearching
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.JyotiAiLogo
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeLogoFull
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.neumorphicSurface
import com.redhope.app.ui.theme.RedHopeSpacing
import kotlinx.coroutines.launch

private data class OnboardingSlide(
    val badge: String,
    val title: String,
    val description: String,
    val highlightLabel: String,
    val icon: ImageVector,
    val isJyotiSlide: Boolean = false,
    val isBloodInteractive: Boolean = false
)

private val ONBOARDING_SLIDES = listOf(
    OnboardingSlide(
        badge = "LIVE INVENTORY",
        title = "Find Verified Blood Availability",
        description = "Search real-time blood stock across verified hospitals and blood banks with freshness indicators.",
        highlightLabel = "Tap a blood group below to preview compatibility",
        icon = Icons.Outlined.LocationSearching,
        isBloodInteractive = true
    ),
    OnboardingSlide(
        badge = "RAPID RESPONSE",
        title = "Coordinate Emergency Requests",
        description = "Create urgent blood requests, alert nearby donors automatically, and track fulfilment progress live.",
        highlightLabel = "Instant donor matching & progress timeline",
        icon = Icons.Outlined.Bloodtype
    ),
    OnboardingSlide(
        badge = "JYOTI AI + COMMUNITY",
        title = "Multilingual Guidance & Donor Hub",
        description = "Ask Jyoti AI in 10 regional languages, join donation camps, and earn verified donor milestones.",
        highlightLabel = "Powered by Jyoti AI Assistant",
        icon = Icons.Outlined.AutoAwesome,
        isJyotiSlide = true
    )
)

@Composable
fun OnboardingScreen(
    onGetStarted: () -> Unit,
    onSignIn: () -> Unit,
    modifier: Modifier = Modifier
) {
    val pagerState = rememberPagerState(pageCount = { ONBOARDING_SLIDES.size })
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    var previewBloodGroup by remember { mutableStateOf<BloodGroup?>(BloodGroup.O_POSITIVE) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(RedHopeSpacing.lg),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            RedHopeLogoFull(height = 28.dp)
            if (pagerState.currentPage < ONBOARDING_SLIDES.lastIndex) {
                RedHopeTextButton(
                    text = "Skip",
                    onClick = onSignIn
                )
            }
        }

        HorizontalPager(
            state = pagerState,
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        ) { page ->
            val slide = ONBOARDING_SLIDES[page]
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(vertical = RedHopeSpacing.md),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                RedHopeCard(
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = MaterialTheme.colorScheme.surface
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
                    ) {
                        RedHopeStatusBadge(
                            text = slide.badge,
                            tone = BadgeTone.PRIMARY
                        )

                        Box(
                            modifier = Modifier
                                .size(72.dp)
                                .neumorphicSurface(cornerRadius = 18.dp)
                                .clip(MaterialTheme.shapes.large)
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center
                        ) {
                            if (slide.isJyotiSlide) {
                                JyotiAiLogo(size = 48.dp)
                            } else {
                                Icon(
                                    imageVector = slide.icon,
                                    contentDescription = slide.title,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(36.dp)
                                )
                            }
                        }

                        Text(
                            text = slide.title,
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                            textAlign = TextAlign.Center
                        )

                        Text(
                            text = slide.description,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )

                        if (slide.isBloodInteractive) {
                            BloodGroupSelector(
                                selectedBloodGroup = previewBloodGroup,
                                onSelect = { previewBloodGroup = it ?: BloodGroup.O_POSITIVE }
                            )
                            Text(
                                text = previewBloodGroup?.let {
                                    "Selected ${it.label}: Ready to locate verified units near you"
                                } ?: slide.highlightLabel,
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary,
                                textAlign = TextAlign.Center
                            )
                        } else {
                            RedHopeStatusBadge(
                                text = slide.highlightLabel,
                                tone = BadgeTone.INFO
                            )
                        }
                    }
                }
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                repeat(ONBOARDING_SLIDES.size) { index ->
                    val selected = pagerState.currentPage == index
                    val width by animateDpAsState(
                        targetValue = if (selected) 24.dp else 8.dp,
                        animationSpec = spring(stiffness = Spring.StiffnessMedium),
                        label = "dotWidth"
                    )
                    val color by animateColorAsState(
                        targetValue = if (selected) {
                            MaterialTheme.colorScheme.primary
                        } else {
                            MaterialTheme.colorScheme.outline
                        },
                        label = "dotColor"
                    )
                    Box(
                        modifier = Modifier
                            .height(8.dp)
                            .width(width)
                            .clip(CircleShape)
                            .background(color)
                    )
                }
            }

            if (pagerState.currentPage < ONBOARDING_SLIDES.lastIndex) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                ) {
                    RedHopeOutlinedButton(
                        text = "Sign In",
                        onClick = onSignIn,
                        modifier = Modifier.weight(1f)
                    )
                    RedHopePrimaryButton(
                        text = "Next",
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            scope.launch {
                                pagerState.animateScrollToPage(pagerState.currentPage + 1)
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            } else {
                RedHopePrimaryButton(
                    text = "Get Started — Create Account",
                    onClick = onGetStarted,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                RedHopeOutlinedButton(
                    text = "Already have an account? Sign In",
                    onClick = onSignIn,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}
