@file:OptIn(ExperimentalFoundationApi::class)

package app.bjjdrills.ui

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Belt
import app.bjjdrills.data.friendlyMessage

private val cardShape = RoundedCornerShape(12.dp)

/** A scrolling screen body. Forms get [imePadding] so the keyboard never covers a field. */
@Composable
fun ScreenList(modifier: Modifier = Modifier, content: LazyListScope.() -> Unit) {
    LazyColumn(
        modifier = modifier.fillMaxSize().imePadding(),
        contentPadding = PaddingValues(Space.md),
        verticalArrangement = Arrangement.spacedBy(Space.sm),
        content = content,
    )
}

@Composable
fun <T> LoadContent(loader: Loader<T>, content: @Composable (T) -> Unit) {
    when (val state = loader.state) {
        is Load.Loading -> Centered { CircularProgressIndicator(color = Palette.accent) }
        is Load.Failed -> Centered {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(Space.md)) {
                Text(state.error.friendlyMessage(), color = Palette.muted, textAlign = TextAlign.Center)
                SecondaryButton("Try again", onClick = loader.reload)
            }
        }
        is Load.Ready -> content(state.value)
    }
}

@Composable
fun Centered(content: @Composable () -> Unit) {
    Box(Modifier.fillMaxSize().padding(Space.lg), contentAlignment = Alignment.Center) { content() }
}

@Composable
fun Label(text: String, modifier: Modifier = Modifier) {
    Text(text.uppercase(), style = androidx.compose.material3.MaterialTheme.typography.labelSmall, modifier = modifier)
}

@Composable
fun Title(text: String, modifier: Modifier = Modifier) {
    Text(text, style = androidx.compose.material3.MaterialTheme.typography.headlineMedium, modifier = modifier)
}

@Composable
fun Muted(text: String, modifier: Modifier = Modifier, size: Int = 14) {
    Text(text, color = Palette.muted, fontSize = size.sp, modifier = modifier)
}

/** A bordered surface for one object: a class, an athlete, a technique. */
@Composable
fun Panel(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    onLongClick: (() -> Unit)? = null,
    highlight: Color = Palette.border,
    content: @Composable ColumnScope.() -> Unit,
) {
    val base = modifier
        .fillMaxWidth()
        .clip(cardShape)
        .background(Palette.surface)
        .border(1.dp, highlight, cardShape)
    val tappable = if (onClick != null || onLongClick != null) {
        base.combinedClickable(onClick = onClick ?: {}, onLongClick = onLongClick)
    } else {
        base
    }
    Column(tappable.padding(Space.md), verticalArrangement = Arrangement.spacedBy(Space.sm), content = content)
}

@Composable
fun PrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    color: Color = Palette.accent,
    textColor: Color = Color.White,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.fillMaxWidth().heightIn(min = Space.tap),
        shape = cardShape,
        colors = ButtonDefaults.buttonColors(
            containerColor = color,
            contentColor = textColor,
            disabledContainerColor = color.copy(alpha = 0.4f),
            disabledContentColor = textColor.copy(alpha = 0.7f),
        ),
    ) { Text(text, fontWeight = FontWeight.Bold, fontSize = 15.sp) }
}

@Composable
fun SecondaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.heightIn(min = Space.tap),
        shape = cardShape,
        border = androidx.compose.foundation.BorderStroke(1.dp, Palette.border),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = Palette.text),
    ) { Text(text, fontWeight = FontWeight.Bold) }
}

@Composable
fun LinkButton(text: String, onClick: () -> Unit, color: Color = Palette.text) {
    TextButton(onClick = onClick, modifier = Modifier.heightIn(min = Space.tap)) {
        Text(text, color = color, fontWeight = FontWeight.SemiBold)
    }
}

/** A row of mutually exclusive choices. */
@Composable
fun <T> Segmented(options: List<Pair<T, String>>, selected: T, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier
            .fillMaxWidth()
            .clip(cardShape)
            .background(Palette.surface)
            .border(1.dp, Palette.border, cardShape)
            .padding(3.dp),
        horizontalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        options.forEach { (value, label) ->
            val active = value == selected
            Box(
                Modifier
                    .weight(1f)
                    .heightIn(min = 42.dp)
                    .clip(RoundedCornerShape(9.dp))
                    .background(if (active) Palette.surfaceAlt else Color.Transparent)
                    .combinedClickable(onClick = { onSelect(value) }),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    label,
                    color = if (active) Palette.text else Palette.muted,
                    fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                    fontSize = 14.sp,
                    maxLines = 1,
                )
            }
        }
    }
}

/** A small filled tag: PRO, ELITE, NEW, OVERDUE. */
@Composable
fun Pill(text: String, color: Color, textColor: Color = Color.White) {
    Text(
        text.uppercase(),
        color = textColor,
        fontSize = 10.sp,
        fontWeight = FontWeight.ExtraBold,
        letterSpacing = 0.6.sp,
        modifier = Modifier.clip(RoundedCornerShape(4.dp)).background(color).padding(horizontal = 6.dp, vertical = 3.dp),
    )
}

@Composable
fun TierBadge(tier: AccessTier) {
    if (tier == AccessTier.FREE) return
    Pill(tier.name, tierColor(tier), if (tier == AccessTier.ELITE) Palette.mat else Color.White)
}

@Composable
fun BeltChip(belt: Belt, stripes: Int = 0) {
    val dark = belt == Belt.WHITE
    Row(
        Modifier.clip(RoundedCornerShape(4.dp)).background(beltColor(belt)).border(1.dp, Palette.border, RoundedCornerShape(4.dp)),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            belt.name,
            color = if (dark) Palette.mat else Color.White,
            fontSize = 10.sp,
            fontWeight = FontWeight.ExtraBold,
            modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp),
        )
        if (stripes > 0) {
            // The rank bar: black, with a white stripe per stripe earned.
            Row(Modifier.background(if (belt == Belt.BLACK) Palette.accent else Color.Black).padding(horizontal = 3.dp, vertical = 3.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                repeat(stripes) { Box(Modifier.width(2.dp).height(10.dp).background(Color.White)) }
            }
        }
    }
}

@Composable
fun Avatar(name: String, size: Int = 40) {
    val initials = name.split(' ').filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }
    Box(Modifier.size(size.dp).clip(CircleShape).background(Palette.surfaceAlt), contentAlignment = Alignment.Center) {
        Text(initials, color = Palette.text, fontWeight = FontWeight.Bold, fontSize = (size / 2.8).sp)
    }
}

@Composable
fun ProgressLine(fraction: Float, color: Color = Palette.success, modifier: Modifier = Modifier) {
    LinearProgressIndicator(
        progress = { fraction.coerceIn(0f, 1f) },
        modifier = modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)),
        color = color,
        trackColor = Palette.surfaceAlt,
        drawStopIndicator = {},
        gapSize = 0.dp,
    )
}

@Composable
fun RowScope.StatTile(value: String, label: String, valueColor: Color = Palette.text) {
    Column(
        Modifier
            .weight(1f)
            .clip(cardShape)
            .background(Palette.surface)
            .border(1.dp, Palette.border, cardShape)
            .padding(Space.md),
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        Text(value, color = valueColor, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold, maxLines = 1)
        Text(label, color = Palette.muted, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
fun StatRow(content: @Composable RowScope.() -> Unit) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(Space.sm), content = content)
}

@Composable
fun EmptyBlock(title: String, body: String, actionLabel: String? = null, onAction: (() -> Unit)? = null) {
    Column(
        Modifier.fillMaxWidth().padding(vertical = Space.xl, horizontal = Space.md),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Space.sm),
    ) {
        Text(title, fontWeight = FontWeight.Bold, fontSize = 17.sp, color = Palette.text, textAlign = TextAlign.Center)
        Text(body, color = Palette.muted, textAlign = TextAlign.Center)
        if (actionLabel != null && onAction != null) PrimaryButton(actionLabel, onAction, Modifier.padding(top = Space.sm))
    }
}

@Composable
fun Field(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    keyboard: KeyboardType = KeyboardType.Text,
    password: Boolean = false,
    placeholder: String? = null,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        placeholder = placeholder?.let { { Text(it, color = Palette.muted) } },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
        modifier = modifier.fillMaxWidth(),
        shape = cardShape,
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = Palette.accent,
            unfocusedBorderColor = Palette.border,
            focusedLabelColor = Palette.text,
            unfocusedLabelColor = Palette.muted,
            cursorColor = Palette.accent,
            focusedTextColor = Palette.text,
            unfocusedTextColor = Palette.text,
            focusedContainerColor = Palette.surface,
            unfocusedContainerColor = Palette.surface,
        ),
    )
}

/** A confirmation step, built in, for anything that destroys data. */
@Composable
fun ConfirmDialog(
    title: String,
    text: String,
    confirmLabel: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    destructive: Boolean = true,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Palette.surface,
        title = { Text(title, color = Palette.text, fontWeight = FontWeight.Bold) },
        text = { Text(text, color = Palette.muted) },
        confirmButton = {
            TextButton(onClick = { onConfirm(); onDismiss() }) {
                Text(confirmLabel, color = if (destructive) Palette.accent else Palette.text, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = Palette.muted) } },
    )
}
