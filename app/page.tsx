import { ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarRange, EyeOff, Wallet } from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import styles from "./landing.module.css";

const displayFont = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "600", "700"] });

const benefits = [
  {
    icon: Wallet,
    title: "Entenda para onde vai o dinheiro",
    description: "Reúna receitas e despesas por categoria e acompanhe o saldo de cada mês.",
  },
  {
    icon: CalendarRange,
    title: "Planeje os próximos meses",
    description: "Veja quando recorrências e parcelas entram no orçamento, antes que chegue a data.",
  },
  {
    icon: EyeOff,
    title: "Escolha o que fica à vista",
    description: "Acesse seu espaço pessoal em outros dispositivos e oculte os valores do painel quando quiser.",
  },
];

export default function LandingPage() {
  return (
    <main className={styles.page} id="inicio">
      <header className={styles.header}>
        <Link className={styles.wordmark} href="/" aria-label="Fluxo, página inicial">
          <span className={styles.mark} aria-hidden="true"><span /><span /></span>
          Fluxo
        </Link>
        <nav className={styles.navigation} aria-label="Navegação principal">
          <a href="#recursos" className={styles.navigationLink}>Recursos</a>
          <Button asChild variant="outline" className={styles.headerAction}>
            <Link href="/login">Entrar <ArrowUpRight aria-hidden="true" /></Link>
          </Button>
        </nav>
      </header>

      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={styles.intro}>
          <h1 id="landing-title" className={displayFont.className}>
            Seu dinheiro.<br /><span>Mais clareza.</span>
          </h1>
          <p>Acompanhe o que entra, o que sai e o que vem pela frente nas suas finanças pessoais.</p>
          <Button asChild size="lg" className={styles.heroAction}>
            <Link href="/login">Acessar o Fluxo <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>

        <figure className={styles.preview}>
          <Card className={styles.statement}>
            <CardContent className={styles.statementContent}>
              <div className={styles.statementHeader}>
                <p>Resumo mensal</p>
                <span><CalendarRange aria-hidden="true" /> Dezembro</span>
              </div>
              <dl className={styles.statementData}>
                <div className={styles.balance}>
                  <dt>Saldo do mês</dt>
                  <dd className={displayFont.className}>R$ 1.860,00</dd>
                </div>
                <div className={styles.statementRow}>
                  <dt><ArrowDownLeft aria-hidden="true" /> Receitas</dt>
                  <dd>R$ 5.200,00</dd>
                </div>
                <div className={styles.statementRow}>
                  <dt><ArrowUpRight aria-hidden="true" /> Despesas</dt>
                  <dd>R$ 3.340,00</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <figcaption>Exemplo com valores ilustrativos</figcaption>
        </figure>
      </section>

      <section id="recursos" className={styles.benefits} aria-labelledby="benefits-title">
        <h2 id="benefits-title" className={displayFont.className}>O mês em perspectiva.</h2>
        <ul>
          {benefits.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <Icon aria-hidden="true" size={21} strokeWidth={1.65} />
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
