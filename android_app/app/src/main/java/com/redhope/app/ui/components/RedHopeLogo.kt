package com.redhope.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.redhope.app.R

@Composable
fun RedHopeLogo(
    modifier: Modifier = Modifier,
    size: Dp = 36.dp
) {
    Image(
        painter = painterResource(id = R.drawable.redhope_logo),
        contentDescription = "RedHope Logo",
        contentScale = ContentScale.Fit,
        modifier = modifier
            .size(size)
            .clip(RoundedCornerShape(8.dp))
    )
}

@Composable
fun RedHopeLogoFull(
    modifier: Modifier = Modifier,
    height: Dp = 32.dp
) {
    Image(
        painter = painterResource(id = R.drawable.redhope_logo_full),
        contentDescription = "RedHope",
        contentScale = ContentScale.Fit,
        modifier = modifier.height(height)
    )
}

@Composable
fun JyotiAiLogo(
    modifier: Modifier = Modifier,
    size: Dp = 28.dp
) {
    Image(
        painter = painterResource(id = R.drawable.jyoti_ai_logo),
        contentDescription = "Jyoti AI",
        contentScale = ContentScale.Fit,
        modifier = modifier
            .size(size)
            .clip(RoundedCornerShape(6.dp))
    )
}
