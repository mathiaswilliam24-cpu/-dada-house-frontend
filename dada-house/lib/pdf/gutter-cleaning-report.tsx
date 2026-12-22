import { Document, Page, View, Text, Image, StyleSheet, renderToBuffer } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "Helvetica", color: "#111827" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, borderBottom: 2, borderBottomColor: "#1B3FA8", paddingBottom: 12 },
  title: { fontSize: 15, fontWeight: 700, color: "#1B3FA8" },
  subtitle: { fontSize: 9, color: "#6b7280", marginTop: 2 },
  section: { marginBottom: 12 },
  sectionTitle: { fontSize: 11, fontWeight: 700, color: "#1B3FA8", marginBottom: 5, paddingBottom: 3, borderBottom: 1, borderBottomColor: "#e5e7eb" },
  infoRow: { flexDirection: "row", marginBottom: 2 },
  infoLabel: { width: 130, color: "#6b7280" },
  infoValue: { flex: 1, color: "#111827" },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 4 },
  pill: { backgroundColor: "#F0F4FF", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, fontSize: 8, color: "#1B3FA8" },
  photosRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  photo: { width: 130, height: 97, objectFit: "cover", borderRadius: 4 },
  photoLabel: { fontSize: 7, color: "#6b7280", marginTop: 2, textAlign: "center" },
  resultBanner: { padding: 10, borderRadius: 4, fontWeight: 700, fontSize: 11, textAlign: "center", marginBottom: 8 },
  warningBox: { backgroundColor: "#FEF3C7", borderRadius: 4, padding: 8, marginBottom: 8 },
  warningTitle: { fontSize: 9, fontWeight: 700, color: "#92400E", marginBottom: 4 },
  warningLine: { fontSize: 8, color: "#78350F", marginBottom: 2 },
  sigRow: { flexDirection: "row", gap: 24, marginTop: 4 },
  sigBox: { width: 180, height: 60, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 4 },
  sigImage: { width: 180, height: 60, objectFit: "contain" },
  sigLabel: { fontSize: 7, color: "#6b7280", marginTop: 2 },
  footer: { position: "absolute", bottom: 24, left: 32, right: 32, fontSize: 8, color: "#9ca3af", textAlign: "center", borderTop: 1, borderTopColor: "#e5e7eb", paddingTop: 8 },
});

const CONDITION_COLORS: Record<string, string> = {
  Excellent: "#059669", Good: "#10b981", "Needs minor repair": "#d97706", "Needs immediate repair": "#dc2626",
};
const FLOW_COLORS: Record<string, string> = {
  "Passed — full flow through all downspouts": "#059669",
  "Partial flow — some restriction remains": "#d97706",
  "Failed — blocked, needs follow-up": "#dc2626",
};

function isImageUrl(url: string) {
  return /\.(jpe?g|png|gif|webp)(\?|$)/i.test(url) || url.startsWith("https://utfs.io") || url.startsWith("https://uploadthing");
}

export type GutterCleaningReportProps = {
  reportNumber: string;
  submittedAt: string | Date;
  technicianName: string | null;
  customer: { name: string; phone: string; address: string; city: string; zipCode: string };
  propertyType: string | null;
  stories: string | null;
  gutterCondition: string | null;
  debrisLevel: string | null;
  debrisType: string[];
  gutterGuardsPresent: boolean | null;
  moistureOrMold: boolean | null;
  beforePhotos: string[];
  workPerformed: string[];
  debrisDisposal: string | null;
  afterPhotos: string[];
  conditionAfter: string | null;
  flowTest: string | null;
  remainingIssues: string | null;
  structuralFindings: string[];
  fasciaCondition: string | null;
  soffitCondition: string | null;
  recommendations: string[];
  recommendationsNotes: string | null;
  technicianNotes: string | null;
  technicianSignatureUrl: string | null;
  customerSignatureUrl: string | null;
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || "—"}</Text>
    </View>
  );
}

function PillList({ items }: { items: string[] }) {
  if (!items.length) return <Text style={{ fontSize: 9, color: "#6b7280" }}>—</Text>;
  return (
    <View style={styles.pillRow}>
      {items.map((item, i) => <Text key={i} style={styles.pill}>{item}</Text>)}
    </View>
  );
}

function PhotoGrid({ urls, label }: { urls: string[]; label: string }) {
  const valid = urls.filter(isImageUrl);
  if (!valid.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{label}</Text>
      <View style={styles.photosRow}>
        {valid.map((url, i) => (
          <View key={i}>
            <Image style={styles.photo} src={url} />
            <Text style={styles.photoLabel}>Photo {i + 1}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export async function renderGutterCleaningReportPdf(props: GutterCleaningReportProps): Promise<Buffer> {
  const conditionColor = props.conditionAfter ? (CONDITION_COLORS[props.conditionAfter] ?? "#374151") : "#374151";
  const flowColor = props.flowTest ? (FLOW_COLORS[props.flowTest] ?? "#374151") : "#374151";
  const hasStructural = props.structuralFindings.length > 0;

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Gutter Cleaning Report</Text>
            <Text style={styles.subtitle}>Report #{props.reportNumber} · DADA HOUSE</Text>
            <Text style={styles.subtitle}>
              {new Date(props.submittedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 9, color: "#6b7280" }}>Technician</Text>
            <Text style={{ fontSize: 10, fontWeight: 700 }}>{props.technicianName ?? "DADA HOUSE Tech"}</Text>
          </View>
        </View>

        {/* Customer & Property */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer & Property</Text>
          <InfoRow label="Customer" value={props.customer.name} />
          <InfoRow label="Address" value={[props.customer.address, props.customer.city, props.customer.zipCode].filter(Boolean).join(", ")} />
          <InfoRow label="Phone" value={props.customer.phone} />
          <InfoRow label="Property type" value={props.propertyType ?? ""} />
          <InfoRow label="Stories" value={props.stories ?? ""} />
        </View>

        {/* Initial Assessment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Initial Assessment</Text>
          <InfoRow label="Gutter condition" value={props.gutterCondition ?? ""} />
          <InfoRow label="Debris level" value={props.debrisLevel ?? ""} />
          <InfoRow label="Gutter guards" value={props.gutterGuardsPresent === true ? "Yes" : props.gutterGuardsPresent === false ? "No" : "—"} />
          <InfoRow label="Moisture / mold" value={props.moistureOrMold === true ? "Yes" : props.moistureOrMold === false ? "No" : "—"} />
          <View style={{ marginTop: 4 }}>
            <Text style={{ fontSize: 9, color: "#6b7280", marginBottom: 2 }}>Debris types</Text>
            <PillList items={props.debrisType} />
          </View>
        </View>

        {/* Before Photos */}
        <PhotoGrid urls={props.beforePhotos} label="Before Photos" />

        {/* Work Performed */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Work Performed</Text>
          <PillList items={props.workPerformed} />
          <InfoRow label="Debris disposal" value={props.debrisDisposal ?? ""} />
        </View>

        {/* After Photos */}
        <PhotoGrid urls={props.afterPhotos} label="After Photos" />

        {/* Results */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Results</Text>
          {props.conditionAfter && (
            <View style={[styles.resultBanner, { backgroundColor: conditionColor + "1A" }]}>
              <Text style={{ color: conditionColor }}>Gutter Condition: {props.conditionAfter}</Text>
            </View>
          )}
          {props.flowTest && (
            <View style={[styles.resultBanner, { backgroundColor: flowColor + "1A" }]}>
              <Text style={{ color: flowColor }}>Flow Test: {props.flowTest}</Text>
            </View>
          )}
          {props.remainingIssues ? <InfoRow label="Remaining issues" value={props.remainingIssues} /> : null}
        </View>

        {/* Structural Findings */}
        {hasStructural && (
          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>⚠ Structural Findings</Text>
            {props.structuralFindings.map((f, i) => <Text key={i} style={styles.warningLine}>• {f}</Text>)}
            {props.fasciaCondition ? <Text style={styles.warningLine}>Fascia: {props.fasciaCondition}</Text> : null}
            {props.soffitCondition ? <Text style={styles.warningLine}>Soffit: {props.soffitCondition}</Text> : null}
          </View>
        )}

        {/* Recommendations */}
        {props.recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recommendations</Text>
            <PillList items={props.recommendations} />
            {props.recommendationsNotes ? <Text style={{ fontSize: 9, marginTop: 4 }}>{props.recommendationsNotes}</Text> : null}
          </View>
        )}

        {/* Technician Notes */}
        {props.technicianNotes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Technician Notes</Text>
            <Text style={{ fontSize: 9 }}>{props.technicianNotes}</Text>
          </View>
        ) : null}

        {/* Signatures */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Signatures</Text>
          <View style={styles.sigRow}>
            <View>
              <Text style={styles.sigLabel}>Technician</Text>
              {props.technicianSignatureUrl ? (
                <Image style={styles.sigImage} src={props.technicianSignatureUrl} />
              ) : (
                <View style={styles.sigBox} />
              )}
            </View>
            <View>
              <Text style={styles.sigLabel}>Customer</Text>
              {props.customerSignatureUrl ? (
                <Image style={styles.sigImage} src={props.customerSignatureUrl} />
              ) : (
                <View style={styles.sigBox} />
              )}
            </View>
          </View>
        </View>

        <Text style={styles.footer}>DADA HOUSE · (844) 928-0875 · service@dada-house.com · This report was generated automatically upon job completion.</Text>
      </Page>
    </Document>
  );

  return Buffer.from(await renderToBuffer(doc));
}
