"use client";
// Catálogo navegable — web (DOM). Lo consume Storybook y cualquier página de revisión.
// Muestra todos los componentes base en el esquema dado, en estado normal y deshabilitado.
import { useState, type ReactNode } from "react";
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
import { skeletonKeyframesCss } from "../components/Skeleton/Skeleton.types.js";
import {
  demoBadges,
  demoButtons,
  demoTableColumns,
  demoTableRows,
  demoTabs,
} from "./catalogData.js";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h3
        style={{
          margin: 0,
          fontFamily: "'Archivo', sans-serif",
          fontStretch: "112%",
          fontWeight: 700,
          fontSize: 16,
        }}
      >
        {title}
      </h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
        {children}
      </div>
    </div>
  );
}

/** Catálogo de un solo esquema. */
export function CatalogPanel({ scheme }: { scheme: ColorScheme }) {
  const [tab, setTab] = useState("hoy");
  const [toggle, setToggle] = useState(true);
  const [reps, setReps] = useState(5);
  const [text, setText] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const c = colors[scheme];

  return (
    <ThemeProvider scheme={scheme}>
      <style>{skeletonKeyframesCss}</style>
      <div
        style={{
          backgroundColor: c.bg,
          color: c.text,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 28,
          fontFamily: "'Schibsted Grotesk', sans-serif",
          minHeight: "100%",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: "'Archivo', sans-serif",
            fontStretch: "112%",
            fontWeight: 800,
          }}
        >
          Argos DS — {scheme === "light" ? "claro" : "oscuro"}
        </h2>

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
          <Tabs items={demoTabs} value={tab} onChange={setTab} accessibilityLabel="Rango" />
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
          <div style={{ width: 280 }}>
            <Input
              value={text}
              onChangeText={setText}
              label="Email"
              placeholder="tu@email.com"
              type="email"
            />
          </div>
          <div style={{ width: 280 }}>
            <Input
              value="xxx"
              onChangeText={() => {}}
              label="Contraseña"
              type="password"
              error="Mínimo 8 caracteres"
            />
          </div>
          <div style={{ width: 280 }}>
            <Input value="" onChangeText={() => {}} label="Bloqueado" disabled />
          </div>
        </Section>

        <Section title="Card / DarkCard / KPI / ListRow">
          <div style={{ width: 300 }}>
            <Card>
              <KPI value="24,6" unit="/ 30 km" label="Corridos" tone="accent" />
            </Card>
          </div>
          <div style={{ width: 300 }}>
            <DarkCard>
              <KPI value="4" unit="/ 5 WODs" label="Fuerza y WOD" tone="accent2" />
            </DarkCard>
          </div>
          <div style={{ width: 300 }}>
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
          </div>
        </Section>

        <Section title="Table (web)">
          <div style={{ width: 360 }}>
            <Table caption="Resultados de hoy" columns={demoTableColumns} rows={demoTableRows} />
          </div>
        </Section>

        <Section title="Skeleton">
          <div style={{ width: 300, display: "flex", flexDirection: "column", gap: 8 }}>
            <Skeleton height={20} width="60%" accessibilityLabel="Cargando título" />
            <Skeleton height={14} />
            <Skeleton height={14} width="80%" />
          </div>
        </Section>

        <Section title="EmptyState / Sheet">
          <div style={{ width: 320 }}>
            <Card>
              <EmptyState
                title="Sin entrenos"
                description="Aún no has registrado ningún WOD esta semana."
                actionLabel="Crear WOD"
                onAction={() => {}}
              />
            </Card>
          </div>
          <Button label="Abrir Sheet" variant="ghost" onPress={() => setSheetOpen(true)} />
          <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Filtros">
            <Chip label="Cardio" selected onPress={() => {}} />
            <Button label="Aplicar" onPress={() => setSheetOpen(false)} fullWidth />
          </Sheet>
        </Section>
      </div>
    </ThemeProvider>
  );
}

/** Catálogo completo (claro + oscuro en columnas). */
export function Catalog() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: "100vh" }}>
      <CatalogPanel scheme="light" />
      <CatalogPanel scheme="dark" />
    </div>
  );
}
