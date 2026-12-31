import { changeMyPassword, setUserPassword } from "@/app/(app)/configuracoes/actions";
import { PasswordForm } from "@/components/settings/password-form";
import { DangerZone } from "@/components/settings/danger-zone";
import { getContext, OWNER_ID } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function ConfiguracoesPage() {
  const { user, central } = await getContext();
  const others =
    user.id === OWNER_ID
      ? await prisma.user.findMany({
          where: { id: { not: user.id } },
          select: { id: true, name: true, passwordHash: true },
        })
      : [];

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <section id="perfil" className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Perfil</h2>
        <p className="text-sm text-muted-foreground">
          Você está como <span className="text-foreground">{user.name}</span> (usuário{" "}
          <code className="rounded bg-muted px-1 py-0.5">{user.id}</code>).
        </p>
        <PasswordForm
          action={changeMyPassword}
          askCurrent
          submitLabel="Trocar minha senha"
          note="Trocar a senha desconecta seus outros aparelhos."
        />
      </section>

      <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Sobre</h2>
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Versão</dt>
          <dd>0.1.0</dd>
          <dt className="text-muted-foreground">Banco de dados</dt>
          <dd>PostgreSQL (Prisma Postgres)</dd>
          <dt className="text-muted-foreground">Integração</dt>
          <dd>Hermes via API REST + tokens</dd>
        </dl>
      </section>

      {others.map((other) => (
        <section
          key={other.id}
          className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4"
        >
          <h2 className="text-sm font-semibold">Acesso de {other.name}</h2>
          <p className="text-sm text-muted-foreground">
            {other.passwordHash
              ? `${other.name} já tem senha. Defina outra só se ele esquecer.`
              : `${other.name} ainda não consegue entrar. Defina a primeira senha e passe para ele.`}
          </p>
          <PasswordForm
            action={setUserPassword}
            userId={other.id}
            submitLabel={`Definir senha de ${other.name}`}
            note={`Entra com o usuário "${other.id}". Depois ele troca em Configurações.`}
          />
        </section>
      ))}

      {central ? null : <DangerZone />}
    </div>
  );
}
