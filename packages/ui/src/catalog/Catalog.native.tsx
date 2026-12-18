// Catálogo navegable — React Native. Es el contenido de la pantalla oculta `/_catalog`
// de la app. Muestra todos los componentes base en el esquema dado (normal + deshabilitado).
import { useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, type ColorScheme } from "../tokens.js";
import { ThemeProvider } from "../theme/ThemeProvider.js";
import {
  Badge,
  Button,
  Card,
  Chip,
  DarkCard,
  EmptyState,
  Input,
  KPI,
  ListRow,
  Sheet,
  Skeleton,
  Stepper,
  Table,
  Tabs,
  Toggle,
} from "../components/index.js";
import {
  demoBadges,
  demoButtons,
  demoTableColumns,
  demoTableRows,
  demoTabs,
} from "./catalogData.js";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontFamily: "Archivo", fontWeight: "700", fontSize: 16 }}>{title}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
        {children}
      </View>
    </View>
  );
}

/** Catálogo de un solo esquema (móvil). */
export function CatalogPanel({ scheme }: { scheme: ColorScheme }) {
  const [tab, setTab] = useState("hoy");
  const [toggle, setToggle] = useState(true);
  const [reps, setReps] = useState(5);
  const [text, setText] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const c = colors[scheme];

  return (
    <ThemeProvider scheme={scheme}>
      <ScrollView
        style={{ backgroundColor: c.bg }}
        contentContainerStyle={{ padding: 24, gap: 28 }}
      >
        <Text style={{ fontFamily: "Archivo", fontWeight: "800", fontSize: 22, color: c.text }}>
          Argos DS — {scheme === "light" ? "claro" : "oscuro"}
        </Text>

        <Section title="Button">
          {demoButtons.map((b) => (
            <Button key={b.variant} variant={b.variant} label={b.label} />
          ))}
        </Section>
        <Section title="Button · deshabilitado">
          {demoButtons.map((b) => (
            <Button key={b.variant} variant={b.variant} label={b.label} disabled />
          ))}
        </Section>

        <Section title="Badge">
          {demoBadges.map((b) => (
            <Badge key={b.variant} variant={b.variant} label={b.label} />
          ))}
        </Section>

        <Section title="Tabs segmentadas">
          <View style={{ width: "100%" }}>
            <Tabs items={demoTabs} value={tab} onChange={setTab} accessibilityLabel="Rango" />
          </View>
        </Section>

        <Section title="Chip">
          <Chip label="RX" selected onPress={() => {}} />
          <Chip label="Scaled" onPress={() => {}} />
          <Chip label="Bloqueado" disabled />
        </Section>

        <Section title="Toggle">
          <Toggle value={toggle} onChange={setToggle} accessibilityLabel="Notificaciones" />
          <Toggle value={false} onChange={() => {}} accessibilityLabel="Modo oscuro" />
          <Toggle value accessibilityLabel="Fijo" disabled />
        </Section>

        <Section title="Stepper">
          <Stepper
            value={reps}
            onChange={setReps}
            min={0}
            max={10}
            accessibilityLabel="Repeticiones"
          />
        </Section>

        <Section title="Input">
          <View style={{ width: "100%", gap: 12 }}>
            <Input
              value={text}
              onChangeText={setText}
              label="Email"
              placeholder="tu@email.com"
              type="email"
            />
            <Input
              value="xxx"
              onChangeText={() => {}}
              label="Contraseña"
              type="password"
              error="Mínimo 8 caracteres"
            />
            <Input value="" onChangeText={() => {}} label="Bloqueado" disabled />
          </View>
        </Section>

        <Section title="Card / DarkCard / KPI / ListRow">
          <View style={{ width: "100%", gap: 12 }}>
            <Card>
              <KPI value="24,6" unit="/ 30 km" label="Corridos" tone="accent" />
            </Card>
            <DarkCard>
              <KPI value="4" unit="/ 5 WODs" label="Fuerza y WOD" tone="accent2" />
            </DarkCard>
            <Card padding="md">
              <ListRow
                title="Mi box"
                subtitle="BeCourage"
                divider
                trailing={<Badge variant="ok" label="Activo" />}
                onPress={() => {}}
              />
              <ListRow title="Suscripción" subtitle="Pro" />
            </Card>
          </View>
        </Section>

        <Section title="Table (apilada en móvil)">
          <View style={{ width: "100%" }}>
            <Table caption="Resultados de hoy" columns={demoTableColumns} rows={demoTableRows} />
          </View>
        </Section>

        <Section title="Skeleton">
          <View style={{ width: "100%", gap: 8 }}>
            <Skeleton height={20} width="60%" accessibilityLabel="Cargando título" />
            <Skeleton height={14} />
            <Skeleton height={14} width="80%" />
          </View>
        </Section>

        <Section title="EmptyState / Sheet">
          <View style={{ width: "100%", gap: 12 }}>
            <Card>
              <EmptyState
                title="Sin entrenos"
                description="Aún no has registrado ningún WOD esta semana."
                actionLabel="Crear WOD"
                onAction={() => {}}
              />
            </Card>
            <Button label="Abrir Sheet" variant="ghost" onPress={() => setSheetOpen(true)} />
          </View>
          <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Filtros">
            <Chip label="Cardio" selected onPress={() => {}} />
            <Button label="Aplicar" onPress={() => setSheetOpen(false)} fullWidth />
          </Sheet>
        </Section>
      </ScrollView>
    </ThemeProvider>
  );
}

/** Catálogo con selector de esquema (móvil). */
export function Catalog() {
  const [scheme, setScheme] = useState<ColorScheme>("light");
  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 12 }}>
        <Tabs
          items={[
            { key: "light", label: "Claro" },
            { key: "dark", label: "Oscuro" },
          ]}
          value={scheme}
          onChange={(k) => setScheme(k as ColorScheme)}
          accessibilityLabel="Esquema"
        />
      </View>
      <CatalogPanel scheme={scheme} />
    </View>
  );
}
