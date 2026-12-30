import { FlowArtwork } from "@/components/personal/flow-mark";
import type { ReactNode } from "react";
import { ArrowUpRight, Check, EyeOff, Image as ImageIcon, Mail, Palette, ShieldCheck } from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LandingMotion, Reveal, RevealGroup, RevealItem } from "@/components/landing/landing-motion";
import {
  AppearancePreview, BalanceChartPreview, CategoriesPreview, PrivacyTile, SeriesPreview, SummaryPreview,
  UpcomingEntriesPreview, Wordmark,
} from "@/components/landing/landing-previews";
import styles from "@/components/landing/landing.module.css";

const display = Bricolage_Grotesque({ subsets: ["latin"] });

const sections = [
  { href: "#resumo", label: "Resumo" },
  { href: "#recursos", label: "Recursos" },
  { href: "#aparencia", label: "Aparência" },
];

const facts = [
  { value: "5", label: "modalidades de lançamento" },
  { value: "2", label: "formas de entrar" },
  { value: "6", label: "cores de destaque e uma cor sua" },
];

function StartButton({ children, href = "/login" }: { children: ReactNode; href?: string }) {
  return (
    <Button asChild size="lg" className="h-12 gap-3 rounded-full pr-1.5 pl-6 text-[0.95rem] font-semibold shadow-[0_10px_30px_-12px_rgb(163_230_53/0.8)]">
      <Link href={href}>
        {children}
        <span className="grid size-9 place-items-center rounded-full bg-white text-[#10241c]" aria-hidden="true">
          <ArrowUpRight className="size-4" />
        </span>
      </Link>
    </Button>
  );
}

function SectionTitle({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn(display.className, "text-[clamp(2rem,4.5vw,3rem)] leading-[1.08] font-light tracking-[-0.03em]", className)}>
      {children}
    </h2>
  );
}

export default function LandingPage() {
  return (
    <LandingMotion>
      <main className={styles.page} id="inicio">
        <div className={cn(styles.hero, styles.dark, "relative isolate overflow-hidden px-5 sm:px-8")}>
          <FlowArtwork />
          <header className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4">
            <Link href="/" aria-label="Fluxo, página inicial" className="rounded-lg"><Wordmark className="text-white" /></Link>
            <nav aria-label="Seções da página" className="hidden md:block">
              <ul className={cn(styles.navPill, "flex items-center gap-1 rounded-full p-1")}>
                {sections.map(({ href, label }) => (
                  <li key={href}>
                    <Button asChild variant="ghost" size="sm" className="h-11 rounded-full px-4 text-white/80 hover:bg-white/10 hover:text-white">
                      <a href={href}>{label}</a>
                    </Button>
                  </li>
                ))}
              </ul>
            </nav>
            <Button asChild className="h-11 rounded-full px-5 font-semibold"><Link href="/login">Entrar</Link></Button>
          </header>

          <section aria-labelledby="landing-title" className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 pt-10 pb-44 md:pt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <RevealGroup onLoad className="grid justify-items-start gap-6">
              <RevealItem>
                <Badge variant="outline" className="border-white/20 bg-white/5 px-3 py-1 text-[#d9f99d]">Finanças pessoais</Badge>
              </RevealItem>
              <RevealItem>
                <h1 id="landing-title" className={cn(display.className, "text-[clamp(2.1rem,5.5vw,4.75rem)] leading-[1.02] font-medium tracking-[-0.04em] text-white")}>
                  Finanças em dia,<br /><span className="text-[var(--brand-lime)]">mês a mês.</span>
                </h1>
              </RevealItem>
              <RevealItem>
                <p className="max-w-md text-base leading-relaxed text-white/80">
                  Registre receitas e despesas, acompanhe recorrências e parcelas e veja o saldo de cada mês num espaço só seu.
                </p>
              </RevealItem>
              <RevealItem className="flex flex-wrap items-center gap-3">
                <StartButton>Começar agora</StartButton>
                <Button asChild variant="ghost" size="lg" className="h-12 rounded-full px-5 text-white hover:bg-white/10 hover:text-white">
                  <a href="#recursos">Ver recursos</a>
                </Button>
              </RevealItem>
            </RevealGroup>
            <SummaryPreview titleClassName={display.className} />
          </section>
        </div>

        <div className="px-5 sm:px-8">
          <Reveal className="mx-auto grid grid-cols-1 max-w-6xl gap-8 md:grid-cols-2 md:items-end">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <span className="flex -space-x-3" aria-hidden="true">
                {[ShieldCheck, Mail, EyeOff].map((Icon, index) => (
                  <span key={index} className="grid size-12 place-items-center rounded-full border-4 border-background bg-[#123c2c] text-[#a3e635]">
                    <Icon className="size-5" />
                  </span>
                ))}
              </span>
              <div>
                <p className={cn(display.className, "text-2xl font-normal tracking-tight")}>Privado por padrão</p>
                <p className="max-w-xs text-sm text-muted-foreground">Seus lançamentos e preferências ficam protegidos e visíveis só para a sua conta.</p>
              </div>
            </div>
            <div className="grid gap-3 md:justify-items-end">
              <p className="text-sm font-medium text-muted-foreground">Entre como preferir</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="h-9 rounded-full bg-card px-4 text-sm">Conta Google</Badge>
                <Badge variant="outline" className="h-9 rounded-full bg-card px-4 text-sm">E-mail e senha</Badge>
              </div>
            </div>
          </Reveal>

          <section aria-label="O Fluxo em números" className="mx-auto max-w-6xl py-20">
            <RevealGroup className="flex flex-col gap-6 sm:flex-row sm:justify-around">
              {facts.map(({ value, label }, index) => (
                <RevealItem key={value} className="flex flex-col gap-6 sm:flex-row">
                  {index > 0 && <Separator orientation="vertical" className="hidden h-auto sm:block" />}
                  {index > 0 && <Separator className="sm:hidden" />}
                  <p className="grid gap-1 sm:pl-10">
                    <span className={cn(display.className, "text-6xl leading-none font-light tracking-tight")}>{value}</span>
                    <span className="text-sm text-muted-foreground">{label}</span>
                  </p>
                </RevealItem>
              ))}
            </RevealGroup>
          </section>

          <section id="resumo" aria-labelledby="resumo-title" className="mx-auto grid grid-cols-1 max-w-6xl scroll-mt-6 items-center gap-12 py-12 lg:grid-cols-2">
            <Reveal className="grid justify-items-start gap-6">
              <SectionTitle id="resumo-title">Mais clareza,<br />melhores decisões</SectionTitle>
              <ul className="grid gap-3 text-sm text-muted-foreground">
                {["Saldo do mês calculado com precisão de centavos.", "Recorrências sem data final e parcelas distribuídas até a última.",
                  "Navegue entre os meses e veja o que vem pela frente."].map((item) => (
                  <li key={item} className="flex gap-3">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#4d7c0f]" aria-hidden="true" />{item}
                  </li>
                ))}
              </ul>
              <StartButton>Experimentar o Fluxo</StartButton>
            </Reveal>
            <figure className="grid gap-3">
              {/* Stacked on phones, side by side below the text on tablets, an overlapping collage beside it from lg. */}
              <div className="relative grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:block lg:h-[26rem]">
                <Reveal className="lg:absolute lg:top-0 lg:right-0 lg:w-[20rem]"><BalanceChartPreview /></Reveal>
                <Reveal className="lg:absolute lg:bottom-0 lg:left-0 lg:z-10 lg:w-[20rem]"><UpcomingEntriesPreview /></Reveal>
              </div>
              <figcaption className="text-center text-xs text-muted-foreground lg:text-right">Exemplo com valores ilustrativos</figcaption>
            </figure>
          </section>

          <section id="recursos" aria-labelledby="recursos-title" className="mx-auto max-w-6xl scroll-mt-6 py-20">
            <Reveal className="mx-auto mb-12 grid max-w-xl gap-3 text-center">
              <SectionTitle id="recursos-title">Simples, rápido e sem planilhas</SectionTitle>
              <p className="text-sm text-muted-foreground">Lançamentos, projeções e personalização no mesmo lugar, do celular ao computador.</p>
            </Reveal>
            <RevealGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <RevealItem className="h-full">
                <Card className={cn(styles.softCard, "h-full gap-8 overflow-hidden rounded-3xl border-[#e3e9e4] pb-0 shadow-none")}>
                  <CardHeader className="gap-3">
                    <CardTitle role="heading" aria-level={3} className="text-xl font-medium">Recorrências e parcelas sem esforço</CardTitle>
                    <CardDescription className="leading-relaxed">
                      Cadastre uma conta fixa uma vez e ela aparece em todos os meses. A compra parcelada é distribuída automaticamente até a última parcela.
                    </CardDescription>
                  </CardHeader>
                  <CardContent><SeriesPreview /></CardContent>
                </Card>
              </RevealItem>
              <RevealItem className="h-full">
                <Card className={cn(styles.softCard, "h-full gap-6 overflow-hidden rounded-3xl border-[#e3e9e4] pb-0 shadow-none")}>
                  <CardHeader className="gap-3">
                    <CardTitle role="heading" aria-level={3} className="text-xl font-medium">Categorias e tipos do seu jeito</CardTitle>
                    <CardDescription className="leading-relaxed">
                      Crie, renomeie e organize categorias. Os tipos aparecem conforme o lançamento seja receita ou despesa.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="@container"><CategoriesPreview /></CardContent>
                </Card>
              </RevealItem>
              <RevealItem className="md:col-span-2">
                <Card className={cn(styles.softCard, "relative overflow-hidden rounded-3xl border-[#e3e9e4] shadow-none")}>
                  <div className={cn(styles.dots, "pointer-events-none absolute inset-0")} aria-hidden="true" />
                  <CardContent className="relative grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <div className="grid max-w-md gap-3">
                      <CardTitle role="heading" aria-level={3} className="text-xl font-medium">Comece em minutos</CardTitle>
                      <CardDescription className="leading-relaxed">
                        Entre com a conta Google ou com e-mail e senha. Seu espaço já vem com categorias e tipos prontos para o primeiro lançamento.
                      </CardDescription>
                    </div>
                    <PrivacyTile />
                  </CardContent>
                </Card>
              </RevealItem>
            </RevealGroup>
          </section>

          <section id="aparencia" aria-labelledby="aparencia-title" className="mx-auto max-w-6xl scroll-mt-6 py-20">
            <Reveal className="md:ml-[42%]">
              <SectionTitle id="aparencia-title" className="mb-8">Do seu jeito,<br />em qualquer tela</SectionTitle>
            </Reveal>
            <Reveal>
              <Card className={cn(styles.softCard, "rounded-3xl border-[#e3e9e4] shadow-none md:overflow-visible")}>
                <CardContent className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                  <div className="flex justify-center md:-mt-40"><AppearancePreview /></div>
                  <div className="grid gap-5">
                    <p className="leading-relaxed text-muted-foreground">
                      Escolha tema claro ou escuro, a cor principal, uma imagem de fundo e a transparência dos cards. As preferências ficam salvas na sua conta e aparecem em qualquer dispositivo.
                    </p>
                    <ul className="grid gap-3 text-sm">
                      {[{ icon: Palette, text: "Seis cores prontas ou uma cor própria" },
                        { icon: ImageIcon, text: "Imagem de fundo enviada do seu dispositivo" },
                        { icon: EyeOff, text: "Ocultar valores quando precisar de discrição" }].map(({ icon: Icon, text }) => (
                        <li key={text} className="flex items-center gap-3">
                          <span className="grid size-9 place-items-center rounded-full bg-[#e9f7c9] text-[#3f6212]" aria-hidden="true"><Icon className="size-4" /></span>
                          {text}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </section>

          <section aria-labelledby="cta-title" className="mx-auto max-w-6xl py-12">
            <Reveal>
              <div className={cn(styles.ctaPanel, styles.dark, "grid justify-items-center gap-5 rounded-[2rem] px-6 py-16 text-center sm:py-20")}>
                <SectionTitle id="cta-title" className="max-w-xl text-white">Assuma o controle das suas finanças hoje</SectionTitle>
                <p className="max-w-md text-sm text-white/80">Crie sua conta e faça o primeiro lançamento em poucos minutos.</p>
                <StartButton href="/login?modo=cadastro">Criar minha conta</StartButton>
              </div>
            </Reveal>
          </section>

          <footer className="mx-auto max-w-6xl pt-12 pb-10">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <div className="grid content-start gap-3">
                <Wordmark />
                <p className="max-w-xs text-sm text-muted-foreground">Finanças pessoais organizadas por mês: receitas, despesas, recorrências e parcelas.</p>
              </div>
              <nav aria-labelledby="rodape-pagina">
                <h2 id="rodape-pagina" className="mb-2 text-sm font-semibold">Nesta página</h2>
                <ul>
                  {sections.map(({ href, label }) => (
                    <li key={href}><Button asChild variant="link" className="h-11 px-0 text-muted-foreground hover:text-foreground"><a href={href}>{label}</a></Button></li>
                  ))}
                </ul>
              </nav>
              <nav aria-labelledby="rodape-conta">
                <h2 id="rodape-conta" className="mb-2 text-sm font-semibold">Conta</h2>
                <ul>
                  <li><Button asChild variant="link" className="h-11 px-0 text-muted-foreground hover:text-foreground"><Link href="/login">Entrar ou criar conta</Link></Button></li>
                </ul>
              </nav>
            </div>
            <Separator className="my-8" />
            <p className="text-xs text-muted-foreground">Fluxo · Os exemplos desta página usam valores ilustrativos.</p>
          </footer>
        </div>
      </main>
    </LandingMotion>
  );
}
