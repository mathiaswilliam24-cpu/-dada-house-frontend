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
  Excellent: "#059669", Good: "#10b981", "Fair — some stains remain": "#d97706", "Poor — follow-up needed": "#dc2626",
};

function isImageUrl(url: string) {
  return /\.(jpe?g|png|gif|webp)(\?|$)/i.test(url) || url.startsWith("https://utfs.io") || url.startsWith("https://uploadthing");
}

export type DrivewayCleaningReportProps = {
  reportNumber: string;
  submittedAt: string | Date;
  technicianName: string | null;
  customer: { name: string; phone: string; address: string; city: string; zipCode: string };
  surfaceType: string[];
  overallCondition: string | null;
  stainTypes: string[];
  mossOrAlgaeLevel: string | null;
  beforePhotos: string[];
  pressureLevel: string | null;
  nozzleType: string | null;
  chemicalsUsed: string[];
  areasWashed: string[];
  additionalTreatment: string[];
  afterPhotos: string[];
  conditionAfter: string | null;
  surfaceRating: string | null;
  remainingIssues: string | null;
  damageFound: boolean | null;
  findingNotes: string | null;
  recommendations: string[];
  recommendationsNotes: string | null;
  customerNotes: string | null;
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
  return <View style={styles.pillRow}>{items.map((item, i) => <Text key={i} style={styles.pill}>{item}</Text>)}</View>;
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

export async function renderDrivewayCleaningReportPdf(props: DrivewayCleaningReportProps): Promise<Buffer> {
  const conditionColor = props.conditionAfter ? (CONDITION_COLORS[props.conditionAfter] ?? "#374151") : "#374151";

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Driveway Pressure Wash Report</Text>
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer & Property</Text>
          <InfoRow label="Customer" value={props.customer.name} />
          <InfoRow label="Address" value={[props.customer.address, props.customer.city, props.customer.zipCode].filter(Boolean).join(", ")} />
          <Text style={{ fontSize: 9, color: "#6b7280", marginTop: 4, marginBottom: 2 }}>Surface type</Text>
          <PillList items={props.surfaceType} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pre-Wash Assessment</Text>
          <InfoRow label="Condition" value={props.overallCondition ?? ""} />
          <InfoRow label="Moss / algae level" value={props.mossOrAlgaeLevel ?? ""} />
          <Text style={{ fontSize: 9, color: "#6b7280", marginBottom: 2 }}>Stain types</Text>
          <PillList items={props.stainTypes} />
        </View>

        <PhotoGrid urls={props.beforePhotos} label="Before Photos" />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Method & Equipment</Text>
          <InfoRow label="Pressure level" value={props.pressureLevel ?? ""} />
          <InfoRow label="Nozzle" value={props.nozzleType ?? ""} />
          <Text style={{ fontSize: 9, color: "#6b7280", marginBottom: 2 }}>Chemicals used</Text>
          <PillList items={props.chemicalsUsed} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Work Performed</Text>
          <PillList items={props.areasWashed} />
          {props.additionalTreatment.length > 0 && (
            <>
              <Text style={{ fontSize: 9, color: "#6b7280", marginTop: 4, marginBottom: 2 }}>Additional treatment</Text>
              <PillList items={props.additionalTreatment} />
            </>
          )}
        </View>

        <PhotoGrid urls={props.afterPhotos} label="After Photos" />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Results</Text>
          {props.conditionAfter && (
            <View style={[styles.resultBanner, { backgroundColor: conditionColor + "1A" }]}>
              <Text style={{ color: conditionColor }}>Surface Condition: {props.conditionAfter}</Text>
            </View>
          )}
          {props.surfaceRating && <InfoRow label="Surface rating" value={props.surfaceRating} />}
          {props.remainingIssues ? <InfoRow label="Remaining issues" value={props.remainingIssues} /> : null}
        </View>

        {props.damageFound && props.findingNotes && (
          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>⚠ Damage / Findings</Text>
            <Text style={styles.warningLine}>{props.findingNotes}</Text>
          </View>
        )}

        {props.recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recommendations</Text>
            <PillList items={props.recommendations} />
            {props.recommendationsNotes ? <Text style={{ fontSize: 9, marginTop: 4 }}>{props.recommendationsNotes}</Text> : null}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Signatures</Text>
          <View style={styles.sigRow}>
            <View>
              <Text style={styles.sigLabel}>Technician</Text>
              {props.technicianSignatureUrl ? <Image style={styles.sigImage} src={props.technicianSignatureUrl} /> : <View style={styles.sigBox} />}
            </View>
            <View>
              <Text style={styles.sigLabel}>Customer</Text>
              {props.customerSignatureUrl ? <Image style={styles.sigImage} src={props.customerSignatureUrl} /> : <View style={styles.sigBox} />}
            </View>
          </View>
        </View>

        <Text style={styles.footer}>DADA HOUSE · (844) 928-0875 · service@dada-house.com · This report was generated automatically upon job completion.</Text>
      </Page>
    </Document>
  );

  return Buffer.from(await renderToBuffer(doc));
}
