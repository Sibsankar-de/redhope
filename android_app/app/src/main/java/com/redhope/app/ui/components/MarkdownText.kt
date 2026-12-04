package com.redhope.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.theme.RedHopeSpacing

private sealed interface MarkdownBlock {
    data class Heading(val level: Int, val text: String) : MarkdownBlock
    data class Paragraph(val text: String) : MarkdownBlock
    data class BulletItem(val text: String) : MarkdownBlock
    data class NumberedItem(val number: String, val text: String) : MarkdownBlock
    data class Blockquote(val text: String) : MarkdownBlock
    data class CodeBlock(val code: String) : MarkdownBlock
    data class Table(val headers: List<String>, val rows: List<List<String>>) : MarkdownBlock
    data object Divider : MarkdownBlock
}

@Composable
fun MarkdownText(
    markdown: String,
    modifier: Modifier = Modifier,
    color: Color = MaterialTheme.colorScheme.onBackground,
    baseStyle: TextStyle = MaterialTheme.typography.bodyMedium
) {
    val blocks = remember(markdown) { parseMarkdownBlocks(markdown) }
    val primaryColor = MaterialTheme.colorScheme.primary
    val codeBackground = MaterialTheme.colorScheme.surfaceVariant
    val mutedColor = MaterialTheme.colorScheme.onSurfaceVariant

    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
    ) {
        blocks.forEach { block ->
            when (block) {
                is MarkdownBlock.Heading -> {
                    val style = when (block.level) {
                        1 -> MaterialTheme.typography.titleLarge
                        2 -> MaterialTheme.typography.titleMedium
                        else -> MaterialTheme.typography.titleSmall
                    }
                    Text(
                        text = parseInlineMarkdown(block.text, primaryColor, codeBackground),
                        style = style,
                        color = color,
                        modifier = Modifier.padding(top = RedHopeSpacing.xs)
                    )
                }

                is MarkdownBlock.Paragraph -> {
                    Text(
                        text = parseInlineMarkdown(block.text, primaryColor, codeBackground),
                        style = baseStyle,
                        color = color
                    )
                }

                is MarkdownBlock.BulletItem -> {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = RedHopeSpacing.sm),
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                    ) {
                        Text(
                            text = "•",
                            style = baseStyle.copy(fontWeight = FontWeight.Bold),
                            color = primaryColor
                        )
                        Text(
                            text = parseInlineMarkdown(block.text, primaryColor, codeBackground),
                            style = baseStyle,
                            color = color,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.NumberedItem -> {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = RedHopeSpacing.sm),
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                    ) {
                        Text(
                            text = "${block.number}.",
                            style = baseStyle.copy(fontWeight = FontWeight.SemiBold),
                            color = primaryColor
                        )
                        Text(
                            text = parseInlineMarkdown(block.text, primaryColor, codeBackground),
                            style = baseStyle,
                            color = color,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.Blockquote -> {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 2.dp),
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                    ) {
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .background(primaryColor)
                                .padding(vertical = RedHopeSpacing.sm)
                        )
                        Text(
                            text = parseInlineMarkdown(block.text, primaryColor, codeBackground),
                            style = baseStyle.copy(fontStyle = FontStyle.Italic),
                            color = mutedColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.CodeBlock -> {
                    Surface(
                        shape = MaterialTheme.shapes.small,
                        color = codeBackground,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = block.code,
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = FontFamily.Monospace
                            ),
                            color = color,
                            modifier = Modifier.padding(RedHopeSpacing.sm)
                        )
                    }
                }

                is MarkdownBlock.Table -> {
                    val colCount = maxOf(
                        block.headers.size,
                        block.rows.maxOfOrNull { it.size } ?: 0
                    ).coerceAtLeast(1)
                    val borderColor = MaterialTheme.colorScheme.outlineVariant
                    val headerBg = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f)
                    Surface(
                        shape = MaterialTheme.shapes.small,
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, borderColor),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 2.dp)
                    ) {
                        Column(
                            modifier = Modifier.horizontalScroll(rememberScrollState())
                        ) {
                            Row(
                                modifier = Modifier
                                    .background(headerBg)
                                    .padding(horizontal = RedHopeSpacing.xs, vertical = 6.dp)
                            ) {
                                for (col in 0 until colCount) {
                                    val cell = block.headers.getOrElse(col) { "" }
                                    Text(
                                        text = parseInlineMarkdown(cell, primaryColor, codeBackground),
                                        style = MaterialTheme.typography.labelMedium.copy(
                                            fontWeight = FontWeight.SemiBold
                                        ),
                                        color = color,
                                        modifier = Modifier
                                            .widthIn(min = 96.dp, max = 180.dp)
                                            .padding(horizontal = RedHopeSpacing.xs, vertical = 2.dp)
                                    )
                                }
                            }
                            block.rows.forEach { row ->
                                HorizontalDivider(color = borderColor)
                                Row(
                                    modifier = Modifier.padding(
                                        horizontal = RedHopeSpacing.xs,
                                        vertical = 6.dp
                                    )
                                ) {
                                    for (col in 0 until colCount) {
                                        val cell = row.getOrElse(col) { "" }
                                        Text(
                                            text = parseInlineMarkdown(cell, primaryColor, codeBackground),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = color,
                                            modifier = Modifier
                                                .widthIn(min = 96.dp, max = 180.dp)
                                                .padding(horizontal = RedHopeSpacing.xs, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                MarkdownBlock.Divider -> {
                    HorizontalDivider(
                        color = MaterialTheme.colorScheme.outlineVariant,
                        modifier = Modifier.padding(vertical = RedHopeSpacing.xs)
                    )
                }
            }
        }
    }
}

private fun parseMarkdownBlocks(input: String): List<MarkdownBlock> {
    val lines = input.replace("\r\n", "\n").split("\n")
    val blocks = mutableListOf<MarkdownBlock>()
    val paragraphBuffer = mutableListOf<String>()
    var inCodeBlock = false
    val codeBuffer = mutableListOf<String>()

    fun flushParagraph() {
        if (paragraphBuffer.isNotEmpty()) {
            blocks += MarkdownBlock.Paragraph(paragraphBuffer.joinToString("\n"))
            paragraphBuffer.clear()
        }
    }

    val numberedRegex = Regex("""^(\d+)\.\s+(.*)$""")
    val tableSeparatorRegex = Regex("""^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$""")

    fun parseTableRow(line: String): List<String> =
        line.trim()
            .removePrefix("|")
            .removeSuffix("|")
            .split("|")
            .map { it.trim() }

    var index = 0
    while (index < lines.size) {
        val rawLine = lines[index]
        val trimmed = rawLine.trim()
        if (trimmed.startsWith("```")) {
            flushParagraph()
            if (inCodeBlock) {
                blocks += MarkdownBlock.CodeBlock(codeBuffer.joinToString("\n"))
                codeBuffer.clear()
                inCodeBlock = false
            } else {
                inCodeBlock = true
            }
            index += 1
            continue
        }

        if (inCodeBlock) {
            codeBuffer += rawLine
            index += 1
            continue
        }

        val nextTrimmed = lines.getOrNull(index + 1)?.trim().orEmpty()
        if (trimmed.contains("|") && tableSeparatorRegex.matches(nextTrimmed)) {
            flushParagraph()
            val headers = parseTableRow(trimmed)
            val rows = mutableListOf<List<String>>()
            index += 2
            while (index < lines.size) {
                val rowTrimmed = lines[index].trim()
                if (rowTrimmed.isEmpty() || !rowTrimmed.contains("|")) break
                rows += parseTableRow(rowTrimmed)
                index += 1
            }
            blocks += MarkdownBlock.Table(headers = headers, rows = rows)
            continue
        }

        when {
            trimmed.isEmpty() -> flushParagraph()
            trimmed == "---" || trimmed == "***" -> {
                flushParagraph()
                blocks += MarkdownBlock.Divider
            }
            trimmed.startsWith("### ") -> {
                flushParagraph()
                blocks += MarkdownBlock.Heading(3, trimmed.removePrefix("### ").trim())
            }
            trimmed.startsWith("## ") -> {
                flushParagraph()
                blocks += MarkdownBlock.Heading(2, trimmed.removePrefix("## ").trim())
            }
            trimmed.startsWith("# ") -> {
                flushParagraph()
                blocks += MarkdownBlock.Heading(1, trimmed.removePrefix("# ").trim())
            }
            trimmed.startsWith("> ") -> {
                flushParagraph()
                blocks += MarkdownBlock.Blockquote(trimmed.removePrefix("> ").trim())
            }
            trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ") -> {
                flushParagraph()
                blocks += MarkdownBlock.BulletItem(trimmed.drop(2).trim())
            }
            numberedRegex.matches(trimmed) -> {
                flushParagraph()
                val match = numberedRegex.matchEntire(trimmed)!!
                blocks += MarkdownBlock.NumberedItem(match.groupValues[1], match.groupValues[2].trim())
            }
            else -> paragraphBuffer += trimmed
        }
        index += 1
    }

    if (inCodeBlock && codeBuffer.isNotEmpty()) {
        blocks += MarkdownBlock.CodeBlock(codeBuffer.joinToString("\n"))
    }
    flushParagraph()
    return blocks
}

private fun parseInlineMarkdown(
    text: String,
    linkColor: Color,
    codeBg: Color
): AnnotatedString = buildAnnotatedString {
    var i = 0
    while (i < text.length) {
        when {
            text.startsWith("**", i) -> {
                val end = text.indexOf("**", i + 2)
                if (end != -1) {
                    withStyle(SpanStyle(fontWeight = FontWeight.Bold)) {
                        append(text.substring(i + 2, end))
                    }
                    i = end + 2
                } else {
                    append(text[i])
                    i++
                }
            }
            text.startsWith("__", i) -> {
                val end = text.indexOf("__", i + 2)
                if (end != -1) {
                    withStyle(SpanStyle(fontWeight = FontWeight.Bold)) {
                        append(text.substring(i + 2, end))
                    }
                    i = end + 2
                } else {
                    append(text[i])
                    i++
                }
            }
            text[i] == '`' -> {
                val end = text.indexOf('`', i + 1)
                if (end != -1) {
                    withStyle(
                        SpanStyle(
                            fontFamily = FontFamily.Monospace,
                            background = codeBg
                        )
                    ) {
                        append(" ${text.substring(i + 1, end)} ")
                    }
                    i = end + 1
                } else {
                    append(text[i])
                    i++
                }
            }
            text[i] == '*' -> {
                val end = text.indexOf('*', i + 1)
                if (end != -1 && end > i + 1) {
                    withStyle(SpanStyle(fontStyle = FontStyle.Italic)) {
                        append(text.substring(i + 1, end))
                    }
                    i = end + 1
                } else {
                    append(text[i])
                    i++
                }
            }
            text[i] == '[' -> {
                val closeBracket = text.indexOf(']', i + 1)
                val openParen = if (closeBracket != -1 && closeBracket + 1 < text.length && text[closeBracket + 1] == '(') closeBracket + 1 else -1
                val closeParen = if (openParen != -1) text.indexOf(')', openParen + 1) else -1
                if (closeBracket != -1 && openParen != -1 && closeParen != -1) {
                    val label = text.substring(i + 1, closeBracket)
                    withStyle(
                        SpanStyle(
                            color = linkColor,
                            fontWeight = FontWeight.Medium,
                            textDecoration = TextDecoration.Underline
                        )
                    ) {
                        append(label)
                    }
                    i = closeParen + 1
                } else {
                    append(text[i])
                    i++
                }
            }
            else -> {
                append(text[i])
                i++
            }
        }
    }
}
