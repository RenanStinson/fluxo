import { ImageResponse } from "next/og";

// Miniatura exibida ao compartilhar o link em apps de mensagem e redes sociais.
// Gerada no build (estática); usa a fonte padrão do next/og (Geist), a mesma do app.
export const alt = "Fluxo · Finanças em dia, meses mais claros. Receitas, despesas, recorrências e parcelas num espaço só seu.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const lime = "#a3e635";
const features = ["Receitas e despesas", "Recorrências e parcelas", "Previsão do próximo mês", "Privado por padrão"];
const bars = [46, 62, 38, 74, 58, 88];

function Mark() {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, width: 56, height: 56,
      padding: "0 12px", borderRadius: 16, background: "rgba(163, 230, 53, 0.14)" }}>
      <div style={{ width: "100%", height: 6, borderRadius: 6, background: lime, transform: "skewY(-18deg)" }} />
      <div style={{ width: "68%", height: 6, borderRadius: 6, background: lime, transform: "skewY(-18deg)" }} />
    </div>
  );
}

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", padding: "56px 72px", color: "#f4f8ec",
        background: "linear-gradient(135deg, #0c1a13 0%, #12301f 58%, #1e4a30 100%)" }}>
        <div style={{ position: "absolute", top: -160, right: -120, width: 620, height: 620, borderRadius: 620,
          background: "radial-gradient(circle, rgba(163, 230, 53, 0.22), rgba(163, 230, 53, 0) 65%)" }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark />
            <div style={{ fontSize: 40, letterSpacing: -1.5 }}>Fluxo</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", alignSelf: "flex-start", padding: "6px 18px", borderRadius: 999, fontSize: 21,
              color: "#d9f99d", border: "1px solid rgba(255, 255, 255, 0.2)", background: "rgba(255, 255, 255, 0.05)" }}>
              Finanças pessoais, mês a mês
            </div>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 66, lineHeight: 1.04, letterSpacing: -2.5 }}>
              <span>Finanças em dia,</span>
              <span>meses mais claros</span>
            </div>
            <div style={{ fontSize: 25, lineHeight: 1.4, color: "rgba(244, 248, 236, 0.78)" }}>
              Registre receitas e despesas e veja o saldo de cada mês num espaço só seu.
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {features.map((feature) => (
              <div key={feature} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px",
                borderRadius: 999, fontSize: 20, background: "rgba(255, 255, 255, 0.08)" }}>
                <div style={{ width: 10, height: 10, borderRadius: 10, background: lime }} />
                {feature}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", marginLeft: "auto", width: 300 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, padding: 28, borderRadius: 32, color: "#10241c",
            background: "#f3f5f1", boxShadow: "0 30px 60px rgba(0, 0, 0, 0.35)" }}>
            <div style={{ fontSize: 22, color: "#4f5d52" }}>Saldo do mês</div>
            <div style={{ fontSize: 46, letterSpacing: -1.5 }}>Positivo</div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 110 }}>
              {bars.map((height, index) => (
                <div key={index} style={{ flex: 1, height, borderRadius: 8,
                  background: index === bars.length - 1 ? "#4d7c0f" : "rgba(77, 124, 15, 0.3)" }} />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#4f5d52" }}>
              <span>Receitas</span>
              <span style={{ color: "#3f6a0c" }}>em alta</span>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
