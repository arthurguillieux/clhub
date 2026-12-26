import { Disclosure } from "./Disclosure";

/** Under a page's title: one sentence, and the whole explanation behind « Comment ça marche ? ». */
export function Intro({ children, more, className = "mt-1" }: { children: React.ReactNode; more: React.ReactNode; className?: string }) {
  return (
    <div className={`text-sm text-muted ${className}`}>
      <p>{children}</p>
      <Disclosure label="Comment ça marche ?" summaryClassName="min-h-11 w-fit font-semibold text-primary">
        <p className="pb-2">{more}</p>
      </Disclosure>
    </div>
  );
}
