import { StyleSheet, Text, View } from 'react-native';
import { type BodyBlock, type Inline, plainText } from '../content/technique-body';
import { colors, spacing } from '../theme/tokens';

/** A technique's body: its position line, numbered steps and any other paragraphs. */
export function TechniqueBody({ blocks }: { blocks: BodyBlock[] }) {
  return (
    <View style={styles.body}>
      {blocks.map((block, i) => {
        if (block.kind === 'label') {
          return (
            <Text key={i} style={styles.label}>
              <Text style={styles.labelName}>{block.label}: </Text>
              <Inlines parts={block.value} />
            </Text>
          );
        }
        if (block.kind === 'step') {
          return (
            // One element for screen readers: "Step 2, ..." rather than "2" then the text.
            <View
              key={i}
              style={styles.step}
              accessible
              accessibilityLabel={`Step ${block.number}, ${plainText(block.text)}`}
            >
              <Text style={styles.stepNumber}>{block.number}</Text>
              <Text style={styles.stepText}>
                <Inlines parts={block.text} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} style={styles.paragraph}>
            <Inlines parts={block.text} />
          </Text>
        );
      })}
    </View>
  );
}

function Inlines({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, i) => (
        <Text key={i} style={[part.bold && styles.bold, part.italic && styles.italic]}>
          {part.text}
        </Text>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  label: { color: colors.textMuted, lineHeight: 22 },
  labelName: { color: colors.text, fontWeight: '600' },
  step: { flexDirection: 'row', gap: spacing.sm },
  // Fixed width so every step's text starts on the same line, whatever the digit.
  stepNumber: { width: 22, color: colors.accent, fontWeight: '700', lineHeight: 22 },
  stepText: { flex: 1, color: colors.text, lineHeight: 22 },
  paragraph: { color: colors.text, lineHeight: 22 },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
});
