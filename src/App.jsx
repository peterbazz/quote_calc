import React, { useState, useMemo } from "react";

const CABINET_PRESETS = {
  base: {
    label: "Base Cabinet",
    defaultDimensions: { width: 24, height: 34.5, depth: 24 },
    laborHours: 6,
    hardwareDefaults: { hingesPerDoor: 2, slidesPerDrawer: 1 },
    description: "Floor-mounted, counter height",
  },
  wall: {
    label: "Wall Cabinet",
    defaultDimensions: { width: 24, height: 30, depth: 12 },
    laborHours: 4,
    hardwareDefaults: { hingesPerDoor: 2, slidesPerDrawer: 1 },
    description: "Mounted above counter or base",
  },
  tall: {
    label: "Tall / Pantry Cabinet",
    defaultDimensions: { width: 24, height: 84, depth: 24 },
    laborHours: 8,
    hardwareDefaults: { hingesPerDoor: 3, slidesPerDrawer: 1 },
    description: "Floor-to-ceiling storage unit",
  },
};

const fmt = (n) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const calcCabinet = (cab, hw, laborRate, marginPct) => {
  const preset = CABINET_PRESETS[cab.type];
  const { width, height, depth } = cab.dims;
  const sqIn =
    2 * (width * depth) +
    2 * (height * depth) +
    width * height +
    cab.doors * (height * 0.4 * width * 0.5);
  const sqFt = sqIn / 144;
  const materialCost = sqFt * cab.materialCostPerSqFt;
  const laborHours = preset.laborHours + cab.drawers * 0.75 + cab.doors * 0.5;
  const laborCost = laborHours * laborRate;
  const hingeCount = cab.doors * preset.hardwareDefaults.hingesPerDoor;
  const slideCount = cab.drawers * preset.hardwareDefaults.slidesPerDrawer;
  const hingeCost = hingeCount * hw.hinge;
  const slideCost = slideCount * hw.slide;
  const pullCost = cab.pulls * hw.pull;
  const hardwareCost = hingeCost + slideCost + pullCost;
  const subtotal = materialCost + laborCost + hardwareCost;
  const margin = subtotal * (marginPct / 100);
  const total = subtotal + margin;
  return { sqFt: sqFt.toFixed(1), materialCost, laborCost, laborHours: laborHours.toFixed(1), hingeCount, slideCount, hingeCost, slideCost, pullCost, hardwareCost, subtotal, margin, total };
};

const newCabinet = (id) => ({
  id,
  name: `Cabinet ${id}`,
  type: "base",
  dims: { ...CABINET_PRESETS.base.defaultDimensions },
  doors: 2,
  drawers: 1,
  pulls: 3,
  materialCostPerSqFt: 4.5,
});

const Input = ({ label, value, onChange, min = 0, step = 1, unit = "", small = false }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
    <label style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", color: "#9C8A72", textTransform: "uppercase" }}>
      {label}{unit && <span style={{ marginLeft: 4, color: "#6B5E4E" }}>{unit}</span>}
    </label>
    <input
      type="number"
      value={value}
      min={min}
      step={step}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      style={{
        background: "#1A1410",
        border: "1px solid #3D2E1E",
        borderRadius: 5,
        color: "#E8D5B7",
        fontSize: small ? 13 : 14,
        fontFamily: "'JetBrains Mono', 'Courier New', monospace",
        padding: small ? "5px 8px" : "7px 10px",
        width: "100%",
        boxSizing: "border-box",
        outline: "none",
      }}
    />
  </div>
);

const SectionLabel = ({ children }) => (
  <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", color: "#9C8A72", textTransform: "uppercase", marginBottom: 10 }}>
    {children}
  </div>
);

const Card = ({ children, style = {} }) => (
  <div style={{ background: "#1A1410", border: "1px solid #2A1F14", borderRadius: 10, padding: 18, ...style }}>
    {children}
  </div>
);

export default function CabinetQuoter() {
  const [cabinets, setCabinets] = useState([newCabinet(1)]);
  const [nextId, setNextId] = useState(2);
  const [selectedId, setSelectedId] = useState(1);
  const [laborRate, setLaborRate] = useState(65);
  const [marginPct, setMarginPct] = useState(30);
  const [hw, setHw] = useState({ hinge: 3.5, slide: 12, pull: 8 });
  const [editingName, setEditingName] = useState(null);

  const selected = cabinets.find((c) => c.id === selectedId);

  const updateCab = (field, value) => {
    setCabinets((prev) => prev.map((c) => c.id === selectedId ? { ...c, [field]: value } : c));
  };
  const updateDim = (dim, value) => {
    setCabinets((prev) => prev.map((c) => c.id === selectedId ? { ...c, dims: { ...c.dims, [dim]: value } } : c));
  };
  const updateType = (type) => {
    setCabinets((prev) => prev.map((c) => c.id === selectedId
      ? { ...c, type, dims: { ...CABINET_PRESETS[type].defaultDimensions } } : c));
  };
  const addCabinet = () => {
    const id = nextId;
    setCabinets((prev) => [...prev, newCabinet(id)]);
    setNextId(id + 1);
    setSelectedId(id);
  };
  const removeCabinet = (id) => {
    if (cabinets.length === 1) return;
    const remaining = cabinets.filter((c) => c.id !== id);
    setCabinets(remaining);
    if (selectedId === id) setSelectedId(remaining[0].id);
  };

  const calcs = useMemo(() =>
    Object.fromEntries(cabinets.map((c) => [c.id, calcCabinet(c, hw, laborRate, marginPct)])),
    [cabinets, hw, laborRate, marginPct]
  );

  const jobTotal = useMemo(() =>
    cabinets.reduce((sum, c) => sum + calcs[c.id].total, 0),
    [calcs, cabinets]
  );

  const sel = selected ? calcs[selected.id] : null;
  const preset = selected ? CABINET_PRESETS[selected.type] : null;

  return (
    <div style={{ minHeight: "100vh", background: "#110D09", color: "#E8D5B7", fontFamily: "'Inter', 'Helvetica Neue', sans-serif", padding: "28px 16px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 4, height: 26, background: "#C8A96E", borderRadius: 2 }} />
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#F0DDB8" }}>Cabinet Quote Builder</h1>
              <p style={{ margin: 0, color: "#6B5E4E", fontSize: 12 }}>Materials · Labor · Hardware · Margin</p>
            </div>
          </div>
          {/* Job Total */}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#9C8A72", textTransform: "uppercase" }}>Job Total</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#C8A96E", fontFamily: "monospace" }}>{fmt(jobTotal)}</div>
            <div style={{ fontSize: 11, color: "#6B5E4E" }}>{cabinets.length} cabinet{cabinets.length !== 1 ? "s" : ""}</div>
          </div>
        </div>

        {/* Global Rates + Hardware Prices */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
          <Card>
            <SectionLabel>Global Rates</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Input label="Labor rate" unit="$/hr" value={laborRate} onChange={setLaborRate} min={0} step={5} small />
              <Input label="Profit margin" unit="%" value={marginPct} onChange={setMarginPct} min={0} step={1} small />
            </div>
          </Card>
          <Card>
            <SectionLabel>Hardware Unit Prices</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <Input label="Hinge" unit="$" value={hw.hinge} onChange={(v) => setHw({ ...hw, hinge: v })} min={0} step={0.25} small />
              <Input label="Slide pair" unit="$" value={hw.slide} onChange={(v) => setHw({ ...hw, slide: v })} min={0} step={0.5} small />
              <Input label="Pull" unit="$" value={hw.pull} onChange={(v) => setHw({ ...hw, pull: v })} min={0} step={0.25} small />
            </div>
          </Card>
        </div>

        {/* Cabinet Tabs */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {cabinets.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 0 }}>
              {editingName === c.id ? (
                <input
                  autoFocus
                  value={c.name}
                  onChange={(e) => setCabinets((prev) => prev.map((x) => x.id === c.id ? { ...x, name: e.target.value } : x))}
                  onBlur={() => setEditingName(null)}
                  onKeyDown={(e) => e.key === "Enter" && setEditingName(null)}
                  style={{
                    background: "#2E1F0E", border: "1px solid #C8A96E", borderRadius: 6,
                    color: "#C8A96E", fontSize: 13, fontWeight: 600, padding: "5px 10px",
                    outline: "none", width: 120,
                  }}
                />
              ) : (
                <button
                  onClick={() => setSelectedId(c.id)}
                  onDoubleClick={() => setEditingName(c.id)}
                  style={{
                    background: selectedId === c.id ? "#2E1F0E" : "transparent",
                    border: selectedId === c.id ? "1px solid #C8A96E" : "1px solid #2A1F14",
                    borderRadius: cabinets.length > 1 ? "6px 0 0 6px" : 6,
                    color: selectedId === c.id ? "#C8A96E" : "#9C8A72",
                    cursor: "pointer", padding: "6px 12px", fontSize: 13, fontWeight: 600,
                    transition: "all 0.15s",
                  }}
                >
                  {c.name}
                  <span style={{ marginLeft: 8, fontSize: 11, color: selectedId === c.id ? "#A87A3A" : "#4A3A2A", fontFamily: "monospace" }}>
                    {fmt(calcs[c.id].total)}
                  </span>
                </button>
              )}
              {cabinets.length > 1 && (
                <button
                  onClick={() => removeCabinet(c.id)}
                  style={{
                    background: selectedId === c.id ? "#2E1F0E" : "transparent",
                    border: selectedId === c.id ? "1px solid #C8A96E" : "1px solid #2A1F14",
                    borderLeft: "none", borderRadius: "0 6px 6px 0",
                    color: "#6B5E4E", cursor: "pointer", padding: "6px 8px", fontSize: 12,
                    lineHeight: 1,
                  }}
                  title="Remove cabinet"
                >✕</button>
              )}
            </div>
          ))}
          <button
            onClick={addCabinet}
            style={{
              background: "transparent", border: "1px dashed #3D2E1E", borderRadius: 6,
              color: "#6B5E4E", cursor: "pointer", padding: "6px 14px", fontSize: 13,
              transition: "all 0.15s",
            }}
          >+ Add Cabinet</button>
          <div style={{ fontSize: 11, color: "#4A3A2A", marginLeft: 4 }}>Double-click a tab to rename</div>
        </div>

        {/* Cabinet Detail */}
        {selected && sel && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

            {/* Left: Config */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Card>
                <SectionLabel>Cabinet Type</SectionLabel>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {Object.entries(CABINET_PRESETS).map(([key, p]) => (
                    <button key={key} onClick={() => updateType(key)} style={{
                      background: selected.type === key ? "#2E1F0E" : "transparent",
                      border: selected.type === key ? "1px solid #C8A96E" : "1px solid #2A1F14",
                      borderRadius: 6, color: selected.type === key ? "#C8A96E" : "#A8907A",
                      cursor: "pointer", padding: "8px 12px", textAlign: "left", transition: "all 0.15s",
                    }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{p.label}</div>
                      <div style={{ fontSize: 11, color: "#6B5E4E", marginTop: 1 }}>{p.description}</div>
                    </button>
                  ))}
                </div>
              </Card>

              <Card>
                <SectionLabel>Dimensions</SectionLabel>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <Input label="Width" unit="in" value={selected.dims.width} onChange={(v) => updateDim("width", v)} min={1} small />
                  <Input label="Height" unit="in" value={selected.dims.height} onChange={(v) => updateDim("height", v)} min={1} small />
                  <Input label="Depth" unit="in" value={selected.dims.depth} onChange={(v) => updateDim("depth", v)} min={1} small />
                </div>
              </Card>

              <Card>
                <SectionLabel>Configuration</SectionLabel>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <Input label="Doors" value={selected.doors} onChange={(v) => updateCab("doors", v)} min={0} small />
                  <Input label="Drawers" value={selected.drawers} onChange={(v) => updateCab("drawers", v)} min={0} small />
                  <Input label="Pulls" value={selected.pulls} onChange={(v) => updateCab("pulls", v)} min={0} small />
                </div>
              </Card>

              <Card>
                <SectionLabel>Material Cost</SectionLabel>
                <Input label="Sheet goods" unit="$/sq ft" value={selected.materialCostPerSqFt} onChange={(v) => updateCab("materialCostPerSqFt", v)} min={0} step={0.25} small />
              </Card>
            </div>

            {/* Right: Quote */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Cabinet total */}
              <div style={{
                background: "linear-gradient(135deg, #2E1F0E 0%, #1A1410 100%)",
                border: "1px solid #C8A96E", borderRadius: 10, padding: 20, textAlign: "center",
              }}>
                <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#9C8A72", textTransform: "uppercase", marginBottom: 6 }}>
                  {selected.name} — Quote
                </div>
                <div style={{ fontSize: 36, fontWeight: 700, color: "#C8A96E", fontFamily: "monospace" }}>
                  {fmt(sel.total)}
                </div>
                <div style={{ fontSize: 11, color: "#6B5E4E", marginTop: 4 }}>
                  {preset.label} · {selected.dims.width}" × {selected.dims.height}" × {selected.dims.depth}"
                </div>
                <div style={{ fontSize: 11, color: "#6B5E4E", marginTop: 2 }}>
                  {selected.doors} door{selected.doors !== 1 ? "s" : ""} · {selected.drawers} drawer{selected.drawers !== 1 ? "s" : ""} · {selected.pulls} pull{selected.pulls !== 1 ? "s" : ""}
                </div>
              </div>

              {/* Breakdown */}
              <Card>
                <SectionLabel>Cost Breakdown</SectionLabel>
                {[
                  { section: "Materials" },
                  { label: "Sheet goods", sub: `${sel.sqFt} sq ft @ ${fmt(selected.materialCostPerSqFt)}/sq ft`, value: sel.materialCost },
                  { section: "Labor" },
                  { label: "Build time", sub: `${sel.laborHours} hrs @ ${fmt(laborRate)}/hr`, value: sel.laborCost },
                  { section: "Hardware" },
                  { label: "Hinges", sub: `${sel.hingeCount} pcs @ ${fmt(hw.hinge)} ea`, value: sel.hingeCost },
                  { label: "Drawer slides", sub: `${sel.slideCount} pairs @ ${fmt(hw.slide)} ea`, value: sel.slideCost },
                  { label: "Pulls / Knobs", sub: `${selected.pulls} pcs @ ${fmt(hw.pull)} ea`, value: sel.pullCost },
                ].map((row, i) =>
                  row.section ? (
                    <div key={i} style={{ fontSize: 10, color: "#6B5E4E", padding: "8px 0 4px", borderBottom: "1px solid #1E160E", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      {row.section}
                    </div>
                  ) : (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "8px 0", borderBottom: "1px solid #1E1208" }}>
                      <div>
                        <div style={{ color: "#E8D5B7", fontSize: 13 }}>{row.label}</div>
                        <div style={{ color: "#6B5E4E", fontSize: 11, marginTop: 1 }}>{row.sub}</div>
                      </div>
                      <div style={{ fontFamily: "monospace", fontSize: 13, color: "#A8907A", whiteSpace: "nowrap", marginLeft: 12 }}>{fmt(row.value)}</div>
                    </div>
                  )
                )}
                <div style={{ borderTop: "1px solid #3D2E1E", marginTop: 8 }}>
                  {[
                    { label: "Subtotal", value: sel.subtotal },
                    { label: `Margin (${marginPct}%)`, value: sel.margin },
                  ].map((r) => (
                    <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #1E1208" }}>
                      <span style={{ color: "#9C8A72", fontSize: 13 }}>{r.label}</span>
                      <span style={{ fontFamily: "monospace", fontSize: 13, color: "#A8907A" }}>{fmt(r.value)}</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0 4px" }}>
                    <span style={{ color: "#F0DDB8", fontWeight: 700, fontSize: 15 }}>Total</span>
                    <span style={{ fontFamily: "monospace", fontSize: 18, fontWeight: 700, color: "#C8A96E" }}>{fmt(sel.total)}</span>
                  </div>
                </div>
              </Card>

              {/* Job summary */}
              {cabinets.length > 1 && (
                <Card>
                  <SectionLabel>Job Summary</SectionLabel>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {cabinets.map((c) => (
                      <div key={c.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                        <span style={{ color: c.id === selectedId ? "#C8A96E" : "#9C8A72" }}>{c.name}</span>
                        <span style={{ fontFamily: "monospace", color: c.id === selectedId ? "#C8A96E" : "#A8907A" }}>{fmt(calcs[c.id].total)}</span>
                      </div>
                    ))}
                    <div style={{ borderTop: "1px solid #3D2E1E", marginTop: 6, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#F0DDB8", fontWeight: 700, fontSize: 14 }}>Job Total</span>
                      <span style={{ fontFamily: "monospace", fontSize: 16, fontWeight: 700, color: "#C8A96E" }}>{fmt(jobTotal)}</span>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}