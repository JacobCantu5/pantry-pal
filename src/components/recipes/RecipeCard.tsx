import Image from "next/image";
import { Clock, ExternalLink, Moon, PlayCircle, Star, Wrench } from "lucide-react";
import { imageUrl, regionOf, TIERS, type RecipeMatch } from "@/lib/recipes";
import { AddMissingButton } from "./AddMissingButton";
import { SaveButton } from "./SaveButton";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export function RecipeCard({
  recipe: r,
  saved = false,
  compact = false,
}: {
  recipe: RecipeMatch;
  saved?: boolean;
  compact?: boolean;
}) {
  const tier = TIERS.find((t) => t.key === r.tier)!;
  const total = r.have.length + r.missing.length;
  const region = regionOf(r.area);

  return (
    <article className="flex flex-col overflow-hidden rounded-blob bg-card shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-soft-lg">
      {!compact && r.thumb && (
        <div className="relative aspect-[16/10] bg-ink/5">
          <Image
            src={imageUrl(r.thumb, "medium")}
            alt=""
            fill
            sizes="(min-width: 768px) 360px, 100vw"
            className="object-cover"
          />
          <span className={`${tier.chip} absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold text-ink`}>
            {tier.title}
          </span>
          <span className="absolute top-2 right-2">
            <SaveButton recipe={r} initiallySaved={saved} />
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl leading-tight font-semibold">{r.name}</h3>
            <p className="text-sm text-ink-soft">
              {[
                region === "domestic" ? "US" : r.area,
                r.provider === "mealdb" ? r.category : null,
                r.sourceName ? `from ${r.sourceName}` : null,
                r.likes >= 10 ? `♥ ${r.likes >= 1000 ? `${(r.likes / 1000).toFixed(1)}k` : r.likes}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {(compact || !r.thumb) && <SaveButton recipe={r} initiallySaved={saved} />}
        </div>

        <ul className="flex flex-wrap gap-1.5 text-xs font-medium" aria-label="Recipe details">
          {r.popular && r.hardToFind.length === 0 && (
            <li className="inline-flex items-center gap-1 rounded-full bg-mint/50 px-2.5 py-1">
              <Star className="size-3.5" aria-hidden />
              Familiar favorite
            </li>
          )}
          <li className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1">
            <Clock className="size-3.5" aria-hidden />
            {r.provider === "mealdb" ? "≈ " : ""}
            {r.minutes} min
          </li>
          {r.overnight && (
            <li className="inline-flex items-center gap-1 rounded-full bg-lilac/40 px-2.5 py-1">
              <Moon className="size-3.5" aria-hidden />
              Overnight step
            </li>
          )}
          {r.specialTools.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-full bg-sunflower/50 px-2.5 py-1">
              <Wrench className="size-3.5" aria-hidden />
              {t}
            </li>
          ))}
          {r.specialTools.length === 0 && r.tools.length > 0 && (
            <li className="rounded-full bg-cream px-2.5 py-1">{r.tools.slice(0, 3).join(", ")}</li>
          )}
          {compact && <li className={`${tier.chip} rounded-full px-2.5 py-1`}>{tier.title}</li>}
        </ul>

        {(r.hardToFind.length > 0 || r.hardSteps.length > 0) && (
          <p className="rounded-2xl bg-sunflower/30 px-3 py-2 text-xs text-ink">
            {r.hardToFind.length > 0 && <>Specialty items: {r.hardToFind.join(", ")}. </>}
            {r.hardSteps.length > 0 && <>Involves: {r.hardSteps.join(", ").toLowerCase()}.</>}
          </p>
        )}

        {total > 0 && (
          <div className="text-sm">
            <p className="font-medium">
              You have {r.have.length} of {total} ingredients
            </p>
            {r.usesExpiring.length > 0 && (
              <p className="mt-0.5 text-ink">
                <span className="rounded bg-tomato/25 px-1">Uses up: {r.usesExpiring.join(", ")}</span>
              </p>
            )}
            {r.missing.length > 0 && (
              <p className="mt-0.5 text-ink-soft">
                Need: {r.missing.slice(0, 4).join(", ")}
                {r.missing.length > 4 ? ` +${r.missing.length - 4} more` : ""}
                <span className="whitespace-nowrap"> · ≈ ${r.toBuy.toFixed(0)} to buy</span>
              </p>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <a
            {...ext}
            href={r.url}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-tomato px-4 text-sm font-semibold text-ink shadow-soft transition hover:-translate-y-0.5"
          >
            View recipe
            <ExternalLink className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          {r.youtube && (
            <a
              {...ext}
              href={r.youtube}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sky/40 px-4 text-sm font-medium text-ink transition hover:-translate-y-0.5"
            >
              <PlayCircle className="size-4" aria-hidden />
              Video
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          <AddMissingButton names={r.missing} />
        </div>
        {r.url !== r.mealdbUrl && (
          <a {...ext} href={r.mealdbUrl} className="text-xs text-ink-soft underline underline-offset-4">
            {r.provider === "spoonacular" ? "Also on Spoonacular" : "Backup copy on TheMealDB"}
          </a>
        )}
      </div>
    </article>
  );
}
