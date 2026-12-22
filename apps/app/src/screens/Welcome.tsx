import { Mail } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { Button, Field } from "../ui/controls";
import { ErrorLine } from "../ui/ErrorLine";
import { GoogleButton } from "../ui/GoogleButton";
import { Card, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import { useWelcome, type WelcomeModel } from "./useWelcome";

/** Welcome (docs/DESIGN.md Screens 1; docs/design/phone and laptop 01-welcome.png). */
export function Welcome() {
  const model = useWelcome();
  return useLayout() === "wide" ? <WelcomeWide {...model} /> : <WelcomePhone {...model} />;
}

function WelcomePhone(model: WelcomeModel) {
  const { colors } = useTheme();
  const choosing = model.step === "choose";
  return (
    <Screen footer={choosing ? <SignInActions {...model} /> : undefined}>
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: colors.accent }]} aria-hidden>
          <Txt variant="title" weight="bold" color="onAccent">
            L
          </Txt>
        </View>
        <Txt variant="section" weight="semibold">
          Letter Rush
        </Txt>
      </View>
      <Txt variant="headline" accessibilityRole="header" style={styles.headline}>
        One letter. Four answers. Only unique ones score.
      </Txt>
      <Txt variant="small" color="muted" style={styles.subtitle}>
        Sign in to keep a history of your games, or jump straight in as a guest.
      </Txt>
      {choosing ? null : (
        <View style={styles.emailSteps}>
          <SignInActions {...model} />
        </View>
      )}
    </Screen>
  );
}

function WelcomeWide(model: WelcomeModel) {
  return (
    <WideScreen center>
      <Columns gap={56} style={styles.wideColumns}>
        <Column basis={480}>
          <Txt accessibilityRole="header" style={wideType.display}>
            {"One letter. Four answers.\nOnly unique ones score."}
          </Txt>
          <Txt color="muted" style={[wideType.lead, styles.lead]}>
            Play Name, Country, Flower, Fruit and Animal against the clock with 4 to 8 friends, on
            any phone or laptop.
          </Txt>
        </Column>
        <Column basis={400} grow={0} minWidth={340}>
          <Card style={styles.wideCard}>
            <Txt style={wideType.cardTitle}>Get started</Txt>
            <Txt variant="small" color="muted" style={styles.cardText}>
              Sign in to keep a history of your games.
            </Txt>
            <SignInActions {...model} />
          </Card>
        </Column>
      </Columns>
    </WideScreen>
  );
}

/** The sign-in choices, or the email steps in their place. Same in both layouts. */
function SignInActions(model: WelcomeModel) {
  const { colors } = useTheme();
  if (model.step === "email") {
    return (
      <View style={styles.stack}>
        <Txt variant="label" color="muted">
          Email
        </Txt>
        <Field
          value={model.email}
          onChangeText={model.setEmail}
          placeholder="sam@example.com"
          accessibilityLabel="Email"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          invalid={model.error !== null}
          onSubmitEditing={model.sendEmail}
        />
        {model.error ? <ErrorLine text={model.error} /> : null}
        <View style={styles.gap}>
          <Button label="Send email" onPress={model.sendEmail} disabled={model.busy} />
        </View>
        <Button kind="text" label="Back" onPress={model.back} />
      </View>
    );
  }
  if (model.step === "code") {
    return (
      <View style={styles.stack}>
        <Txt variant="small">
          {`We sent an email to ${model.sentTo}. Open the link in it on this device, or type the 6-digit code from it.`}
        </Txt>
        <Field
          value={model.code}
          onChangeText={model.setCode}
          placeholder="6-digit code"
          accessibilityLabel="6-digit code"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={7}
          autoFocus
          invalid={model.error !== null}
          onSubmitEditing={model.signIn}
          style={styles.codeField}
        />
        {model.error ? <ErrorLine text={model.error} /> : null}
        <View style={styles.gap}>
          <Button label="Sign in" onPress={model.signIn} disabled={model.busy} />
        </View>
        <Button
          kind="text"
          label={model.resendText}
          onPress={model.resend}
          disabled={!model.canResend}
        />
        <Button kind="text" label="Use a different email" onPress={model.differentEmail} />
      </View>
    );
  }
  return (
    <View style={styles.stack}>
      <GoogleButton onPress={model.google} disabled={model.busy} />
      <Button
        kind="secondary"
        label="Continue with email"
        icon={<Mail size={18} color={colors.text} />}
        onPress={model.useEmail}
        disabled={model.busy}
      />
      {model.error ? <ErrorLine text={model.error} /> : null}
      <View style={styles.divider}>
        <View style={[styles.rule, { backgroundColor: colors.line }]} />
        <Txt variant="label" color="muted">
          or
        </Txt>
        <View style={[styles.rule, { backgroundColor: colors.line }]} />
      </View>
      <Button kind="soft" label="Play as guest" onPress={model.playAsGuest} />
      <Txt variant="label" color="muted" style={styles.note}>
        {"Guests can play every mode, but games aren't saved."}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  logo: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  headline: { marginTop: 48 },
  subtitle: { marginTop: 10 },
  emailSteps: { marginTop: 32 },
  wideColumns: { alignItems: "center" },
  lead: { marginTop: 16, maxWidth: 480 },
  wideCard: { padding: 32 },
  cardText: { marginTop: 6, marginBottom: 24 },
  stack: { gap: 12 },
  gap: { marginTop: 4 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 4 },
  rule: { flex: 1, height: 1 },
  note: { textAlign: "center" },
  codeField: { letterSpacing: 4 },
});
